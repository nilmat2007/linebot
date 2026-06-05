import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { MessageSquare, Send, Phone, Video, MoreHorizontal } from "lucide-react";

interface Message {
  id: string;
  type: 'text' | 'flex' | 'image' | 'imagemap';
  content: string;
  timestamp: Date;
  isBot: boolean;
  isRead: boolean;
}

const mockMessages: Message[] = [
  {
    id: '1',
    type: 'text',
    content: 'สวัสดีครับ! ยินดีต้อนรับสู่ระบบ LINE Bot Management',
    timestamp: new Date(Date.now() - 30000),
    isBot: true,
    isRead: true
  },
  {
    id: '2',
    type: 'text',
    content: 'ขอบคุณครับ',
    timestamp: new Date(Date.now() - 20000),
    isBot: false,
    isRead: true
  },
  {
    id: '3',
    type: 'flex',
    content: 'Flex Message: การ์ดแนะนำบริการ',
    timestamp: new Date(Date.now() - 10000),
    isBot: true,
    isRead: true
  },
  {
    id: '4',
    type: 'text',
    content: 'มีอะไรให้ช่วยเหลือไหมครับ?',
    timestamp: new Date(Date.now() - 5000),
    isBot: true,
    isRead: false
  }
];

export const ChatPreview = () => {
  const [messages] = useState<Message[]>(mockMessages);

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('th-TH', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    });
  };

  return (
    <Card className="max-w-md mx-auto bg-gradient-card shadow-lg border-0">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          {/* Chat Header */}
          <div className="flex items-center gap-3">
            <Avatar className="w-10 h-10 bg-gradient-primary">
              <AvatarFallback className="text-primary-foreground font-semibold">
                Bot
              </AvatarFallback>
            </Avatar>
            <div>
              <CardTitle className="text-lg">LINE Bot</CardTitle>
              <p className="text-sm text-success">ออนไลน์</p>
            </div>
          </div>
          
          {/* Chat Actions */}
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" className="w-8 h-8 p-0">
              <Phone className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" className="w-8 h-8 p-0">
              <Video className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" className="w-8 h-8 p-0">
              <MoreHorizontal className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {/* Messages Area */}
        <div className="h-96 overflow-y-auto px-4 pb-4 space-y-3 bg-muted/30">
          {messages.map((message, index) => (
            <div
              key={message.id}
              className={`flex ${message.isBot ? 'justify-start' : 'justify-end'} animate-fade-in`}
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <div className={`max-w-[80%] ${message.isBot ? 'order-2' : 'order-1'}`}>
                {/* Message Bubble */}
                <div
                  className={`
                    px-3 py-2 rounded-2xl relative
                    ${message.isBot 
                      ? 'bg-card border shadow-sm rounded-bl-md ml-2' 
                      : 'bg-gradient-primary text-primary-foreground rounded-br-md mr-2'
                    }
                  `}
                >
                  {/* Message Type Badge */}
                  {message.type !== 'text' && (
                    <Badge 
                      variant="secondary" 
                      className="mb-1 text-xs"
                    >
                      {message.type.toUpperCase()}
                    </Badge>
                  )}
                  
                  {/* Message Content */}
                  <p className="text-sm leading-relaxed">
                    {message.content}
                  </p>
                  
                  {/* Timestamp */}
                  <div className={`
                    text-xs mt-1 flex items-center gap-1
                    ${message.isBot ? 'text-muted-foreground' : 'text-primary-foreground/80'}
                  `}>
                    <span>{formatTime(message.timestamp)}</span>
                    {!message.isBot && (
                      <div className="flex">
                        <div className={`w-1 h-1 rounded-full ${message.isRead ? 'bg-blue-400' : 'bg-primary-foreground/60'}`} />
                        <div className={`w-1 h-1 rounded-full ml-0.5 ${message.isRead ? 'bg-blue-400' : 'bg-primary-foreground/60'}`} />
                      </div>
                    )}
                  </div>
                </div>

                {/* Avatar for bot messages */}
                {message.isBot && (
                  <Avatar className="w-6 h-6 bg-gradient-primary order-1 mt-auto">
                    <AvatarFallback className="text-xs text-primary-foreground">
                      B
                    </AvatarFallback>
                  </Avatar>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Input Area */}
        <div className="px-4 py-3 bg-card border-t">
          <div className="flex items-center gap-2">
            <div className="flex-1 bg-muted rounded-full px-4 py-2">
              <span className="text-sm text-muted-foreground">พิมพ์ข้อความ...</span>
            </div>
            <Button size="sm" className="rounded-full w-8 h-8 p-0 bg-gradient-primary shadow-md">
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};