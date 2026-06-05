// Message Sender types

export interface Message {
  id: string;
  type: 'text' | 'flex' | 'image' | 'imagemap';
  content: string;
  altText?: string;
  quickReplies: QuickReply[];
}

export interface QuickReply {
  id: string;
  type: 'message' | 'uri' | 'postback';
  label: string;
  value: string;
  data?: string; // For postback action
  imageUrl?: string;
}

export interface OrderForm {
  customerNotes: string;
  products: OrderProduct[];
  customerName: string;
  phone: string;
  address: string;
  orderNumber: string;
}

export interface OrderProduct {
  id: string;
  name: string;
  quantity: number;
  price: number;
}

export interface TrackingForm {
  date: string;
  trackingNumber: string;
  recipientName: string;
  phoneNumber: string;
  customerNotes: string;
  heroImage: string;
  carrier: string;
}

export interface NewRecipient {
  name: string;
  line_id: string;
  type: 'user' | 'group';
}
