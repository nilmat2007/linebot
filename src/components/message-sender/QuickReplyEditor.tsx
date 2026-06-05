import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Trash2, 
  Plus, 
  Save, 
  Download,
  Reply,
  Link,
  Zap,
  Image as ImageIcon
} from "lucide-react";
import type { QuickReply } from "./types";
import type { Template } from "@/contexts/AppDataContext";

interface QuickReplyEditorProps {
  quickReplies: QuickReply[];
  templates: Template[];
  savedQuickReplySets: Array<{ id: string; name: string; quick_replies: QuickReply[] }>;
  onAdd: () => void;
  onUpdate: (qrId: string, updates: Partial<QuickReply>) => void;
  onDelete: (qrId: string) => void;
  onLoadSet: (setId: string) => void;
  onSaveSet: () => void;
}

export const QuickReplyEditor = ({
  quickReplies,
  templates,
  savedQuickReplySets,
  onAdd,
  onUpdate,
  onDelete,
  onLoadSet,
  onSaveSet
}: QuickReplyEditorProps) => {
  const typeConfig = {
    message: { icon: Reply, label: 'Message', color: 'text-blue-500' },
    uri: { icon: Link, label: 'URL', color: 'text-green-500' },
    postback: { icon: Zap, label: 'Postback', color: 'text-orange-500' }
  };

  return (
    <div className="space-y-3 pt-3 border-t">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Label className="text-sm font-medium">Quick Reply</Label>
          <Badge variant="outline" className="text-xs">{quickReplies.length}/13</Badge>
        </div>
        <div className="flex gap-2">
          {savedQuickReplySets.length > 0 && (
            <Select onValueChange={onLoadSet}>
              <SelectTrigger className="h-8 w-[130px] text-xs">
                <Download className="w-3 h-3 mr-1" />
                <SelectValue placeholder="โหลดชุด" />
              </SelectTrigger>
              <SelectContent>
                {savedQuickReplySets.map(set => (
                  <SelectItem key={set.id} value={set.id}>
                    {set.name} ({set.quick_replies.length})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          {quickReplies.length > 0 && (
            <Button variant="outline" size="sm" onClick={onSaveSet} className="h-8 text-xs">
              <Save className="w-3 h-3 mr-1" />
              บันทึก
            </Button>
          )}
          <Button 
            variant="outline" 
            size="sm" 
            onClick={onAdd}
            disabled={quickReplies.length >= 13}
            className="h-8 text-xs"
          >
            <Plus className="w-3 h-3 mr-1" />
            เพิ่มปุ่ม
          </Button>
        </div>
      </div>

      {/* Quick Reply Items */}
      {quickReplies.length > 0 && (
        <div className="grid gap-3">
          {quickReplies.map((qr, index) => {
            const TypeIcon = typeConfig[qr.type]?.icon || Reply;
            return (
              <Card key={qr.id} className="p-4 bg-muted/20">
                <div className="space-y-3">
                  {/* Row 1: Type, Label, Value */}
                  <div className="grid grid-cols-12 gap-3">
                    {/* Type */}
                    <div className="col-span-3 space-y-1">
                      <Label className="text-xs text-muted-foreground">ประเภท</Label>
                      <Select 
                        value={qr.type} 
                        onValueChange={(value) => onUpdate(qr.id, { type: value as any })}
                      >
                        <SelectTrigger className="h-9">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="message">
                            <div className="flex items-center gap-2">
                              <Reply className="w-3.5 h-3.5 text-blue-500" />
                              <span>Message</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="postback">
                            <div className="flex items-center gap-2">
                              <Zap className="w-3.5 h-3.5 text-orange-500" />
                              <span>Postback</span>
                            </div>
                          </SelectItem>
                          <SelectItem value="uri">
                            <div className="flex items-center gap-2">
                              <Link className="w-3.5 h-3.5 text-green-500" />
                              <span>URL</span>
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Label */}
                    <div className="col-span-4 space-y-1">
                      <Label className="text-xs text-muted-foreground">
                        ชื่อปุ่ม <span className="opacity-50">({qr.label.length}/20)</span>
                      </Label>
                      <Input
                        placeholder="ชื่อที่แสดงบนปุ่ม"
                        value={qr.label}
                        onChange={(e) => onUpdate(qr.id, { label: e.target.value })}
                        maxLength={20}
                        className="h-9"
                      />
                    </div>

                    {/* Value - Dynamic based on type */}
                    <div className="col-span-4 space-y-1">
                      <Label className="text-xs text-muted-foreground">
                        {qr.type === 'uri' ? 'URL ปลายทาง' : 
                         qr.type === 'postback' ? 'Display Text (ข้อความแสดง)' : 
                         'ข้อความตอบกลับ'}
                      </Label>
                      <Input
                        placeholder={
                          qr.type === 'uri' ? 'https://example.com' : 
                          qr.type === 'postback' ? 'ข้อความที่แสดงในแชท' :
                          'ข้อความที่จะส่งกลับ'
                        }
                        value={qr.value}
                        onChange={(e) => onUpdate(qr.id, { value: e.target.value })}
                        className="h-9"
                      />
                    </div>

                    {/* Delete Button */}
                    <div className="col-span-1 flex items-end justify-center">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onDelete(qr.id)}
                        className="h-9 w-9 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Row 2: Postback Data (only for postback type) */}
                  {qr.type === 'postback' && (
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">
                        Postback Data (ข้อมูลที่ส่งไป webhook)
                      </Label>
                      <Input
                        placeholder="action=buy&itemId=123 หรือ JSON data"
                        value={qr.data || ''}
                        onChange={(e) => onUpdate(qr.id, { data: e.target.value })}
                        className="h-9 font-mono text-sm"
                      />
                      <p className="text-xs text-muted-foreground">
                        💡 ข้อมูลนี้จะถูกส่งไปยัง webhook เมื่อผู้ใช้กดปุ่ม
                      </p>
                    </div>
                  )}

                  {/* Row 3: Image URL */}
                  <div className="flex gap-3 items-start">
                    <div className="flex-1 space-y-1">
                      <Label className="text-xs text-muted-foreground">
                        <ImageIcon className="w-3 h-3 inline mr-1" />
                        รูปไอคอน (ไม่บังคับ)
                      </Label>
                      <div className="flex gap-2">
                        <Select
                          value={qr.imageUrl || 'none'}
                          onValueChange={(value) => onUpdate(qr.id, { imageUrl: value === 'none' ? '' : value })}
                        >
                          <SelectTrigger className="h-9 w-[160px]">
                            <SelectValue placeholder="เลือกจาก Template" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">-- ไม่ใช้รูป --</SelectItem>
                            {templates
                              .filter(t => t.type === 'image')
                              .map(template => (
                                <SelectItem key={template.id} value={template.content}>
                                  {template.name}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                        <Input
                          placeholder="หรือใส่ URL รูปโดยตรง"
                          value={qr.imageUrl || ''}
                          onChange={(e) => onUpdate(qr.id, { imageUrl: e.target.value })}
                          className="h-9 flex-1"
                        />
                      </div>
                    </div>
                    
                    {/* Image Preview */}
                    {qr.imageUrl && (
                      <div className="w-16 h-16 rounded-lg border-2 border-dashed border-border overflow-hidden flex-shrink-0">
                        <img 
                          src={qr.imageUrl} 
                          alt="Icon"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Empty State */}
      {quickReplies.length === 0 && (
        <div className="text-center py-6 border border-dashed rounded-lg bg-muted/10">
          <Reply className="w-8 h-8 mx-auto mb-2 text-muted-foreground/30" />
          <p className="text-sm text-muted-foreground">ยังไม่มี Quick Reply</p>
          <p className="text-xs text-muted-foreground/70 mt-1">คลิก "เพิ่มปุ่ม" เพื่อเพิ่มปุ่มตอบกลับด่วน</p>
        </div>
      )}
    </div>
  );
};
