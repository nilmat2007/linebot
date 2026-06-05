import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Trash2, Save, Gift, ShoppingBag, Palette, Type, Image as ImageIcon, Sparkles, Heart, MessageCircle, Star, Zap, Users, Link, Reply, ExternalLink, Download, FileText } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { FlexMessagePreview } from "./FlexMessagePreview";

interface SavedQuickReplySet {
  id: string;
  name: string;
  quick_replies: QuickReplyItem[];
}

interface SavedTemplate {
  id: string;
  name: string;
  content: string;
  type: string;
  alt_text?: string;
}

interface ProductItem {
  id: string;
  emoji: string;
  name: string;
  price: string;
  bgColor: string;
  priceColor: string;
}

interface PromoBadge {
  id: string;
  text: string;
  bgColor: string;
  textColor: string;
}

interface QuickReplyItem {
  id: string;
  type: 'message' | 'postback' | 'uri';
  label: string;
  text?: string;
  data?: string;
  uri?: string;
  imageUrl?: string;
}

interface AutoReply {
  id: string;
  name: string;
  trigger_type: string;
  is_active: boolean;
}

interface WelcomeTemplate {
  id: string;
  bot_id: string;
  name: string;
  is_active: boolean;
  header_text: string;
  header_bg_color: string;
  header_text_color: string;
  shop_logo_url: string | null;
  body_text: string;
  promo_badges: PromoBadge[];
  footer_text: string | null;
  products: ProductItem[];
  button_text: string;
  button_action_type: 'message' | 'uri' | 'postback';
  button_action_text: string;
  button_action_url: string | null;
  button_postback_data: string | null;
  button_color: string;
  footer_bg_color: string;
  quick_replies: QuickReplyItem[];
  linked_auto_reply_ids: string[];
  linked_template_ids: string[];
}

// Template presets for different use cases
const TEMPLATE_PRESETS = {
  shop: {
    name: "ร้านค้าออนไลน์",
    icon: ShoppingBag,
    header_text: "ยินดีต้อนรับค่ะ",
    header_bg_color: "#EBF8FF",
    header_text_color: "#1A365D",
    body_text: "สำหรับลูกค้าคนพิเศษ สามารถสั่งผ่านช่องทางนี้ได้เลย",
    promo_badges: [
      { id: '1', text: '📦 จัดส่งฟรี! ไม่มีขั้นต่ำ', bgColor: '#FFF5F5', textColor: '#E53E3E' },
      { id: '2', text: '💳 มีบริการเก็บเงินปลายทาง', bgColor: '#FFF5F5', textColor: '#E53E3E' },
    ],
    footer_text: "มั่นใจรับสินค้าของแท้ และไม่หมดอายุ",
    products: [
      { id: '1', emoji: '☕', name: '- กาแฟ\n- ยาสีฟัน', price: '95', bgColor: '#EBF8FF', priceColor: '#4299E1' },
      { id: '2', emoji: '🍫', name: '- โกโก้', price: '100', bgColor: '#F0FFF4', priceColor: '#48BB78' },
    ],
    button_text: "สอบถามเพิ่มเติม",
    button_action_text: "สอบถามเพิ่มเติม",
    button_color: "#3182CE",
    footer_bg_color: "#F9FAFB",
  },
  service: {
    name: "บริการ/ธุรกิจ",
    icon: Star,
    header_text: "ยินดีต้อนรับสู่บริการของเรา",
    header_bg_color: "#F0FFF4",
    header_text_color: "#22543D",
    body_text: "ขอบคุณที่ไว้วางใจใช้บริการ เรายินดีให้คำปรึกษาตลอด 24 ชั่วโมง",
    promo_badges: [
      { id: '1', text: '⭐ บริการระดับพรีเมียม', bgColor: '#FFFBEB', textColor: '#B45309' },
      { id: '2', text: '🕐 ตอบกลับภายใน 5 นาที', bgColor: '#F0FFF4', textColor: '#059669' },
    ],
    footer_text: "ทีมงานพร้อมดูแลคุณ",
    products: [
      { id: '1', emoji: '📋', name: '- ปรึกษาฟรี', price: '0', bgColor: '#F0FFF4', priceColor: '#38A169' },
      { id: '2', emoji: '💼', name: '- บริการเต็มรูปแบบ', price: 'ติดต่อ', bgColor: '#EDF2F7', priceColor: '#4A5568' },
    ],
    button_text: "นัดหมายปรึกษา",
    button_action_text: "ต้องการนัดหมาย",
    button_color: "#38A169",
    footer_bg_color: "#F7FAFC",
  },
  community: {
    name: "ชุมชน/กลุ่ม",
    icon: Users,
    header_text: "ยินดีต้อนรับสมาชิกใหม่",
    header_bg_color: "#FAF5FF",
    header_text_color: "#553C9A",
    body_text: "ขอบคุณที่เข้าร่วมกลุ่มของเรา! พบกับข้อมูลและกิจกรรมพิเศษมากมาย",
    promo_badges: [
      { id: '1', text: '👥 ชุมชนคุณภาพ', bgColor: '#FAF5FF', textColor: '#6B46C1' },
      { id: '2', text: '🎁 สิทธิพิเศษสำหรับสมาชิก', bgColor: '#FED7E2', textColor: '#C53030' },
    ],
    footer_text: "ติดตามข่าวสารและกิจกรรมได้ที่นี่",
    products: [],
    button_text: "ดูกิจกรรม",
    button_action_text: "ดูกิจกรรม",
    button_color: "#805AD5",
    footer_bg_color: "#FAF5FF",
  },
  restaurant: {
    name: "ร้านอาหาร/คาเฟ่",
    icon: Heart,
    header_text: "ยินดีต้อนรับสู่ร้านของเรา",
    header_bg_color: "#FFFAF0",
    header_text_color: "#744210",
    body_text: "ขอบคุณที่แวะมา! พร้อมเสิร์ฟความอร่อยให้คุณ",
    promo_badges: [
      { id: '1', text: '🍽️ อาหารสดใหม่ทุกวัน', bgColor: '#FFFAF0', textColor: '#DD6B20' },
      { id: '2', text: '🚚 บริการจัดส่ง', bgColor: '#FFF5F5', textColor: '#E53E3E' },
    ],
    footer_text: "สั่งออนไลน์หรือจองโต๊ะได้ทันที",
    products: [
      { id: '1', emoji: '🍜', name: '- เมนูแนะนำ', price: '99', bgColor: '#FFFAF0', priceColor: '#DD6B20' },
      { id: '2', emoji: '☕', name: '- เครื่องดื่ม', price: '49', bgColor: '#FFF5F5', priceColor: '#E53E3E' },
    ],
    button_text: "ดูเมนู",
    button_action_text: "ดูเมนู",
    button_color: "#DD6B20",
    footer_bg_color: "#FFFAF0",
  },
  info: {
    name: "ข้อมูล/แจ้งข่าว",
    icon: MessageCircle,
    header_text: "ยินดีต้อนรับ",
    header_bg_color: "#E6FFFA",
    header_text_color: "#234E52",
    body_text: "ติดตามข่าวสารและข้อมูลล่าสุดได้ที่นี่ กดปุ่มด้านล่างเพื่อเริ่มต้น",
    promo_badges: [
      { id: '1', text: '📢 ข่าวสารอัปเดต', bgColor: '#E6FFFA', textColor: '#0D9488' },
    ],
    footer_text: "",
    products: [],
    button_text: "เริ่มต้นใช้งาน",
    button_action_text: "เริ่มต้น",
    button_color: "#0D9488",
    footer_bg_color: "#F0FDFA",
  },
  minimal: {
    name: "เรียบง่าย",
    icon: Zap,
    header_text: "สวัสดี",
    header_bg_color: "#F7FAFC",
    header_text_color: "#1A202C",
    body_text: "ยินดีต้อนรับ! พิมพ์ข้อความเพื่อเริ่มสนทนา",
    promo_badges: [],
    footer_text: "",
    products: [],
    button_text: "เริ่มสนทนา",
    button_action_text: "สวัสดี",
    button_color: "#4A5568",
    footer_bg_color: "#F7FAFC",
  },
};

