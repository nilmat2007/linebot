import React, { useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Send } from "lucide-react";
import { FlexMessageInlinePreview } from './FlexMessagePreview';
import '../styles/flex-message.css';

interface MessageData {
  type: 'text' | 'image' | 'sticker' | 'flex' | 'imagemap';
  // For text
  text?: string;
  // For image
  originalContentUrl?: string;
  previewImageUrl?: string;
  // For sticker
  packageId?: string;
  stickerId?: string;
  // For flex
  altText?: string;
  contents?: any;
  // For imagemap
  baseUrl?: string;
  baseSize?: { width: number; height: number };
  actions?: Array<any>;
  // Quick Reply
  quickReply?: {
    items: Array<{
      type: string;
      imageUrl?: string;
      action: {
        type: string;
        label: string;
        text?: string;
        data?: string;
        uri?: string;
      };
    }>;
  };
}

interface LineChatPreviewProps {
  messages: MessageData[];
  botName?: string;
  botAvatar?: string;
  title?: string;
  showHeader?: boolean;
  className?: string;
}

export const LineChatPreview: React.FC<LineChatPreviewProps> = ({
  messages,
  botName = "LINE Bot",
  botAvatar,
  title = "ตัวอย่างการแสดงผล",
  showHeader = true,
  className = "",
}) => {
  const formatTime = () => {
    return new Date().toLocaleTimeString('th-TH', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  };

  const renderMessage = (msg: MessageData, index: number) => {
    switch (msg.type) {
      case 'text':
        return <TextMessage key={index} text={msg.text || ''} time={formatTime()} />;
      case 'image':
        return <ImageMessage key={index} url={msg.originalContentUrl || msg.previewImageUrl || ''} time={formatTime()} />;
      case 'sticker':
        return <StickerMessage key={index} packageId={msg.packageId || ''} stickerId={msg.stickerId || ''} time={formatTime()} />;
      case 'flex':
        return <FlexMessage key={index} contents={msg.contents} altText={msg.altText} time={formatTime()} />;
      case 'imagemap':
        return <ImagemapMessage key={index} baseUrl={msg.baseUrl} baseSize={msg.baseSize} actions={msg.actions} altText={msg.altText} time={formatTime()} />;
      default:
        return null;
    }
  };

  // Get quick reply from the last message only
  const lastMessage = messages[messages.length - 1];
  const quickReplies = lastMessage?.quickReply?.items || [];

  return (
    <Card className={`overflow-hidden ${className}`}>
      {showHeader && (
        <CardHeader className="pb-2 pt-3">
          <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        </CardHeader>
      )}
      <CardContent className={showHeader ? "p-0" : "p-0"}>
        {/* LINE Chat Container */}
        <div className="bg-[#7494C0] rounded-lg overflow-hidden">
          {/* Chat Header */}
          <div className="bg-[#5B7BA4] px-4 py-3 flex items-center gap-3">
            <Avatar className="w-10 h-10 border-2 border-white/30">
              {botAvatar ? (
                <AvatarImage src={botAvatar} alt={botName} />
              ) : null}
              <AvatarFallback className="bg-[#06C755] text-white text-sm font-semibold">
                {botName.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <p className="text-white font-medium text-sm">{botName}</p>
              <p className="text-white/70 text-xs">ออนไลน์</p>
            </div>
          </div>

          {/* Messages Area */}
          <div className="p-4 space-y-3 min-h-[200px] max-h-[400px] overflow-y-auto">
            {messages.length === 0 ? (
              <div className="text-center text-white/60 py-8">
                <p className="text-sm">ไม่มีข้อความที่จะแสดง</p>
              </div>
            ) : (
              messages.map((msg, index) => (
                <div key={index} className="flex items-end gap-2">
                  {index === 0 && (
                    <Avatar className="w-8 h-8 shrink-0">
                      {botAvatar ? (
                        <AvatarImage src={botAvatar} alt={botName} />
                      ) : null}
                      <AvatarFallback className="bg-[#06C755] text-white text-xs">
                        {botName.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                  )}
                  {index > 0 && <div className="w-8 shrink-0" />}
                  <div className="flex-1 max-w-[85%]">
                    {renderMessage(msg, index)}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Quick Replies */}
          {quickReplies.length > 0 && (
            <div className="px-4 pb-3 -mt-1">
              <div className="flex gap-2 flex-wrap">
                {quickReplies.map((qr, index) => (
                  <button
                    key={index}
                    className="flex items-center gap-2 bg-white rounded-full px-4 py-2 text-sm text-[#06C755] border border-[#06C755] hover:bg-[#06C755] hover:text-white transition-colors"
                  >
                    {qr.imageUrl && (
                      <img src={qr.imageUrl} alt="" className="w-5 h-5 rounded-full object-cover" />
                    )}
                    <span>{qr.action.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input Area */}
          <div className="bg-white px-3 py-2 flex items-center gap-2">
            <div className="flex-1 bg-gray-100 rounded-full px-4 py-2">
              <span className="text-sm text-gray-400">Aa</span>
            </div>
            <button className="w-8 h-8 bg-[#06C755] rounded-full flex items-center justify-center">
              <Send className="w-4 h-4 text-white" />
            </button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

// Text Message Component
const TextMessage: React.FC<{ text: string; time: string }> = ({ text, time }) => {
  if (!text) {
    return (
      <div className="bg-white rounded-2xl rounded-bl-md px-4 py-2 shadow-sm inline-block">
        <p className="text-sm text-gray-400 italic">ไม่มีข้อความ</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl rounded-bl-md px-4 py-2 shadow-sm inline-block">
      <p className="text-sm text-gray-800 whitespace-pre-wrap break-words">{text}</p>
      <p className="text-[10px] text-gray-400 mt-1">{time}</p>
    </div>
  );
};

// Image Message Component
const ImageMessage: React.FC<{ url: string; time: string }> = ({ url, time }) => {
  if (!url) {
    return (
      <div className="bg-white rounded-2xl rounded-bl-md p-4 shadow-sm inline-block">
        <div className="w-48 h-32 bg-gray-200 rounded-lg flex items-center justify-center">
          <span className="text-gray-400 text-sm">ไม่มีรูปภาพ</span>
        </div>
        <p className="text-[10px] text-gray-400 mt-1">{time}</p>
      </div>
    );
  }

  return (
    <div className="inline-block">
      <div className="rounded-2xl rounded-bl-md overflow-hidden shadow-sm max-w-[200px]">
        <img
          src={url}
          alt="Image message"
          className="w-full h-auto object-cover"
          onError={(e) => {
            e.currentTarget.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect fill="%23ddd" width="100" height="100"/><text x="50%" y="50%" text-anchor="middle" dy=".3em" fill="%23999" font-size="12">รูปภาพ</text></svg>';
          }}
        />
      </div>
      <p className="text-[10px] text-white/70 mt-1">{time}</p>
    </div>
  );
};

// Sticker Message Component
const StickerMessage: React.FC<{ packageId: string; stickerId: string; time: string }> = ({ packageId, stickerId, time }) => {
  if (!packageId || !stickerId) {
    return (
      <div className="inline-block">
        <div className="w-24 h-24 bg-white rounded-2xl rounded-bl-md flex items-center justify-center shadow-sm">
          <span className="text-gray-400 text-xs">สติกเกอร์</span>
        </div>
        <p className="text-[10px] text-white/70 mt-1">{time}</p>
      </div>
    );
  }

  const stickerUrl = `https://stickershop.line-scdn.net/stickershop/v1/sticker/${stickerId}/android/sticker.png`;

  return (
    <div className="inline-block">
      <img
        src={stickerUrl}
        alt="Sticker"
        className="w-24 h-24 object-contain"
        onError={(e) => {
          e.currentTarget.style.display = 'none';
          const parent = e.currentTarget.parentElement;
          if (parent) {
            parent.innerHTML = `<div class="w-24 h-24 bg-white rounded-2xl flex items-center justify-center shadow-sm"><span class="text-gray-400 text-xs">สติกเกอร์</span></div><p class="text-[10px] text-white/70 mt-1">${time}</p>`;
          }
        }}
      />
      <p className="text-[10px] text-white/70 mt-1">{time}</p>
    </div>
  );
};

// Flex Message Component - uses unified FlexMessageInlinePreview
const FlexMessage: React.FC<{ contents: any; altText?: string; time: string }> = ({ contents, altText, time }) => {
  if (!contents) {
    return (
      <div className="bg-white rounded-2xl rounded-bl-md px-4 py-3 shadow-sm inline-block">
        <Badge variant="secondary" className="mb-1">FLEX</Badge>
        <p className="text-sm text-gray-400">{altText || 'ไม่มีข้อมูล Flex Message'}</p>
        <p className="text-[10px] text-gray-400 mt-1">{time}</p>
      </div>
    );
  }

  return (
    <div className="inline-block max-w-full">
      <FlexMessageInlinePreview 
        contents={contents} 
        altText={altText}
      />
      <p className="text-[10px] text-white/70 mt-1">{time}</p>
    </div>
  );
};

// ImageMap Message Component
const ImagemapMessage: React.FC<{ baseUrl?: string; baseSize?: { width: number; height: number }; actions?: any[]; altText?: string; time: string }> = ({ baseUrl, baseSize, actions = [], altText, time }) => {
  if (!baseUrl) {
    return (
      <div className="bg-white rounded-2xl rounded-bl-md px-4 py-3 shadow-sm inline-block">
        <Badge variant="secondary" className="mb-1">IMAGEMAP</Badge>
        <p className="text-sm text-gray-400">{altText || 'ไม่มีข้อมูล ImageMap'}</p>
        <p className="text-[10px] text-gray-400 mt-1">{time}</p>
      </div>
    );
  }
  const w = baseSize?.width || 1040;
  const h = baseSize?.height || 1040;
  return (
    <div className="inline-block">
      <div className="relative rounded-2xl rounded-bl-md overflow-hidden shadow-sm max-w-[240px]">
        <img src={`${baseUrl}/700`} alt={altText || 'ImageMap'} className="block w-full h-auto"
          onError={(e) => { (e.currentTarget as HTMLImageElement).src = '/placeholder.svg'; }} />
        {actions.map((a, i) => a.area && (
          <div key={i} className="absolute border border-[#06C755]/60 bg-[#06C755]/10"
            style={{ left: `${(a.area.x / w) * 100}%`, top: `${(a.area.y / h) * 100}%`, width: `${(a.area.width / w) * 100}%`, height: `${(a.area.height / h) * 100}%` }} />
        ))}
      </div>
      <p className="text-[10px] text-white/70 mt-1">{time} · {actions.length} actions</p>
    </div>
  );
};

export default LineChatPreview;
