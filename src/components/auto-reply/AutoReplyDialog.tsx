import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, Zap, Info, Loader2 } from "lucide-react";
import { MessageItem, Template, SavedQuickReply, Bot, AutoReply, triggerTypeDescriptions } from "./types";
import { MessageEditor } from "./MessageEditor";
import { LineChatPreview } from "../LineChatPreview";

interface AutoReplyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingReply: AutoReply | null;
  formData: {
    name: string;
    trigger_type: 'keyword' | 'postback' | 'follow' | 'unfollow';
    trigger_keywords: string;
    match_type: 'exact' | 'contains' | 'starts_with';
    priority: number;
  };
  setFormData: (updater: (prev: any) => any) => void;
  messages: MessageItem[];
  expandedMessages: string[];
  onToggleExpanded: (id: string) => void;
  onAddMessage: () => void;
  onRemoveMessage: (id: string) => void;
  onUpdateMessage: (id: string, updates: Partial<MessageItem>) => void;
  onUpdateMessageContent: (id: string, content: any) => void;
  onMoveMessage: (index: number, direction: 'up' | 'down') => void;
  onSave: () => void;
  isLoading: boolean;
  templates: Template[];
  savedQuickReplies: SavedQuickReply[];
  bots: Bot[];
  selectedBotId: string;
}

