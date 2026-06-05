import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { Shield, Users, Package, Database, Loader2 } from "lucide-react";

export const AdminPanel = () => {
  const { user, isAdmin } = useAuth();
  const { toast } = useToast();
  const [profiles, setProfiles] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [subs, setSubs] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const [p, pl, sb, rl] = await Promise.all([
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      supabase.from("plans").select("*").order("sort_order"),
      supabase.from("user_subscriptions").select("*, plan:plans(*)"),
      supabase.from("user_roles").select("*"),
    ]);
    setProfiles(p.data || []);
    setPlans(pl.data || []);
    setSubs(sb.data || []);
    setRoles(rl.data || []);
  };

  useEffect(() => { if (isAdmin) load(); }, [isAdmin]);

  const claimAll = async () => {
    if (!user) return;
    if (!confirm("โอนข้อมูลที่ไม่มีเจ้าของทั้งหมดมาเป็นของคุณ?")) return;
    setBusy(true);
    const { error } = await supabase.rpc("claim_orphan_data", { _target_user: user.id });
    setBusy(false);
    if (error) toast({ title: "ผิดพลาด", description: error.message, variant: "destructive" });
    else toast({ title: "โอนข้อมูลสำเร็จ", description: "รีเฟรชหน้าเพื่อเห็นข้อมูล" });
  };

  const setRole = async (userId: string, role: "admin" | "user") => {
    if (role === "admin") {
      await supabase.from("user_roles").upsert({ user_id: userId, role: "admin" }, { onConflict: "user_id,role" });
    } else {
      await supabase.from("user_roles").delete().eq("user_id", userId).eq("role", "admin");
    }
    await load();
    toast({ title: "อัปเดต role แล้ว" });
  };

  const setUserPlan = async (userId: string, planId: string) => {
    const existing = subs.find((s) => s.user_id === userId);
    if (existing) {
      await supabase.from("user_subscriptions").update({ plan_id: planId, push_used_this_month: 0, cycle_started_at: new Date().toISOString() }).eq("id", existing.id);
    } else {
      await supabase.from("user_subscriptions").insert({ user_id: userId, plan_id: planId });
    }
    await load();
    toast({ title: "อัปเดตแพ็กเกจแล้ว" });
  };

  const savePlan = async (id: string, updates: any) => {
    await supabase.from("plans").update(updates).eq("id", id);
    await load();
    toast({ title: "บันทึกแพ็กเกจแล้ว" });
  };

  if (!isAdmin) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-muted-foreground">
          <Shield className="mx-auto h-10 w-10 mb-3 opacity-50" />
          ต้องเป็นแอดมินเท่านั้น
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><Shield className="h-6 w-6 text-primary" /> Admin Panel</h1>
          <p className="text-sm text-muted-foreground">จัดการผู้ใช้ แพ็กเกจ และข้อมูลระบบ</p>
        </div>
        <Button onClick={claimAll} disabled={busy} variant="outline">
          {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Database className="h-4 w-4 mr-2" />}
          โอนข้อมูลกำพร้ามาเป็นของฉัน
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Users className="h-5 w-5" /> ผู้ใช้ ({profiles.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>อีเมล</TableHead>
                <TableHead>ชื่อ</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>แพ็กเกจ</TableHead>
                <TableHead>Push ใช้/เดือน</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {profiles.map((p) => {
                const isAdminUser = roles.some((r) => r.user_id === p.id && r.role === "admin");
                const sub = subs.find((s) => s.user_id === p.id);
                return (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">{p.email}</TableCell>
                    <TableCell>{p.display_name}</TableCell>
                    <TableCell>
                      <Select value={isAdminUser ? "admin" : "user"} onValueChange={(v) => setRole(p.id, v as any)}>
                        <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="user">User</SelectItem>
                          <SelectItem value="admin">Admin</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Select value={sub?.plan_id || ""} onValueChange={(v) => setUserPlan(p.id, v)}>
                        <SelectTrigger className="w-32"><SelectValue placeholder="-" /></SelectTrigger>
                        <SelectContent>
                          {plans.map((pl) => <SelectItem key={pl.id} value={pl.id}>{pl.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{sub?.push_used_this_month || 0} / {sub?.plan?.max_push_per_month || 0}</Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Package className="h-5 w-5" /> แพ็กเกจ</CardTitle>
          <CardDescription>กำหนดโควตาของแต่ละแพ็กเกจ (ราคาเก็บไว้สำหรับอนาคตเชื่อม payment)</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {plans.map((pl) => (
            <PlanRow key={pl.id} plan={pl} onSave={savePlan} />
          ))}
        </CardContent>
      </Card>
    </div>
  );
};

const PlanRow = ({ plan, onSave }: { plan: any; onSave: (id: string, u: any) => Promise<void> }) => {
  const [maxBots, setMaxBots] = useState(plan.max_bots);
  const [maxPush, setMaxPush] = useState(plan.max_push_per_month);
  const [maxRecip, setMaxRecip] = useState(plan.max_recipients);
  const [price, setPrice] = useState(plan.price_monthly);
  return (
    <div className="grid grid-cols-1 md:grid-cols-6 gap-3 items-end p-4 rounded-lg border">
      <div>
        <Label className="text-xs">ชื่อ</Label>
        <div className="font-semibold mt-1">{plan.name} <Badge variant="outline" className="ml-1">{plan.code}</Badge></div>
      </div>
      <div><Label className="text-xs">บอทสูงสุด</Label><Input type="number" value={maxBots} onChange={(e) => setMaxBots(+e.target.value)} /></div>
      <div><Label className="text-xs">Push/เดือน</Label><Input type="number" value={maxPush} onChange={(e) => setMaxPush(+e.target.value)} /></div>
      <div><Label className="text-xs">ผู้รับสูงสุด</Label><Input type="number" value={maxRecip} onChange={(e) => setMaxRecip(+e.target.value)} /></div>
      <div><Label className="text-xs">ราคา/เดือน (฿)</Label><Input type="number" value={price} onChange={(e) => setPrice(+e.target.value)} /></div>
      <Button size="sm" onClick={() => onSave(plan.id, { max_bots: maxBots, max_push_per_month: maxPush, max_recipients: maxRecip, price_monthly: price })}>
        บันทึก
      </Button>
    </div>
  );
};
