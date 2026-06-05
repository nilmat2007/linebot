 import { Card } from "@/components/ui/card";
 import { Button } from "@/components/ui/button";
 import { Input } from "@/components/ui/input";
 import { Label } from "@/components/ui/label";
 import { Textarea } from "@/components/ui/textarea";
 import { Badge } from "@/components/ui/badge";
 import { SearchableSelect } from "@/components/ui/searchable-select";
 import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
 import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { MessageSquare, Image, Smile, Layout, GripVertical, ChevronDown, ChevronUp, Trash2, FileText, Eye, Map } from "lucide-react";
import { MessageItem, Template, SavedQuickReply } from "./types";
import { QuickReplyEditor } from "./QuickReplyEditor";
import { FlexMessagePreview } from "../FlexMessagePreview";

const responseTypeIcons = {
  text: MessageSquare,
  image: Image,
  sticker: Smile,
  flex: Layout,
  imagemap: Map,
};
 
 interface MessageEditorProps {
   message: MessageItem;
   index: number;
   total: number;
   isExpanded: boolean;
   onToggle: () => void;
   onUpdate: (updates: Partial<MessageItem>) => void;
   onUpdateContent: (content: any) => void;
   onRemove: () => void;
   onMoveUp: () => void;
   onMoveDown: () => void;
   templates: Template[];
   savedQuickReplies: SavedQuickReply[];
 }
 
 export const MessageEditor = ({
   message,
   index,
   total,
   isExpanded,
   onToggle,
   onUpdate,
   onUpdateContent,
   onRemove,
   onMoveUp,
   onMoveDown,
   templates,
   savedQuickReplies,
 }: MessageEditorProps) => {
   const Icon = responseTypeIcons[message.type];
 
   const handleSelectTemplate = (templateId: string) => {
     const template = templates.find(t => t.id === templateId);
     if (!template) return;
 
     if (template.type === 'flex') {
       onUpdate({
         type: 'flex',
         content: {
           altText: template.alt_text || 'Flex Message',
           contents: template.content,
         },
       });
    } else if (template.type === 'image') {
      onUpdate({
        type: 'image',
        content: {
          originalContentUrl: template.content,
          previewImageUrl: template.content,
        },
      });
    } else if (template.type === 'imagemap') {
      try {
        const parsed = JSON.parse(template.content);
        onUpdate({ type: 'imagemap', content: parsed });
      } catch {
        onUpdate({ type: 'imagemap', content: {} });
      }
    } else {
      onUpdate({
        type: 'text',
        content: { text: template.content },
      });
    }
  };
 
   const getPreviewText = () => {
     switch (message.type) {
       case 'text':
         return message.content.text?.slice(0, 30) || 'ข้อความว่าง';
       case 'image':
         return message.content.originalContentUrl ? 'รูปภาพ' : 'ยังไม่มีรูป';
       case 'sticker':
         return message.content.stickerId ? `Sticker ${message.content.stickerId}` : 'ยังไม่เลือก Sticker';
      case 'flex':
        return message.content.altText || 'Flex Message';
      case 'imagemap':
        return message.content?.altText || (message.content?.baseUrl ? 'ImageMap' : 'ยังไม่เลือก ImageMap');
      default:
        return '';
    }
  };

  const templateOptions = templates.map(t => ({
    value: t.id,
    label: t.name,
    description: t.type,
  }));
  const imagemapTemplates = templates.filter(t => t.type === 'imagemap');
 
   return (
     <Card className={`overflow-hidden transition-all ${isExpanded ? 'ring-2 ring-primary/30' : ''}`}>
       <Collapsible open={isExpanded} onOpenChange={onToggle}>
         <CollapsibleTrigger asChild>
           <div className="flex cursor-pointer items-center gap-3 p-3 hover:bg-muted/50 transition-colors">
             <GripVertical className="h-4 w-4 text-muted-foreground shrink-0" />
             <Badge variant="secondary" className="shrink-0 tabular-nums">#{index + 1}</Badge>
             <div className="flex items-center gap-2 min-w-0">
               <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10">
                 <Icon className="h-4 w-4 text-primary" />
               </div>
               <span className="text-sm font-medium capitalize">{message.type}</span>
               <span className="text-xs text-muted-foreground truncate hidden sm:block">
                 — {getPreviewText()}
               </span>
             </div>
             <div className="flex-1" />
             <div className="flex items-center gap-1">
               <Button
                 variant="ghost"
                 size="icon"
                 className="h-7 w-7"
                 onClick={(e) => { e.stopPropagation(); onMoveUp(); }}
                 disabled={index === 0}
               >
                 <ChevronUp className="h-4 w-4" />
               </Button>
               <Button
                 variant="ghost"
                 size="icon"
                 className="h-7 w-7"
                 onClick={(e) => { e.stopPropagation(); onMoveDown(); }}
                 disabled={index === total - 1}
               >
                 <ChevronDown className="h-4 w-4" />
               </Button>
               <Button
                 variant="ghost"
                 size="icon"
                 className="h-7 w-7 text-destructive hover:text-destructive"
                 onClick={(e) => { e.stopPropagation(); onRemove(); }}
                 disabled={total <= 1}
               >
                 <Trash2 className="h-4 w-4" />
               </Button>
               <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
             </div>
           </div>
         </CollapsibleTrigger>
         <CollapsibleContent>
           <div className="border-t p-4 space-y-4 bg-muted/20">
             {/* Template Selector */}
             <div className="flex items-center gap-3 p-3 rounded-lg bg-background border border-dashed">
               <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
               <Label className="text-sm shrink-0">โหลดจาก Template:</Label>
               <SearchableSelect
                 options={templateOptions}
                 value=""
                 onValueChange={handleSelectTemplate}
                 placeholder="เลือก Template..."
                 searchPlaceholder="ค้นหา Template..."
                 triggerClassName="flex-1"
               />
             </div>
 
             {/* Message Type Selector */}
             <div>
               <Label className="text-sm font-medium mb-2 block">ประเภทข้อความ</Label>
               <Tabs
                 value={message.type}
                 onValueChange={v => {
                   const newType = v as MessageItem['type'];
                   let newContent: any = {};
                    switch (newType) {
                      case 'text': newContent = { text: '' }; break;
                      case 'image': newContent = { originalContentUrl: '', previewImageUrl: '' }; break;
                      case 'sticker': newContent = { packageId: '', stickerId: '' }; break;
                      case 'flex': newContent = { altText: 'Flex Message', contents: '' }; break;
                      case 'imagemap': newContent = {}; break;
                    }
                    onUpdate({ type: newType, content: newContent });
                  }}
                  className="w-full"
                >
                  <TabsList className="grid w-full grid-cols-5">
                    <TabsTrigger value="text" className="gap-1.5">
                      <MessageSquare className="h-4 w-4" />
                      <span className="hidden sm:inline">Text</span>
                    </TabsTrigger>
                    <TabsTrigger value="image" className="gap-1.5">
                      <Image className="h-4 w-4" />
                      <span className="hidden sm:inline">Image</span>
                    </TabsTrigger>
                    <TabsTrigger value="sticker" className="gap-1.5">
                      <Smile className="h-4 w-4" />
                      <span className="hidden sm:inline">Sticker</span>
                    </TabsTrigger>
                    <TabsTrigger value="flex" className="gap-1.5">
                      <Layout className="h-4 w-4" />
                      <span className="hidden sm:inline">Flex</span>
                    </TabsTrigger>
                    <TabsTrigger value="imagemap" className="gap-1.5">
                      <Map className="h-4 w-4" />
                      <span className="hidden sm:inline">ImageMap</span>
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
 
             {/* Content Editors */}
             {message.type === 'text' && (
               <div className="space-y-2">
                 <Label>ข้อความ</Label>
                 <Textarea
                   value={message.content.text || ''}
                   onChange={e => onUpdateContent({ ...message.content, text: e.target.value })}
                   placeholder="พิมพ์ข้อความที่ต้องการตอบกลับ..."
                   rows={4}
                   className="resize-none"
                 />
               </div>
             )}
 
             {message.type === 'image' && (
               <div className="space-y-4">
                 <div className="grid gap-4 sm:grid-cols-2">
                   <div className="space-y-2">
                     <Label>Image URL</Label>
                     <Input
                       value={message.content.originalContentUrl || ''}
                       onChange={e => onUpdateContent({
                         ...message.content,
                         originalContentUrl: e.target.value,
                         previewImageUrl: e.target.value,
                       })}
                       placeholder="https://..."
                     />
                   </div>
                   <div className="space-y-2">
                     <Label>Preview URL (ไม่บังคับ)</Label>
                     <Input
                       value={message.content.previewImageUrl || ''}
                       onChange={e => onUpdateContent({ ...message.content, previewImageUrl: e.target.value })}
                       placeholder="https://..."
                     />
                   </div>
                 </div>
                 {message.content.originalContentUrl && (
                   <div className="flex justify-center">
                     <img
                       src={message.content.originalContentUrl}
                       alt="Preview"
                       className="max-h-40 rounded-lg border shadow-sm"
                       onError={(e) => { e.currentTarget.style.display = 'none'; }}
                     />
                   </div>
                 )}
               </div>
             )}
 
             {message.type === 'sticker' && (
               <div className="space-y-4">
                 <div className="grid gap-4 sm:grid-cols-2">
                   <div className="space-y-2">
                     <Label>Package ID</Label>
                     <Input
                       value={message.content.packageId || ''}
                       onChange={e => onUpdateContent({ ...message.content, packageId: e.target.value })}
                       placeholder="446"
                     />
                   </div>
                   <div className="space-y-2">
                     <Label>Sticker ID</Label>
                     <Input
                       value={message.content.stickerId || ''}
                       onChange={e => onUpdateContent({ ...message.content, stickerId: e.target.value })}
                       placeholder="1988"
                     />
                   </div>
                 </div>
                 <p className="text-xs text-muted-foreground">
                   ดู Sticker ID ได้ที่{' '}
                   <a
                     href="https://developers.line.biz/en/docs/messaging-api/sticker-list/"
                     target="_blank"
                     rel="noopener noreferrer"
                     className="text-primary underline hover:no-underline"
                   >
                     LINE Sticker List
                   </a>
                 </p>
               </div>
             )}
 
             {message.type === 'flex' && (
               <div className="space-y-4">
                 <div className="space-y-2">
                   <Label>Alt Text</Label>
                   <Input
                     value={message.content.altText || ''}
                     onChange={e => onUpdateContent({ ...message.content, altText: e.target.value })}
                     placeholder="ข้อความสำรองสำหรับ Notification"
                   />
                 </div>
                 <div className="space-y-2">
                   <Label>Flex Message JSON</Label>
                   <Textarea
                     value={typeof message.content.contents === 'string' ? message.content.contents : JSON.stringify(message.content.contents || '', null, 2)}
                     onChange={e => onUpdateContent({ ...message.content, contents: e.target.value })}
                     placeholder='{"type": "bubble", ...}'
                     rows={8}
                     className="font-mono text-xs"
                   />
                 </div>
                 {message.content.contents && (
                   <div className="space-y-2">
                     <Label className="flex items-center gap-2">
                       <Eye className="h-4 w-4" />
                       Preview
                     </Label>
                     <FlexMessagePreview
                       flexData={typeof message.content.contents === 'string' ? message.content.contents : JSON.stringify(message.content.contents)}
                       title=""
                       size="sm"
                     />
                   </div>
                 )}
               </div>
              )}

              {message.type === 'imagemap' && (
                <div className="space-y-3">
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-background border border-dashed">
                    <Map className="h-4 w-4 text-muted-foreground shrink-0" />
                    <Label className="text-sm shrink-0">เลือก ImageMap:</Label>
                    <SearchableSelect
                      options={imagemapTemplates.map(t => ({ value: t.id, label: t.name }))}
                      value=""
                      onValueChange={(id) => {
                        const t = imagemapTemplates.find(x => x.id === id);
                        if (!t) return;
                        try { onUpdate({ type: 'imagemap', content: JSON.parse(t.content) }); } catch {}
                      }}
                      placeholder="เลือก ImageMap Template..."
                      searchPlaceholder="ค้นหา..."
                      emptyMessage="ยังไม่มี ImageMap Template — สร้างได้ที่หน้า ImageMap"
                      triggerClassName="flex-1"
                    />
                  </div>
                  {message.content?.baseUrl && (
                    <div className="flex flex-col items-center gap-2 p-3 bg-background rounded-lg border">
                      <img
                        src={`${message.content.baseUrl}/700`}
                        alt={message.content.altText || 'ImageMap'}
                        className="max-h-60 rounded border"
                        onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/placeholder.svg'; }}
                      />
                      <div className="text-xs text-muted-foreground">
                        {message.content.altText} · {(message.content.actions || []).length} actions
                      </div>
                    </div>
                  )}
                </div>
              )}
             <QuickReplyEditor
               quickReplies={message.quickReply || []}
               onChange={(qr) => onUpdate({ quickReply: qr })}
               savedQuickReplies={savedQuickReplies}
             />
           </div>
         </CollapsibleContent>
       </Collapsible>
     </Card>
   );
 };
