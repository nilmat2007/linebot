import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAppData } from "@/contexts/AppDataContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useToast } from "@/hooks/use-toast";
import {
  CreditCard, Users, DollarSign, TrendingUp,
  Search, CheckCircle, RotateCcw, Eye, Plus, Minus,
  Settings2, Receipt, ArrowUpRight, ArrowDownRight, Clock, AlertCircle,
  ChevronRight, ChevronLeft, Wallet, Trash2, UserCheck, TrendingDown
} from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

interface CreditAccount {
  id: string;
  bot_id: string;
  line_user_id: string;
  display_name: string;
  picture_url: string | null;
  total_balance: number;
  status: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

interface CreditTransaction {
  id: string;
  account_id: string;
  bot_id: string;
  type: string;
  amount: number;
  description: string | null;
  confirmed_by: string | null;
  is_confirmed: boolean;
  created_at: string;
  reference_image_url: string | null;
  ai_extracted_data: any;
  sender_user_id: string | null;
}

const TX_PER_PAGE = 10;

interface CreditSettings {
  id: string;
  bot_id: string;
  is_enabled: boolean;
  payment_qr_url: string | null;
  payment_info: string | null;
  auto_confirm_payments: boolean;
  reminder_message: string | null;
  check_balance_keywords: string[];
  add_credit_keywords: string[];
  pay_keywords: string[];
}

export const CreditLineManagement = () => {
  const { activeBots, recipients } = useAppData();
  const { toast } = useToast();
  const [selectedBotId, setSelectedBotId] = useState<string>("");
  const [accounts, setAccounts] = useState<CreditAccount[]>([]);
  const [transactions, setTransactions] = useState<CreditTransaction[]>([]);
  const [settings, setSettings] = useState<CreditSettings | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAccount, setSelectedAccount] = useState<CreditAccount | null>(null);
  const [showTransactionDialog, setShowTransactionDialog] = useState(false);
  const [showAddChargeDialog, setShowAddChargeDialog] = useState(false);
  const [showAddPaymentDialog, setShowAddPaymentDialog] = useState(false);
  const [newChargeAmount, setNewChargeAmount] = useState("");
  const [newChargeDesc, setNewChargeDesc] = useState("");
  const [newPaymentAmount, setNewPaymentAmount] = useState("");
  const [newPaymentDesc, setNewPaymentDesc] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [groupMembers, setGroupMembers] = useState<Record<string, { userId: string; name: string; pictureUrl?: string; lastSeen: string }[]>>({});
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [viewFilter, setViewFilter] = useState<"all" | "group" | "personal">("all");
  const [txPage, setTxPage] = useState(1);
  const [txTotal, setTxTotal] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'account' | 'group'; id: string; name: string; accountIds?: string[] } | null>(null);

  useEffect(() => {
    if (activeBots.length > 0 && !selectedBotId) {
      setSelectedBotId(activeBots[0].id);
    }
  }, [activeBots, selectedBotId]);

  const loadGroupMembers = useCallback(async (botId: string, groupIds: string[]) => {
    if (groupIds.length === 0) return;
    const membersMap: Record<string, { userId: string; name: string; pictureUrl?: string; lastSeen: string }[]> = {};
    for (const groupId of groupIds) {
      const { data: logs } = await supabase
        .from("chat_logs")
        .select("user_id, created_at")
        .eq("bot_id", botId)
        .eq("group_id", groupId)
        .not("user_id", "is", null)
        .order("created_at", { ascending: false })
        .limit(500);
      if (!logs) continue;
      const userMap = new Map<string, string>();
      logs.forEach(log => {
        if (log.user_id && !userMap.has(log.user_id)) {
          userMap.set(log.user_id, log.created_at);
        }
      });
      const userIds = Array.from(userMap.keys());
      const membersList: { userId: string; name: string; pictureUrl?: string; lastSeen: string }[] = [];
      for (const uid of userIds) {
        const recipient = recipients.find(r => r.line_id === uid && r.type === 'user');
        membersList.push({
          userId: uid,
          name: recipient?.name || uid.substring(0, 10) + '...',
          pictureUrl: recipient?.picture_url,
          lastSeen: userMap.get(uid)!,
        });
      }
      membersList.sort((a, b) => new Date(b.lastSeen).getTime() - new Date(a.lastSeen).getTime());
      membersMap[groupId] = membersList;
    }
    setGroupMembers(membersMap);
  }, [recipients]);

  const loadAccounts = useCallback(async () => {
    if (!selectedBotId) return;
    const { data } = await supabase
      .from("credit_accounts")
      .select("*")
      .eq("bot_id", selectedBotId)
      .order("updated_at", { ascending: false });
    const loadedAccounts = (data as CreditAccount[]) || [];
    setAccounts(loadedAccounts);
    const groupIds = loadedAccounts
      .map(a => a.line_user_id)
      .filter(id => recipients.some(r => r.line_id === id && r.type === 'group'));
    if (groupIds.length > 0) {
      loadGroupMembers(selectedBotId, [...new Set(groupIds)]);
    }
  }, [selectedBotId, loadGroupMembers, recipients]);

  const loadSettings = useCallback(async () => {
    if (!selectedBotId) return;
    const { data } = await supabase.from("credit_settings").select("*").eq("bot_id", selectedBotId).single();
    if (data) {
      setSettings(data as unknown as CreditSettings);
    } else {
      const { data: newSettings } = await supabase.from("credit_settings").insert({ bot_id: selectedBotId }).select().single();
      setSettings(newSettings as unknown as CreditSettings);
    }
  }, [selectedBotId]);

  const loadTransactions = useCallback(async (accountId: string, page = 1) => {
    const { count } = await supabase
      .from("credit_transactions")
      .select("*", { count: "exact", head: true })
      .eq("account_id", accountId);
    setTxTotal(count || 0);

    const from = (page - 1) * TX_PER_PAGE;
    const to = from + TX_PER_PAGE - 1;
    const { data } = await supabase
      .from("credit_transactions")
      .select("*")
      .eq("account_id", accountId)
      .order("created_at", { ascending: false })
      .range(from, to);
    setTransactions((data as CreditTransaction[]) || []);
    setTxPage(page);
  }, []);

  useEffect(() => {
    if (selectedBotId) { loadAccounts(); loadSettings(); }
  }, [selectedBotId, loadAccounts, loadSettings]);

  const filteredAccounts = accounts.filter(a =>
    a.display_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    a.line_user_id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalOutstanding = accounts.reduce((sum, a) => sum + Number(a.total_balance), 0);
  const activeAccounts = accounts.filter(a => Number(a.total_balance) > 0).length;

  const groupedAccounts = (() => {
    const groups: Record<string, { group: typeof recipients[0] | null; accounts: CreditAccount[] }> = {};
    const ungrouped: CreditAccount[] = [];
    filteredAccounts.forEach(account => {
      const group = recipients.find(r => r.line_id === account.line_user_id && r.type === 'group');
      if (group) {
        if (!groups[group.line_id]) groups[group.line_id] = { group, accounts: [] };
        groups[group.line_id].accounts.push(account);
      } else {
        ungrouped.push(account);
      }
    });
    return { groups, ungrouped };
  })();

  const handleViewTransactions = async (account: CreditAccount) => {
    setSelectedAccount(account);
    await loadTransactions(account.id);
    setShowTransactionDialog(true);
  };

  const handleConfirmTransaction = async (txId: string) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("credit-line", {
        body: { action: "confirm_transaction", transactionId: txId },
      });
      if (error) throw error;
      toast({ title: "ยืนยันสำเร็จ", description: `ยอดคงเหลือใหม่: ฿${data.newBalance}` });
      if (selectedAccount) await loadTransactions(selectedAccount.id);
      await loadAccounts();
    } catch (e: any) {
      toast({ title: "เกิดข้อผิดพลาด", description: e.message, variant: "destructive" });
    }
    setIsLoading(false);
  };

  const handleResetBalance = async (accountId: string) => {
    setIsLoading(true);
    try {
      const { error } = await supabase.functions.invoke("credit-line", {
        body: { action: "reset_balance", accountId },
      });
      if (error) throw error;
      toast({ title: "รีเซ็ตสำเร็จ", description: "ยอดค้างชำระถูกรีเซ็ตเป็น 0 แล้ว" });
      if (selectedAccount) await loadTransactions(selectedAccount.id);
      await loadAccounts();
    } catch (e: any) {
      toast({ title: "เกิดข้อผิดพลาด", description: e.message, variant: "destructive" });
    }
    setIsLoading(false);
  };

  const handleAddCharge = async () => {
    if (!selectedAccount || !newChargeAmount) return;
    setIsLoading(true);
    try {
      const { error } = await supabase.functions.invoke("credit-line", {
        body: { action: "add_charge", botId: selectedBotId, userId: selectedAccount.line_user_id, amount: parseFloat(newChargeAmount), description: newChargeDesc || "เพิ่มยอดโดยแอดมิน", displayName: selectedAccount.display_name },
      });
      if (error) throw error;
      toast({ title: "เพิ่มยอดสำเร็จ" });
      setShowAddChargeDialog(false);
      setNewChargeAmount(""); setNewChargeDesc("");
      await loadTransactions(selectedAccount.id);
      await loadAccounts();
    } catch (e: any) {
      toast({ title: "เกิดข้อผิดพลาด", description: e.message, variant: "destructive" });
    }
    setIsLoading(false);
  };

  const handleAddPayment = async () => {
    if (!selectedAccount || !newPaymentAmount) return;
    setIsLoading(true);
    try {
      const { error } = await supabase.functions.invoke("credit-line", {
        body: { action: "add_payment", botId: selectedBotId, userId: selectedAccount.line_user_id, amount: parseFloat(newPaymentAmount), description: newPaymentDesc || "ชำระเงินโดยแอดมิน" },
      });
      if (error) throw error;
      toast({ title: "บันทึกการชำระสำเร็จ" });
      setShowAddPaymentDialog(false);
      setNewPaymentAmount(""); setNewPaymentDesc("");
      await loadTransactions(selectedAccount.id);
      await loadAccounts();
    } catch (e: any) {
      toast({ title: "เกิดข้อผิดพลาด", description: e.message, variant: "destructive" });
    }
    setIsLoading(false);
  };

  const handleSaveSettings = async () => {
    if (!settings) return;
    setIsLoading(true);
    try {
      const { error } = await supabase.from("credit_settings").update({
        is_enabled: settings.is_enabled, payment_qr_url: settings.payment_qr_url, payment_info: settings.payment_info,
        auto_confirm_payments: settings.auto_confirm_payments, reminder_message: settings.reminder_message,
        check_balance_keywords: settings.check_balance_keywords, add_credit_keywords: settings.add_credit_keywords, pay_keywords: settings.pay_keywords,
      }).eq("id", settings.id);
      if (error) throw error;
      toast({ title: "บันทึกการตั้งค่าสำเร็จ" });
    } catch (e: any) {
      toast({ title: "เกิดข้อผิดพลาด", description: e.message, variant: "destructive" });
    }
    setIsLoading(false);
  };

  const handleDeleteAccount = async () => {
    if (!deleteTarget) return;
    setIsLoading(true);
    try {
      const idsToDelete = deleteTarget.type === 'group' && deleteTarget.accountIds
        ? deleteTarget.accountIds
        : [deleteTarget.id];

      for (const accountId of idsToDelete) {
        const { error: txError } = await supabase
          .from("credit_transactions")
          .delete()
          .eq("account_id", accountId);
        if (txError) throw txError;

        const { error: accError } = await supabase
          .from("credit_accounts")
          .delete()
          .eq("id", accountId);
        if (accError) throw accError;
      }

      toast({
        title: "ลบสำเร็จ",
        description: `ลบ "${deleteTarget.name}" และธุรกรรมที่เกี่ยวข้องแล้ว`,
      });
      setDeleteTarget(null);
      setShowTransactionDialog(false);
      setSelectedAccount(null);
      await loadAccounts();
    } catch (e: any) {
      toast({ title: "เกิดข้อผิดพลาด", description: e.message, variant: "destructive" });
    }
    setIsLoading(false);
  };

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short" });

  const formatShortDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString("th-TH", { day: "numeric", month: "short" });

  const toggleGroup = (groupId: string) => {
    setExpandedGroups(prev => {
      const next = new Set(prev);
      next.has(groupId) ? next.delete(groupId) : next.add(groupId);
      return next;
    });
  };

  const AccountRow = ({ account, compact = false }: { account: CreditAccount; compact?: boolean }) => {
    const balance = Number(account.total_balance);
    return (
      <div
        className="flex items-center gap-3 py-2.5 px-3 hover:bg-accent/50 rounded-xl cursor-pointer transition-all duration-200 group"
        onClick={() => handleViewTransactions(account)}
      >
        {account.picture_url ? (
          <img src={account.picture_url} alt="" className={`${compact ? 'h-9 w-9' : 'h-11 w-11'} rounded-full object-cover shrink-0 ring-2 ring-border`} />
        ) : (
          <div className={`${compact ? 'h-9 w-9' : 'h-11 w-11'} rounded-full bg-muted flex items-center justify-center shrink-0 ring-2 ring-border`}>
            <Users className={`${compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} text-muted-foreground`} />
          </div>
        )}
        <div className="flex-1 min-w-0">
          <p className={`${compact ? 'text-xs' : 'text-sm'} font-semibold truncate text-foreground`}>{account.display_name}</p>
          <p className="text-2xs text-muted-foreground mt-0.5">{formatShortDate(account.updated_at)}</p>
        </div>
        <div className="text-right shrink-0">
          <p className={`${compact ? 'text-sm' : 'text-base'} font-bold tabular-nums ${balance > 0 ? 'text-destructive' : 'text-muted-foreground'}`}>
            {balance > 0 ? `฿${balance.toLocaleString()}` : '—'}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 text-muted-foreground hover:text-destructive"
          onClick={(e) => {
            e.stopPropagation();
            setDeleteTarget({ type: 'account', id: account.id, name: account.display_name });
          }}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
        <ChevronRight className="h-4 w-4 text-muted-foreground/40 group-hover:text-muted-foreground transition-colors shrink-0" />
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-primary shadow-glow">
            <Wallet className="h-6 w-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground">บัญชีเงินเชื่อ</h1>
            <p className="text-sm text-muted-foreground">จัดการยอดค้างชำระและธุรกรรม</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            className="h-10 w-10"
            onClick={() => { loadAccounts(); loadSettings(); }}
            disabled={isLoading}
          >
            <RotateCcw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
          {activeBots.length > 1 && (
            <Select value={selectedBotId} onValueChange={setSelectedBotId}>
              <SelectTrigger className="w-40 h-10">
                <SelectValue placeholder="เลือกบอท" />
              </SelectTrigger>
              <SelectContent>
                {activeBots.map((bot) => (
                  <SelectItem key={bot.id} value={bot.id}>{bot.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="border-border/60 shadow-sm overflow-hidden">
          <CardContent className="p-4 text-center relative">
            <div className="absolute top-3 right-3">
              <UserCheck className="h-5 w-5 text-primary/20" />
            </div>
            <p className="text-2xs font-medium text-muted-foreground uppercase tracking-wider">ลูกค้า</p>
            <p className="text-3xl font-bold mt-1 text-foreground">{accounts.length}</p>
          </CardContent>
        </Card>
        <Card className="border-warning/20 shadow-sm bg-warning/5 overflow-hidden">
          <CardContent className="p-4 text-center relative">
            <div className="absolute top-3 right-3">
              <TrendingUp className="h-5 w-5 text-warning/30" />
            </div>
            <p className="text-2xs font-medium text-warning uppercase tracking-wider">มียอดค้าง</p>
            <p className="text-3xl font-bold mt-1 text-warning">{activeAccounts}</p>
          </CardContent>
        </Card>
        <Card className="border-destructive/20 shadow-sm bg-destructive/5 overflow-hidden">
          <CardContent className="p-4 text-center relative">
            <div className="absolute top-3 right-3">
              <TrendingDown className="h-5 w-5 text-destructive/20" />
            </div>
            <p className="text-2xs font-medium text-destructive uppercase tracking-wider">รวม</p>
            <p className="text-3xl font-bold mt-1 text-destructive">฿{totalOutstanding.toLocaleString()}</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="accounts" className="w-full">
        <TabsList className="w-full grid grid-cols-2 h-11">
          <TabsTrigger value="accounts" className="text-sm gap-2">
            <Users className="h-4 w-4" /> บัญชีลูกค้า
          </TabsTrigger>
          <TabsTrigger value="settings" className="text-sm gap-2">
            <Settings2 className="h-4 w-4" /> ตั้งค่า
          </TabsTrigger>
        </TabsList>

        <TabsContent value="accounts" className="mt-4 space-y-4">
          {/* Search + Filter */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="ค้นหาชื่อลูกค้า..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-10"
              />
            </div>
          </div>
          <ToggleGroup
            type="single"
            value={viewFilter}
            onValueChange={(v) => { if (v) setViewFilter(v as "all" | "group" | "personal"); }}
            className="justify-start"
            size="sm"
          >
            <ToggleGroupItem value="all" className="text-xs px-4 h-8 rounded-full gap-1">
              ทั้งหมด
            </ToggleGroupItem>
            <ToggleGroupItem value="group" className="text-xs px-4 h-8 rounded-full gap-1">
              <Users className="h-3 w-3" /> กลุ่ม
            </ToggleGroupItem>
            <ToggleGroupItem value="personal" className="text-xs px-4 h-8 rounded-full gap-1">
              💬 ส่วนตัว
            </ToggleGroupItem>
          </ToggleGroup>

          {/* Account List */}
          {filteredAccounts.length === 0 ? (
            <Card className="border-dashed border-2">
              <CardContent className="py-12 text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-muted/50">
                  <Wallet className="h-8 w-8 text-muted-foreground/40" />
                </div>
                <p className="text-sm font-medium text-foreground">ยังไม่มีบัญชีเงินเชื่อ</p>
                <p className="text-xs text-muted-foreground mt-1">ลูกค้าจะถูกเพิ่มอัตโนมัติเมื่อเริ่มใช้ผ่าน LINE</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {/* Groups */}
              {viewFilter !== "personal" && Object.values(groupedAccounts.groups).map(({ group, accounts: groupAccts }) => {
                const groupTotal = groupAccts.reduce((sum, a) => sum + Number(a.total_balance), 0);
                const isExpanded = expandedGroups.has(group!.line_id);
                const members = groupMembers[group!.line_id] || [];

                return (
                  <Card key={group!.line_id} className="overflow-hidden border-border/60 shadow-sm transition-all duration-200 hover:shadow-md">
                    <button
                      className="w-full flex items-center gap-3 p-4 hover:bg-accent/30 transition-colors text-left"
                      onClick={() => toggleGroup(group!.line_id)}
                    >
                      {group!.picture_url ? (
                        <img src={group!.picture_url} alt="" className="h-12 w-12 rounded-xl object-cover shrink-0 ring-2 ring-border" />
                      ) : (
                        <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                          <Users className="h-5 w-5 text-primary" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold truncate text-foreground">{group!.name}</p>
                        <div className="flex items-center gap-2 text-2xs text-muted-foreground mt-1">
                          <Badge variant="secondary" className="text-2xs h-5 px-1.5 gap-1">
                            <CreditCard className="h-3 w-3" />
                            {groupAccts.length} บัญชี
                          </Badge>
                          {members.length > 0 && (
                            <Badge variant="outline" className="text-2xs h-5 px-1.5 gap-1">
                              <Users className="h-3 w-3" />
                              {members.length} สมาชิก
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="text-right mr-1">
                          <p className={`text-lg font-bold tabular-nums ${groupTotal > 0 ? 'text-destructive' : 'text-muted-foreground'}`}>
                            ฿{groupTotal.toLocaleString()}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteTarget({
                              type: 'group',
                              id: group!.line_id,
                              name: group!.name,
                              accountIds: groupAccts.map(a => a.id)
                            });
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                        <ChevronRight className={`h-4 w-4 text-muted-foreground/50 transition-transform duration-200 shrink-0 ${isExpanded ? 'rotate-90' : ''}`} />
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="border-t border-border/60">
                        {members.length > 0 && (
                          <div className="px-4 py-3 bg-accent/30 border-b border-border/40">
                            <p className="text-2xs font-semibold text-muted-foreground mb-2 uppercase tracking-wider">สมาชิกในกลุ่ม</p>
                            <div className="flex flex-wrap gap-1.5">
                              {members.map(m => (
                                <div key={m.userId} className="flex items-center gap-1.5 bg-card rounded-full pl-0.5 pr-2.5 py-1 border border-border/60 text-2xs shadow-sm"
                                  title={`ล่าสุด: ${formatDate(m.lastSeen)}`}>
                                  {m.pictureUrl ? (
                                    <img src={m.pictureUrl} alt="" className="h-5 w-5 rounded-full object-cover" />
                                  ) : (
                                    <div className="h-5 w-5 rounded-full bg-muted flex items-center justify-center">
                                      <Users className="h-2.5 w-2.5 text-muted-foreground" />
                                    </div>
                                  )}
                                  <span className="max-w-[80px] truncate font-medium">{m.name}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        <div className="px-1.5 py-1.5">
                          {groupAccts.map(account => (
                            <AccountRow key={account.id} account={account} compact />
                          ))}
                        </div>
                      </div>
                    )}
                  </Card>
                );
              })}

              {/* Individual accounts */}
              {viewFilter !== "group" && groupedAccounts.ungrouped.length > 0 && viewFilter === "all" && Object.keys(groupedAccounts.groups).length > 0 && (
                <div className="flex items-center gap-2 pt-2 px-1">
                  <span className="text-2xs text-muted-foreground font-semibold uppercase tracking-wider">แชทส่วนตัว</span>
                  <div className="flex-1 h-px bg-border/60" />
                </div>
              )}
              {viewFilter !== "group" && groupedAccounts.ungrouped.length > 0 && (
                <Card className="border-border/60 shadow-sm">
                  <div className="px-1.5 py-1.5">
                    {groupedAccounts.ungrouped.map(account => (
                      <AccountRow key={account.id} account={account} />
                    ))}
                  </div>
                </Card>
              )}

              {viewFilter === "group" && Object.keys(groupedAccounts.groups).length === 0 && (
                <Card className="border-dashed border-2">
                  <CardContent className="py-10 text-center">
                    <Users className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
                    <p className="text-sm font-medium text-foreground">ไม่พบบัญชีกลุ่ม</p>
                  </CardContent>
                </Card>
              )}
              {viewFilter === "personal" && groupedAccounts.ungrouped.length === 0 && (
                <Card className="border-dashed border-2">
                  <CardContent className="py-10 text-center">
                    <Wallet className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
                    <p className="text-sm font-medium text-foreground">ไม่พบบัญชีส่วนตัว</p>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </TabsContent>

        <TabsContent value="settings" className="mt-4">
          <Card className="border-border/60 shadow-sm">
            <CardContent className="p-5 space-y-6">
              {/* Enable toggle */}
              <div className="flex items-center justify-between rounded-xl bg-accent/30 p-4">
                <div>
                  <p className="text-sm font-semibold text-foreground">เปิดใช้งานระบบ</p>
                  <p className="text-xs text-muted-foreground mt-0.5">บอทจะประมวลผลเงินเชื่ออัตโนมัติ</p>
                </div>
                <Switch
                  checked={settings?.is_enabled || false}
                  onCheckedChange={(v) => settings && setSettings({ ...settings, is_enabled: v })}
                />
              </div>

              <Separator />

              {/* Payment Info */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <Receipt className="h-4 w-4 text-primary" />
                  ข้อมูลชำระเงิน
                </h3>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">QR Code URL</Label>
                  <Input
                    placeholder="https://..."
                    value={settings?.payment_qr_url || ""}
                    onChange={(e) => settings && setSettings({ ...settings, payment_qr_url: e.target.value })}
                    className="h-10"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">รายละเอียดเพิ่มเติม</Label>
                  <Textarea
                    placeholder="เลขบัญชี ชื่อบัญชี ธนาคาร..."
                    value={settings?.payment_info || ""}
                    onChange={(e) => settings && setSettings({ ...settings, payment_info: e.target.value })}
                    rows={2}
                  />
                </div>
              </div>

              <Separator />

              {/* Keywords */}
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <Wallet className="h-4 w-4 text-primary" />
                  คำสั่ง (Keywords)
                </h3>
                {[
                  { label: "เช็คยอด", key: "check_balance_keywords" as const },
                  { label: "เพิ่มยอด", key: "add_credit_keywords" as const },
                  { label: "ชำระเงิน", key: "pay_keywords" as const },
                ].map(({ label, key }) => (
                  <div key={key} className="space-y-1">
                    <Label className="text-xs text-muted-foreground">{label}</Label>
                    <Input
                      value={settings?.[key]?.join(", ") || ""}
                      onChange={(e) => settings && setSettings({
                        ...settings,
                        [key]: e.target.value.split(",").map(s => s.trim()).filter(Boolean),
                      })}
                      className="h-10"
                      placeholder="คั่นด้วย ,"
                    />
                  </div>
                ))}
              </div>

              <Separator />

              {/* Reminder */}
              <div className="space-y-1">
                <Label className="text-xs text-muted-foreground">ข้อความแจ้งเตือน</Label>
                <Textarea
                  placeholder="ใช้ {amount} แทนยอดเงิน"
                  value={settings?.reminder_message || ""}
                  onChange={(e) => settings && setSettings({ ...settings, reminder_message: e.target.value })}
                  rows={2}
                />
              </div>

              {/* Auto confirm */}
              <div className="flex items-center justify-between rounded-xl bg-accent/30 p-4">
                <div>
                  <p className="text-sm font-semibold text-foreground">ยืนยันชำระอัตโนมัติ</p>
                  <p className="text-xs text-muted-foreground mt-0.5">ไม่ต้องรอแอดมินยืนยัน</p>
                </div>
                <Switch
                  checked={settings?.auto_confirm_payments || false}
                  onCheckedChange={(v) => settings && setSettings({ ...settings, auto_confirm_payments: v })}
                />
              </div>

              <Button onClick={handleSaveSettings} disabled={isLoading} className="w-full h-11">
                บันทึกการตั้งค่า
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Transaction Dialog */}
      <Dialog open={showTransactionDialog} onOpenChange={setShowTransactionDialog}>
        <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
          {selectedAccount && (
            <>
              {/* Account header */}
              <div className="flex items-center gap-3 pb-4 border-b border-border/60">
                {selectedAccount.picture_url ? (
                  <img src={selectedAccount.picture_url} alt="" className="h-14 w-14 rounded-xl object-cover ring-2 ring-border" />
                ) : (
                  <div className="h-14 w-14 rounded-xl bg-muted flex items-center justify-center ring-2 ring-border">
                    <Users className="h-6 w-6 text-muted-foreground" />
                  </div>
                )}
                <div className="flex-1">
                  <p className="font-bold text-foreground">{selectedAccount.display_name}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">อัพเดท {formatDate(selectedAccount.updated_at)}</p>
                </div>
                <div className="text-right">
                  <p className="text-2xs text-muted-foreground uppercase tracking-wider">ยอดค้าง</p>
                  <p className={`text-2xl font-bold tabular-nums ${Number(selectedAccount.total_balance) > 0 ? 'text-destructive' : 'text-primary'}`}>
                    ฿{Number(selectedAccount.total_balance).toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="grid grid-cols-4 gap-2 py-3">
                <Button size="sm" variant="outline" className="h-10 text-xs flex-col gap-1 p-1" onClick={() => setShowAddChargeDialog(true)}>
                  <Plus className="h-4 w-4 text-destructive" />
                  <span>เพิ่มยอด</span>
                </Button>
                <Button size="sm" variant="outline" className="h-10 text-xs flex-col gap-1 p-1" onClick={() => setShowAddPaymentDialog(true)}>
                  <Minus className="h-4 w-4 text-primary" />
                  <span>ชำระ</span>
                </Button>
                {Number(selectedAccount.total_balance) > 0 && (
                  <Button size="sm" variant="outline" className="h-10 text-xs flex-col gap-1 p-1" onClick={() => handleResetBalance(selectedAccount.id)} disabled={isLoading}>
                    <RotateCcw className="h-4 w-4 text-muted-foreground" />
                    <span>รีเซ็ต</span>
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  className="h-10 text-xs flex-col gap-1 p-1 text-destructive hover:bg-destructive hover:text-destructive-foreground"
                  onClick={() => setDeleteTarget({ type: 'account', id: selectedAccount.id, name: selectedAccount.display_name })}
                >
                  <Trash2 className="h-4 w-4" />
                  <span>ลบ</span>
                </Button>
              </div>

              {/* Transactions */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">ประวัติธุรกรรม ({txTotal})</p>
                </div>
                {transactions.length === 0 ? (
                  <div className="text-center py-8">
                    <Receipt className="h-8 w-8 text-muted-foreground/30 mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">ยังไม่มีรายการ</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {transactions.map((tx) => (
                      <div key={tx.id} className="rounded-xl border border-border/60 p-3.5 space-y-2 transition-all duration-200 hover:shadow-sm">
                        <div className="flex items-center gap-3">
                          <div className={`rounded-lg p-2 shrink-0 ${
                            tx.type === "charge" ? "bg-destructive/10" :
                            tx.type === "payment" ? "bg-primary/10" : "bg-accent"
                          }`}>
                            {tx.type === "charge" ? <ArrowUpRight className="h-4 w-4 text-destructive" /> :
                             tx.type === "payment" ? <ArrowDownRight className="h-4 w-4 text-primary" /> :
                             <RotateCcw className="h-4 w-4 text-muted-foreground" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-foreground">
                              {tx.type === "charge" ? "เพิ่มยอด" : tx.type === "payment" ? "ชำระเงิน" : "ปรับยอด"}
                            </p>
                            {tx.sender_user_id && (() => {
                              const sender = recipients.find(r => r.line_id === tx.sender_user_id);
                              const senderName = sender?.name || tx.sender_user_id.substring(0, 10) + '...';
                              return (
                                <p className="text-2xs text-muted-foreground flex items-center gap-1 mt-0.5">
                                  👤 {senderName}
                                </p>
                              );
                            })()}
                          </div>
                          <span className={`text-base font-bold tabular-nums ${tx.type === "charge" ? "text-destructive" : "text-primary"}`}>
                            {tx.type === "charge" ? "+" : "-"}฿{Math.abs(Number(tx.amount)).toLocaleString()}
                          </span>
                          {!tx.is_confirmed ? (
                            <Button size="icon" variant="ghost" className="h-8 w-8 hover:bg-warning/10" onClick={() => handleConfirmTransaction(tx.id)} disabled={isLoading}>
                              <CheckCircle className="h-4 w-4 text-warning" />
                            </Button>
                          ) : (
                            <CheckCircle className="h-4 w-4 text-primary/30" />
                          )}
                        </div>

                        {tx.description && (
                          <p className="text-xs text-foreground/70 pl-11">{tx.description}</p>
                        )}

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pl-11 text-2xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {new Date(tx.created_at).toLocaleString("th-TH", { 
                              year: "numeric", month: "short", day: "numeric",
                              hour: "2-digit", minute: "2-digit", second: "2-digit"
                            })}
                          </span>
                          <span>
                            ยืนยันโดย: {tx.confirmed_by === "ai" ? "🤖 AI" : tx.confirmed_by === "admin" ? "👤 แอดมิน" : tx.confirmed_by || "—"}
                          </span>
                          {!tx.is_confirmed && (
                            <Badge variant="outline" className="text-2xs h-4 px-1.5 text-warning border-warning/30 gap-0.5">
                              <AlertCircle className="h-2.5 w-2.5" /> รอยืนยัน
                            </Badge>
                          )}
                        </div>

                        {tx.ai_extracted_data && (
                          <div className="pl-11 text-2xs text-muted-foreground bg-accent/50 rounded-lg px-3 py-2 mt-1">
                            <span className="font-semibold">🤖 AI อ่านได้:</span>{" "}
                            {typeof tx.ai_extracted_data === 'object' ? (
                              <>
                                {(tx.ai_extracted_data as any).amount && <span>฿{(tx.ai_extracted_data as any).amount.toLocaleString()}</span>}
                                {(tx.ai_extracted_data as any).description && <span> — {(tx.ai_extracted_data as any).description}</span>}
                                {(tx.ai_extracted_data as any).confidence && (
                                  <Badge variant="outline" className="text-2xs h-4 px-1 ml-1">
                                    {(tx.ai_extracted_data as any).confidence === "high" ? "✅" : (tx.ai_extracted_data as any).confidence === "medium" ? "⚠️" : "❓"} {(tx.ai_extracted_data as any).confidence}
                                  </Badge>
                                )}
                              </>
                            ) : String(tx.ai_extracted_data)}
                          </div>
                        )}

                        {tx.reference_image_url && (
                          <div className="pl-11 mt-1">
                            <a href={tx.reference_image_url} target="_blank" rel="noopener noreferrer" className="text-2xs text-primary hover:underline flex items-center gap-1 font-medium">
                              <Receipt className="h-3 w-3" /> ดูใบเสร็จ/หลักฐาน
                            </a>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Pagination */}
                {txTotal > TX_PER_PAGE && (
                  <div className="flex items-center justify-between pt-3">
                    <p className="text-2xs text-muted-foreground">
                      หน้า {txPage}/{Math.ceil(txTotal / TX_PER_PAGE)}
                    </p>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost" size="icon" className="h-8 w-8"
                        disabled={txPage === 1 || isLoading}
                        onClick={() => selectedAccount && loadTransactions(selectedAccount.id, txPage - 1)}
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </Button>
                      {Array.from({ length: Math.min(5, Math.ceil(txTotal / TX_PER_PAGE)) }, (_, i) => {
                        const totalPages = Math.ceil(txTotal / TX_PER_PAGE);
                        let pageNum: number;
                        if (totalPages <= 5) {
                          pageNum = i + 1;
                        } else if (txPage <= 3) {
                          pageNum = i + 1;
                        } else if (txPage >= totalPages - 2) {
                          pageNum = totalPages - 4 + i;
                        } else {
                          pageNum = txPage - 2 + i;
                        }
                        return (
                          <Button
                            key={pageNum}
                            variant={txPage === pageNum ? "default" : "ghost"}
                            size="icon" className="h-8 w-8 text-xs"
                            disabled={isLoading}
                            onClick={() => selectedAccount && loadTransactions(selectedAccount.id, pageNum)}
                          >
                            {pageNum}
                          </Button>
                        );
                      })}
                      <Button
                        variant="ghost" size="icon" className="h-8 w-8"
                        disabled={txPage >= Math.ceil(txTotal / TX_PER_PAGE) || isLoading}
                        onClick={() => selectedAccount && loadTransactions(selectedAccount.id, txPage + 1)}
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Add Charge Dialog */}
      <Dialog open={showAddChargeDialog} onOpenChange={setShowAddChargeDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-destructive/10">
                <Plus className="h-4 w-4 text-destructive" />
              </div>
              เพิ่มยอดเงินเชื่อ
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">จำนวนเงิน (บาท)</Label>
              <Input type="number" value={newChargeAmount} onChange={(e) => setNewChargeAmount(e.target.value)} placeholder="0" className="h-10" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">รายละเอียด</Label>
              <Input value={newChargeDesc} onChange={(e) => setNewChargeDesc(e.target.value)} placeholder="ค่าสินค้า..." className="h-10" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddChargeDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleAddCharge} disabled={isLoading || !newChargeAmount}>เพิ่มยอด</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Payment Dialog */}
      <Dialog open={showAddPaymentDialog} onOpenChange={setShowAddPaymentDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                <Minus className="h-4 w-4 text-primary" />
              </div>
              บันทึกการชำระเงิน
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">จำนวนเงิน (บาท)</Label>
              <Input type="number" value={newPaymentAmount} onChange={(e) => setNewPaymentAmount(e.target.value)} placeholder="0" className="h-10" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">รายละเอียด</Label>
              <Input value={newPaymentDesc} onChange={(e) => setNewPaymentDesc(e.target.value)} placeholder="โอนผ่านธนาคาร..." className="h-10" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddPaymentDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleAddPayment} disabled={isLoading || !newPaymentAmount}>บันทึกชำระ</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-destructive/10">
                <Trash2 className="h-4 w-4 text-destructive" />
              </div>
              ยืนยันการลบ
            </AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.type === 'group'
                ? `ต้องการลบบัญชีทั้งหมดในกลุ่ม "${deleteTarget?.name}" (${deleteTarget?.accountIds?.length || 0} บัญชี) และธุรกรรมที่เกี่ยวข้องทั้งหมดหรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้`
                : `ต้องการลบบัญชี "${deleteTarget?.name}" และธุรกรรมที่เกี่ยวข้องทั้งหมดหรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>ยกเลิก</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteAccount}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={isLoading}
            >
              <Trash2 className="h-4 w-4 mr-1.5" />
              {isLoading ? 'กำลังลบ...' : 'ลบถาวร'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
