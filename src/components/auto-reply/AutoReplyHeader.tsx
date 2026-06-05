import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Zap, Plus, Gift, Copy, Info, Settings, Activity, Hash, MousePointerClick } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Bot, AutoReply } from "./types";

interface AutoReplyHeaderProps {
  bots: Bot[];
  selectedBotId: string;
  onBotChange: (botId: string) => void;
  onCreateRule: () => void;
  onOpenWelcome: () => void;
  autoReplies: AutoReply[];
}

export const AutoReplyHeader = ({
  bots,
  selectedBotId,
  onBotChange,
  onCreateRule,
  onOpenWelcome,
  autoReplies,
}: AutoReplyHeaderProps) => {
  const { toast } = useToast();

  const copyWebhookUrl = () => {
    const webhookUrl = `https://nifpsplsmgledlnsvzqz.supabase.co/functions/v1/line-webhook`;
    navigator.clipboard.writeText(webhookUrl);
    toast({ title: "คัดลอก Webhook URL แล้ว" });
  };

  const activeCount = autoReplies.filter(r => r.is_active).length;
  const keywordCount = autoReplies.filter(r => r.trigger_type === 'keyword').length;
  const postbackCount = autoReplies.filter(r => r.trigger_type === 'postback').length;

  const botOptions = bots.map(bot => ({
    value: bot.id,
    label: bot.name,
  }));

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 ring-2 ring-primary/20">
            <Zap className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Auto Reply</h1>
            <p className="text-sm text-muted-foreground">ตั้งค่าการตอบกลับอัตโนมัติ</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SearchableSelect
            options={botOptions}
            value={selectedBotId}
            onValueChange={onBotChange}
            placeholder="เลือกบอท"
            searchPlaceholder="ค้นหาบอท..."
            triggerClassName="w-full sm:w-[220px] border-primary/20 bg-background"
          />
          <Button variant="outline" onClick={onOpenWelcome} disabled={!selectedBotId} className="border-warning/30 text-warning hover:bg-warning/10">
            <Gift className="mr-2 h-4 w-4" />
            Welcome
          </Button>
          <Button onClick={onCreateRule} disabled={!selectedBotId} className="shadow-lg shadow-primary/20">
            <Plus className="mr-2 h-4 w-4" />
            สร้าง Rule
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
        <Card className="group relative overflow-hidden border-border/60 transition-all hover:shadow-md">
          <div className="absolute inset-0 bg-gradient-to-br from-success/5 to-transparent" />
          <CardContent className="relative p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success/10 ring-1 ring-success/20 transition-transform group-hover:scale-105">
                <Activity className="h-5 w-5 text-success" />
              </div>
              <div>
                <p className="text-2xl font-bold tracking-tight text-success">{activeCount}</p>
                <p className="text-xs text-muted-foreground">กำลังทำงาน</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="group relative overflow-hidden border-border/60 transition-all hover:shadow-md">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent" />
          <CardContent className="relative p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 ring-1 ring-primary/20 transition-transform group-hover:scale-105">
                <Settings className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold tracking-tight">{autoReplies.length}</p>
                <p className="text-xs text-muted-foreground">ทั้งหมด</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="group relative overflow-hidden border-border/60 transition-all hover:shadow-md">
          <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 to-transparent" />
          <CardContent className="relative p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-500/10 ring-1 ring-purple-500/20 transition-transform group-hover:scale-105">
                <Hash className="h-5 w-5 text-purple-500" />
              </div>
              <div>
                <p className="text-2xl font-bold tracking-tight text-purple-600">{keywordCount}</p>
                <p className="text-xs text-muted-foreground">Keyword</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="group relative overflow-hidden border-border/60 transition-all hover:shadow-md">
          <div className="absolute inset-0 bg-gradient-to-br from-warning/5 to-transparent" />
          <CardContent className="relative p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-warning/10 ring-1 ring-warning/20 transition-transform group-hover:scale-105">
                <MousePointerClick className="h-5 w-5 text-warning" />
              </div>
              <div>
                <p className="text-2xl font-bold tracking-tight text-warning">{postbackCount}</p>
                <p className="text-xs text-muted-foreground">Postback</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Webhook Info */}
      <Card className="border-dashed border-border/60 bg-muted/20">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted">
            <Info className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="flex-1 space-y-1">
            <p className="text-sm font-medium">Webhook URL สำหรับ LINE Messaging API</p>
            <code className="block truncate rounded-lg bg-background px-3 py-1.5 text-xs text-muted-foreground border border-border/50 font-mono">
              https://nifpsplsmgledlnsvzqz.supabase.co/functions/v1/line-webhook
            </code>
          </div>
          <Button variant="outline" size="sm" onClick={copyWebhookUrl} className="shrink-0">
            <Copy className="mr-2 h-4 w-4" />
            Copy
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};
