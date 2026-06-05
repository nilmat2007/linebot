import React, { useEffect, useRef, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Layout, AlertCircle } from "lucide-react";
import { flex2html } from '@/lib/flex2html';
import '../styles/flex-message.css';

interface FlexMessagePreviewProps {
  flexData: any;
  title?: string;
  showCard?: boolean;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'inline' | 'chat';
}

export const FlexMessagePreview: React.FC<FlexMessagePreviewProps> = ({ 
  flexData, 
  title = "ตัวอย่าง Flex Message",
  showCard = true,
  className = "",
  size = 'md',
  variant = 'default'
}) => {
  const previewRef = useRef<HTMLDivElement>(null);
  const previewId = useMemo(() => `flex-preview-${Math.random().toString(36).substr(2, 9)}`, []);

  useEffect(() => {
    if (previewRef.current && flexData) {
      try {
        // Clear previous content
        previewRef.current.innerHTML = '';
        
        let dataToRender = flexData;
        
        // Parse string if needed
        if (typeof flexData === 'string') {
          dataToRender = JSON.parse(flexData);
        }
        
        // Ensure we have the correct structure
        let finalData: any;
        if (dataToRender?.type === 'flex') {
          finalData = dataToRender;
        } else if (dataToRender?.type === 'bubble' || dataToRender?.type === 'carousel') {
          finalData = { type: 'flex', contents: dataToRender };
        } else {
          finalData = { type: 'flex', contents: dataToRender };
        }
        
        // Render using flex2html
        flex2html(previewRef.current.id, finalData);
      } catch (error) {
        console.error('Error rendering Flex message preview:', error);
        if (previewRef.current) {
          previewRef.current.innerHTML = `
            <div class="flex-error-message">
              <div class="flex items-center gap-2 text-destructive">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                <span>ไม่สามารถแสดงตัวอย่างได้: JSON format ไม่ถูกต้อง</span>
              </div>
            </div>
          `;
        }
      }
    }
  }, [flexData, previewId]);

  // Size classes
  const sizeClasses = {
    sm: 'flex-preview-sm',
    md: 'flex-preview-md',
    lg: 'flex-preview-lg'
  };

  // Variant classes
  const variantClasses = {
    default: 'flex-preview-default',
    inline: 'flex-preview-inline line-flex-preview',
    chat: 'flex-preview-chat line-flex-preview'
  };

  if (!flexData) {
    const emptyContent = (
      <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
        <Layout className="w-12 h-12 mb-3 opacity-30" />
        <p className="text-sm">ไม่มีข้อมูล Flex Message ให้แสดง</p>
      </div>
    );

    if (!showCard) {
      return emptyContent;
    }

    return (
      <Card className={className}>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Layout className="w-4 h-4 text-primary" />
            {title}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {emptyContent}
        </CardContent>
      </Card>
    );
  }

  const previewContent = (
    <div className={`flex-preview-container ${sizeClasses[size]} ${variantClasses[variant]}`}>
      <div 
        ref={previewRef}
        id={previewId}
        className="flex-message-preview"
      />
    </div>
  );

  if (!showCard) {
    return previewContent;
  }

  return (
    <Card className={`overflow-hidden ${className}`}>
      <CardHeader className="pb-3 bg-muted/30">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Layout className="w-4 h-4 text-primary" />
            {title}
          </CardTitle>
          <Badge variant="secondary" className="text-xs">
            FLEX
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {previewContent}
      </CardContent>
    </Card>
  );
};

// Inline preview component for chat views
export const FlexMessageInlinePreview: React.FC<{
  contents: any;
  altText?: string;
  className?: string;
}> = ({ contents, altText, className }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const previewId = useMemo(() => `flex-inline-${Math.random().toString(36).substr(2, 9)}`, []);

  useEffect(() => {
    if (containerRef.current && contents) {
      try {
        containerRef.current.innerHTML = '';
        
        let parsedContents = contents;
        if (typeof contents === 'string') {
          parsedContents = JSON.parse(contents);
        }

        const flexData = {
          type: 'flex',
          contents: parsedContents
        };

        flex2html(containerRef.current.id, flexData);
      } catch (error) {
        console.error('Error rendering Flex message:', error);
        if (containerRef.current) {
          containerRef.current.innerHTML = `
            <div class="bg-white rounded-lg p-3 text-sm text-gray-500">
              ${altText || 'Flex Message'}
            </div>
          `;
        }
      }
    }
  }, [contents, altText, previewId]);

  if (!contents) {
    return (
      <div className="bg-white rounded-2xl rounded-bl-md px-4 py-3 shadow-sm inline-block">
        <Badge variant="secondary" className="mb-1">FLEX</Badge>
        <p className="text-sm text-gray-400">{altText || 'ไม่มีข้อมูล Flex Message'}</p>
      </div>
    );
  }

  return (
    <div className={`inline-block max-w-full ${className || ''}`}>
      <div 
        ref={containerRef}
        id={previewId}
        className="flex-message-preview line-flex-preview"
      />
    </div>
  );
};

export default FlexMessagePreview;
