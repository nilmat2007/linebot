import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Eye, Bot } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAppData } from "@/contexts/AppDataContext";
import { FlexMessagePreview } from "./FlexMessagePreview";

// Import modular components
import { 
  Message, 
  QuickReply, 
  OrderForm as OrderFormType, 
  TrackingForm as TrackingFormType, 
  NewRecipient 
} from "./message-sender/types";
import { MessageComposer } from "./message-sender/MessageComposer";
import { RecipientSelector } from "./message-sender/RecipientSelector";
import { SendingControls } from "./message-sender/SendingControls";
import { QuickActions } from "./message-sender/QuickActions";

// Import dialogs
import { OrderFormDialog } from "./message-sender/OrderFormDialog";
import { TrackingFormDialog } from "./message-sender/TrackingFormDialog";

export const MessageSender = () => {
  const { 
    templates, 
    recipients, 
    activeBots, 
    savedQuickReplies,
    savedProducts,
    savedCustomers,
    refreshRecipients
  } = useAppData();
  
  const [selectedBot, setSelectedBot] = useState('');
  const [selectedRecipients, setSelectedRecipients] = useState<string[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newRecipient, setNewRecipient] = useState<NewRecipient>({
    name: '',
    line_id: '',
    type: 'user'
  });
  const [isLoading, setIsLoading] = useState(false);
  const [sendingMethod, setSendingMethod] = useState<'auto' | 'push' | 'multicast'>('auto');
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [showTrackingForm, setShowTrackingForm] = useState(false);
  const [showBulkImportModal, setShowBulkImportModal] = useState(false);

  const generateOrderNumber = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const timestamp = Date.now().toString().slice(-4);
    return `ORD-${year}${month}${day}-${timestamp}`;
  };

  const [orderForm, setOrderForm] = useState<OrderFormType>({
    customerNotes: '',
    products: [{
      id: Date.now().toString(),
      name: '',
      quantity: 1,
      price: 0
    }],
    customerName: '',
    phone: '',
    address: '',
    orderNumber: generateOrderNumber()
  });

  const [trackingForm, setTrackingForm] = useState<TrackingFormType>({
    date: '',
    trackingNumber: '',
    recipientName: '',
    phoneNumber: '',
    customerNotes: '',
    heroImage: 'https://lh3.googleusercontent.com/d/1uBJ-EYv7BxfklxUdfe_Ar40dOoIqdM6D',
    carrier: 'flash'
  });
  
  const { toast } = useToast();

  const bots = activeBots;
  
  const savedQuickReplySets = savedQuickReplies.map(qr => ({
    id: qr.id,
    name: qr.name,
    quick_replies: ((qr.quick_replies as any[]) || []).map((item: any) => ({
      id: Date.now().toString() + Math.random(),
      type: (item.type === 'uri' ? 'uri' : item.type === 'postback' ? 'postback' : 'message') as 'message' | 'uri' | 'postback',
      label: item.label || item.action?.label || '',
      value: item.value || item.text || item.uri || item.action?.text || item.action?.uri || '',
      data: item.data || item.action?.data || '',
      imageUrl: item.imageUrl || ''
    }))
  }));

  // Message management
  const addMessage = () => {
    if (messages.length >= 5) {
      toast({ title: "ข้อจำกัด", description: "สามารถเพิ่มได้สูงสุด 5 ข้อความ", variant: "destructive" });
      return;
    }
    const newMessage: Message = { id: Date.now().toString(), type: 'text', content: '', quickReplies: [] };
    setMessages([...messages, newMessage]);
  };

  const updateMessage = (messageId: string, updates: Partial<Message>) => {
    setMessages(messages.map(msg => msg.id === messageId ? { ...msg, ...updates } : msg));
  };

  const deleteMessage = (messageId: string) => {
    setMessages(messages.filter(msg => msg.id !== messageId));
  };

  const addQuickReply = (messageId: string) => {
    const message = messages.find(msg => msg.id === messageId);
    if (!message) return;
    if (message.quickReplies.length >= 13) {
      toast({ title: "ข้อจำกัด", description: "สามารถเพิ่ม Quick Reply ได้สูงสุด 13 ปุ่ม", variant: "destructive" });
      return;
    }
    const newQuickReply: QuickReply = { id: Date.now().toString(), type: 'message', label: '', value: '', data: '', imageUrl: '' };
    updateMessage(messageId, { quickReplies: [...message.quickReplies, newQuickReply] });
  };

  const updateQuickReply = (messageId: string, quickReplyId: string, updates: Partial<QuickReply>) => {
    const message = messages.find(msg => msg.id === messageId);
    if (!message) return;
    const updatedQuickReplies = message.quickReplies.map(qr => qr.id === quickReplyId ? { ...qr, ...updates } : qr);
    updateMessage(messageId, { quickReplies: updatedQuickReplies });
  };

  const deleteQuickReply = (messageId: string, quickReplyId: string) => {
    const message = messages.find(msg => msg.id === messageId);
    if (!message) return;
    updateMessage(messageId, { quickReplies: message.quickReplies.filter(qr => qr.id !== quickReplyId) });
  };

  const saveQuickReplySet = async (messageId: string) => {
    const message = messages.find(msg => msg.id === messageId);
    if (!message || message.quickReplies.length === 0) {
      toast({ title: "ไม่สามารถบันทึกได้", description: "กรุณาเพิ่ม Quick Reply อย่างน้อย 1 ปุ่มก่อนบันทึก", variant: "destructive" });
      return;
    }
    const name = prompt('ตั้งชื่อชุด Quick Reply:');
    if (!name || !name.trim()) return;
    try {
      const { error } = await supabase.from('saved_quick_replies').insert([{ name: name.trim(), quick_replies: message.quickReplies as any }]);
      if (error) throw error;
      toast({ title: "สำเร็จ!", description: "บันทึกชุด Quick Reply เรียบร้อยแล้ว" });
    } catch (error) {
      console.error('Error saving quick reply set:', error);
      toast({ title: "ข้อผิดพลาด", description: "ไม่สามารถบันทึกชุด Quick Reply ได้", variant: "destructive" });
    }
  };

  const loadQuickReplySet = (messageId: string, setId: string) => {
    const savedSet = savedQuickReplySets.find(set => set.id === setId);
    if (!savedSet) return;
    const newQuickReplies = savedSet.quick_replies.map(qr => ({ ...qr, id: Date.now().toString() + Math.random() }));
    updateMessage(messageId, { quickReplies: newQuickReplies });
    toast({ title: "สำเร็จ!", description: `โหลดชุด "${savedSet.name}" เรียบร้อยแล้ว` });
  };

  const loadTemplate = (messageId: string, templateId: string) => {
    const template = templates.find(t => t.id === templateId);
    if (!template) return;
    updateMessage(messageId, { type: template.type as any, content: template.content, altText: template.altText });
  };

  // Recipient management
  const addRecipient = async () => {
    if (!newRecipient.name || !newRecipient.line_id) {
      toast({ title: "ข้อผิดพลาด", description: "กรุณากรอกข้อมูลให้ครบถ้วน", variant: "destructive" });
      return;
    }
    if (newRecipient.type === 'group' && !/^C[a-f0-9]{32}$/.test(newRecipient.line_id)) {
      toast({ title: "ข้อผิดพลาด", description: "Group ID ไม่ถูกต้อง (ต้องขึ้นต้นด้วย C และยาว 33 ตัวอักษร)", variant: "destructive" });
      return;
    }
    try {
      const { error } = await supabase.from('recipients').insert([{ name: newRecipient.name, line_id: newRecipient.line_id, type: newRecipient.type, bot_id: selectedBot || null }]);
      if (error) throw error;
      await refreshRecipients();
      setNewRecipient({ name: '', line_id: '', type: 'user' });
      toast({ title: "สำเร็จ!", description: "เพิ่มผู้รับเรียบร้อยแล้ว" });
    } catch (error) {
      console.error('Error adding recipient:', error);
      toast({ title: "ข้อผิดพลาด", description: "ไม่สามารถเพิ่มผู้รับได้", variant: "destructive" });
    }
  };

  // Send message
  const sendMessage = async () => {
    if (!selectedBot) { toast({ title: "ข้อผิดพลาด", description: "กรุณาเลือกบอต", variant: "destructive" }); return; }
    if (selectedRecipients.length === 0) { toast({ title: "ข้อผิดพลาด", description: "กรุณาเลือกผู้รับ", variant: "destructive" }); return; }
    if (messages.length === 0) { toast({ title: "ข้อผิดพลาด", description: "กรุณาเพิ่มข้อความ", variant: "destructive" }); return; }

    setIsLoading(true);
    try {
      const formattedMessages = messages.map(msg => {
        let messageObj: any = { type: msg.type };
        switch (msg.type) {
          case 'text': messageObj.text = msg.content; break;
          case 'flex': messageObj.altText = msg.altText || 'Flex Message'; messageObj.contents = JSON.parse(msg.content); break;
          case 'image': messageObj.originalContentUrl = msg.content; messageObj.previewImageUrl = msg.content; break;
          case 'imagemap': messageObj = { ...messageObj, ...JSON.parse(msg.content) }; break;
        }
        if (msg.quickReplies.length > 0) {
          messageObj.quickReply = {
            items: msg.quickReplies.map(qr => {
              const quickReplyItem: any = {
                type: 'action',
                action: qr.type === 'postback' 
                  ? { type: 'postback', label: qr.label.substring(0, 20), data: qr.data || qr.value, displayText: qr.value }
                  : { type: qr.type, label: qr.label.substring(0, 20), [qr.type === 'uri' ? 'uri' : 'text']: qr.value }
              };
              if (qr.imageUrl && qr.imageUrl.trim()) { quickReplyItem.imageUrl = qr.imageUrl.trim(); }
              return quickReplyItem;
            })
          };
        }
        return messageObj;
      });

      const { data, error } = await supabase.functions.invoke('send-line-message', {
        body: { botId: selectedBot, recipients: selectedRecipients, messages: formattedMessages, sendingMethod: sendingMethod }
      });
      if (error) throw error;

      await supabase.from('message_history').insert({ bot_id: selectedBot, recipient_ids: selectedRecipients as any, messages: formattedMessages as any, status: 'SUCCESS' });
      toast({ title: "สำเร็จ!", description: `ส่งข้อความไปยัง ${selectedRecipients.length} ผู้รับเรียบร้อยแล้ว` });
      setMessages([]);
      setSelectedRecipients([]);
    } catch (error: any) {
      console.error('Error sending message:', error);
      toast({ title: "ข้อผิดพลาด", description: error.message || "ไม่สามารถส่งข้อความได้", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  // Chat Preview Component
  const ChatPreview = () => {
    const selectedBotData = bots.find(b => b.id === selectedBot);
    
    return (
      <div className="max-w-sm mx-auto rounded-2xl overflow-hidden shadow-xl border border-border/50">
        {/* LINE Chat Header */}
        <div className="bg-[#5B7BA4] px-4 py-3 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full overflow-hidden bg-white/20 flex items-center justify-center ring-2 ring-white/10">
            {selectedBotData?.avatar_url ? (
              <img src={selectedBotData.avatar_url} alt="" className="w-full h-full object-cover" />
            ) : (
              <Bot className="w-5 h-5 text-white" />
            )}
          </div>
          <div>
            <p className="text-white font-medium text-sm">{selectedBotData?.name || 'LINE Bot'}</p>
            <p className="text-white/60 text-xs">ออนไลน์</p>
          </div>
        </div>

        {/* Messages */}
        <div className="bg-[#7494C0] p-4 space-y-3 min-h-[300px] max-h-[400px] overflow-y-auto">
          {messages.length === 0 ? (
            <div className="text-center text-white/50 py-12">
              <MessageBubbleEmpty />
            </div>
          ) : (
            messages.map((message, index) => (
              <div key={message.id} className="flex gap-2 items-end animate-fade-in">
                {index === 0 && (
                  <div className="w-8 h-8 rounded-full overflow-hidden bg-white/20 flex-shrink-0">
                    {selectedBotData?.avatar_url ? (
                      <img src={selectedBotData.avatar_url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <Bot className="w-4 h-4 text-white m-2" />
                    )}
                  </div>
                )}
                {index > 0 && <div className="w-8" />}
                <div className="flex-1 max-w-[80%]">
                  {message.type === 'text' && (
                    <div className="bg-white rounded-2xl rounded-bl-md px-4 py-2.5 shadow-sm">
                      <p className="text-sm text-foreground whitespace-pre-wrap">
                        {message.content || 'ข้อความ...'}
                      </p>
                    </div>
                  )}
                  {message.type === 'flex' && message.content && (
                    <div className="bg-white rounded-lg overflow-hidden shadow-sm">
                      {(() => {
                        try {
                          const parsed = JSON.parse(message.content);
                          return <FlexMessagePreview flexData={{ type: 'flex', contents: parsed }} size="sm" showCard={false} />;
                        } catch {
                          return <div className="p-3 text-xs text-destructive">JSON ไม่ถูกต้อง</div>;
                        }
                      })()}
                    </div>
                  )}
                  {message.type === 'image' && (
                    <div className="rounded-2xl overflow-hidden shadow-sm max-w-[200px]">
                      {message.content ? (
                        <img src={message.content} alt="" className="w-full" />
                      ) : (
                        <div className="bg-white p-8 text-center text-muted-foreground">🖼️ รูปภาพ</div>
                      )}
                    </div>
                  )}

                  {/* Quick Replies */}
                  {message.quickReplies.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {message.quickReplies.map(qr => (
                        <button
                          key={qr.id}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-white rounded-full text-xs text-primary border border-primary/30 hover:bg-primary hover:text-primary-foreground transition-colors shadow-sm"
                        >
                          {qr.imageUrl && (
                            <img src={qr.imageUrl} alt="" className="w-4 h-4 rounded-full" />
                          )}
                          {qr.label || 'ปุ่ม'}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  };

  const MessageBubbleEmpty = () => (
    <div className="flex flex-col items-center gap-2">
      <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center">
        <Eye className="w-6 h-6 text-white/40" />
      </div>
      <p className="text-sm text-white/50">เพิ่มข้อความเพื่อดูตัวอย่าง</p>
    </div>
  );

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Sending Controls - Top */}
      <SendingControls
        bots={bots}
        selectedBot={selectedBot}
        onSelectBot={setSelectedBot}
        sendingMethod={sendingMethod}
        onSendingMethodChange={setSendingMethod}
        selectedRecipientsCount={selectedRecipients.length}
        messagesCount={messages.length}
        isLoading={isLoading}
        onSend={sendMessage}
      />

      {/* Quick Actions */}
      <QuickActions
        showOrderForm={showOrderForm}
        showTrackingForm={showTrackingForm}
        showBulkImportModal={showBulkImportModal}
        onToggleOrderForm={() => setShowOrderForm(!showOrderForm)}
        onToggleTrackingForm={() => setShowTrackingForm(!showTrackingForm)}
        onToggleBulkImportModal={setShowBulkImportModal}
      />

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Left Column: Recipients + Messages */}
        <div className="xl:col-span-2 space-y-5">
          <RecipientSelector
            recipients={selectedBot ? recipients.filter(r => !r.bot_id || r.bot_id === selectedBot) : recipients}
            selectedRecipients={selectedRecipients}
            onSelectRecipients={setSelectedRecipients}
            newRecipient={newRecipient}
            onNewRecipientChange={setNewRecipient}
            onAddRecipient={addRecipient}
          />
          <MessageComposer
            messages={messages}
            templates={templates}
            savedQuickReplySets={savedQuickReplySets}
            onAddMessage={addMessage}
            onUpdateMessage={updateMessage}
            onDeleteMessage={deleteMessage}
            onAddQuickReply={addQuickReply}
            onUpdateQuickReply={updateQuickReply}
            onDeleteQuickReply={deleteQuickReply}
            onLoadQuickReplySet={loadQuickReplySet}
            onSaveQuickReplySet={saveQuickReplySet}
            onLoadTemplate={loadTemplate}
          />
        </div>

        {/* Right Column: Preview */}
        <div className="xl:col-span-1">
          <Card className="shadow-sm border sticky top-4 overflow-hidden">
            <CardHeader className="pb-3 bg-gradient-to-r from-primary/5 to-transparent">
              <CardTitle className="flex items-center gap-2 text-lg">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Eye className="w-4 h-4 text-primary" />
                </div>
                ตัวอย่างข้อความ
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <ChatPreview />
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Order Form Dialog */}
      <OrderFormDialog
        open={showOrderForm}
        onOpenChange={setShowOrderForm}
        orderForm={orderForm}
        setOrderForm={setOrderForm}
        savedCustomers={savedCustomers}
        savedProducts={savedProducts}
        messages={messages}
        setMessages={setMessages}
        generateOrderNumber={generateOrderNumber}
      />

      {/* Tracking Form Dialog */}
      <TrackingFormDialog
        open={showTrackingForm}
        onOpenChange={setShowTrackingForm}
        trackingForm={trackingForm}
        setTrackingForm={setTrackingForm}
        savedCustomers={savedCustomers}
        messages={messages}
        setMessages={setMessages}
      />
    </div>
  );
};
