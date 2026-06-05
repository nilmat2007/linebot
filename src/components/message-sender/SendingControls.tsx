import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Label } from "@/components/ui/label";
import { 
  Send, 
  Bot, 
  Zap,
  Radio,
  Users,
  Loader2,
  MessageSquare,
  Hash
} from "lucide-react";
import type { Bot as BotType } from "@/contexts/AppDataContext";

interface SendingControlsProps {
  bots: BotType[];
  selectedBot: string;
  onSelectBot: (botId: string) => void;
  sendingMethod: 'auto' | 'push' | 'multicast';
  onSendingMethodChange: (method: 'auto' | 'push' | 'multicast') => void;
  selectedRecipientsCount: number;
  messagesCount: number;
  isLoading: boolean;
  onSend: () => void;
}

export const SendingControls = ({
  bots,
  selectedBot,
  onSelectBot,
  sendingMethod,
  onSendingMethodChange,
  selectedRecipientsCount,
  messagesCount,
  isLoading,
  onSend
}: SendingControlsProps) => {
  const canSend = selectedBot && selectedRecipientsCount > 0 && messagesCount > 0 && !isLoading;

  const botOptions = bots.map(bot => ({
    value: bot.id,
    label: bot.name,
  }));

  const methodOptions = [
    { value: "auto", label: "⚡ อัตโนมัติ (แนะนำ)" },
    { value: "push", label: "📤 Push Message" },
    { value: "multicast", label: "👥 Multicast" },
  ];

  return (
    <Card className="glass shadow-md border-border/50 overflow-hidden">
      <CardContent className="p-0">
        <div className="flex flex-col lg:flex-row">
          {/* Bot Selection */}
          <div className="flex-1 p-4 border-b lg:border-b-0 lg:border-r border-border/50">
            <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5 mb-2">
              <Bot className="w-3.5 h-3.5" />
              เลือกบอท
            </Label>
            <SearchableSelect
              options={botOptions}
              value={selectedBot}
              onValueChange={onSelectBot}
              placeholder="เลือกบอทที่จะใช้ส่ง..."
              searchPlaceholder="ค้นหาบอท..."
              triggerClassName="h-11 bg-background/60"
            />
          </div>

          {/* Sending Method */}
          <div className="flex-1 p-4 border-b lg:border-b-0 lg:border-r border-border/50">
            <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1.5 mb-2">
              <Radio className="w-3.5 h-3.5" />
              วิธีการส่ง
            </Label>
            <SearchableSelect
              options={methodOptions}
              value={sendingMethod}
              onValueChange={(v) => onSendingMethodChange(v as any)}
              placeholder="เลือกวิธีการส่ง"
              searchPlaceholder="ค้นหา..."
              triggerClassName="h-11 bg-background/60"
            />
          </div>

          {/* Stats */}
          <div className="flex items-center gap-3 p-4 border-b lg:border-b-0 lg:border-r border-border/50">
            <div className="flex flex-col items-center px-4 py-2.5 bg-primary/5 rounded-xl border border-primary/10 min-w-[72px]">
              <Users className="w-4 h-4 text-primary mb-1" />
              <span className="text-2xl font-bold text-primary leading-none">{selectedRecipientsCount}</span>
              <span className="text-[10px] text-muted-foreground mt-1">ผู้รับ</span>
            </div>
            <div className="flex flex-col items-center px-4 py-2.5 bg-primary/5 rounded-xl border border-primary/10 min-w-[72px]">
              <MessageSquare className="w-4 h-4 text-primary mb-1" />
              <span className="text-2xl font-bold text-primary leading-none">{messagesCount}</span>
              <span className="text-[10px] text-muted-foreground mt-1">ข้อความ</span>
            </div>
          </div>

          {/* Send Button */}
          <div className="p-4 flex items-center">
            <Button 
              onClick={onSend}
              disabled={!canSend}
              size="lg"
              className="h-full min-h-[60px] px-8 bg-gradient-primary shadow-lg hover:shadow-xl transition-all w-full lg:w-auto"
            >
              {isLoading ? (
                <div className="flex flex-col items-center gap-1">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span className="text-xs">กำลังส่ง...</span>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-1">
                  <Send className="w-5 h-5" />
                  <span className="text-xs font-semibold">ส่งข้อความ</span>
                </div>
              )}
            </Button>
          </div>
        </div>

        {/* Validation Messages */}
        {(!selectedBot || (selectedBot && selectedRecipientsCount === 0) || (selectedBot && selectedRecipientsCount > 0 && messagesCount === 0)) && (
          <div className="px-4 pb-3 pt-0">
            {!selectedBot && (
              <p className="text-xs text-warning flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-warning inline-block" />
                กรุณาเลือกบอท
              </p>
            )}
            {selectedBot && selectedRecipientsCount === 0 && (
              <p className="text-xs text-warning flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-warning inline-block" />
                กรุณาเลือกผู้รับอย่างน้อย 1 คน
              </p>
            )}
            {selectedBot && selectedRecipientsCount > 0 && messagesCount === 0 && (
              <p className="text-xs text-warning flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-warning inline-block" />
                กรุณาเพิ่มข้อความอย่างน้อย 1 ข้อความ
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
