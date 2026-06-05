import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Users, User, Plus, CheckCircle2, AlertCircle } from "lucide-react";
import { format } from "date-fns";

interface Bot {
  id: string;
  name: string;
  avatar_url: string | null;
}

interface Recipient {
  line_id: string;
  name: string;
  picture_url: string | null;
  type?: string;
}

interface ChatLog {
  id: string;
  bot_id: string;
  user_id: string | null;
  group_id: string | null;
  room_id: string | null;
  message_type: string;
  message_text: string | null;
  message_id: string | null;
  reply_content: any;
  event_type: string;
  created_at: string;
}

interface ChatLogCardProps {
  log: ChatLog;
  bots: Bot[];
  recipients: Recipient[];
  onCreateRule: (log: ChatLog) => void;
}

export const ChatLogCard = ({ log, bots, recipients, onCreateRule }: ChatLogCardProps) => {
  const getBotName = (botId: string) => bots.find((b) => b.id === botId)?.name || "Unknown";
  const getBotAvatar = (botId: string) => bots.find((b) => b.id === botId)?.avatar_url || null;
  const getRecipient = (userId: string | null) => userId ? recipients.find((r) => r.line_id === userId) : null;
  const getGroupName = (groupId: string | null) => {
    if (!groupId) return null;
    const group = recipients.find((r) => r.line_id === groupId && r.type === 'group');
    return group?.name || null;
  };

  const getReplyPreview = (replyContent: any) => {
    if (!replyContent) return null;
    if (replyContent.messages && Array.isArray(replyContent.messages)) {
      const firstMsg = replyContent.messages[0];
      if (firstMsg?.type === "text") return firstMsg.text;
      return `[${firstMsg?.type || "message"}]`;
    }
    if (replyContent.type === "text") return replyContent.text;
    return `[${replyContent.type || "message"}]`;
  };

  const recipient = getRecipient(log.user_id);
  const groupName = getGroupName(log.group_id);
  const hasReply = !!log.reply_content;
  const isMessage = log.event_type === "message" && log.message_text;

  return (
    <Card className={`group transition-all duration-200 hover:shadow-md border-border/60 ${!hasReply && isMessage ? 'border-l-4 border-l-warning' : ''}`}>
      <CardContent className="p-4">
        <div className="flex gap-3">
          {/* Avatar */}
          <Avatar className="h-11 w-11 shrink-0 ring-2 ring-border shadow-sm">
            {recipient?.picture_url && <AvatarImage src={recipient.picture_url} alt={recipient.name} />}
            <AvatarFallback className="bg-gradient-to-br from-primary/20 to-primary/5 text-primary font-semibold">
              {log.group_id ? <Users className="h-5 w-5" /> : recipient?.name?.[0]?.toUpperCase() || <User className="h-5 w-5" />}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1 min-w-0 space-y-2">
            {/* Header */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {groupName && (
                  <Badge variant="secondary" className="text-2xs gap-1 h-5 px-1.5">
                    <Users className="h-3 w-3" />
                    {groupName}
                  </Badge>
                )}
                {recipient?.name && <span className="font-semibold text-sm text-foreground">{recipient.name}</span>}
                <Badge variant="outline" className="text-2xs font-normal h-5 px-1.5 gap-1">
                  <Avatar className="h-3 w-3">
                    <AvatarImage src={getBotAvatar(log.bot_id) || undefined} />
                    <AvatarFallback className="text-[6px]">B</AvatarFallback>
                  </Avatar>
                  {getBotName(log.bot_id)}
                </Badge>
                {hasReply ? (
                  <Badge className="bg-primary/10 text-primary border-primary/20 gap-1 h-5 px-1.5 text-2xs">
                    <CheckCircle2 className="h-3 w-3" />
                    ตอบกลับแล้ว
                  </Badge>
                ) : isMessage && (
                  <Badge variant="outline" className="bg-warning/10 text-warning border-warning/20 gap-1 h-5 px-1.5 text-2xs">
                    <AlertCircle className="h-3 w-3" />
                    รอตอบกลับ
                  </Badge>
                )}
              </div>
              <span className="text-2xs text-muted-foreground whitespace-nowrap font-medium">
                {format(new Date(log.created_at), "dd/MM/yy HH:mm")}
              </span>
            </div>

            {/* Message Content */}
            {log.message_text && (
              <div className="relative">
                <div className="rounded-xl bg-muted/50 px-4 py-3 text-sm leading-relaxed text-foreground">
                  {log.message_text}
                </div>
                {!hasReply && isMessage && (
                  <Button
                    size="sm"
                    className="absolute -right-1 -top-1 opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-lg h-8 text-xs"
                    onClick={() => onCreateRule(log)}
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" />
                    สร้าง Rule
                  </Button>
                )}
              </div>
            )}

            {/* Bot Reply */}
            {hasReply && (
              <div className="rounded-xl bg-primary/5 border border-primary/10 px-4 py-3">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                  <span className="text-2xs font-semibold text-primary">Bot Reply</span>
                </div>
                <p className="text-sm text-muted-foreground">{getReplyPreview(log.reply_content)}</p>
              </div>
            )}

            {/* Meta Info */}
            <div className="flex flex-wrap gap-2 text-2xs text-muted-foreground">
              {log.user_id && (
                <span className="flex items-center gap-1 font-mono bg-muted/40 px-2 py-0.5 rounded-md" title={log.user_id}>
                  <User className="h-3 w-3" />
                  {log.user_id.substring(0, 10)}...
                </span>
              )}
              {log.group_id && (
                <span className="flex items-center gap-1 font-mono bg-muted/40 px-2 py-0.5 rounded-md" title={log.group_id}>
                  <Users className="h-3 w-3" />
                  {log.group_id.substring(0, 10)}...
                </span>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
