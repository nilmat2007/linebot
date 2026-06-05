import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { MessageSquare, Loader2, Plus, Zap, Image, Type, Sticker, FileCode, ChevronDown, ChevronUp, Trash2, Link2, X, GripVertical } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

import { ChatLogsHeader } from "./chat-logs/ChatLogsHeader";
import { ChatLogsFilters } from "./chat-logs/ChatLogsFilters";
import { ChatLogCard } from "./chat-logs/ChatLogCard";
import { ChatLogsPagination } from "./chat-logs/ChatLogsPagination";
import { KeywordSuggestionsDialog } from "./chat-logs/KeywordSuggestionsDialog";

interface Bot {
  id: string;
  name: string;
  avatar_url: string | null;
}

interface Recipient {
  line_id: string;
  name: string;
  picture_url: string | null;
}

interface ChatLog {
  id: string;
  bot_id: string;
  user_id: string | null;
  group_id: string | null;
  room_id: string | null;
  message_type: string;
  message_text: string | null;
  message_id: string | null;
  reply_content: any;
  event_type: string;
  created_at: string;
}

interface KeywordSuggestion {
  keyword: string;
  count: number;
  samples: string[];
}

interface Template {
  id: string;
  name: string;
  type: string;
  content: string;
  alt_text?: string;
}

interface SavedQuickReply {
  id: string;
  name: string;
  quick_replies: QuickReplyItem[];
}

interface QuickReplyItem {
  type: "message" | "postback";
  label: string;
  text?: string;
  data?: string;
  imageUrl?: string;
}

interface MessageItem {
  id: string;
  type: "text" | "image" | "sticker" | "flex";
  content: any;
  quickReplies?: QuickReplyItem[];
  expanded?: boolean;
}

const ITEMS_PER_PAGE = 20;

const responseTypeIcons: Record<string, any> = {
  text: Type,
  image: Image,
  sticker: Sticker,
  flex: FileCode,
};

const generateId = () => Math.random().toString(36).substring(2, 9);

