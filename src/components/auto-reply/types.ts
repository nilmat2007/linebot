 // Auto Reply Types
 
 export interface AutoReply {
   id: string;
   bot_id: string;
   name: string;
   trigger_type: 'keyword' | 'postback' | 'follow' | 'unfollow';
   trigger_keywords: string[];
   match_type: 'exact' | 'contains' | 'starts_with';
   response_type: 'text' | 'image' | 'sticker' | 'flex' | 'imagemap';
   response_content: any;
   is_active: boolean;
   priority: number;
 }
 
 export interface Bot {
   id: string;
   name: string;
   avatar_url: string | null;
 }
 
 export interface Template {
   id: string;
   name: string;
   type: string;
   content: string;
   alt_text: string | null;
 }
 
 export interface SavedQuickReply {
   id: string;
   name: string;
   quick_replies: QuickReplyItem[];
 }
 
 export interface QuickReplyItem {
   type: 'action';
   imageUrl?: string;
   action: {
     type: 'message' | 'postback' | 'uri';
     label: string;
     text?: string;
     data?: string;
     uri?: string;
   };
 }
 
 export interface MessageItem {
   id: string;
   type: 'text' | 'image' | 'sticker' | 'flex' | 'imagemap';
   content: any;
   quickReply?: QuickReplyItem[];
 }
 
export const responseTypeIcons = {
  text: 'MessageSquare',
  image: 'Image',
  sticker: 'Smile',
  flex: 'Layout',
  imagemap: 'Map',
};
 
 export const triggerTypeLabels = {
   keyword: 'Keyword',
   postback: 'Postback',
   follow: 'Follow',
   unfollow: 'Unfollow',
 };
 
 export const matchTypeLabels = {
   exact: 'ตรงทั้งหมด',
   contains: 'มีคำนี้',
   starts_with: 'ขึ้นต้นด้วย',
 };
 
 export const triggerTypeDescriptions = {
   keyword: 'ตอบกลับเมื่อพิมพ์ข้อความที่ตรงกับ Keywords',
   postback: 'ตอบกลับเมื่อกดปุ่มใน Rich Menu หรือ Quick Reply',
   follow: 'ตอบกลับเมื่อเพิ่มเพื่อน (ใช้ร่วมกับ Welcome Template)',
   unfollow: 'ทำงานเมื่อผู้ใช้บล็อกบอท',
 };
 
 export const generateId = () => Math.random().toString(36).substr(2, 9);