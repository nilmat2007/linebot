import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { User, Package, LogOut, Loader2 } from "lucide-react";

export const AccountSettings = () => {
  const { user, isAdmin, subscription, signOut, refreshAuth } = useAuth();
  const { toast } = useToast();
  const [displayName, setDisplayName] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const saveProfile = async () => {
    if (!user) return;
    setBusy(true);
    const { error } = await supabase.from("profiles").update({ display_name: displayName }).eq("id", user.id);
    setBusy(false);
    if (error) toast({ title: "ผิดพลาด", description: error.message, variant: "destructive" });
    else toast({ title: "บันทึกแล้ว" });
  };

  const changePassword = async () => {
    if (newPassword.length < 6) { toast({ title: "รหัสผ่านสั้นเกินไป", variant: "destructive" }); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setBusy(false);
    if (error) toast({ title: "ผิดพลาด", description: error.message, variant: "destructive" });
    else { setNewPassword(""); toast({ title: "เปลี่ยนรหัสผ่านสำเร็จ" }); }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><User className="h-5 w-5" /> บัญชีของฉัน</CardTitle>
          <CardDescription>{user?.email} {isAdmin && <Badge className="ml-2">Admin</Badge>}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>ชื่อที่แสดง</Label>
            <Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="ชื่อใหม่..." />
            <Button onClick={saveProfile} className="mt-2" size="sm" disabled={busy}>บันทึก</Button>
          </div>
          <div>
            <Label>เปลี่ยนรหัสผ่าน</Label>
            <Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="รหัสผ่านใหม่ (≥6 ตัว)" />
            <Button onClick={changePassword} className="mt-2" size="sm" disabled={busy}>เปลี่ยนรหัสผ่าน</Button>
          </div>
        </CardContent>
      </Card>

      {subscription && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Package className="h-5 w-5" /> แพ็กเกจของฉัน</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="text-2xl font-bold">{subscription.plan?.name}</div>
                <div className="text-sm text-muted-foreground">฿{subscription.plan?.price_monthly}/เดือน</div>
              </div>
              <Badge>{subscription.status}</Badge>
            </div>
            <div className="grid grid-cols-3 gap-3 text-sm">
              <div className="p-3 rounded-lg bg-muted/50">
                <div className="text-xs text-muted-foreground">บอทสูงสุด</div>
                <div className="font-bold">{subscription.plan?.max_bots}</div>
              </div>
              <div className="p-3 rounded-lg bg-muted/50">
                <div className="text-xs text-muted-foreground">Push/เดือน</div>
                <div className="font-bold">{subscription.push_used_this_month} / {subscription.plan?.max_push_per_month}</div>
              </div>
              <div className="p-3 rounded-lg bg-muted/50">
                <div className="text-xs text-muted-foreground">ผู้รับสูงสุด</div>
                <div className="font-bold">{subscription.plan?.max_recipients}</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="pt-6">
          <Button variant="destructive" onClick={signOut}><LogOut className="h-4 w-4 mr-2" /> ออกจากระบบ</Button>
        </CardContent>
      </Card>
    </div>
  );
};
