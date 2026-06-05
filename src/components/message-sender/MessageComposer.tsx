import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { 
  MessageSquare, 
  Trash2, 
  Plus, 
  GripVertical,
  FileText,
  Image,
  Map,
  Package
} from "lucide-react";
import type { Message, QuickReply } from "./types";
import type { Template } from "@/contexts/AppDataContext";
import { QuickReplyEditor } from "./QuickReplyEditor";

interface MessageComposerProps {
  messages: Message[];
  templates: Template[];
  savedQuickReplySets: Array<{ id: string; name: string; quick_replies: QuickReply[] }>;
  onAddMessage: () => void;
  onUpdateMessage: (messageId: string, updates: Partial<Message>) => void;
  onDeleteMessage: (messageId: string) => void;
  onAddQuickReply: (messageId: string) => void;
  onUpdateQuickReply: (messageId: string, quickReplyId: string, updates: Partial<QuickReply>) => void;
  onDeleteQuickReply: (messageId: string, quickReplyId: string) => void;
  onLoadQuickReplySet: (messageId: string, setId: string) => void;
  onSaveQuickReplySet: (messageId: string) => void;
  onLoadTemplate: (messageId: string, templateId: string) => void;
}

export const MessageComposer = ({
  messages,
  templates,
  savedQuickReplySets,
  onAddMessage,
  onUpdateMessage,
  onDeleteMessage,
  onAddQuickReply,
  onUpdateQuickReply,
  onDeleteQuickReply,
  onLoadQuickReplySet,
  onSaveQuickReplySet,
  onLoadTemplate
}: MessageComposerProps) => {
  return (
    <Card className="shadow-sm border overflow-hidden">
      <CardHeader className="pb-3 bg-gradient-to-r from-primary/5 to-transparent">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <MessageSquare className="w-4 h-4 text-primary" />
            </div>
            ข้อความ
            <Badge variant="secondary" className="ml-1 text-xs">{messages.length}/5</Badge>
          </CardTitle>
          <Button 
            onClick={onAddMessage} 
            variant="outline" 
            size="sm"
            disabled={messages.length >= 5}
            className="gap-1.5 hover:border-primary/30"
          >
            <Plus className="w-3.5 h-3.5" />
            เพิ่มข้อความ
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 pt-4">
        {messages.length === 0 ? (
          <div className="text-center py-14 border-2 border-dashed rounded-xl bg-muted/20">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-3">
              <MessageSquare className="w-7 h-7 text-primary/50" />
            </div>
            <p className="text-muted-foreground mb-3 text-sm">ยังไม่มีข้อความ</p>
            <Button onClick={onAddMessage} variant="outline" size="sm" className="gap-1.5">
              <Plus className="w-4 h-4" />
              เพิ่มข้อความแรก
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((message, index) => (
              <MessageCard
                key={message.id}
                message={message}
                index={index}
                templates={templates}
                savedQuickReplySets={savedQuickReplySets}
                onUpdate={(updates) => onUpdateMessage(message.id, updates)}
                onDelete={() => onDeleteMessage(message.id)}
                onAddQuickReply={() => onAddQuickReply(message.id)}
                onUpdateQuickReply={(qrId, updates) => onUpdateQuickReply(message.id, qrId, updates)}
                onDeleteQuickReply={(qrId) => onDeleteQuickReply(message.id, qrId)}
                onLoadQuickReplySet={(setId) => onLoadQuickReplySet(message.id, setId)}
                onSaveQuickReplySet={() => onSaveQuickReplySet(message.id)}
                onLoadTemplate={(templateId) => onLoadTemplate(message.id, templateId)}
              />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

interface MessageCardProps {
  message: Message;
  index: number;
  templates: Template[];
  savedQuickReplySets: Array<{ id: string; name: string; quick_replies: QuickReply[] }>;
  onUpdate: (updates: Partial<Message>) => void;
  onDelete: () => void;
  onAddQuickReply: () => void;
  onUpdateQuickReply: (qrId: string, updates: Partial<QuickReply>) => void;
  onDeleteQuickReply: (qrId: string) => void;
  onLoadQuickReplySet: (setId: string) => void;
  onSaveQuickReplySet: () => void;
  onLoadTemplate: (templateId: string) => void;
}

const messageTypeConfig = {
  text: { label: 'ข้อความ', icon: FileText, color: 'text-primary' },
  flex: { label: 'Flex Message', icon: Package, color: 'text-primary' },
  image: { label: 'รูปภาพ', icon: Image, color: 'text-primary' },
  imagemap: { label: 'Image Map', icon: Map, color: 'text-primary' }
};

const MessageCard = ({
  message,
  index,
  templates,
  savedQuickReplySets,
  onUpdate,
  onDelete,
  onAddQuickReply,
  onUpdateQuickReply,
  onDeleteQuickReply,
  onLoadQuickReplySet,
  onSaveQuickReplySet,
  onLoadTemplate
}: MessageCardProps) => {
  const config = messageTypeConfig[message.type];
  const TypeIcon = config.icon;

  const messageTypeOptions = [
    { value: "text", label: "💬 ข้อความ (Text)" },
    { value: "flex", label: "📦 Flex Message" },
    { value: "image", label: "🖼️ รูปภาพ (Image)" },
    { value: "imagemap", label: "🗺️ Image Map" },
  ];

  const filteredTemplates = templates.filter(t => t.type === message.type);
  const templateOptions = filteredTemplates.map(t => ({
    value: t.id,
    label: t.name,
  }));

  return (
    <div className="border rounded-xl overflow-hidden bg-card shadow-sm hover:shadow-md transition-shadow">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2.5 bg-muted/30 border-b">
        <div className="flex items-center gap-2.5">
          <GripVertical className="w-4 h-4 text-muted-foreground/40 cursor-grab" />
          <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
            <TypeIcon className="w-3.5 h-3.5 text-primary" />
          </div>
          <span className="text-sm font-medium">ข้อความ {index + 1}</span>
          <Badge variant="outline" className="text-[10px] px-1.5">{config.label}</Badge>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onDelete}
          className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </Button>
      </div>

      {/* Content */}
      <div className="p-4 space-y-3">
        {/* Type and Template Selection */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">ประเภทข้อความ</Label>
            <SearchableSelect
              options={messageTypeOptions}
              value={message.type}
              onValueChange={(value) => onUpdate({ type: value as any })}
              placeholder="เลือกประเภท"
              searchPlaceholder="ค้นหาประเภท..."
              triggerClassName="h-10"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">โหลดจาก Template</Label>
            <SearchableSelect
              options={templateOptions}
              value=""
              onValueChange={onLoadTemplate}
              placeholder="เลือก Template..."
              searchPlaceholder="ค้นหา Template..."
              emptyMessage="ไม่มี Template ประเภทนี้"
              triggerClassName="h-10"
            />
          </div>
        </div>

        {/* Alt Text for Flex */}
        {message.type === 'flex' && (
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">Alt Text (ข้อความแทนที่)</Label>
            <Input
              placeholder="ข้อความที่จะแสดงใน notification"
              value={message.altText || ''}
              onChange={(e) => onUpdate({ altText: e.target.value })}
              className="h-10"
            />
          </div>
        )}

        {/* Message Content */}
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground">
            {message.type === 'text' ? 'เนื้อหาข้อความ' :
             message.type === 'flex' ? 'JSON Flex Message' :
             message.type === 'image' ? 'URL รูปภาพ' : 'JSON Image Map'}
          </Label>
          <Textarea
            placeholder={
              message.type === 'text' ? 'พิมพ์ข้อความที่ต้องการส่ง...' :
              message.type === 'flex' ? '{"type": "bubble", ...}' :
              message.type === 'image' ? 'https://example.com/image.jpg' :
              '{"type": "imagemap", ...}'
            }
            value={message.content}
            onChange={(e) => onUpdate({ content: e.target.value })}
            rows={message.type === 'text' ? 3 : 6}
            className={message.type !== 'text' ? 'font-mono text-sm bg-muted/30' : ''}
          />
        </div>

        {/* Quick Replies Section */}
        <QuickReplyEditor
          quickReplies={message.quickReplies}
          templates={templates}
          savedQuickReplySets={savedQuickReplySets}
          onAdd={onAddQuickReply}
          onUpdate={onUpdateQuickReply}
          onDelete={onDeleteQuickReply}
          onLoadSet={onLoadQuickReplySet}
          onSaveSet={onSaveQuickReplySet}
        />
      </div>
    </div>
  );
};
