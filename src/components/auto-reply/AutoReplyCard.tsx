import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { MessageSquare, Image, Smile, Layout, Pencil, Trash2, Clock, Hash, MoreVertical } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AutoReply, triggerTypeLabels, matchTypeLabels } from "./types";

const responseTypeIcons = {
  text: MessageSquare,
  image: Image,
  sticker: Smile,
  flex: Layout,
};

const triggerTypeColors: Record<string, string> = {
  keyword: 'bg-purple-500/10 text-purple-600 border-purple-500/30',
  postback: 'bg-warning/10 text-warning border-warning/30',
  follow: 'bg-success/10 text-success border-success/30',
  unfollow: 'bg-destructive/10 text-destructive border-destructive/30',
};

interface AutoReplyCardProps {
  reply: AutoReply;
  onEdit: () => void;
  onDelete: () => void;
  onToggle: () => void;
}

export const AutoReplyCard = ({ reply, onEdit, onDelete, onToggle }: AutoReplyCardProps) => {
  const Icon = responseTypeIcons[reply.response_type];
  
  const getMessageCount = () => {
    const content = reply.response_content;
    if (content.messages && Array.isArray(content.messages)) {
      return content.messages.length;
    }
    return 1;
  };

  const msgCount = getMessageCount();

  return (
    <Card className={`group relative overflow-hidden transition-all duration-200 hover:shadow-md ${
      !reply.is_active 
        ? 'opacity-60 bg-muted/20 border-border/40' 
        : 'border-border/60 hover:border-primary/30'
    }`}>
      {/* Active Indicator */}
      <div className={`absolute left-0 top-0 h-full w-1 transition-colors ${reply.is_active ? 'bg-success' : 'bg-muted-foreground/30'}`} />
      
      <CardContent className="p-4 pl-5">
        <div className="flex items-start gap-4">
          {/* Icon */}
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-105 ${
            reply.is_active ? 'bg-primary/10 ring-1 ring-primary/20' : 'bg-muted ring-1 ring-border'
          }`}>
            <Icon className={`h-5 w-5 ${reply.is_active ? 'text-primary' : 'text-muted-foreground'}`} />
          </div>
          
          {/* Content */}
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-semibold text-foreground line-clamp-1">{reply.name}</h3>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <Badge variant="outline" className={`text-[11px] ${triggerTypeColors[reply.trigger_type]}`}>
                    {triggerTypeLabels[reply.trigger_type]}
                  </Badge>
                  {reply.trigger_type === 'keyword' && (
                    <Badge variant="outline" className="text-[11px] bg-primary/5 text-primary border-primary/20">
                      {matchTypeLabels[reply.match_type]}
                    </Badge>
                  )}
                  <Badge variant="secondary" className="gap-1 text-[11px]">
                    <Hash className="h-3 w-3" />
                    {msgCount} ข้อความ
                  </Badge>
                  {reply.priority > 0 && (
                    <Badge variant="outline" className="gap-1 text-[11px] bg-warning/10 text-warning border-warning/30">
                      <Clock className="h-3 w-3" />
                      P{reply.priority}
                    </Badge>
                  )}
                </div>
              </div>
            </div>
            
            {/* Keywords Preview */}
            {reply.trigger_type === 'keyword' && reply.trigger_keywords.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {reply.trigger_keywords.slice(0, 5).map((kw, i) => (
                  <span key={i} className="inline-flex items-center rounded-md bg-accent px-2 py-0.5 text-xs text-accent-foreground border border-border/50">
                    {kw}
                  </span>
                ))}
                {reply.trigger_keywords.length > 5 && (
                  <span className="text-xs text-muted-foreground">+{reply.trigger_keywords.length - 5} more</span>
                )}
              </div>
            )}
            
            {reply.trigger_type === 'postback' && reply.trigger_keywords.length > 0 && (
              <code className="block truncate rounded-lg bg-muted px-2.5 py-1 text-xs text-muted-foreground font-mono border border-border/50">
                {reply.trigger_keywords.join(', ')}
              </code>
            )}
          </div>
          
          {/* Actions */}
          <div className="flex shrink-0 items-center gap-2">
            <Switch
              checked={reply.is_active}
              onCheckedChange={onToggle}
              className="data-[state=checked]:bg-success"
            />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg hover:bg-accent">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                <DropdownMenuItem onClick={onEdit}>
                  <Pencil className="mr-2 h-4 w-4" />
                  แก้ไข
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={onDelete} className="text-destructive focus:text-destructive">
                  <Trash2 className="mr-2 h-4 w-4" />
                  ลบ
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