const generateId = () => Math.random().toString(36).substr(2, 9);

interface WelcomeTemplateEditorProps {
  botId: string;
  onSave?: () => void;
}

export const WelcomeTemplateEditor = ({ botId, onSave }: WelcomeTemplateEditorProps) => {
  const [template, setTemplate] = useState<WelcomeTemplate | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState<string>("");
  const [autoReplies, setAutoReplies] = useState<AutoReply[]>([]);
  const [savedQuickReplySets, setSavedQuickReplySets] = useState<SavedQuickReplySet[]>([]);
  const [savedTemplates, setSavedTemplates] = useState<SavedTemplate[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    if (botId) {
      loadTemplate();
      loadAutoReplies();
      loadSavedQuickReplySets();
      loadSavedTemplates();
    }
  }, [botId]);

  const loadAutoReplies = async () => {
    const { data, error } = await supabase
      .from('auto_replies')
      .select('id, name, trigger_type, is_active')
      .eq('bot_id', botId)
      .order('name');
    
    if (!error && data) {
      setAutoReplies(data);
    }
  };

  const loadSavedQuickReplySets = async () => {
    const { data, error } = await supabase
      .from('saved_quick_replies')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (!error && data) {
      setSavedQuickReplySets(data.map(item => ({
        id: item.id,
        name: item.name,
        quick_replies: ((item.quick_replies as any[]) || []).map((qr: any) => ({
          id: qr.id || generateId(),
          type: qr.type === 'uri' ? 'uri' : (qr.type === 'postback' ? 'postback' : 'message'),
          label: qr.label || '',
          text: qr.text || qr.value || '',
          data: qr.data || '',
          uri: qr.uri || (qr.type === 'uri' ? qr.value : ''),
          imageUrl: qr.imageUrl || ''
        }))
      })));
    }
  };

  const loadSavedTemplates = async () => {
    const { data, error } = await supabase
      .from('templates')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (!error && data) {
      setSavedTemplates(data);
    }
  };

  const loadQuickReplySet = (setId: string) => {
    if (!template) return;
    const savedSet = savedQuickReplySets.find(set => set.id === setId);
    if (!savedSet) return;

    // Convert saved quick replies to template format with new IDs
    const newQuickReplies: QuickReplyItem[] = savedSet.quick_replies.map(qr => ({
      id: generateId(),
      type: (qr as any).type === 'uri' ? 'uri' : ((qr as any).type === 'postback' ? 'postback' : 'message'),
      label: (qr as any).label || '',
      text: (qr as any).text || (qr as any).value || '',
      data: (qr as any).data || '',
      uri: (qr as any).uri || (((qr as any).type === 'uri') ? (qr as any).value : ''),
      imageUrl: (qr as any).imageUrl || ''
    }));

    updateTemplate({ quick_replies: [...template.quick_replies, ...newQuickReplies] });
    toast({ title: `โหลดชุด "${savedSet.name}" เรียบร้อย` });
  };

  const loadTemplate = async () => {
    const { data, error } = await supabase
      .from('welcome_templates')
      .select('*')
      .eq('bot_id', botId)
      .maybeSingle();
    
    if (error) {
      console.error('Error loading template:', error);
      return;
    }
    
    if (data) {
      setTemplate({
        ...data,
        promo_badges: (data.promo_badges as unknown as PromoBadge[]) || [],
        products: (data.products as unknown as ProductItem[]) || [],
        quick_replies: (data.quick_replies as unknown as QuickReplyItem[]) || [],
        linked_auto_reply_ids: (data.linked_auto_reply_ids as unknown as string[]) || [],
        linked_template_ids: (data.linked_template_ids as unknown as string[]) || [],
        button_action_type: (data.button_action_type as 'message' | 'uri' | 'postback') || 'message',
        button_action_url: data.button_action_url || null,
        button_postback_data: data.button_postback_data || null,
      });
    } else {
      // Use minimal preset as default
      applyPreset('minimal', true);
    }
  };

  const applyPreset = (presetKey: string, isNew: boolean = false) => {
    const preset = TEMPLATE_PRESETS[presetKey as keyof typeof TEMPLATE_PRESETS];
    if (!preset) return;

    const newTemplate: WelcomeTemplate = {
      id: template?.id || '',
      bot_id: botId,
      name: `Welcome - ${preset.name}`,
      is_active: template?.is_active ?? true,
      header_text: preset.header_text,
      header_bg_color: preset.header_bg_color,
      header_text_color: preset.header_text_color,
      shop_logo_url: template?.shop_logo_url || null,
      body_text: preset.body_text,
      promo_badges: preset.promo_badges.map(b => ({ ...b, id: generateId() })),
      footer_text: preset.footer_text || null,
      products: preset.products.map(p => ({ ...p, id: generateId() })),
      button_text: preset.button_text,
      button_action_type: 'message',
      button_action_text: preset.button_action_text,
      button_action_url: null,
      button_postback_data: null,
      button_color: preset.button_color,
      footer_bg_color: preset.footer_bg_color,
      quick_replies: template?.quick_replies || [],
      linked_auto_reply_ids: template?.linked_auto_reply_ids || [],
      linked_template_ids: template?.linked_template_ids || [],
    };

    setTemplate(newTemplate);
    setSelectedPreset(presetKey);
    
    if (!isNew) {
      toast({ title: `ใช้เทมเพลต "${preset.name}" แล้ว` });
    }
  };

  const handleSave = async () => {
    if (!template || !botId) return;

    setIsLoading(true);
    try {
      const payload = {
        bot_id: botId,
        name: template.name,
        is_active: template.is_active,
        header_text: template.header_text,
        header_bg_color: template.header_bg_color,
        header_text_color: template.header_text_color,
        shop_logo_url: template.shop_logo_url,
        body_text: template.body_text,
        promo_badges: template.promo_badges as unknown as any,
        footer_text: template.footer_text,
        products: template.products as unknown as any,
        button_text: template.button_text,
        button_action_type: template.button_action_type,
        button_action_text: template.button_action_text,
        button_action_url: template.button_action_url,
        button_postback_data: template.button_postback_data,
        button_color: template.button_color,
        footer_bg_color: template.footer_bg_color,
        quick_replies: template.quick_replies as unknown as any,
        linked_auto_reply_ids: template.linked_auto_reply_ids as unknown as any,
        linked_template_ids: template.linked_template_ids as unknown as any,
      };

      if (template.id) {
        const { error } = await supabase
          .from('welcome_templates')
          .update(payload)
          .eq('id', template.id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from('welcome_templates')
          .insert(payload)
          .select()
          .single();
        if (error) throw error;
        setTemplate({ ...template, id: data.id });
      }

      toast({ title: "บันทึก Welcome Template สำเร็จ" });
      onSave?.();
    } catch (error: any) {
      console.error('Error saving template:', error);
      toast({ title: "เกิดข้อผิดพลาด", description: error.message, variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const updateTemplate = (updates: Partial<WelcomeTemplate>) => {
    if (!template) return;
    setTemplate({ ...template, ...updates });
  };

  const addProduct = () => {
    if (!template) return;
    const newProduct: ProductItem = {
      id: generateId(),
      emoji: '🎁',
      name: '- รายการใหม่',
      price: '0',
      bgColor: '#F7FAFC',
      priceColor: '#718096',
    };
    updateTemplate({ products: [...template.products, newProduct] });
  };

  const updateProduct = (id: string, updates: Partial<ProductItem>) => {
    if (!template) return;
    updateTemplate({
      products: template.products.map(p => p.id === id ? { ...p, ...updates } : p)
    });
  };

  const removeProduct = (id: string) => {
    if (!template) return;
    updateTemplate({ products: template.products.filter(p => p.id !== id) });
  };

  const addBadge = () => {
    if (!template) return;
    const newBadge: PromoBadge = {
      id: generateId(),
      text: '🎉 ข้อความใหม่',
      bgColor: '#FFF5F5',
      textColor: '#E53E3E',
    };
    updateTemplate({ promo_badges: [...template.promo_badges, newBadge] });
  };

  const updateBadge = (id: string, updates: Partial<PromoBadge>) => {
    if (!template) return;
    updateTemplate({
      promo_badges: template.promo_badges.map(b => b.id === id ? { ...b, ...updates } : b)
    });
  };

  const removeBadge = (id: string) => {
    if (!template) return;
    updateTemplate({ promo_badges: template.promo_badges.filter(b => b.id !== id) });
  };

  // Quick Reply functions
  const addQuickReply = () => {
    if (!template) return;
    const newQuickReply: QuickReplyItem = {
      id: generateId(),
      type: 'message',
      label: 'ข้อความด่วน',
      text: 'ข้อความ',
    };
    updateTemplate({ quick_replies: [...template.quick_replies, newQuickReply] });
  };

  const updateQuickReply = (id: string, updates: Partial<QuickReplyItem>) => {
    if (!template) return;
    updateTemplate({
      quick_replies: template.quick_replies.map(qr => qr.id === id ? { ...qr, ...updates } : qr)
    });
  };

  const removeQuickReply = (id: string) => {
    if (!template) return;
    updateTemplate({ quick_replies: template.quick_replies.filter(qr => qr.id !== id) });
  };

  // Linked auto-reply functions
  const toggleLinkedAutoReply = (replyId: string) => {
    if (!template) return;
    const current = template.linked_auto_reply_ids;
    if (current.includes(replyId)) {
      updateTemplate({ linked_auto_reply_ids: current.filter(id => id !== replyId) });
    } else {
      updateTemplate({ linked_auto_reply_ids: [...current, replyId] });
    }
  };

  // Linked template functions
  const toggleLinkedTemplate = (templateId: string) => {
    if (!template) return;
    const current = template.linked_template_ids || [];
    if (current.includes(templateId)) {
      updateTemplate({ linked_template_ids: current.filter(id => id !== templateId) });
    } else {
      updateTemplate({ linked_template_ids: [...current, templateId] });
    }
  };

  const buildFlexMessage = () => {
    if (!template) return null;

    const productBoxes = template.products.map(product => ({
      type: "box",
      layout: "vertical",
      contents: [
        {
          type: "box",
          layout: "horizontal",
          contents: [
            {
              type: "box",
              layout: "vertical",
              contents: [{ type: "text", text: product.emoji, size: "xxl", align: "center" }],
              width: "40px"
            },
            {
              type: "box",
              layout: "vertical",
              contents: [{ type: "text", text: product.name, color: "#2D3748", wrap: true, weight: "regular" }],
              flex: 5
            },
            {
              type: "box",
              layout: "vertical",
              contents: [{ type: "text", text: `${product.price} ฿`, color: "#FFFFFF", align: "center", weight: "bold" }],
              backgroundColor: product.priceColor,
              cornerRadius: "15px",
              width: "60px",
              paddingAll: "5px"
            }
          ],
          alignItems: "center"
        }
      ],
      backgroundColor: product.bgColor,
      cornerRadius: "12px",
      paddingAll: "12px"
    }));

    const badgeBoxes = template.promo_badges.map(badge => ({
      type: "box",
      layout: "vertical",
      contents: [{
        type: "text",
        text: badge.text,
        color: badge.textColor,
        weight: "bold",
        align: "center",
        size: "md"
      }],
      backgroundColor: badge.bgColor,
      cornerRadius: "8px",
      paddingAll: "8px",
      margin: "lg"
    }));

    const bodyContents: any[] = [
      { type: "text", text: template.body_text, wrap: true, color: "#4A5568", size: "sm", align: "center", margin: "md" },
      ...badgeBoxes,
    ];

    if (template.footer_text) {
      bodyContents.push({ type: "text", text: template.footer_text, wrap: true, color: "#4A5568", size: "sm", align: "center", margin: "md" });
    }

    const footerContents: any[] = [...productBoxes];
    
    // Build button action based on type
    if (template.button_text) {
      let buttonAction: any;
      switch (template.button_action_type) {
        case 'uri':
          buttonAction = { 
            type: "uri", 
            label: template.button_text, 
            uri: template.button_action_url || "https://example.com" 
          };
          break;
        case 'postback':
          buttonAction = { 
            type: "postback", 
            label: template.button_text, 
            data: template.button_postback_data || "action=welcome",
            displayText: template.button_action_text
          };
          break;
        default:
          buttonAction = { 
            type: "message", 
            label: template.button_text, 
            text: template.button_action_text 
          };
      }

      footerContents.push({
        type: "box",
        layout: "vertical",
        contents: [{
          type: "button",
          action: buttonAction,
          style: "primary",
          color: template.button_color,
          height: "sm"
        }],
        paddingTop: "15px"
      });
    }

    const bubble: any = {
      type: "bubble",
      size: "giga",
      header: {
        type: "box",
        layout: "vertical",
        contents: [
          { type: "text", text: template.header_text, weight: "bold", size: "lg", color: template.header_text_color, align: "center" },
          { type: "text", text: "คุณ {{displayName}}", weight: "bold", size: "lg", color: template.header_text_color, align: "center", wrap: true }
        ],
        paddingBottom: "12px",
        backgroundColor: template.header_bg_color
      },
      hero: template.shop_logo_url ? {
        type: "box",
        layout: "vertical",
        contents: [
          { type: "image", url: "{{pictureUrl}}", size: "full", aspectRatio: "1:1", aspectMode: "cover" },
          {
            type: "box",
            layout: "vertical",
            contents: [{ type: "image", url: template.shop_logo_url, aspectMode: "cover", size: "xl", align: "center" }],
            borderWidth: "3px",
            borderColor: "#FFFFFF",
            cornerRadius: "100px",
            width: "80px",
            height: "80px",
            position: "absolute"
          }
        ],
        paddingAll: "0px"
      } : {
        type: "image",
        url: "{{pictureUrl}}",
        size: "full",
        aspectRatio: "1:1",
        aspectMode: "cover"
      },
      body: {
        type: "box",
        layout: "vertical",
        contents: bodyContents
      },
      styles: {
        header: { backgroundColor: template.header_bg_color },
        body: { backgroundColor: "#FFFFFF" },
        footer: { backgroundColor: template.footer_bg_color }
      }
    };

    if (footerContents.length > 0) {
      bubble.footer = {
        type: "box",
        layout: "vertical",
        spacing: "sm",
        contents: footerContents,
        backgroundColor: template.footer_bg_color,
        paddingAll: "15px"
      };
    }

    return bubble;
  };

  if (!template) {
    return (
      <div className="py-10 text-center">
        <p className="text-muted-foreground">กำลังโหลด...</p>
      </div>
    );
  }

  return (
    <ScrollArea className="h-[70vh]">
      <div className="grid gap-6 lg:grid-cols-2 p-1">
        {/* Editor */}
        <div className="space-y-4">
          {/* Active Toggle & Preset Selector */}
          <Card>
            <CardContent className="p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Gift className="h-5 w-5 text-primary" />
                  <Label className="font-medium">เปิดใช้งาน Welcome Template</Label>
                </div>
                <Switch
                  checked={template.is_active}
                  onCheckedChange={(checked) => updateTemplate({ is_active: checked })}
                />
              </div>
              
              <div>
                <Label className="text-sm text-muted-foreground mb-2 block">เลือกรูปแบบเทมเพลต:</Label>
                <div className="grid grid-cols-3 gap-2">
                  {Object.entries(TEMPLATE_PRESETS).map(([key, preset]) => {
                    const Icon = preset.icon;
                    return (
                      <Button
                        key={key}
                        variant={selectedPreset === key ? "default" : "outline"}
                        size="sm"
                        onClick={() => applyPreset(key)}
                        className="flex flex-col h-auto py-2 gap-1"
                      >
                        <Icon className="h-4 w-4" />
                        <span className="text-xs">{preset.name}</span>
                      </Button>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Header Settings */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Type className="h-4 w-4" />
                Header
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>ข้อความต้อนรับ</Label>
                <Input
                  value={template.header_text}
                  onChange={(e) => updateTemplate({ header_text: e.target.value })}
                  placeholder="ยินดีต้อนรับค่ะ"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>สีพื้นหลัง</Label>
                  <div className="flex gap-2">
                    <Input
                      type="color"
                      value={template.header_bg_color}
                      onChange={(e) => updateTemplate({ header_bg_color: e.target.value })}
                      className="h-10 w-14 p-1"
                    />
                    <Input
                      value={template.header_bg_color}
                      onChange={(e) => updateTemplate({ header_bg_color: e.target.value })}
                      className="flex-1"
                    />
                  </div>
                </div>
                <div>
                  <Label>สีตัวอักษร</Label>
                  <div className="flex gap-2">
                    <Input
                      type="color"
                      value={template.header_text_color}
                      onChange={(e) => updateTemplate({ header_text_color: e.target.value })}
                      className="h-10 w-14 p-1"
                    />
                    <Input
                      value={template.header_text_color}
                      onChange={(e) => updateTemplate({ header_text_color: e.target.value })}
                      className="flex-1"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Shop Logo */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <ImageIcon className="h-4 w-4" />
                Logo / รูปประจำตัว
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Input
                value={template.shop_logo_url || ''}
                onChange={(e) => updateTemplate({ shop_logo_url: e.target.value || null })}
                placeholder="URL รูป logo (ไม่บังคับ)"
              />
              <p className="text-xs text-muted-foreground mt-1">แสดงทับรูปโปรไฟล์ลูกค้า</p>
            </CardContent>
          </Card>

          {/* Body Text */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">ข้อความหลัก</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>ข้อความต้อนรับ</Label>
                <Textarea
                  value={template.body_text}
                  onChange={(e) => updateTemplate({ body_text: e.target.value })}
                  rows={3}
                />
              </div>
              <div>
                <Label>ข้อความท้าย (ไม่บังคับ)</Label>
                <Textarea
                  value={template.footer_text || ''}
                  onChange={(e) => updateTemplate({ footer_text: e.target.value || null })}
                  rows={2}
                />
              </div>
            </CardContent>
          </Card>

          {/* Promo Badges */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Sparkles className="h-4 w-4" />
                  ป้ายข้อความเด่น
                </CardTitle>
                <Button variant="outline" size="sm" onClick={addBadge}>
                  <Plus className="mr-1 h-4 w-4" />
                  เพิ่ม
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 max-h-[200px] overflow-y-auto">
                {template.promo_badges.map((badge) => (
                  <div key={badge.id} className="flex items-center gap-2 rounded-lg border p-3">
                    <Input
                      value={badge.text}
                      onChange={(e) => updateBadge(badge.id, { text: e.target.value })}
                      className="flex-1"
                    />
                    <Input
                      type="color"
                      value={badge.bgColor}
                      onChange={(e) => updateBadge(badge.id, { bgColor: e.target.value })}
                      className="h-10 w-10 p-1"
                      title="สีพื้นหลัง"
                    />
                    <Input
                      type="color"
                      value={badge.textColor}
                      onChange={(e) => updateBadge(badge.id, { textColor: e.target.value })}
                      className="h-10 w-10 p-1"
                      title="สีตัวอักษร"
                    />
                    <Button variant="ghost" size="icon" onClick={() => removeBadge(badge.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                ))}
                {template.promo_badges.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-2">ไม่มีป้ายข้อความ</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Products / Items */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-base">
                  <ShoppingBag className="h-4 w-4" />
                  รายการ / เมนู
                </CardTitle>
                <Button variant="outline" size="sm" onClick={addProduct}>
                  <Plus className="mr-1 h-4 w-4" />
                  เพิ่ม
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4 max-h-[400px] overflow-y-auto">
                {template.products.map((product) => (
                  <div key={product.id} className="rounded-lg border p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <Input
                        value={product.emoji}
                        onChange={(e) => updateProduct(product.id, { emoji: e.target.value })}
                        className="w-16 text-center text-xl"
                        placeholder="🎁"
                      />
                      <Input
                        value={product.price}
                        onChange={(e) => updateProduct(product.id, { price: e.target.value })}
                        className="w-24"
                        placeholder="ราคา"
                      />
                      <Button variant="ghost" size="icon" onClick={() => removeProduct(product.id)} className="ml-auto">
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                    <Textarea
                      value={product.name}
                      onChange={(e) => updateProduct(product.id, { name: e.target.value })}
                      placeholder="- รายการ 1&#10;- รายการ 2"
                      rows={2}
                    />
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <Label className="text-xs">พื้นหลัง</Label>
                        <Input
                          type="color"
                          value={product.bgColor}
                          onChange={(e) => updateProduct(product.id, { bgColor: e.target.value })}
                          className="h-8 w-10 p-1"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <Label className="text-xs">ปุ่มราคา</Label>
                        <Input
                          type="color"
                          value={product.priceColor}
                          onChange={(e) => updateProduct(product.id, { priceColor: e.target.value })}
                          className="h-8 w-10 p-1"
                        />
                      </div>
                    </div>
                  </div>
                ))}
                {template.products.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-2">ไม่มีรายการ</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Button Settings */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Palette className="h-4 w-4" />
                ปุ่มกด (Action)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>ประเภท Action</Label>
                <SearchableSelect
                  options={[
                    { value: "message", label: "Message (ส่งข้อความ)" },
                    { value: "postback", label: "Postback (ข้อมูลกลับ)" },
                    { value: "uri", label: "URL (เปิดลิงก์)" },
                  ]}
                  value={template.button_action_type}
                  onValueChange={(value) => updateTemplate({ button_action_type: value as 'message' | 'uri' | 'postback' })}
                  placeholder="เลือกประเภท"
                  searchPlaceholder="ค้นหา..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>ข้อความบนปุ่ม</Label>
                  <Input
                    value={template.button_text}
                    onChange={(e) => updateTemplate({ button_text: e.target.value })}
                  />
                </div>
                
                {template.button_action_type === 'message' && (
                  <div>
                    <Label>ข้อความที่ส่ง</Label>
                    <Input
                      value={template.button_action_text}
                      onChange={(e) => updateTemplate({ button_action_text: e.target.value })}
                    />
                  </div>
                )}

                {template.button_action_type === 'uri' && (
                  <div>
                    <Label>URL</Label>
                    <Input
                      value={template.button_action_url || ''}
                      onChange={(e) => updateTemplate({ button_action_url: e.target.value })}
                      placeholder="https://example.com"
                    />
                  </div>
                )}

                {template.button_action_type === 'postback' && (
                  <>
                    <div>
                      <Label>Postback Data</Label>
                      <Input
                        value={template.button_postback_data || ''}
                        onChange={(e) => updateTemplate({ button_postback_data: e.target.value })}
                        placeholder="action=order"
                      />
                    </div>
                  </>
                )}
              </div>

              {template.button_action_type === 'postback' && (
                <div>
                  <Label>ข้อความแสดง (Display Text)</Label>
                  <Input
                    value={template.button_action_text}
                    onChange={(e) => updateTemplate({ button_action_text: e.target.value })}
                    placeholder="ข้อความที่แสดงในแชท"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>สีปุ่ม</Label>
                  <div className="flex gap-2">
                    <Input
                      type="color"
                      value={template.button_color}
                      onChange={(e) => updateTemplate({ button_color: e.target.value })}
                      className="h-10 w-14 p-1"
                    />
                    <Input
                      value={template.button_color}
                      onChange={(e) => updateTemplate({ button_color: e.target.value })}
                      className="flex-1"
                    />
                  </div>
                </div>
                <div>
                  <Label>สีพื้นหลัง Footer</Label>
                  <div className="flex gap-2">
                    <Input
                      type="color"
                      value={template.footer_bg_color}
                      onChange={(e) => updateTemplate({ footer_bg_color: e.target.value })}
                      className="h-10 w-14 p-1"
                    />
                    <Input
                      value={template.footer_bg_color}
                      onChange={(e) => updateTemplate({ footer_bg_color: e.target.value })}
                      className="flex-1"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Quick Replies */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Reply className="h-4 w-4" />
                  Quick Reply (ปุ่มตอบด่วน)
                </CardTitle>
                <div className="flex gap-2">
                  {savedQuickReplySets.length > 0 && (
                    <SearchableSelect
                      options={savedQuickReplySets.map(set => ({
                        value: set.id,
                        label: `${set.name} (${set.quick_replies.length})`,
                      }))}
                      value=""
                      onValueChange={loadQuickReplySet}
                      placeholder="โหลดชุดที่บันทึก"
                      searchPlaceholder="ค้นหา Quick Reply..."
                      triggerClassName="w-[160px]"
                    />
                  )}
                  <Button variant="outline" size="sm" onClick={addQuickReply}>
                    <Plus className="mr-1 h-4 w-4" />
                    เพิ่ม
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground mb-3">ปุ่มตอบด่วนจะแสดงด้านล่าง Flex Message (สูงสุด 13 ปุ่ม)</p>
              
              {/* Saved Quick Reply Sets Grid */}
              {savedQuickReplySets.length > 0 && template.quick_replies.length === 0 && (
                <div className="mb-4 p-3 bg-muted/50 rounded-lg">
                  <p className="text-xs font-medium mb-2">ชุด Quick Reply ที่บันทึกไว้:</p>
                  <div className="grid grid-cols-2 gap-2">
                    {savedQuickReplySets.slice(0, 4).map((set) => (
                      <button
                        key={set.id}
                        onClick={() => loadQuickReplySet(set.id)}
                        className="flex items-center gap-2 p-2 rounded-lg border hover:bg-accent transition-colors text-left"
                      >
                        <div className="flex -space-x-1">
                          {set.quick_replies.slice(0, 3).map((qr, idx) => (
                            qr.imageUrl ? (
                              <img key={idx} src={qr.imageUrl} alt="" className="w-5 h-5 rounded-full border-2 border-background" />
                            ) : (
                              <div key={idx} className="w-5 h-5 rounded-full bg-primary/20 border-2 border-background flex items-center justify-center text-[8px]">
                                {(qr.label || '?')[0]}
                              </div>
                            )
                          ))}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium truncate">{set.name}</p>
                          <p className="text-[10px] text-muted-foreground">{set.quick_replies.length} ปุ่ม</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-3 max-h-[300px] overflow-y-auto">
                {template.quick_replies.map((qr) => (
                  <div key={qr.id} className="rounded-lg border p-3 space-y-3">
                    <div className="flex items-center gap-2">
                      {qr.imageUrl && (
                        <img src={qr.imageUrl} alt="" className="w-8 h-8 rounded-full object-cover border" />
                      )}
                      <SearchableSelect
                        options={[
                          { value: "message", label: "Message" },
                          { value: "postback", label: "Postback" },
                          { value: "uri", label: "URL" },
                        ]}
                        value={qr.type}
                        onValueChange={(value) => updateQuickReply(qr.id, { type: value as any })}
                        placeholder="ประเภท"
                        searchPlaceholder="ค้นหา..."
                        triggerClassName="w-32"
                      />
                      <Input
                        value={qr.label}
                        onChange={(e) => updateQuickReply(qr.id, { label: e.target.value })}
                        placeholder="ข้อความบนปุ่ม"
                        className="flex-1"
                      />
                      <Button variant="ghost" size="icon" onClick={() => removeQuickReply(qr.id)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {qr.type === 'message' && (
                        <Input
                          value={qr.text || ''}
                          onChange={(e) => updateQuickReply(qr.id, { text: e.target.value })}
                          placeholder="ข้อความที่ส่ง"
                        />
                      )}
                      {qr.type === 'postback' && (
                        <>
                          <Input
                            value={qr.data || ''}
                            onChange={(e) => updateQuickReply(qr.id, { data: e.target.value })}
                            placeholder="Postback data"
                          />
                          <Input
                            value={qr.text || ''}
                            onChange={(e) => updateQuickReply(qr.id, { text: e.target.value })}
                            placeholder="Display text"
                          />
                        </>
                      )}
                      {qr.type === 'uri' && (
                        <Input
                          value={qr.uri || ''}
                          onChange={(e) => updateQuickReply(qr.id, { uri: e.target.value })}
                          placeholder="https://example.com"
                          className="col-span-2"
                        />
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Input
                        value={qr.imageUrl || ''}
                        onChange={(e) => updateQuickReply(qr.id, { imageUrl: e.target.value })}
                        placeholder="URL รูปไอคอน (ไม่บังคับ)"
                        className="flex-1"
                      />
                      {savedTemplates.filter(t => t.type === 'image').length > 0 && (
                        <SearchableSelect
                          options={savedTemplates.filter(t => t.type === 'image').map(t => ({
                            value: t.content,
                            label: t.name,
                          }))}
                          value=""
                          onValueChange={(url) => updateQuickReply(qr.id, { imageUrl: url })}
                          placeholder="เลือกรูป"
                          searchPlaceholder="ค้นหารูป..."
                          triggerClassName="w-[120px]"
                        />
                      )}
                    </div>
                  </div>
                ))}
                {template.quick_replies.length === 0 && savedQuickReplySets.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-2">ไม่มี Quick Reply</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Linked Templates */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="h-4 w-4" />
                ผสม Templates ที่บันทึก
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground mb-3">เลือก templates ที่ต้องการส่งต่อหลังจาก Welcome Message (ส่งตามลำดับ)</p>
              {savedTemplates.length > 0 ? (
                <div className="space-y-2 max-h-[200px] overflow-y-auto">
                  {savedTemplates.map((t) => (
                    <div key={t.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted border">
                      <Checkbox
                        id={`template-${t.id}`}
                        checked={(template.linked_template_ids || []).includes(t.id)}
                        onCheckedChange={() => toggleLinkedTemplate(t.id)}
                      />
                      <label htmlFor={`template-${t.id}`} className="flex items-center gap-3 flex-1 cursor-pointer">
                        <div className="w-10 h-10 rounded overflow-hidden bg-muted flex items-center justify-center flex-shrink-0">
                          {t.type === 'image' ? (
                            <img src={t.content} alt="" className="w-full h-full object-cover" />
                          ) : t.type === 'flex' ? (
                            <MessageCircle className="h-5 w-5 text-muted-foreground" />
                          ) : (
                            <Type className="h-5 w-5 text-muted-foreground" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{t.name}</p>
                          <p className="text-xs text-muted-foreground">{t.type}</p>
                        </div>
                      </label>
                      <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded">
                        {t.type}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-2">ไม่มี templates ที่บันทึกไว้</p>
              )}
            </CardContent>
          </Card>

          {/* Linked Auto Replies */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Link className="h-4 w-4" />
                ผสม Auto-Reply Rules
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground mb-3">เลือก rules ที่ต้องการส่งต่อหลังจาก Welcome Message (ส่งตามลำดับ)</p>
              <div className="space-y-2 max-h-[200px] overflow-y-auto">
                {autoReplies.length > 0 ? (
                  autoReplies.map((reply) => (
                    <div key={reply.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted">
                      <Checkbox
                        id={reply.id}
                        checked={template.linked_auto_reply_ids.includes(reply.id)}
                        onCheckedChange={() => toggleLinkedAutoReply(reply.id)}
                      />
                      <label htmlFor={reply.id} className="flex-1 cursor-pointer">
                        <span className="font-medium">{reply.name}</span>
                        <span className="text-xs text-muted-foreground ml-2">
                          ({reply.trigger_type})
                        </span>
                      </label>
                      {!reply.is_active && (
                        <span className="text-xs text-orange-500">ปิดใช้งาน</span>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-2">ไม่มี Auto-Reply rules</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Save Button */}
          <Button onClick={handleSave} disabled={isLoading} className="w-full">
            <Save className="mr-2 h-4 w-4" />
            {isLoading ? 'กำลังบันทึก...' : 'บันทึก Welcome Template'}
          </Button>
        </div>

        {/* Preview */}
        <div className="sticky top-0">
          <FlexMessagePreview 
            flexData={buildFlexMessage()} 
            title="ตัวอย่าง Welcome Message"
            size="md"
          />
          
          {/* Quick Reply Preview */}
          {template.quick_replies.length > 0 && (
            <div className="mt-4 p-4 bg-muted rounded-lg">
              <p className="text-xs text-muted-foreground mb-2">Quick Replies:</p>
              <div className="flex flex-wrap gap-2">
                {template.quick_replies.slice(0, 13).map((qr) => (
                  <div
                    key={qr.id}
                    className="px-3 py-1 bg-background border rounded-full text-sm flex items-center gap-1"
                  >
                    {qr.imageUrl && (
                      <img src={qr.imageUrl} alt="" className="w-4 h-4 rounded-full" />
                    )}
                    {qr.label}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Linked Templates Preview */}
          {(template.linked_template_ids || []).length > 0 && (
            <div className="mt-4 p-4 bg-muted rounded-lg">
              <p className="text-xs text-muted-foreground mb-2">จะส่ง Templates ต่อเนื่อง:</p>
              <div className="space-y-1">
                {(template.linked_template_ids || []).map((id, index) => {
                  const tpl = savedTemplates.find(t => t.id === id);
                  return tpl ? (
                    <div key={id} className="text-sm flex items-center gap-2">
                      <span className="text-muted-foreground">{index + 1}.</span>
                      {tpl.type === 'image' ? (
                        <img src={tpl.content} alt="" className="w-6 h-6 rounded object-cover" />
                      ) : tpl.type === 'flex' ? (
                        <MessageCircle className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <Type className="h-4 w-4 text-muted-foreground" />
                      )}
                      <span>{tpl.name}</span>
                      <span className="text-xs text-muted-foreground">({tpl.type})</span>
                    </div>
                  ) : null;
                })}
              </div>
            </div>
          )}

          {/* Linked Rules Preview */}
          {template.linked_auto_reply_ids.length > 0 && (
            <div className="mt-4 p-4 bg-muted rounded-lg">
              <p className="text-xs text-muted-foreground mb-2">จะส่ง Rules ต่อเนื่อง:</p>
              <div className="space-y-1">
                {template.linked_auto_reply_ids.map((id, index) => {
                  const reply = autoReplies.find(r => r.id === id);
                  return reply ? (
                    <div key={id} className="text-sm flex items-center gap-2">
                      <span className="text-muted-foreground">{index + 1}.</span>
                      <span>{reply.name}</span>
                    </div>
                  ) : null;
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </ScrollArea>
  );
};
