import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Trash2, Plus, Bot, Shield, Key, Power, Edit2, Copy, CheckCircle2, XCircle, MoreVertical, Settings2, Upload, Loader2, Wifi, WifiOff, Globe } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface Bot {
  id: string;
  name: string;
  channel_token: string;
  channel_secret: string;
  status: 'ACTIVE' | 'INACTIVE';
  created_at: string;
  updated_at: string;
  avatar_url?: string;
  destination_id?: string;
}

interface BotManagementProps {}

export const BotManagement = ({}: BotManagementProps) => {
  const [bots, setBots] = useState<Bot[]>([]);
  const [newBot, setNewBot] = useState({
    name: '',
    token: '',
    secret: '',
    avatarUrl: ''
  });
  const [uploadingAvatar, setUploadingAvatar] = useState<'new' | 'edit' | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingBot, setEditingBot] = useState<Bot | null>(null);
  const [deletingBot, setDeletingBot] = useState<Bot | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    loadBots();
  }, []);

  const loadBots = async () => {
    try {
      const { data, error } = await supabase
        .from('bots')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setBots((data || []) as Bot[]);
    } catch (error) {
      console.error('Error loading bots:', error);
      toast({
        title: "ข้อผิดพลาด",
        description: "ไม่สามารถโหลดข้อมูลบอตได้",
        variant: "destructive"
      });
    }
  };

  const addBot = async () => {
    if (!newBot.name || !newBot.token || !newBot.secret) {
      toast({
        title: "ข้อผิดพลาด",
        description: "กรุณากรอกข้อมูลให้ครบถ้วน",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);
    
    try {
      const { data, error } = await supabase
        .from('bots')
        .insert([{
          name: newBot.name,
          channel_token: newBot.token,
          channel_secret: newBot.secret,
          status: 'ACTIVE',
          avatar_url: newBot.avatarUrl || null
        }])
        .select()
        .single();

      if (error) throw error;

      setBots([data as Bot, ...bots]);
      setNewBot({ name: '', token: '', secret: '', avatarUrl: '' });
      setShowAddForm(false);
      
      toast({
        title: "สำเร็จ!",
        description: "เพิ่มบอตเรียบร้อยแล้ว",
      });
    } catch (error) {
      console.error('Error adding bot:', error);
      toast({
        title: "ข้อผิดพลาด",
        description: "ไม่สามารถเพิ่มบอตได้",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const updateBot = async () => {
    if (!editingBot) return;

    setIsLoading(true);
    try {
      const { error } = await supabase
        .from('bots')
        .update({
          name: editingBot.name,
          channel_token: editingBot.channel_token,
          channel_secret: editingBot.channel_secret,
          avatar_url: editingBot.avatar_url || null
        })
        .eq('id', editingBot.id);

      if (error) throw error;

      setBots(bots.map(bot => 
        bot.id === editingBot.id ? editingBot : bot
      ));
      setEditingBot(null);
      
      toast({
        title: "สำเร็จ!",
        description: "อัปเดตบอตเรียบร้อยแล้ว",
      });
    } catch (error) {
      console.error('Error updating bot:', error);
      toast({
        title: "ข้อผิดพลาด",
        description: "ไม่สามารถอัปเดตบอตได้",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const toggleBotStatus = async (botId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    
    try {
      const { error } = await supabase
        .from('bots')
        .update({ status: newStatus })
        .eq('id', botId);

      if (error) throw error;

      setBots(bots.map(bot => 
        bot.id === botId ? { ...bot, status: newStatus as 'ACTIVE' | 'INACTIVE' } : bot
      ));
      
      toast({
        title: "สำเร็จ!",
        description: newStatus === 'ACTIVE' 
          ? "เปิดใช้งานบอตเรียบร้อยแล้ว" 
          : "ปิดใช้งานบอตเรียบร้อยแล้ว",
      });
    } catch (error) {
      console.error('Error toggling bot status:', error);
      toast({
        title: "ข้อผิดพลาด",
        description: "ไม่สามารถเปลี่ยนสถานะบอตได้",
        variant: "destructive"
      });
    }
  };

  const deleteBot = async () => {
    if (!deletingBot) return;

    try {
      const { error } = await supabase
        .from('bots')
        .delete()
        .eq('id', deletingBot.id);

      if (error) throw error;

      setBots(bots.filter(bot => bot.id !== deletingBot.id));
      setDeletingBot(null);
      
      toast({
        title: "สำเร็จ!",
        description: "ลบบอตเรียบร้อยแล้ว",
      });
    } catch (error) {
      console.error('Error deleting bot:', error);
      toast({
        title: "ข้อผิดพลาด",
        description: "ไม่สามารถลบบอตได้",
        variant: "destructive"
      });
    }
  };

  const uploadAvatar = async (file: File, mode: 'new' | 'edit') => {
    if (!file.type.startsWith('image/')) {
      toast({
        title: "ข้อผิดพลาด",
        description: "กรุณาเลือกไฟล์รูปภาพเท่านั้น",
        variant: "destructive"
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "ข้อผิดพลาด",
        description: "ไฟล์รูปใหญ่เกินไป (สูงสุด 5MB)",
        variant: "destructive"
      });
      return;
    }

    setUploadingAvatar(mode);
    
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `avatars/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('bot-avatars')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('bot-avatars')
        .getPublicUrl(filePath);

      if (mode === 'new') {
        setNewBot({ ...newBot, avatarUrl: publicUrl });
      } else if (mode === 'edit' && editingBot) {
        setEditingBot({ ...editingBot, avatar_url: publicUrl });
      }

      toast({
        title: "สำเร็จ!",
        description: "อัปโหลดรูปบอทเรียบร้อยแล้ว",
      });
    } catch (error) {
      console.error('Error uploading avatar:', error);
      toast({
        title: "ข้อผิดพลาด",
        description: "ไม่สามารถอัปโหลดรูปได้",
        variant: "destructive"
      });
    } finally {
      setUploadingAvatar(null);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
    toast({
      title: "คัดลอกแล้ว",
      description: "คัดลอก Webhook URL เรียบร้อย",
    });
  };

  const getWebhookUrl = (botId: string) => {
    return `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/line-webhook`;
  };

  const activeBots = bots.filter(b => b.status === 'ACTIVE').length;
  const inactiveBots = bots.filter(b => b.status === 'INACTIVE').length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 ring-2 ring-primary/20">
            <Bot className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Bot Management</h1>
            <p className="text-sm text-muted-foreground">จัดการบอท LINE ทั้งหมดของคุณ</p>
          </div>
        </div>
        <Button onClick={() => setShowAddForm(true)} className="gap-2 shadow-lg shadow-primary/20">
          <Plus className="h-4 w-4" />
          เพิ่มบอทใหม่
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="group relative overflow-hidden border-border/60 transition-all hover:shadow-md">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent" />
          <CardContent className="relative p-5">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 ring-1 ring-primary/20 transition-transform group-hover:scale-105">
                <Bot className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">บอททั้งหมด</p>
                <p className="text-3xl font-bold tracking-tight">{bots.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="group relative overflow-hidden border-border/60 transition-all hover:shadow-md">
          <div className="absolute inset-0 bg-gradient-to-br from-success/5 to-transparent" />
          <CardContent className="relative p-5">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-success/10 ring-1 ring-success/20 transition-transform group-hover:scale-105">
                <Wifi className="h-6 w-6 text-success" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">เปิดใช้งาน</p>
                <p className="text-3xl font-bold tracking-tight text-success">{activeBots}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="group relative overflow-hidden border-border/60 transition-all hover:shadow-md">
          <div className="absolute inset-0 bg-gradient-to-br from-muted-foreground/5 to-transparent" />
          <CardContent className="relative p-5">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted ring-1 ring-border transition-transform group-hover:scale-105">
                <WifiOff className="h-6 w-6 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">ปิดใช้งาน</p>
                <p className="text-3xl font-bold tracking-tight text-muted-foreground">{inactiveBots}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bot List */}
      {bots.length === 0 ? (
        <Card className="border-dashed border-border/60">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-2xl bg-primary/10">
              <Bot className="h-10 w-10 text-primary/50" />
            </div>
            <h3 className="text-lg font-semibold">ยังไม่มีบอท</h3>
            <p className="mt-2 max-w-sm text-sm text-muted-foreground">
              เพิ่มบอท LINE ตัวแรกของคุณเพื่อเริ่มต้นใช้งานระบบจัดการข้อความอัตโนมัติ
            </p>
            <Button className="mt-6 shadow-lg shadow-primary/20" onClick={() => setShowAddForm(true)}>
              <Plus className="mr-2 h-4 w-4" />
              เพิ่มบอทใหม่
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {bots.map((bot) => (
            <Card 
              key={bot.id} 
              className={`group relative overflow-hidden transition-all duration-200 hover:shadow-md ${
                bot.status === 'ACTIVE' 
                  ? 'border-border/60 hover:border-primary/30' 
                  : 'border-border/40 bg-muted/20 opacity-75 hover:opacity-100'
              }`}
            >
              {/* Status indicator bar */}
              <div className={`absolute left-0 top-0 h-full w-1 ${bot.status === 'ACTIVE' ? 'bg-success' : 'bg-muted-foreground/30'}`} />
              
              <CardContent className="p-4 pl-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  {/* Bot Info */}
                  <div className="flex items-center gap-4">
                    <Avatar className={`h-14 w-14 rounded-xl ring-2 shadow-sm ${bot.status === 'ACTIVE' ? 'ring-primary/20' : 'ring-border'}`}>
                      <AvatarImage src={bot.avatar_url || undefined} alt={bot.name} />
                      <AvatarFallback className="rounded-xl bg-primary/10 text-primary">
                        <Bot className="h-6 w-6" />
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="truncate text-base font-semibold">{bot.name}</h3>
                        <Badge 
                          variant={bot.status === 'ACTIVE' ? 'default' : 'secondary'}
                          className={`text-[11px] ${bot.status === 'ACTIVE' 
                            ? 'bg-success/15 text-success border border-success/30' 
                            : 'bg-muted text-muted-foreground border border-border'}`}
                        >
                          <span className={`mr-1 inline-block h-1.5 w-1.5 rounded-full ${bot.status === 'ACTIVE' ? 'bg-success animate-pulse' : 'bg-muted-foreground'}`} />
                          {bot.status === 'ACTIVE' ? 'Online' : 'Offline'}
                        </Badge>
                      </div>
                      <p className="mt-1 truncate text-sm text-muted-foreground font-mono">
                        {bot.channel_token.substring(0, 30)}...
                      </p>
                      {bot.destination_id && (
                        <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                          <Globe className="h-3 w-3" />
                          {bot.destination_id}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 sm:flex-shrink-0">
                    <Button
                      variant={bot.status === 'ACTIVE' ? 'outline' : 'default'}
                      size="sm"
                      onClick={() => toggleBotStatus(bot.id, bot.status)}
                      className={`transition-all ${bot.status === 'ACTIVE'
                        ? 'border-warning/40 text-warning hover:bg-warning/10'
                        : 'bg-success hover:bg-success/90 text-success-foreground'}`}
                    >
                      <Power className="mr-1.5 h-4 w-4" />
                      <span className="hidden sm:inline">
                        {bot.status === 'ACTIVE' ? 'ปิด' : 'เปิด'}
                      </span>
                    </Button>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-9 w-9 rounded-lg hover:bg-accent">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem onClick={() => setEditingBot(bot)}>
                          <Edit2 className="mr-2 h-4 w-4" />
                          แก้ไข
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => copyToClipboard(getWebhookUrl(bot.id), bot.id)}>
                          <Copy className="mr-2 h-4 w-4" />
                          {copiedId === bot.id ? 'คัดลอกแล้ว!' : 'คัดลอก Webhook'}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem 
                          onClick={() => setDeletingBot(bot)}
                          className="text-destructive focus:text-destructive"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          ลบบอท
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add Bot Dialog */}
      <Dialog open={showAddForm} onOpenChange={setShowAddForm}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 ring-2 ring-primary/20">
                <Bot className="h-5 w-5 text-primary" />
              </div>
              <div>
                <DialogTitle>เพิ่มบอทใหม่</DialogTitle>
                <DialogDescription>กรอกข้อมูล LINE Bot Channel ของคุณ</DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-4">
            {/* Avatar Upload Section */}
            <div className="flex items-center gap-4 rounded-xl border border-dashed border-border p-4 bg-muted/30">
              <Avatar className="h-16 w-16 rounded-xl ring-2 ring-primary/20 shadow-sm">
                <AvatarImage src={newBot.avatarUrl || undefined} alt="Bot avatar" />
                <AvatarFallback className="rounded-xl bg-primary/10">
                  <Bot className="h-6 w-6 text-primary" />
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 space-y-2">
                <Label className="text-sm font-medium">รูปบอท</Label>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => document.getElementById('new-avatar-upload')?.click()}
                    disabled={uploadingAvatar === 'new'}
                    className="gap-2"
                  >
                    {uploadingAvatar === 'new' ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                    อัปโหลด
                  </Button>
                  <Input
                    id="new-avatar-upload"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) uploadAvatar(file, 'new');
                    }}
                  />
                  <Input
                    placeholder="หรือวาง URL..."
                    value={newBot.avatarUrl}
                    onChange={(e) => setNewBot({ ...newBot, avatarUrl: e.target.value })}
                    className="flex-1"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="botName">ชื่อบอท <span className="text-destructive">*</span></Label>
              <Input
                id="botName"
                placeholder="ชื่อบอท..."
                value={newBot.name}
                onChange={(e) => setNewBot({ ...newBot, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="botToken" className="flex items-center gap-1.5">
                <Key className="h-3.5 w-3.5 text-muted-foreground" />
                Channel Access Token <span className="text-destructive">*</span>
              </Label>
              <Input
                id="botToken"
                type="password"
                placeholder="กรอก Access Token..."
                value={newBot.token}
                onChange={(e) => setNewBot({ ...newBot, token: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="botSecret" className="flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5 text-muted-foreground" />
                Channel Secret <span className="text-destructive">*</span>
              </Label>
              <Input
                id="botSecret"
                type="password"
                placeholder="กรอก Channel Secret..."
                value={newBot.secret}
                onChange={(e) => setNewBot({ ...newBot, secret: e.target.value })}
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setShowAddForm(false)}>
              ยกเลิก
            </Button>
            <Button onClick={addBot} disabled={isLoading} className="shadow-lg shadow-primary/20">
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  กำลังเพิ่ม...
                </>
              ) : (
                'เพิ่มบอท'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Bot Dialog */}
      <Dialog open={!!editingBot} onOpenChange={() => setEditingBot(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 ring-2 ring-primary/20">
                <Settings2 className="h-5 w-5 text-primary" />
              </div>
              <div>
                <DialogTitle>แก้ไขบอท</DialogTitle>
                <DialogDescription>อัปเดตข้อมูลบอท {editingBot?.name}</DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {editingBot && (
            <div className="space-y-4">
              {/* Avatar Upload Section */}
              <div className="flex items-center gap-4 rounded-xl border border-dashed border-border p-4 bg-muted/30">
                <Avatar className="h-16 w-16 rounded-xl ring-2 ring-primary/20 shadow-sm">
                  <AvatarImage src={editingBot.avatar_url || undefined} alt={editingBot.name} />
                  <AvatarFallback className="rounded-xl bg-primary/10">
                    <Bot className="h-6 w-6 text-primary" />
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 space-y-2">
                  <Label className="text-sm font-medium">รูปบอท</Label>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => document.getElementById('edit-avatar-upload')?.click()}
                      disabled={uploadingAvatar === 'edit'}
                      className="gap-2"
                    >
                      {uploadingAvatar === 'edit' ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Upload className="h-4 w-4" />
                      )}
                      อัปโหลด
                    </Button>
                    <Input
                      id="edit-avatar-upload"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) uploadAvatar(file, 'edit');
                      }}
                    />
                    <Input
                      placeholder="หรือวาง URL..."
                      value={editingBot.avatar_url || ''}
                      onChange={(e) => setEditingBot({ ...editingBot, avatar_url: e.target.value })}
                      className="flex-1"
                    />
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <Label>ชื่อบอท</Label>
                <Input
                  value={editingBot.name}
                  onChange={(e) => setEditingBot({ ...editingBot, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5">
                  <Key className="h-3.5 w-3.5 text-muted-foreground" />
                  Channel Access Token
                </Label>
                <Input
                  type="password"
                  value={editingBot.channel_token}
                  onChange={(e) => setEditingBot({ ...editingBot, channel_token: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5">
                  <Shield className="h-3.5 w-3.5 text-muted-foreground" />
                  Channel Secret
                </Label>
                <Input
                  type="password"
                  value={editingBot.channel_secret}
                  onChange={(e) => setEditingBot({ ...editingBot, channel_secret: e.target.value })}
                />
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setEditingBot(null)}>
              ยกเลิก
            </Button>
            <Button onClick={updateBot} disabled={isLoading} className="shadow-lg shadow-primary/20">
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  กำลังบันทึก...
                </>
              ) : (
                'บันทึก'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deletingBot} onOpenChange={() => setDeletingBot(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Trash2 className="h-5 w-5 text-destructive" />
              ยืนยันการลบบอท
            </AlertDialogTitle>
            <AlertDialogDescription>
              คุณต้องการลบบอท "<span className="font-semibold text-foreground">{deletingBot?.name}</span>" หรือไม่? 
              การดำเนินการนี้ไม่สามารถยกเลิกได้ ข้อมูล Auto-Reply และประวัติการสนทนาที่เกี่ยวข้องจะถูกลบไปด้วย
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>ยกเลิก</AlertDialogCancel>
            <AlertDialogAction onClick={deleteBot} className="bg-destructive hover:bg-destructive/90">
              ลบบอท
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
