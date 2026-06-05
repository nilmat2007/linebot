import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FileText, Code, Image, Map, Save, Eye, EyeOff } from "lucide-react";
import { FlexMessagePreview } from "@/components/FlexMessagePreview";
import { SearchableSelect, type SearchableSelectOption } from "@/components/ui/searchable-select";
import { type TemplateFormData, type TemplateType, defaultFormData, getPlaceholder } from "./types";
import type { Template } from "@/contexts/AppDataContext";

const typeOptions: SearchableSelectOption[] = [
  { value: 'text', label: 'Text', icon: <FileText className="w-4 h-4 text-blue-500" /> },
  { value: 'flex', label: 'Flex Message', icon: <Code className="w-4 h-4 text-purple-500" /> },
  { value: 'image', label: 'Image', icon: <Image className="w-4 h-4 text-emerald-500" /> },
  { value: 'imagemap', label: 'ImageMap', icon: <Map className="w-4 h-4 text-amber-500" /> },
];

interface TemplateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingTemplate: Template | null;
  onSave: (data: TemplateFormData) => Promise<void>;
  isLoading: boolean;
}

export const TemplateDialog: React.FC<TemplateDialogProps> = ({
  open,
  onOpenChange,
  editingTemplate,
  onSave,
  isLoading,
}) => {
  const [form, setForm] = useState<TemplateFormData>(defaultFormData);
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    if (editingTemplate) {
      setForm({
        name: editingTemplate.name,
        type: editingTemplate.type,
        content: editingTemplate.content,
        altText: editingTemplate.altText || '',
      });
    } else {
      setForm(defaultFormData);
    }
    setShowPreview(false);
  }, [editingTemplate, open]);

  const handleSave = async () => {
    await onSave(form);
  };

  const canPreviewFlex = form.type === 'flex' && form.content.trim();

  let parsedFlex: any = null;
  if (canPreviewFlex) {
    try {
      parsedFlex = JSON.parse(form.content);
    } catch {}
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <FileText className="w-4 h-4 text-primary" />
            </div>
            {editingTemplate ? 'แก้ไข Template' : 'สร้าง Template ใหม่'}
          </DialogTitle>
          <DialogDescription>
            {editingTemplate
              ? `กำลังแก้ไข: ${editingTemplate.name}`
              : 'สร้าง Template สำหรับข้อความที่ใช้บ่อย'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Name & Type Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="dlg-name">ชื่อ Template *</Label>
              <Input
                id="dlg-name"
                placeholder="เช่น ข้อความต้อนรับ, โปรโมชั่น..."
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="h-11"
              />
            </div>
            <div className="space-y-2">
              <Label>ประเภท *</Label>
              <SearchableSelect
                options={typeOptions}
                value={form.type}
                onValueChange={(v) => setForm({ ...form, type: v as TemplateType, content: form.type === v ? form.content : '', altText: '' })}
                placeholder="เลือกประเภท"
                searchPlaceholder="ค้นหาประเภท..."
                triggerClassName="h-11"
              />
            </div>
          </div>

          {/* Alt Text for Flex */}
          {form.type === 'flex' && (
            <div className="space-y-2">
              <Label htmlFor="dlg-alt">Alt Text (แสดงในการแจ้งเตือน)</Label>
              <Input
                id="dlg-alt"
                placeholder="เช่น โปรโมชั่นพิเศษ..."
                value={form.altText}
                onChange={(e) => setForm({ ...form, altText: e.target.value })}
              />
            </div>
          )}

          {/* Content */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="dlg-content">เนื้อหา *</Label>
              {canPreviewFlex && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowPreview(!showPreview)}
                  className="gap-1.5 text-xs h-7"
                >
                  {showPreview ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  {showPreview ? 'ซ่อนตัวอย่าง' : 'ดูตัวอย่าง'}
                </Button>
              )}
            </div>
            <Textarea
              id="dlg-content"
              placeholder={getPlaceholder(form.type)}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              rows={form.type === 'text' ? 6 : 12}
              className="font-mono text-sm"
            />
          </div>

          {/* Image Preview */}
          {form.type === 'image' && form.content && (
            <div className="rounded-xl overflow-hidden border bg-muted/30 p-4 flex justify-center">
              <img
                src={form.content}
                alt="Preview"
                className="max-h-48 rounded-lg object-contain"
                onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder.svg'; }}
              />
            </div>
          )}

          {/* Flex Preview */}
          {showPreview && parsedFlex && (
            <div className="rounded-xl border bg-muted/20 p-4">
              <FlexMessagePreview
                flexData={{ type: "flex", contents: parsedFlex }}
                title="ตัวอย่าง"
                size="md"
                showCard={false}
              />
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
            ยกเลิก
          </Button>
          <Button onClick={handleSave} disabled={isLoading || !form.name || !form.content} className="gap-2">
            <Save className="w-4 h-4" />
            {isLoading ? 'กำลังบันทึก...' : editingTemplate ? 'บันทึกการแก้ไข' : 'สร้าง Template'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
