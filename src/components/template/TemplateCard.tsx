import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { FileText, Code, Image, Map, Edit, Trash2, Copy, Eye, EyeOff, MoreVertical } from "lucide-react";
import { useState } from "react";
import { FlexMessagePreview } from "@/components/FlexMessagePreview";
import { templateTypeConfig } from "./types";
import type { Template } from "@/contexts/AppDataContext";

interface TemplateCardProps {
  template: Template;
  onEdit: (template: Template) => void;
  onDelete: (id: string) => void;
  onDuplicate: (template: Template) => void;
}

const TypeIcon: React.FC<{ type: string; className?: string }> = ({ type, className = "w-4 h-4" }) => {
  switch (type) {
    case 'text': return <FileText className={className} />;
    case 'flex': return <Code className={className} />;
    case 'image': return <Image className={className} />;
    case 'imagemap': return <Map className={className} />;
    default: return <FileText className={className} />;
  }
};

export const TemplateCard: React.FC<TemplateCardProps> = ({
  template,
  onEdit,
  onDelete,
  onDuplicate,
}) => {
  const [showPreview, setShowPreview] = useState(false);
  const config = templateTypeConfig[template.type] || templateTypeConfig.text;

  const renderContentPreview = () => {
    if (template.type === 'text') {
      return (
        <p className="text-sm text-muted-foreground line-clamp-2 whitespace-pre-wrap leading-relaxed">
          {template.content}
        </p>
      );
    }

    if (template.type === 'image') {
      return (
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-lg overflow-hidden bg-muted flex-shrink-0 ring-1 ring-border/50">
            <img
              src={template.content}
              alt={template.name}
              className="w-full h-full object-cover"
              onError={(e) => { (e.target as HTMLImageElement).src = '/placeholder.svg'; }}
            />
          </div>
          <p className="text-xs text-muted-foreground truncate flex-1 font-mono">
            {template.content}
          </p>
        </div>
      );
    }

    return (
      <div className="bg-muted/40 rounded-lg p-2.5 font-mono text-xs text-muted-foreground overflow-hidden max-h-16 border border-border/40">
        <pre className="truncate whitespace-pre-wrap line-clamp-2">
          {template.content.length > 120
            ? `${template.content.substring(0, 120)}...`
            : template.content}
        </pre>
      </div>
    );
  };

  return (
    <Card className="group border border-border/60 hover:shadow-md hover:border-primary/20 transition-all duration-200 overflow-hidden rounded-xl">
      <CardContent className="p-0">
        <div className="p-4 flex items-start gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${config.color} shadow-sm`}>
            <TypeIcon type={template.type} className="w-5 h-5" />
          </div>

          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-base truncate">{template.name}</h3>
              <Badge variant={config.badgeVariant} className="text-[10px] px-1.5 py-0 flex-shrink-0">
                {config.label}
              </Badge>
            </div>
            {template.altText && (
              <p className="text-xs text-muted-foreground">
                Alt: {template.altText}
              </p>
            )}
            {renderContentPreview()}
          </div>

          {/* Actions Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                <MoreVertical className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              {template.type === 'flex' && (
                <>
                  <DropdownMenuItem onClick={() => setShowPreview(!showPreview)}>
                    {showPreview ? <EyeOff className="w-4 h-4 mr-2" /> : <Eye className="w-4 h-4 mr-2" />}
                    {showPreview ? 'ซ่อนตัวอย่าง' : 'ดูตัวอย่าง'}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                </>
              )}
              <DropdownMenuItem onClick={() => onDuplicate(template)}>
                <Copy className="w-4 h-4 mr-2" />
                คัดลอก
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onEdit(template)}>
                <Edit className="w-4 h-4 mr-2" />
                แก้ไข
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onDelete(template.id)} className="text-destructive focus:text-destructive">
                <Trash2 className="w-4 h-4 mr-2" />
                ลบ
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Flex Preview */}
        {showPreview && template.type === 'flex' && template.content && (() => {
          try {
            const parsed = JSON.parse(template.content);
            return (
              <div className="border-t bg-muted/20 p-4">
                <FlexMessagePreview
                  flexData={{ type: "flex", contents: parsed }}
                  title="ตัวอย่าง Flex Message"
                  size="md"
                  showCard={false}
                />
              </div>
            );
          } catch {
            return (
              <div className="border-t p-3 bg-destructive/5">
                <p className="text-sm text-destructive">JSON ไม่ถูกต้อง - ไม่สามารถแสดงตัวอย่างได้</p>
              </div>
            );
          }
        })()}
      </CardContent>
    </Card>
  );
};
