import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Plus, Trash2, User, MapPin, Phone, ShoppingCart } from "lucide-react";
import { statusConfig, getStatusLabel } from "./types";
import type { OrderItem, SavedCustomer, SavedProduct } from "./types";

interface OrderDetailsFormProps {
  isNewOrder: boolean;
  isEditMode: boolean;
  orderNumber: string;
  orderDate: string;
  customerName: string;
  phone: string;
  address: string;
  currentStatus: string;
  items: OrderItem[];
  customers: SavedCustomer[];
  products: SavedProduct[];
  selectedCustomerId: string;
  itemName: string;
  itemQuantity: number;
  itemPrice: number;
  onOrderNumberChange: (v: string) => void;
  onOrderDateChange: (v: string) => void;
  onCustomerNameChange: (v: string) => void;
  onPhoneChange: (v: string) => void;
  onAddressChange: (v: string) => void;
  onCustomerSelect: (id: string) => void;
  onProductSelect: (name: string) => void;
  onItemNameChange: (v: string) => void;
  onItemQuantityChange: (v: number) => void;
  onItemPriceChange: (v: number) => void;
  onAddItem: () => void;
  onRemoveItem: (index: number) => void;
}

export const OrderDetailsForm: React.FC<OrderDetailsFormProps> = ({
  isNewOrder, isEditMode, orderNumber, orderDate, customerName, phone, address,
  currentStatus, items, customers, products, selectedCustomerId,
  itemName, itemQuantity, itemPrice,
  onOrderNumberChange, onOrderDateChange, onCustomerNameChange, onPhoneChange,
  onAddressChange, onCustomerSelect, onProductSelect,
  onItemNameChange, onItemQuantityChange, onItemPriceChange, onAddItem, onRemoveItem,
}) => {
  const editable = isNewOrder || isEditMode;
  const total = items.reduce((sum, item) => sum + item.quantity * item.price, 0);

  const customerOptions = customers.map((c) => ({
    value: c.id,
    label: `${c.name}${c.phone_number ? ` (${c.phone_number})` : ''}`,
  }));

  const productOptions = products.map((p) => ({
    value: p.name,
    label: p.name,
  }));

  return (
    <div className="space-y-4">
      {/* Customer Info */}
      <div className="rounded-xl border bg-card overflow-hidden">
        <div className="px-5 py-3 bg-gradient-to-r from-primary/5 to-transparent border-b">
          <h3 className="font-semibold flex items-center gap-2 text-sm">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
              <User className="w-3.5 h-3.5 text-primary" />
            </div>
            ข้อมูลลูกค้า
          </h3>
        </div>

        <div className="p-5 space-y-3.5">
          {editable && customers.length > 0 && (
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">เลือกลูกค้าที่บันทึกไว้</Label>
              <SearchableSelect
                options={customerOptions}
                value={selectedCustomerId}
                onValueChange={onCustomerSelect}
                placeholder="เลือกลูกค้า..."
                searchPlaceholder="ค้นหาลูกค้า..."
                triggerClassName="h-9"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">เลขคำสั่งซื้อ</Label>
              <Input value={orderNumber} onChange={(e) => onOrderNumberChange(e.target.value)} disabled={!isNewOrder} className="h-9 font-mono" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">วันที่</Label>
              <Input value={orderDate} onChange={(e) => onOrderDateChange(e.target.value)} disabled={!editable} className="h-9" />
            </div>
          </div>

          {!isNewOrder && (
            <div className="flex items-center gap-2">
              <Label className="text-xs">สถานะ:</Label>
              <Badge className={`${statusConfig[currentStatus]?.bgClass || ''} border-0`}>
                {statusConfig[currentStatus]?.emoji} {getStatusLabel(currentStatus)}
              </Badge>
            </div>
          )}

          <div className="space-y-1.5">
            <Label className="text-xs flex items-center gap-1"><User className="w-3 h-3" /> ชื่อผู้รับ</Label>
            <Input value={customerName} onChange={(e) => onCustomerNameChange(e.target.value)} placeholder="ชื่อ-นามสกุล" disabled={!editable} className="h-9" />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs flex items-center gap-1"><Phone className="w-3 h-3" /> เบอร์โทร</Label>
            <Input value={phone} onChange={(e) => onPhoneChange(e.target.value)} placeholder="0xx-xxx-xxxx" disabled={!editable} className="h-9" />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs flex items-center gap-1"><MapPin className="w-3 h-3" /> ที่อยู่จัดส่ง</Label>
            <Textarea value={address} onChange={(e) => onAddressChange(e.target.value)} placeholder="ที่อยู่เต็ม" rows={2} disabled={!editable} className="text-sm" />
          </div>
        </div>
      </div>

      {/* Items */}
      <div className="rounded-xl border bg-card overflow-hidden">
        <div className="px-5 py-3 bg-gradient-to-r from-primary/5 to-transparent border-b flex items-center justify-between">
          <h3 className="font-semibold flex items-center gap-2 text-sm">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
              <ShoppingCart className="w-3.5 h-3.5 text-primary" />
            </div>
            รายการสินค้า
          </h3>
          {items.length > 0 && (
            <Badge variant="secondary" className="text-xs">{items.length} รายการ</Badge>
          )}
        </div>

        <div className="p-5 space-y-4">
          {editable && (
            <>
              {products.length > 0 && (
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">เลือกสินค้าที่บันทึกไว้</Label>
                  <SearchableSelect
                    options={productOptions}
                    value=""
                    onValueChange={onProductSelect}
                    placeholder="เลือกสินค้า..."
                    searchPlaceholder="ค้นหาสินค้า..."
                    triggerClassName="h-9"
                  />
                </div>
              )}

              <div className="space-y-2">
                <Input value={itemName} onChange={(e) => onItemNameChange(e.target.value)} placeholder="ชื่อสินค้า" className="h-9" />
                <div className="grid grid-cols-3 gap-2">
                  <div className="space-y-1">
                    <Label className="text-[10px] text-muted-foreground">จำนวน</Label>
                    <Input type="number" value={itemQuantity} onChange={(e) => onItemQuantityChange(Number(e.target.value))} min={1} className="h-9" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px] text-muted-foreground">ราคา/ชิ้น</Label>
                    <Input type="number" value={itemPrice} onChange={(e) => onItemPriceChange(Number(e.target.value))} min={0} className="h-9" />
                  </div>
                  <div className="flex items-end">
                    <Button onClick={onAddItem} size="sm" className="w-full h-9 gap-1">
                      <Plus className="w-3.5 h-3.5" /> เพิ่ม
                    </Button>
                  </div>
                </div>
              </div>
            </>
          )}

          {items.length > 0 ? (
            <div className="rounded-lg border overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/50">
                    <th className="text-left p-2.5 font-medium text-xs">สินค้า</th>
                    <th className="text-center p-2.5 font-medium w-16 text-xs">จำนวน</th>
                    <th className="text-right p-2.5 font-medium w-24 text-xs">ราคา</th>
                    {editable && <th className="w-10"></th>}
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, i) => (
                    <tr key={i} className="border-t hover:bg-muted/20 transition-colors">
                      <td className="p-2.5 text-sm">{item.name}</td>
                      <td className="text-center p-2.5 text-sm">{item.quantity}</td>
                      <td className="text-right p-2.5 font-medium text-sm">฿{(item.quantity * item.price).toLocaleString()}</td>
                      {editable && (
                        <td className="p-1">
                          <Button variant="ghost" size="icon" className="h-7 w-7 hover:bg-destructive/10 hover:text-destructive" onClick={() => onRemoveItem(i)}>
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="bg-primary/5 border-t p-3 flex justify-between items-center">
                <span className="font-medium text-sm">ยอดรวม</span>
                <span className="font-bold text-lg text-primary">฿{total.toLocaleString()}</span>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground text-sm border border-dashed rounded-xl bg-muted/10">
              <ShoppingCart className="w-8 h-8 mx-auto mb-2 text-muted-foreground/30" />
              ยังไม่มีรายการสินค้า
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
