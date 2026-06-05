 import { useState, useEffect } from "react";
 import { supabase } from "@/integrations/supabase/client";
 import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
 import { Gift } from "lucide-react";
 import { useToast } from "@/hooks/use-toast";
 import { WelcomeTemplateEditor } from "./WelcomeTemplateEditor";
 import {
   AutoReply,
   Bot,
   Template,
   SavedQuickReply,
   MessageItem,
   generateId,
 } from "./auto-reply/types";
 import { AutoReplyHeader } from "./auto-reply/AutoReplyHeader";
 import { AutoReplyList } from "./auto-reply/AutoReplyList";
 import { AutoReplyDialog } from "./auto-reply/AutoReplyDialog";

export const AutoReplyManagement = () => {
   const [bots, setBots] = useState<Bot[]>([]);
   const [selectedBotId, setSelectedBotId] = useState<string>("");
   const [autoReplies, setAutoReplies] = useState<AutoReply[]>([]);
   const [isDialogOpen, setIsDialogOpen] = useState(false);
   const [isWelcomeDialogOpen, setIsWelcomeDialogOpen] = useState(false);
   const [editingReply, setEditingReply] = useState<AutoReply | null>(null);
   const [isLoading, setIsLoading] = useState(false);
   const [templates, setTemplates] = useState<Template[]>([]);
   const [savedQuickReplies, setSavedQuickReplies] = useState<SavedQuickReply[]>([]);
   const { toast } = useToast();
 
   // Form state
   const [formData, setFormData] = useState({
    name: '',
    trigger_type: 'keyword' as AutoReply['trigger_type'],
    trigger_keywords: '',
    match_type: 'contains' as AutoReply['match_type'],
    priority: 0,
  });

 
   // Multiple messages state
   const [messages, setMessages] = useState<MessageItem[]>([
     { id: generateId(), type: 'text', content: { text: '' } }
   ]);
   const [expandedMessages, setExpandedMessages] = useState<string[]>([]);

  useEffect(() => {
    loadBots();
    loadTemplates();
    loadSavedQuickReplies();
  }, []);

  useEffect(() => {
    if (selectedBotId) {
      loadAutoReplies();
    }
  }, [selectedBotId]);

  const loadBots = async () => {
    const { data, error } = await supabase
      .from('bots')
      .select('id, name, avatar_url')
      .eq('status', 'ACTIVE');
    
    if (error) {
      console.error('Error loading bots:', error);
      return;
    }
    
    setBots(data || []);
    if (data && data.length > 0) {
      setSelectedBotId(data[0].id);
    }
  };

  const loadAutoReplies = async () => {
    const { data, error } = await supabase
      .from('auto_replies')
      .select('*')
      .eq('bot_id', selectedBotId)
      .order('priority', { ascending: false });
    
    if (error) {
      console.error('Error loading auto replies:', error);
      return;
    }
    
    setAutoReplies((data || []) as AutoReply[]);
  };

  const loadTemplates = async () => {
    const { data, error } = await supabase
      .from('templates')
      .select('*')
      .order('name');
    
    if (error) {
      console.error('Error loading templates:', error);
      return;
    }
    
    setTemplates(data || []);
  };

  const loadSavedQuickReplies = async () => {
    const { data, error } = await supabase
      .from('saved_quick_replies')
      .select('*')
      .order('name');
    
    if (error) {
      console.error('Error loading saved quick replies:', error);
      return;
    }
    
    // Keep the raw format from DB so handleLoadSavedQuickReply can convert it
    setSavedQuickReplies((data || []).map(item => ({
      id: item.id,
      name: item.name,
      quick_replies: (item.quick_replies as any[]) || [],
    })));
  };

  const resetForm = () => {
    setFormData({
      name: '',
      trigger_type: 'keyword',
      trigger_keywords: '',
      match_type: 'contains',
      priority: 0,
    });
    setMessages([{ id: generateId(), type: 'text', content: { text: '' }, quickReply: [] }]);
    setExpandedMessages([]);
    setEditingReply(null);
  };

  const openCreateDialog = () => {
    resetForm();
    const firstId = generateId();
    setMessages([{ id: firstId, type: 'text', content: { text: '' }, quickReply: [] }]);
    setExpandedMessages([firstId]);
    setIsDialogOpen(true);
  };

  const openEditDialog = (reply: AutoReply) => {
    setEditingReply(reply);
    
    setFormData({
      name: reply.name,
      trigger_type: reply.trigger_type,
      trigger_keywords: reply.trigger_keywords.join(', '),
      match_type: reply.match_type,
      priority: reply.priority,
    });

    // Convert response_content to messages array
    const content = reply.response_content;
    if (content.messages && Array.isArray(content.messages)) {
      // Multiple messages format
      const msgs = content.messages.map((msg: any) => ({
        id: generateId(),
        type: msg.type as MessageItem['type'],
        content: msg,
        quickReply: msg.quickReply?.items?.map((item: any) => ({
          type: item.type,
          imageUrl: item.imageUrl,
          action: item.action,
        })) || [],
      }));
      setMessages(msgs);
      setExpandedMessages([msgs[0]?.id]);
    } else {
      // Single message format (legacy)
      const msg = {
        id: generateId(),
        type: content.type as MessageItem['type'],
        content: content,
        quickReply: content.quickReply?.items?.map((item: any) => ({
          type: item.type,
          imageUrl: item.imageUrl,
          action: item.action,
        })) || [],
      };
      setMessages([msg]);
      setExpandedMessages([msg.id]);
    }
    
    setIsDialogOpen(true);
  };

  const addMessage = () => {
    const newId = generateId();
    setMessages([...messages, { id: newId, type: 'text', content: { text: '' }, quickReply: [] }]);
    setExpandedMessages([...expandedMessages, newId]);
  };

  const removeMessage = (id: string) => {
    if (messages.length <= 1) return;
    setMessages(messages.filter(m => m.id !== id));
    setExpandedMessages(expandedMessages.filter(eid => eid !== id));
  };

  const updateMessage = (id: string, updates: Partial<MessageItem>) => {
    setMessages(messages.map(m => m.id === id ? { ...m, ...updates } : m));
  };

  const updateMessageContent = (id: string, content: any) => {
    setMessages(messages.map(m => m.id === id ? { ...m, content } : m));
  };

  const moveMessage = (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= messages.length) return;
    
    const newMessages = [...messages];
    [newMessages[index], newMessages[newIndex]] = [newMessages[newIndex], newMessages[index]];
    setMessages(newMessages);
  };

  const toggleExpanded = (id: string) => {
    setExpandedMessages(prev => 
      prev.includes(id) ? prev.filter(eid => eid !== id) : [...prev, id]
    );
  };

  const buildMessageObject = (msg: MessageItem): any => {
    let result: any = null;
    
    switch (msg.type) {
      case 'text':
        result = { type: 'text', text: msg.content.text || '' };
        break;
      case 'image':
        result = {
          type: 'image',
          originalContentUrl: msg.content.originalContentUrl || '',
          previewImageUrl: msg.content.previewImageUrl || msg.content.originalContentUrl || '',
        };
        break;
      case 'sticker':
        result = {
          type: 'sticker',
          packageId: msg.content.packageId || '',
          stickerId: msg.content.stickerId || '',
        };
        break;
      case 'flex':
        try {
          const contents = typeof msg.content.contents === 'string' 
            ? JSON.parse(msg.content.contents) 
            : msg.content.contents;
          result = {
            type: 'flex',
            altText: msg.content.altText || 'Flex Message',
            contents,
          };
        } catch {
          return null;
        }
        break;
      default:
        return null;
    }

    // Add quick reply if present
    if (msg.quickReply && msg.quickReply.length > 0) {
      result.quickReply = {
        items: msg.quickReply.map(qr => ({
          type: 'action',
          ...(qr.imageUrl ? { imageUrl: qr.imageUrl } : {}),
          action: qr.action,
        })),
      };
    }

    return result;
  };

  const handleSave = async () => {
    if (!selectedBotId) {
      toast({ title: "กรุณาเลือกบอท", variant: "destructive" });
      return;
    }

    if (!formData.name.trim()) {
      toast({ title: "กรุณากรอกชื่อ Rule", variant: "destructive" });
      return;
    }

    // Build messages array
    const builtMessages = messages.map(buildMessageObject).filter(Boolean);
    if (builtMessages.length === 0) {
      toast({ title: "กรุณากรอกข้อมูลการตอบกลับอย่างน้อย 1 ข้อความ", variant: "destructive" });
      return;
    }

    setIsLoading(true);

    const keywords = formData.trigger_keywords
      .split(',')
      .map(k => k.trim())
      .filter(k => k.length > 0);

    // Store as { messages: [...] } format
    const responseContent = { messages: builtMessages };

    const payload = {
      bot_id: selectedBotId,
      name: formData.name,
      trigger_type: formData.trigger_type,
      trigger_keywords: keywords,
      match_type: formData.match_type,
      response_type: messages[0].type, // Primary type for display
      response_content: responseContent,
      priority: formData.priority,
    };

    try {
      if (editingReply) {
        const { error } = await supabase
          .from('auto_replies')
          .update(payload)
          .eq('id', editingReply.id);

        if (error) throw error;
        toast({ title: "อัปเดตสำเร็จ" });
      } else {
        const { error } = await supabase
          .from('auto_replies')
          .insert(payload);

        if (error) throw error;
        toast({ title: "สร้างสำเร็จ" });
      }

      setIsDialogOpen(false);
      resetForm();
      loadAutoReplies();
    } catch (error: any) {
      console.error('Error saving auto reply:', error);
      toast({ title: "เกิดข้อผิดพลาด", description: error.message, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('ยืนยันการลบ?')) return;

    try {
      const { error } = await supabase
        .from('auto_replies')
        .delete()
        .eq('id', id);

      if (error) throw error;
      toast({ title: "ลบสำเร็จ" });
      loadAutoReplies();
    } catch (error: any) {
      toast({ title: "เกิดข้อผิดพลาด", description: error.message, variant: "destructive" });
    }
  };

  const handleToggleActive = async (reply: AutoReply) => {
    try {
      const { error } = await supabase
        .from('auto_replies')
        .update({ is_active: !reply.is_active })
        .eq('id', reply.id);

      if (error) throw error;
      loadAutoReplies();
    } catch (error: any) {
      toast({ title: "เกิดข้อผิดพลาด", description: error.message, variant: "destructive" });
    }
  };

   return (
     <div className="space-y-6">
       {/* Header with Bot Selection & Stats */}
       <AutoReplyHeader
         bots={bots}
         selectedBotId={selectedBotId}
         onBotChange={setSelectedBotId}
         onCreateRule={openCreateDialog}
         onOpenWelcome={() => setIsWelcomeDialogOpen(true)}
         autoReplies={autoReplies}
       />
 
       {/* Auto Reply List with Search & Filter */}
       <AutoReplyList
         autoReplies={autoReplies}
         onEdit={openEditDialog}
         onDelete={handleDelete}
         onToggle={handleToggleActive}
         onCreateRule={openCreateDialog}
         selectedBotId={selectedBotId}
       />
 
       {/* Create/Edit Dialog */}
       <AutoReplyDialog
         open={isDialogOpen}
         onOpenChange={setIsDialogOpen}
         editingReply={editingReply}
         formData={formData}
         setFormData={setFormData}
         messages={messages}
         expandedMessages={expandedMessages}
         onToggleExpanded={toggleExpanded}
         onAddMessage={addMessage}
         onRemoveMessage={removeMessage}
         onUpdateMessage={updateMessage}
         onUpdateMessageContent={updateMessageContent}
         onMoveMessage={moveMessage}
         onSave={handleSave}
         isLoading={isLoading}
         templates={templates}
         savedQuickReplies={savedQuickReplies}
         bots={bots}
         selectedBotId={selectedBotId}
       />
 
       {/* Welcome Template Dialog */}
       <Dialog open={isWelcomeDialogOpen} onOpenChange={setIsWelcomeDialogOpen}>
         <DialogContent className="max-h-[90vh] max-w-5xl overflow-hidden">
           <DialogHeader>
             <DialogTitle className="flex items-center gap-2">
               <Gift className="h-5 w-5 text-primary" />
               Welcome Template - ข้อความต้อนรับเมื่อเพิ่มเพื่อน
             </DialogTitle>
           </DialogHeader>
           {selectedBotId && (
             <WelcomeTemplateEditor 
               botId={selectedBotId} 
               onSave={() => setIsWelcomeDialogOpen(false)} 
             />
           )}
         </DialogContent>
       </Dialog>
     </div>
   );
 };