export const AutoReplyDialog = ({
  open,
  onOpenChange,
  editingReply,
  formData,
  setFormData,
  messages,
  expandedMessages,
  onToggleExpanded,
  onAddMessage,
  onRemoveMessage,
  onUpdateMessage,
  onUpdateMessageContent,
  onMoveMessage,
  onSave,
  isLoading,
  templates,
  savedQuickReplies,
  bots,
  selectedBotId,
}: AutoReplyDialogProps) => {
  const selectedBot = bots.find(b => b.id === selectedBotId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[95vh] max-w-7xl overflow-hidden p-0">
        <DialogHeader className="border-b border-border/60 px-6 py-4 bg-muted/30">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 ring-2 ring-primary/20">
              <Zap className="h-5 w-5 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-lg">
                {editingReply ? 'แก้ไข Auto Reply' : 'สร้าง Auto Reply ใหม่'}
              </DialogTitle>
              <DialogDescription>
                ตั้งค่า Trigger และข้อความตอบกลับอัตโนมัติ
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-0 max-h-[calc(95vh-140px)]">
          {/* Left: Form (3 cols) */}
          <div className="lg:col-span-3 border-r border-border/60">
            <ScrollArea className="h-[calc(95vh-200px)]">
              <div className="space-y-5 p-6">
                {/* Basic Info Section */}
                <Card className="border-border/60">
                  <CardContent className="p-4 space-y-4">
                    <div className="flex items-center gap-2 text-sm font-medium text-primary">
                      <Info className="h-4 w-4" />
                      ข้อมูลพื้นฐาน
                    </div>
                    
                    <div className="space-y-2">
                      <Label>ชื่อ Rule</Label>
                      <Input
                        value={formData.name}
                        onChange={e => setFormData((f: any) => ({ ...f, name: e.target.value }))}
                        placeholder="เช่น ตอบคำถามราคา, ทักทายลูกค้าใหม่"
                        className="text-base"
                      />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label>ประเภท Trigger</Label>
                        <Select
                          value={formData.trigger_type}
                          onValueChange={v => setFormData((f: any) => ({ ...f, trigger_type: v }))}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="keyword">
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="bg-purple-500/10 text-purple-600 border-purple-500/30 text-[10px]">K</Badge>
                                Keyword (ข้อความ)
                              </div>
                            </SelectItem>
                            <SelectItem value="postback">
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="bg-warning/10 text-warning border-warning/30 text-[10px]">P</Badge>
                                Postback (กดปุ่ม)
                              </div>
                            </SelectItem>
                            <SelectItem value="follow">
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="bg-success/10 text-success border-success/30 text-[10px]">F</Badge>
                                Follow (เพิ่มเพื่อน)
                              </div>
                            </SelectItem>
                            <SelectItem value="unfollow">
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/30 text-[10px]">U</Badge>
                                Unfollow (บล็อก)
                              </div>
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        <p className="text-xs text-muted-foreground">
                          {triggerTypeDescriptions[formData.trigger_type]}
                        </p>
                      </div>
                      <div className="space-y-2">
                        <Label>Priority (ยิ่งสูงยิ่งสำคัญ)</Label>
                        <Input
                          type="number"
                          value={formData.priority}
                          onChange={e => setFormData((f: any) => ({ ...f, priority: parseInt(e.target.value) || 0 }))}
                        />
                      </div>
                    </div>
                    
                    {formData.trigger_type === 'keyword' && (
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                          <Label>Keywords (คั่นด้วย ,)</Label>
                          <Input
                            value={formData.trigger_keywords}
                            onChange={e => setFormData((f: any) => ({ ...f, trigger_keywords: e.target.value }))}
                            placeholder="ราคา, price, สั่งซื้อ"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>รูปแบบการจับคู่</Label>
                          <Select
                            value={formData.match_type}
                            onValueChange={v => setFormData((f: any) => ({ ...f, match_type: v }))}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="exact">ตรงทั้งหมด</SelectItem>
                              <SelectItem value="contains">มีคำนี้อยู่</SelectItem>
                              <SelectItem value="starts_with">ขึ้นต้นด้วย</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    )}

                    {formData.trigger_type === 'postback' && (
                      <div className="space-y-2">
                        <Label>Postback Data (คั่นด้วย ,)</Label>
                        <Input
                          value={formData.trigger_keywords}
                          onChange={e => setFormData((f: any) => ({ ...f, trigger_keywords: e.target.value }))}
                          placeholder="action=buy, action=info"
                        />
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Messages Section */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Label className="text-base font-semibold">ข้อความตอบกลับ</Label>
                      <Badge variant="secondary" className="text-xs">{messages.length} ข้อความ</Badge>
                    </div>
                    <Button variant="outline" size="sm" onClick={onAddMessage} disabled={messages.length >= 5}>
                      <Plus className="mr-1 h-4 w-4" />
                      เพิ่มข้อความ
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    LINE รองรับสูงสุด 5 ข้อความต่อ Reply (ส่งเกินได้แต่จะใช้ Push API)
                  </p>

                  <div className="space-y-3">
                    {messages.map((msg, index) => (
                      <MessageEditor
                        key={msg.id}
                        message={msg}
                        index={index}
                        total={messages.length}
                        isExpanded={expandedMessages.includes(msg.id)}
                        onToggle={() => onToggleExpanded(msg.id)}
                        onUpdate={(updates) => onUpdateMessage(msg.id, updates)}
                        onUpdateContent={(content) => onUpdateMessageContent(msg.id, content)}
                        onRemove={() => onRemoveMessage(msg.id)}
                        onMoveUp={() => onMoveMessage(index, 'up')}
                        onMoveDown={() => onMoveMessage(index, 'down')}
                        templates={templates}
                        savedQuickReplies={savedQuickReplies}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </ScrollArea>

            {/* Actions */}
            <div className="flex justify-end gap-2 border-t border-border/60 px-6 py-4 bg-muted/20">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                ยกเลิก
              </Button>
              <Button onClick={onSave} disabled={isLoading} className="min-w-[100px] shadow-lg shadow-primary/20">
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    กำลังบันทึก...
                  </>
                ) : (
                  'บันทึก'
                )}
              </Button>
            </div>
          </div>

          {/* Right: Live Preview (2 cols) */}
          <div className="lg:col-span-2 bg-muted/10 hidden lg:block">
            <div className="sticky top-0 h-[calc(95vh-140px)] overflow-auto p-4">
              <LineChatPreview
                messages={messages.map(msg => {
                  const msgData: any = { type: msg.type };
                  switch (msg.type) {
                    case 'text':
                      msgData.text = msg.content.text;
                      break;
                    case 'image':
                      msgData.originalContentUrl = msg.content.originalContentUrl;
                      msgData.previewImageUrl = msg.content.previewImageUrl;
                      break;
                    case 'sticker':
                      msgData.packageId = msg.content.packageId;
                      msgData.stickerId = msg.content.stickerId;
                      break;
                    case 'flex':
                      msgData.altText = msg.content.altText;
                      msgData.contents = msg.content.contents;
                      break;
                    case 'imagemap':
                      Object.assign(msgData, msg.content || {});
                      msgData.type = 'imagemap';
                      break;
                  }
                  if (msg.quickReply && msg.quickReply.length > 0) {
                    msgData.quickReply = {
                      items: msg.quickReply.map(qr => ({
                        type: 'action',
                        imageUrl: qr.imageUrl,
                        action: qr.action,
                      })),
                    };
                  }
                  return msgData;
                })}
                botName={selectedBot?.name || 'LINE Bot'}
                title="ตัวอย่างการแสดงผลใน LINE"
              />
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
