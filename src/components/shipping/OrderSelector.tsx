import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Search, X, Plus, Edit, RefreshCw, ListFilter } from "lucide-react";
import { statusConfig, getStatusLabel } from "./types";
import type { SavedOrder } from "./types";

interface OrderSelectorProps {
  orders: SavedOrder[];
  filteredOrders: SavedOrder[];
  selectedOrderId: string;
  searchQuery: string;
  dateFilter: string;
  statusFilter: string;
  isNewOrder: boolean;
  isEditMode: boolean;
  onSearchChange: (q: string) => void;
  onDateFilterChange: (d: string) => void;
  onStatusFilterChange: (s: string) => void;
  onClearFilters: () => void;
  onSelectOrder: (id: string) => void;
  onCreateNew: () => void;
  onEnableEdit: () => void;
  onChangeStatus: () => void;
}

export const OrderSelector: React.FC<OrderSelectorProps> = ({
  orders,
  filteredOrders,
  selectedOrderId,
  searchQuery,
  dateFilter,
  statusFilter,
  isNewOrder,
  isEditMode,
  onSearchChange,
  onDateFilterChange,
  onStatusFilterChange,
  onClearFilters,
  onSelectOrder,
  onCreateNew,
  onEnableEdit,
  onChangeStatus,
}) => {
  const hasFilters = searchQuery || dateFilter || statusFilter !== "all";

  const statusOptions = [
    { value: "all", label: "ทุกสถานะ" },
    ...Object.entries(statusConfig).map(([key, cfg]) => ({
      value: key,
      label: `${cfg.emoji} ${cfg.label}`,
    })),
  ];

  const orderOptions = filteredOrders.map((order) => ({
    value: order.id,
    label: `${order.order_number} - ${order.customer_name}`,
    description: getStatusLabel(order.status),
  }));

  return (
    <div className="rounded-xl border bg-card overflow-hidden">
      {/* Top Bar */}
      <div className="flex items-center justify-between p-4 bg-gradient-to-r from-primary/5 to-transparent border-b">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <ListFilter className="w-4 h-4 text-primary" />
          คำสั่งซื้อ
        </h2>
        <div className="flex gap-1.5">
          {!isNewOrder && !isEditMode && selectedOrderId && (
            <>
              <Button onClick={onEnableEdit} size="sm" variant="outline" className="gap-1.5 h-8 text-xs hover:border-primary/30">
                <Edit className="w-3.5 h-3.5" />
                แก้ไข
              </Button>
              <Button onClick={onChangeStatus} size="sm" variant="outline" className="gap-1.5 h-8 text-xs hover:border-primary/30">
                <RefreshCw className="w-3.5 h-3.5" />
                สถานะ
              </Button>
            </>
          )}
          <Button onClick={onCreateNew} size="sm" className="gap-1.5 h-8 text-xs">
            <Plus className="w-3.5 h-3.5" />
            สร้างใหม่
          </Button>
        </div>
      </div>

      <div className="p-4 space-y-3">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="ค้นหาชื่อลูกค้าหรือเลขคำสั่งซื้อ..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9 h-10"
          />
        </div>

        {/* Filters */}
        <div className="grid grid-cols-2 gap-2">
          <Input
            type="date"
            value={dateFilter}
            onChange={(e) => onDateFilterChange(e.target.value)}
            className="h-9"
          />
          <SearchableSelect
            options={statusOptions}
            value={statusFilter}
            onValueChange={onStatusFilterChange}
            placeholder="ทุกสถานะ"
            searchPlaceholder="ค้นหาสถานะ..."
            triggerClassName="h-9"
          />
        </div>

        {hasFilters && (
          <div className="flex items-center justify-between bg-muted/30 rounded-lg px-3 py-1.5">
            <span className="text-xs text-muted-foreground">
              แสดง {filteredOrders.length} จาก {orders.length} คำสั่งซื้อ
            </span>
            <Button variant="ghost" size="sm" onClick={onClearFilters} className="h-6 text-xs gap-1 px-2 hover:text-destructive">
              <X className="w-3 h-3" /> ล้าง
            </Button>
          </div>
        )}

        {/* Order Select */}
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">เลือกคำสั่งซื้อ</Label>
          <SearchableSelect
            options={orderOptions}
            value={selectedOrderId}
            onValueChange={onSelectOrder}
            placeholder="เลือกคำสั่งซื้อที่บันทึกไว้..."
            searchPlaceholder="ค้นหาคำสั่งซื้อ..."
            emptyMessage="ไม่พบคำสั่งซื้อ"
            triggerClassName="h-10"
          />
        </div>
      </div>
    </div>
  );
};
