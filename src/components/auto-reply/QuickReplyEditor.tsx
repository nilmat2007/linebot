 import { Button } from "@/components/ui/button";
 import { Input } from "@/components/ui/input";
 import { Label } from "@/components/ui/label";
 import { Badge } from "@/components/ui/badge";
 import { SearchableSelect } from "@/components/ui/searchable-select";
 import { Plus, Trash2, Zap, BookOpen, MessageSquare, Link2, Send } from "lucide-react";
 import { QuickReplyItem, SavedQuickReply } from "./types";
 
 interface QuickReplyEditorProps {
   quickReplies: QuickReplyItem[];
   onChange: (quickReplies: QuickReplyItem[]) => void;
   savedQuickReplies: SavedQuickReply[];
 }
 
 const actionTypeIcons = {
   message: MessageSquare,
   postback: Send,
   uri: Link2,
 };
 
 const actionTypeColors = {
   message: 'bg-blue-500/10 text-blue-600 border-blue-500/30',
   postback: 'bg-orange-500/10 text-orange-600 border-orange-500/30',
   uri: 'bg-green-500/10 text-green-600 border-green-500/30',
 };
 
 export const QuickReplyEditor = ({ quickReplies, onChange, savedQuickReplies }: QuickReplyEditorProps) => {
   const handleLoadSavedQuickReply = (savedId: string) => {
     const saved = savedQuickReplies.find(s => s.id === savedId);
     if (!saved) return;
     
     const converted: QuickReplyItem[] = saved.quick_replies.map((qr: any) => {
       const actionType = qr.type === 'uri' ? 'uri' : qr.type === 'postback' ? 'postback' : 'message';
       let action: QuickReplyItem['action'] = { type: actionType, label: qr.label || '' };
       
       if (actionType === 'message') {
         action.text = qr.text || qr.value || qr.label || '';
       } else if (actionType === 'postback') {
         action.data = qr.data || qr.value || '';
         action.text = qr.text || qr.label || '';
       } else if (actionType === 'uri') {
         action.uri = qr.uri || qr.value || '';
       }
       
       return {
         type: 'action' as const,
         imageUrl: qr.imageUrl || '',
         action,
       };
     });
     
     onChange(converted);
   };
 
   const addQuickReply = () => {
     onChange([
       ...quickReplies,
       {
         type: 'action',
         action: { type: 'message', label: '', text: '' },
       },
     ]);
   };
 
   const removeQuickReply = (index: number) => {
     onChange(quickReplies.filter((_, i) => i !== index));
   };
 
   const updateQuickReply = (index: number, updates: Partial<QuickReplyItem>) => {
     onChange(
       quickReplies.map((qr, i) => (i === index ? { ...qr, ...updates } : qr))
     );
   };
 
   const updateAction = (index: number, actionUpdates: Partial<QuickReplyItem['action']>) => {
     onChange(
       quickReplies.map((qr, i) =>
         i === index
           ? { ...qr, action: { ...qr.action, ...actionUpdates } }
           : qr
       )
     );
   };

   const savedQrOptions = savedQuickReplies.map(s => ({
     value: s.id,
     label: s.name,
   }));

   const actionTypeOptions = [
     { value: "message", label: "Message (ส่งข้อความ)" },
     { value: "postback", label: "Postback (ส่ง Data)" },
     { value: "uri", label: "URI (เปิดลิงก์)" },
   ];
 
   return (
     <div className="space-y-3 border-t pt-4">
       <div className="flex items-center justify-between">
         <Label className="flex items-center gap-2 text-sm font-medium">
           <Zap className="h-4 w-4 text-amber-500" />
           Quick Reply
           <Badge variant="secondary" className="text-xs">{quickReplies.length}/13</Badge>
         </Label>
         <div className="flex gap-2">
           <SearchableSelect
             options={savedQrOptions}
             value=""
             onValueChange={handleLoadSavedQuickReply}
             placeholder="โหลด..."
             searchPlaceholder="ค้นหา Quick Reply..."
             triggerClassName="h-8 w-[130px] text-xs"
           />
           <Button
             variant="outline"
             size="sm"
             onClick={addQuickReply}
             disabled={quickReplies.length >= 13}
             className="h-8"
           >
             <Plus className="mr-1 h-3 w-3" />
             เพิ่ม
           </Button>
         </div>
       </div>
       
       {quickReplies.length > 0 ? (
         <div className="grid gap-2 sm:grid-cols-2">
           {quickReplies.map((qr, index) => {
             const action = qr.action || { type: 'message', label: '', text: '' };
             const ActionIcon = actionTypeIcons[action.type] || MessageSquare;
             
             return (
               <div key={index} className="rounded-lg border bg-background p-3 space-y-3">
                 <div className="flex items-center justify-between">
                   <div className="flex items-center gap-2">
                     <Badge variant="outline" className="text-xs tabular-nums">#{index + 1}</Badge>
                     <Badge variant="outline" className={`text-xs gap-1 ${actionTypeColors[action.type]}`}>
                       <ActionIcon className="h-3 w-3" />
                       {action.type}
                     </Badge>
                   </div>
                   <Button
                     variant="ghost"
                     size="icon"
                     className="h-6 w-6"
                     onClick={() => removeQuickReply(index)}
                   >
                     <Trash2 className="h-3 w-3 text-destructive" />
                   </Button>
                 </div>
                 
                 <div className="space-y-2">
                   <SearchableSelect
                     options={actionTypeOptions}
                     value={action.type}
                     onValueChange={(v) => {
                       const newAction: QuickReplyItem['action'] = { type: v as any, label: action.label };
                       if (v === 'message') newAction.text = '';
                       if (v === 'postback') newAction.data = '';
                       if (v === 'uri') newAction.uri = '';
                       updateQuickReply(index, { action: newAction });
                     }}
                     placeholder="เลือกประเภท"
                     searchPlaceholder="ค้นหา..."
                     triggerClassName="h-8 text-xs"
                   />
                   
                   <Input
                     value={action.label}
                     onChange={(e) => updateAction(index, { label: e.target.value })}
                     placeholder="Label (แสดงบนปุ่ม)"
                     className="h-8 text-xs"
                     maxLength={20}
                   />
                   
                   {action.type === 'message' && (
                     <Input
                       value={action.text || ''}
                       onChange={(e) => updateAction(index, { text: e.target.value })}
                       placeholder="ข้อความที่ส่งเมื่อกด"
                       className="h-8 text-xs"
                       maxLength={300}
                     />
                   )}
                   
                   {action.type === 'postback' && (
                     <Input
                       value={action.data || ''}
                       onChange={(e) => updateAction(index, { data: e.target.value })}
                       placeholder="Postback data (action=xxx)"
                       className="h-8 text-xs"
                       maxLength={300}
                     />
                   )}
                   
                   {action.type === 'uri' && (
                     <Input
                       value={action.uri || ''}
                       onChange={(e) => updateAction(index, { uri: e.target.value })}
                       placeholder="https://..."
                       className="h-8 text-xs"
                     />
                   )}

                   <Input
                     value={qr.imageUrl || ''}
                     onChange={(e) => updateQuickReply(index, { imageUrl: e.target.value || undefined })}
                     placeholder="Image URL (icon, ไม่บังคับ)"
                     className="h-8 text-xs"
                   />
                 </div>
               </div>
             );
           })}
         </div>
       ) : (
         <div className="rounded-lg border border-dashed p-4 text-center">
           <p className="text-xs text-muted-foreground">
             Quick Reply คือปุ่มตอบกลับด่วนที่แสดงใต้ข้อความ (สูงสุด 13 ปุ่ม)
           </p>
         </div>
       )}
     </div>
   );
 };
