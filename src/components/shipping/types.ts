export interface OrderItem {
  name: string;
  quantity: number;
  price: number;
}

export interface SavedOrder {
  id: string;
  order_number: string;
  order_date: string;
  customer_name: string;
  phone: string;
  address: string;
  total_amount: number;
  status: string;
}

export interface SavedCustomer {
  id: string;
  name: string;
  phone_number: string;
  notes: string;
}

export interface SavedProduct {
  id: string;
  name: string;
}

export const statusConfig: Record<string, { label: string; emoji: string; color: string; bgClass: string }> = {
  pending: { label: 'รอดำเนินการ', emoji: '⏳', color: '#FFA500', bgClass: 'bg-amber-500/10 text-amber-600' },
  processing: { label: 'กำลังดำเนินการ', emoji: '🔄', color: '#3B82F6', bgClass: 'bg-blue-500/10 text-blue-600' },
  shipped: { label: 'จัดส่งแล้ว', emoji: '🚚', color: '#8B5CF6', bgClass: 'bg-purple-500/10 text-purple-600' },
  delivered: { label: 'ส่งถึงแล้ว', emoji: '✅', color: '#10B981', bgClass: 'bg-emerald-500/10 text-emerald-600' },
  cancelled: { label: 'ยกเลิก', emoji: '❌', color: '#EF4444', bgClass: 'bg-red-500/10 text-red-600' },
};

export const getStatusLabel = (status: string): string => {
  return statusConfig[status]?.label || status;
};
