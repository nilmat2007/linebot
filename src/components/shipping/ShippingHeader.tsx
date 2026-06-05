import { Package, Clock, Truck, CheckCircle, XCircle, ShoppingBag } from "lucide-react";
import type { SavedOrder } from "./types";
import { statusConfig } from "./types";

interface ShippingHeaderProps {
  orders: SavedOrder[];
}

export const ShippingHeader: React.FC<ShippingHeaderProps> = ({ orders }) => {
  const stats = [
    { label: 'ทั้งหมด', value: orders.length, icon: ShoppingBag, color: 'bg-primary/10 text-primary' },
    { label: 'รอดำเนินการ', value: orders.filter(o => o.status === 'pending').length, icon: Clock, color: statusConfig.pending.bgClass },
    { label: 'กำลังดำเนินการ', value: orders.filter(o => o.status === 'processing').length, icon: Package, color: statusConfig.processing.bgClass },
    { label: 'จัดส่งแล้ว', value: orders.filter(o => o.status === 'shipped').length, icon: Truck, color: statusConfig.shipped.bgClass },
    { label: 'ส่งถึงแล้ว', value: orders.filter(o => o.status === 'delivered').length, icon: CheckCircle, color: statusConfig.delivered.bgClass },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center shadow-sm">
            <Package className="w-5 h-5 text-primary" />
          </div>
          ใบปะหน้าคำสั่งซื้อ
        </h1>
        <p className="text-sm text-muted-foreground mt-1.5 ml-[52px]">จัดการคำสั่งซื้อและพิมพ์ใบปะหน้าสำหรับจัดส่ง</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border bg-card p-3.5 flex items-center gap-3 card-hover"
          >
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${stat.color} shadow-sm`}>
              <stat.icon className="w-4.5 h-4.5" />
            </div>
            <div>
              <p className="text-xl font-bold leading-none">{stat.value}</p>
              <p className="text-[11px] text-muted-foreground mt-1">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
