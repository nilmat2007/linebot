import { Button } from "@/components/ui/button";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MessageSquare, RefreshCw, Loader2, Lightbulb, Brain, MessageCircle, AlertTriangle } from "lucide-react";

interface Bot {
  id: string;
  name: string;
  avatar_url: string | null;
}

interface ChatLogsHeaderProps {
  bots: Bot[];
  selectedBotId: string;
  onBotChange: (botId: string) => void;
  onRefresh: () => void;
  onShowSuggestions: () => void;
  isLoading: boolean;
  totalCount: number;
  noReplyCount: number;
}

export const ChatLogsHeader = ({
  bots,
  selectedBotId,
  onBotChange,
  onRefresh,
  onShowSuggestions,
  isLoading,
  totalCount,
  noReplyCount,
}: ChatLogsHeaderProps) => {
  const botOptions = [
    { value: "all", label: "ทุกบอท" },
    ...bots.map(bot => ({
      value: bot.id,
      label: bot.name,
    })),
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Title Section */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-primary shadow-glow">
            <Brain className="h-6 w-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground">ฝึกฝนบอท</h1>
            <p className="text-sm text-muted-foreground">สร้าง Auto-Reply จากข้อความที่ได้รับ</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <SearchableSelect
            options={botOptions}
            value={selectedBotId}
            onValueChange={onBotChange}
            placeholder="เลือกบอท"
            searchPlaceholder="ค้นหาบอท..."
            triggerClassName="w-[180px] h-10"
          />

          <Button variant="outline" size="icon" onClick={onRefresh} disabled={isLoading} className="h-10 w-10">
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-border/60 bg-card p-4 space-y-1 shadow-sm relative overflow-hidden">
          <div className="absolute top-3 right-3">
            <MessageCircle className="h-5 w-5 text-primary/15" />
          </div>
          <p className="text-2xs font-semibold text-muted-foreground uppercase tracking-wider">ข้อความทั้งหมด</p>
          <p className="text-3xl font-bold text-foreground">{totalCount.toLocaleString()}</p>
        </div>
        <div className="rounded-xl border border-warning/20 bg-warning/5 p-4 space-y-1 shadow-sm relative overflow-hidden">
          <div className="absolute top-3 right-3">
            <AlertTriangle className="h-5 w-5 text-warning/20" />
          </div>
          <p className="text-2xs font-semibold text-warning uppercase tracking-wider">รอตอบกลับ</p>
          <p className="text-3xl font-bold text-warning">{noReplyCount.toLocaleString()}</p>
        </div>
        <div className="col-span-2 sm:col-span-1">
          <Button 
            variant="outline" 
            className="w-full h-full min-h-[76px] border-dashed border-2 hover:border-primary hover:bg-primary/5 transition-all duration-200"
            onClick={onShowSuggestions}
          >
            <div className="flex flex-col items-center gap-1.5">
              <Lightbulb className="h-5 w-5 text-warning" />
              <span className="text-xs font-semibold">แนะนำ Keywords</span>
            </div>
          </Button>
        </div>
      </div>
    </div>
  );
};