export const ChatLogs = () => {
  const [bots, setBots] = useState<Bot[]>([]);
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [selectedBotId, setSelectedBotId] = useState<string>("");
  const [chatLogs, setChatLogs] = useState<ChatLog[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [noReplyCount, setNoReplyCount] = useState(0);
  const [filterMode, setFilterMode] = useState<"all" | "no-reply">("all");
  const { toast } = useToast();

  // Create Auto-Reply dialog
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState<ChatLog | null>(null);
  const [newRuleName, setNewRuleName] = useState("");
  const [newKeywords, setNewKeywords] = useState("");
  const [newMatchType, setNewMatchType] = useState<"exact" | "contains" | "starts_with">("contains");
  const [isSaving, setIsSaving] = useState(false);

  // Multi-message support
  const [messages, setMessages] = useState<MessageItem[]>([]);
  
  // Templates & Quick Replies
  const [templates, setTemplates] = useState<Template[]>([]);
  const [savedQuickReplies, setSavedQuickReplies] = useState<SavedQuickReply[]>([]);

  // Keyword suggestions
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [keywordSuggestions, setKeywordSuggestions] = useState<KeywordSuggestion[]>([]);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);

  useEffect(() => {
    loadBots();
    loadRecipients();
    loadTemplates();
    loadSavedQuickReplies();
  }, []);

  useEffect(() => {
    if (bots.length > 0 && !selectedBotId) {
      setSelectedBotId("all");
    }
  }, [bots, selectedBotId]);

  useEffect(() => {
    if (selectedBotId) {
      setCurrentPage(1);
      loadChatLogs(1);
      loadNoReplyCount();
    }
  }, [selectedBotId, filterMode]);

  const loadBots = async () => {
    const { data } = await supabase.from("bots").select("id, name, avatar_url").eq("status", "ACTIVE");
    setBots(data || []);
  };

  const loadRecipients = async () => {
    const { data } = await supabase.from("recipients").select("line_id, name, picture_url");
    setRecipients(data || []);
  };

  const loadTemplates = async () => {
    const { data } = await supabase.from("templates").select("*").order("name");
    setTemplates((data || []) as Template[]);
  };

  const loadSavedQuickReplies = async () => {
    const { data } = await supabase.from("saved_quick_replies").select("*").order("name");
    setSavedQuickReplies((data || []).map(qr => ({
      id: qr.id,
      name: qr.name,
      quick_replies: (Array.isArray(qr.quick_replies) ? qr.quick_replies : []) as unknown as QuickReplyItem[]
    })));
  };

  const loadNoReplyCount = async () => {
    let query = supabase
      .from("chat_logs")
      .select("*", { count: "exact", head: true })
      .is("reply_content", null)
      .eq("event_type", "message")
      .not("message_text", "is", null);
    
    if (selectedBotId !== "all") {
      query = query.eq("bot_id", selectedBotId);
    }
    
    const { count } = await query;
    setNoReplyCount(count || 0);
  };

  const loadChatLogs = async (page: number) => {
    setIsLoading(true);
    const from = (page - 1) * ITEMS_PER_PAGE;
    const to = from + ITEMS_PER_PAGE - 1;

    let countQuery = supabase.from("chat_logs").select("*", { count: "exact", head: true });
    let query = supabase.from("chat_logs").select("*").order("created_at", { ascending: false }).range(from, to);

    if (selectedBotId !== "all") {
      query = query.eq("bot_id", selectedBotId);
      countQuery = countQuery.eq("bot_id", selectedBotId);
    }

    if (filterMode === "no-reply") {
      query = query.is("reply_content", null).eq("event_type", "message").not("message_text", "is", null);
      countQuery = countQuery.is("reply_content", null).eq("event_type", "message").not("message_text", "is", null);
    }

    const [{ data, error }, { count }] = await Promise.all([query, countQuery]);
    
    if (error) console.error("Error loading chat logs:", error);
    setChatLogs((data || []) as ChatLog[]);
    setTotalCount(count || 0);
    setIsLoading(false);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    loadChatLogs(page);
  };

  const handleFilterChange = (mode: "all" | "no-reply") => {
    setFilterMode(mode);
    setCurrentPage(1);
  };

  const filteredLogs = chatLogs.filter((log) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    const recipient = recipients.find(r => r.line_id === log.user_id);
    return (
      log.message_text?.toLowerCase().includes(q) ||
      log.user_id?.toLowerCase().includes(q) ||
      log.group_id?.toLowerCase().includes(q) ||
      recipient?.name?.toLowerCase().includes(q)
    );
  });

  // Open create auto-reply dialog
  const openCreateFromMessage = (log: ChatLog) => {
    setSelectedMessage(log);
    setNewRuleName(`Rule: ${log.message_text?.substring(0, 30) || "New Rule"}`);
    setNewKeywords(log.message_text || "");
    setNewMatchType("contains");
    setMessages([{ id: generateId(), type: "text", content: { text: "" }, expanded: true }]);
    setIsCreateDialogOpen(true);
  };

  // Message management functions
  const addMessage = (type: MessageItem["type"]) => {
    if (messages.length >= 5) {
      toast({ title: "เพิ่มได้สูงสุด 5 ข้อความ", variant: "destructive" });
      return;
    }
    const newMsg: MessageItem = {
      id: generateId(),
      type,
      content: type === "text" ? { text: "" } : type === "image" ? { url: "", previewUrl: "" } : type === "sticker" ? { packageId: "", stickerId: "" } : { flexContent: "" },
      expanded: true,
    };
    setMessages([...messages, newMsg]);
  };

  const removeMessage = (id: string) => {
    if (messages.length <= 1) return;
    setMessages(messages.filter((m) => m.id !== id));
  };

  const updateMessage = (id: string, updates: Partial<MessageItem>) => {
    setMessages(messages.map((m) => (m.id === id ? { ...m, ...updates } : m)));
  };

  const updateMessageContent = (id: string, content: any) => {
    setMessages(messages.map((m) => (m.id === id ? { ...m, content: { ...m.content, ...content } } : m)));
  };

  const moveMessage = (id: string, direction: "up" | "down") => {
    const idx = messages.findIndex((m) => m.id === id);
    if (idx === -1) return;
    if (direction === "up" && idx === 0) return;
    if (direction === "down" && idx === messages.length - 1) return;

    const newMessages = [...messages];
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    [newMessages[idx], newMessages[swapIdx]] = [newMessages[swapIdx], newMessages[idx]];
    setMessages(newMessages);
  };

  const loadQuickReplySet = (msgId: string, setId: string) => {
    const qrSet = savedQuickReplies.find((s) => s.id === setId);
    if (qrSet) updateMessage(msgId, { quickReplies: qrSet.quick_replies });
  };

  const addQuickReply = (msgId: string) => {
    const msg = messages.find((m) => m.id === msgId);
    const current = msg?.quickReplies || [];
    if (current.length >= 13) {
      toast({ title: "เพิ่มได้สูงสุด 13 Quick Reply", variant: "destructive" });
      return;
    }
    updateMessage(msgId, { quickReplies: [...current, { type: "message", label: "", text: "" }] });
  };

  const updateQuickReply = (msgId: string, idx: number, updates: Partial<QuickReplyItem>) => {
    const msg = messages.find((m) => m.id === msgId);
    if (!msg?.quickReplies) return;
    const newQRs = [...msg.quickReplies];
    newQRs[idx] = { ...newQRs[idx], ...updates };
    updateMessage(msgId, { quickReplies: newQRs });
  };

  const removeQuickReply = (msgId: string, idx: number) => {
    const msg = messages.find((m) => m.id === msgId);
    if (!msg?.quickReplies) return;
    updateMessage(msgId, { quickReplies: msg.quickReplies.filter((_, i) => i !== idx) });
  };

  const buildMessageObject = (msg: MessageItem) => {
    switch (msg.type) {
      case "text": return { type: "text", text: msg.content.text };
      case "image": return { type: "image", originalContentUrl: msg.content.url, previewImageUrl: msg.content.previewUrl || msg.content.url };
      case "sticker": return { type: "sticker", packageId: msg.content.packageId, stickerId: msg.content.stickerId };
      case "flex":
        try { return { type: "flex", altText: "Flex Message", contents: JSON.parse(msg.content.flexContent) }; }
        catch { return null; }
    }
  };

  // Save new auto-reply rule
  const handleSaveAutoReply = async () => {
    if (!selectedMessage?.bot_id) { toast({ title: "ไม่พบข้อมูลบอท", variant: "destructive" }); return; }
    if (!newRuleName.trim()) { toast({ title: "กรุณากรอกชื่อ Rule", variant: "destructive" }); return; }
    if (!newKeywords.trim()) { toast({ title: "กรุณากรอก Keywords", variant: "destructive" }); return; }

    const validMessages = messages.filter((msg) => {
      if (msg.type === "text") return msg.content.text?.trim();
      if (msg.type === "image") return msg.content.url?.trim();
      if (msg.type === "sticker") return msg.content.packageId && msg.content.stickerId;
      if (msg.type === "flex") { try { JSON.parse(msg.content.flexContent); return true; } catch { return false; } }
      return false;
    });

    if (validMessages.length === 0) { toast({ title: "กรุณาเพิ่มข้อความตอบกลับอย่างน้อย 1 ข้อความ", variant: "destructive" }); return; }

    setIsSaving(true);
    const keywords = newKeywords.split(",").map((k) => k.trim()).filter((k) => k.length > 0);
    const builtMessages = validMessages.map((m) => buildMessageObject(m)).filter(Boolean);
    
    const lastMsgWithQR = [...messages].reverse().find((m) => m.quickReplies && m.quickReplies.length > 0);
    if (lastMsgWithQR && builtMessages.length > 0) {
      const lastBuilt = builtMessages[builtMessages.length - 1] as any;
      lastBuilt.quickReply = {
        items: lastMsgWithQR.quickReplies!.map((qr) => ({
          type: "action",
          imageUrl: qr.imageUrl || undefined,
          action: qr.type === "message"
            ? { type: "message", label: qr.label, text: qr.text || qr.label }
            : { type: "postback", label: qr.label, data: qr.data || qr.label, displayText: qr.text || qr.label },
        })),
      };
    }

    const payload = {
      bot_id: selectedMessage.bot_id,
      name: newRuleName,
      trigger_type: "keyword",
      trigger_keywords: keywords,
      match_type: newMatchType,
      response_type: validMessages[0].type,
      response_content: { messages: builtMessages },
      priority: 0,
      is_active: true,
    };

    try {
      const { error } = await supabase.from("auto_replies").insert(payload);
      if (error) throw error;
      toast({ title: "สร้าง Auto-Reply สำเร็จ", description: `Rule "${newRuleName}" ถูกสร้างแล้ว` });
      setIsCreateDialogOpen(false);
      setSelectedMessage(null);
      loadChatLogs(currentPage);
      loadNoReplyCount();
    } catch (error: any) {
      console.error("Error creating auto reply:", error);
      toast({ title: "เกิดข้อผิดพลาด", description: error.message, variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  // Load keyword suggestions
  const loadKeywordSuggestions = async () => {
    setIsLoadingSuggestions(true);
    setShowSuggestions(true);

    try {
      let query = supabase.from("chat_logs").select("message_text").eq("event_type", "message").not("message_text", "is", null).is("reply_content", null);
      if (selectedBotId !== "all") query = query.eq("bot_id", selectedBotId);

      const { data: logs } = await query;
      if (!logs || logs.length === 0) { setKeywordSuggestions([]); setIsLoadingSuggestions(false); return; }

      const wordFrequency: { [key: string]: { count: number; samples: string[] } } = {};
      logs.forEach((log) => {
        const text = log.message_text?.toLowerCase().trim();
        if (!text) return;
        if (!wordFrequency[text]) wordFrequency[text] = { count: 0, samples: [] };
        wordFrequency[text].count++;
        if (wordFrequency[text].samples.length < 3) wordFrequency[text].samples.push(log.message_text!);
      });

      const suggestions: KeywordSuggestion[] = Object.entries(wordFrequency)
        .filter(([_, data]) => data.count >= 2)
        .sort((a, b) => b[1].count - a[1].count)
        .slice(0, 15)
        .map(([keyword, data]) => ({ keyword, count: data.count, samples: data.samples }));

      setKeywordSuggestions(suggestions);
    } catch (error) {
      console.error("Error loading suggestions:", error);
    } finally {
      setIsLoadingSuggestions(false);
    }
  };

  const createRuleFromSuggestion = (suggestion: KeywordSuggestion) => {
    setNewRuleName(`Rule: ${suggestion.keyword.substring(0, 30)}`);
    setNewKeywords(suggestion.keyword);
    setNewMatchType("exact");
    setMessages([{ id: generateId(), type: "text", content: { text: "" }, expanded: true }]);
    setSelectedMessage({ bot_id: selectedBotId !== "all" ? selectedBotId : bots[0]?.id } as ChatLog);
    setIsCreateDialogOpen(true);
    setShowSuggestions(false);
  };

  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

  return (
    <div className="space-y-6">
      <ChatLogsHeader
        bots={bots}
        selectedBotId={selectedBotId}
        onBotChange={setSelectedBotId}
        onRefresh={() => loadChatLogs(currentPage)}
        onShowSuggestions={loadKeywordSuggestions}
        isLoading={isLoading}
        totalCount={totalCount}
        noReplyCount={noReplyCount}
      />

      <ChatLogsFilters
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        filterMode={filterMode}
        onFilterChange={handleFilterChange}
        noReplyCount={noReplyCount}
      />

      {/* Chat Logs List */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-16">
          <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
          <p className="text-muted-foreground">กำลังโหลดข้อมูล...</p>
        </div>
      ) : filteredLogs.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="rounded-full bg-muted/50 p-4 mb-4">
              <MessageSquare className="h-10 w-10 text-muted-foreground/50" />
            </div>
            <p className="font-medium text-foreground mb-1">
              {filterMode === "no-reply" ? "ไม่มีข้อความที่รอตอบกลับ" : "ยังไม่มี Chat Logs"}
            </p>
            <p className="text-sm text-muted-foreground">
              {filterMode === "no-reply" ? "ข้อความทั้งหมดได้รับการตอบกลับแล้ว" : "ข้อความจะปรากฏที่นี่เมื่อมีผู้ใช้ส่งข้อความเข้ามา"}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredLogs.map((log) => (
            <ChatLogCard
              key={log.id}
              log={log}
              bots={bots}
              recipients={recipients}
              onCreateRule={openCreateFromMessage}
            />
          ))}
        </div>
      )}

      <ChatLogsPagination
        currentPage={currentPage}
        totalPages={totalPages}
        isLoading={isLoading}
        onPageChange={handlePageChange}
      />

      {/* Keyword Suggestions Dialog */}
      <KeywordSuggestionsDialog
        open={showSuggestions}
        onOpenChange={setShowSuggestions}
        suggestions={keywordSuggestions}
        isLoading={isLoadingSuggestions}
        onCreateRule={createRuleFromSuggestion}
      />

      {/* Create Auto-Reply Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader className="pb-4 border-b">
            <DialogTitle className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <Zap className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h2 className="text-lg font-semibold">สร้าง Auto-Reply Rule</h2>
                <p className="text-sm font-normal text-muted-foreground">ตั้งค่าการตอบกลับอัตโนมัติ</p>
              </div>
            </DialogTitle>
          </DialogHeader>

          <ScrollArea className="flex-1 pr-4">
            <div className="space-y-6 py-4">
              {/* Basic Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">ชื่อ Rule</Label>
                  <Input value={newRuleName} onChange={(e) => setNewRuleName(e.target.value)} placeholder="ตั้งชื่อ Rule" />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">รูปแบบการจับคู่</Label>
                  <Select value={newMatchType} onValueChange={(v) => setNewMatchType(v as any)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="exact">ตรงทั้งหมด</SelectItem>
                      <SelectItem value="contains">มีคำนี้</SelectItem>
                      <SelectItem value="starts_with">ขึ้นต้นด้วย</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-sm font-medium">Keywords (คั่นด้วย ,)</Label>
                <Input value={newKeywords} onChange={(e) => setNewKeywords(e.target.value)} placeholder="สวัสดี, hello, hi" />
              </div>

              {/* Messages Section */}
              <div className="rounded-xl border-2 border-dashed p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-base font-semibold">ข้อความตอบกลับ ({messages.length}/5)</Label>
                  <div className="flex gap-1">
                    {(["text", "image", "sticker", "flex"] as const).map((type) => {
                      const Icon = responseTypeIcons[type];
                      return (
                        <Button key={type} size="sm" variant="outline" onClick={() => addMessage(type)} disabled={messages.length >= 5} title={type} className="h-8 w-8 p-0">
                          <Icon className="h-4 w-4" />
                        </Button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3">
                  {messages.map((msg, idx) => {
                    const Icon = responseTypeIcons[msg.type];
                    return (
                      <Collapsible key={msg.id} open={msg.expanded} onOpenChange={(open) => updateMessage(msg.id, { expanded: open })}>
                        <Card className="overflow-hidden">
                          <CollapsibleTrigger asChild>
                            <div className="flex items-center justify-between p-3 cursor-pointer hover:bg-muted/50 transition-colors">
                              <div className="flex items-center gap-2">
                                <GripVertical className="h-4 w-4 text-muted-foreground" />
                                <Badge variant="secondary" className="gap-1">
                                  <Icon className="h-3 w-3" />
                                  {msg.type}
                                </Badge>
                                <span className="text-sm text-muted-foreground">ข้อความที่ {idx + 1}</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); moveMessage(msg.id, "up"); }} disabled={idx === 0}>
                                  <ChevronUp className="h-3 w-3" />
                                </Button>
                                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); moveMessage(msg.id, "down"); }} disabled={idx === messages.length - 1}>
                                  <ChevronDown className="h-3 w-3" />
                                </Button>
                                <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:text-destructive" onClick={(e) => { e.stopPropagation(); removeMessage(msg.id); }} disabled={messages.length <= 1}>
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                                {msg.expanded ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
                              </div>
                            </div>
                          </CollapsibleTrigger>
                          <CollapsibleContent>
                            <div className="p-3 pt-0 space-y-4 border-t">
                              {msg.type === "text" && (
                                <Textarea value={msg.content.text || ""} onChange={(e) => updateMessageContent(msg.id, { text: e.target.value })} placeholder="พิมพ์ข้อความ..." rows={3} />
                              )}

                              {msg.type === "image" && (
                                <div className="space-y-3">
                                  <div className="flex gap-2">
                                    <Input value={msg.content.url || ""} onChange={(e) => updateMessageContent(msg.id, { url: e.target.value })} placeholder="URL รูปภาพ (https://...)" className="flex-1" />
                                    <Select onValueChange={(v) => { const tpl = templates.find((t) => t.id === v); if (tpl) updateMessageContent(msg.id, { url: tpl.content, previewUrl: tpl.content }); }}>
                                      <SelectTrigger className="w-[160px]"><SelectValue placeholder="เลือก Template" /></SelectTrigger>
                                      <SelectContent>
                                        {templates.filter((t) => t.type === "image").map((t) => (
                                          <SelectItem key={t.id} value={t.id}>
                                            <div className="flex items-center gap-2">
                                              <img src={t.content} className="w-6 h-6 object-cover rounded" alt="" />
                                              {t.name}
                                            </div>
                                          </SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                  </div>
                                  {msg.content.url && <img src={msg.content.url} className="max-h-32 rounded-lg border" alt="preview" />}
                                </div>
                              )}

                              {msg.type === "sticker" && (
                                <div className="grid grid-cols-2 gap-3">
                                  <div className="space-y-1">
                                    <Label className="text-xs">Package ID</Label>
                                    <Input value={msg.content.packageId || ""} onChange={(e) => updateMessageContent(msg.id, { packageId: e.target.value })} placeholder="11537" />
                                  </div>
                                  <div className="space-y-1">
                                    <Label className="text-xs">Sticker ID</Label>
                                    <Input value={msg.content.stickerId || ""} onChange={(e) => updateMessageContent(msg.id, { stickerId: e.target.value })} placeholder="52002734" />
                                  </div>
                                </div>
                              )}

                              {msg.type === "flex" && (
                                <div className="space-y-2">
                                  <div className="flex items-center justify-between">
                                    <Label className="text-xs">Flex Message JSON</Label>
                                    <Select onValueChange={(v) => { const tpl = templates.find((t) => t.id === v); if (tpl) updateMessageContent(msg.id, { flexContent: tpl.content }); }}>
                                      <SelectTrigger className="w-[160px] h-8"><SelectValue placeholder="เลือก Template" /></SelectTrigger>
                                      <SelectContent>
                                        {templates.filter((t) => t.type === "flex").map((t) => (
                                          <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                  </div>
                                  <Textarea value={msg.content.flexContent || ""} onChange={(e) => updateMessageContent(msg.id, { flexContent: e.target.value })} placeholder='{"type": "bubble", ...}' rows={6} className="font-mono text-xs" />
                                </div>
                              )}

                              {/* Quick Replies */}
                              <div className="border-t pt-4">
                                <div className="flex items-center justify-between mb-3">
                                  <Label className="text-xs flex items-center gap-1">
                                    <Link2 className="h-3 w-3" />
                                    Quick Replies ({msg.quickReplies?.length || 0}/13)
                                  </Label>
                                  <div className="flex gap-1">
                                    <Select onValueChange={(v) => loadQuickReplySet(msg.id, v)}>
                                      <SelectTrigger className="w-[130px] h-7 text-xs"><SelectValue placeholder="โหลดชุด QR" /></SelectTrigger>
                                      <SelectContent>
                                        {savedQuickReplies.map((qr) => (<SelectItem key={qr.id} value={qr.id}>{qr.name}</SelectItem>))}
                                      </SelectContent>
                                    </Select>
                                    <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => addQuickReply(msg.id)}>
                                      <Plus className="h-3 w-3 mr-1" />เพิ่ม
                                    </Button>
                                  </div>
                                </div>

                                {msg.quickReplies && msg.quickReplies.length > 0 && (
                                  <div className="space-y-2">
                                    {msg.quickReplies.map((qr, qrIdx) => (
                                      <div key={qrIdx} className="flex items-center gap-2 p-2 bg-muted/50 rounded-lg">
                                        <Select value={qr.type} onValueChange={(v) => updateQuickReply(msg.id, qrIdx, { type: v as any })}>
                                          <SelectTrigger className="w-[85px] h-7 text-xs"><SelectValue /></SelectTrigger>
                                          <SelectContent>
                                            <SelectItem value="message">Message</SelectItem>
                                            <SelectItem value="postback">Postback</SelectItem>
                                          </SelectContent>
                                        </Select>
                                        <Input value={qr.label} onChange={(e) => updateQuickReply(msg.id, qrIdx, { label: e.target.value })} placeholder="Label" className="h-7 text-xs flex-1" />
                                        <Input value={qr.type === "message" ? (qr.text || "") : (qr.data || "")} onChange={(e) => updateQuickReply(msg.id, qrIdx, qr.type === "message" ? { text: e.target.value } : { data: e.target.value })} placeholder={qr.type === "message" ? "Text" : "Data"} className="h-7 text-xs flex-1" />
                                        <Input value={qr.imageUrl || ""} onChange={(e) => updateQuickReply(msg.id, qrIdx, { imageUrl: e.target.value })} placeholder="Icon URL" className="h-7 text-xs w-20" />
                                        <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => removeQuickReply(msg.id, qrIdx)}>
                                          <X className="h-3 w-3" />
                                        </Button>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </CollapsibleContent>
                        </Card>
                      </Collapsible>
                    );
                  })}
                </div>
              </div>
            </div>
          </ScrollArea>

          <DialogFooter className="pt-4 border-t gap-2">
            <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>ยกเลิก</Button>
            <Button onClick={handleSaveAutoReply} disabled={isSaving}>
              {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
              สร้าง Rule
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
