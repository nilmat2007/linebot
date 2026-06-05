import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { BotManagement } from "@/components/BotManagement";
import { MessageSender } from "@/components/MessageSender";
import { TemplateManagement } from "@/components/TemplateManagement";
import { MessageHistory } from "@/components/MessageHistory";
import { ShippingLabel } from "@/components/ShippingLabel";
import { AutoReplyManagement } from "@/components/AutoReplyManagement";
import { ChatLogs } from "@/components/ChatLogs";
import { CreditLineManagement } from "@/components/CreditLineManagement";
import { RichMenuManagement } from "@/components/RichMenuManagement";
import { ImageMapEditor } from "@/components/ImageMapEditor";
import { AdminPanel } from "@/components/AdminPanel";
import { AccountSettings } from "@/components/AccountSettings";
import { UserGuide } from "@/components/UserGuide";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useAppData } from "@/contexts/AppDataContext";
import { useAuth } from "@/contexts/AuthContext";

interface HistoryRecord {
  id: string;
  botId: string;
  botName: string;
  recipients: string[];
  messages: any[];
  timestamp: Date;
  status: 'SUCCESS' | 'FAILED' | 'PENDING';
}

const Index = () => {
  const { bots } = useAppData();
  const { signOut, user } = useAuth();
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [activeTab, setActiveTab] = useState("bots");

  useEffect(() => {
    if (user) loadHistory();
  }, [user, bots]);

  const handleLogout = async () => {
    await signOut();
  };

  const loadHistory = async () => {
    try {
      const { data: historyData, error } = await supabase
        .from('message_history')
        .select('*')
        .order('sent_at', { ascending: false });
      if (error) throw error;
      const botsMap = new Map(bots.map(bot => [bot.id, bot.name]));
      setHistory((historyData || []).map(record => ({
        id: record.id,
        botId: record.bot_id,
        botName: botsMap.get(record.bot_id) || 'Unknown Bot',
        recipients: Array.isArray(record.recipient_ids) ? record.recipient_ids.map(id => String(id)) : [],
        messages: Array.isArray(record.messages) ? record.messages : [],
        timestamp: new Date(record.sent_at),
        status: record.status as 'SUCCESS' | 'FAILED' | 'PENDING'
      })));
    } catch (error) {
      console.error('Error loading history:', error);
    }
  };

  const renderContent = () => {
    switch (activeTab) {
      case "bots": return <BotManagement />;
      case "auto-reply": return <AutoReplyManagement />;
      case "rich-menu": return <RichMenuManagement />;
      case "imagemap": return <ImageMapEditor />;
      case "chat-logs": return <ChatLogs />;
      case "message": return <MessageSender />;
      case "templates": return <TemplateManagement />;
      case "shipping": return <ShippingLabel />;
      case "credit-line": return <CreditLineManagement />;
      case "history": return <MessageHistory history={history} bots={bots} />;
      case "guide": return <UserGuide />;
      case "admin": return <AdminPanel />;
      case "settings": return <AccountSettings />;
      default: return <BotManagement />;
    }
  };

  return (
    <DashboardLayout activeTab={activeTab} onTabChange={setActiveTab} onLogout={handleLogout}>
      <div className="animate-fade-in">{renderContent()}</div>
    </DashboardLayout>
  );
};

export default Index;
