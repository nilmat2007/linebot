import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Printer, Save } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  ShippingHeader,
  OrderSelector,
  OrderDetailsForm,
  LabelPreview,
  statusConfig,
  type OrderItem,
  type SavedOrder,
  type SavedCustomer,
  type SavedProduct,
} from "@/components/shipping";

export const ShippingLabel = () => {
  const [orders, setOrders] = useState<SavedOrder[]>([]);
  const [customers, setCustomers] = useState<SavedCustomer[]>([]);
  const [products, setProducts] = useState<SavedProduct[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [isNewOrder, setIsNewOrder] = useState(true);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [showStatusDialog, setShowStatusDialog] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [currentStatus, setCurrentStatus] = useState("pending");

  const [searchQuery, setSearchQuery] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [orderNumber, setOrderNumber] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [items, setItems] = useState<OrderItem[]>([]);
  const [itemName, setItemName] = useState("");
  const [itemQuantity, setItemQuantity] = useState(1);
  const [itemPrice, setItemPrice] = useState(0);
  const [orderDate, setOrderDate] = useState(new Date().toLocaleDateString("th-TH"));

  useEffect(() => {
    loadOrders();
    loadCustomers();
    loadProducts();
  }, []);

  const loadOrders = async () => {
    const { data, error } = await supabase.from("orders").select("*").order("created_at", { ascending: false });
    if (!error) setOrders(data || []);
  };

  const loadCustomers = async () => {
    const { data, error } = await supabase.from("saved_customers").select("*").order("created_at", { ascending: false });
    if (!error) setCustomers(data || []);
  };

  const loadProducts = async () => {
    const { data, error } = await supabase.from("saved_products").select("*").order("created_at", { ascending: false });
    if (!error) setProducts(data || []);
  };

  const generateOrderNumber = async () => {
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const { data } = await supabase.from("orders").select("order_number").like("order_number", `ORD-${dateStr}%`).order("order_number", { ascending: false }).limit(1);
    if (!data || data.length === 0) return `ORD-${dateStr}-001`;
    const lastNumber = parseInt(data[0].order_number.split("-")[2]) || 0;
    return `ORD-${dateStr}-${String(lastNumber + 1).padStart(3, "0")}`;
  };

  const loadOrderDetails = async (orderId: string) => {
    const { data: order } = await supabase.from("orders").select("*").eq("id", orderId).single();
    const { data: orderItems } = await supabase.from("order_items").select("*").eq("order_id", orderId);
    if (order) {
      setOrderNumber(order.order_number);
      setOrderDate(order.order_date);
      setCustomerName(order.customer_name);
      setPhone(order.phone);
      setAddress(order.address);
      setItems((orderItems || []).map((i) => ({ name: i.item_name, quantity: i.quantity, price: Number(i.price) })));
      setCurrentStatus(order.status);
      setIsNewOrder(false);
      setIsEditMode(false);
    }
  };

  const handleSaveClick = () => {
    if (!orderNumber || !customerName || !phone || !address) { toast.error("กรุณากรอกข้อมูลให้ครบถ้วน"); return; }
    if (items.length === 0) { toast.error("กรุณาเพิ่มสินค้าอย่างน้อย 1 รายการ"); return; }
    setShowConfirmDialog(true);
  };

  const saveOrder = async () => {
    const totalAmount = items.reduce((s, i) => s + i.quantity * i.price, 0);

    if (isEditMode && selectedOrderId) {
      const { error } = await supabase.from("orders").update({ order_date: orderDate, customer_name: customerName, phone, address, total_amount: totalAmount, status: currentStatus }).eq("id", selectedOrderId);
      if (error) { toast.error("ไม่สามารถอัพเดทคำสั่งซื้อได้"); setShowConfirmDialog(false); return; }
      await supabase.from("order_items").delete().eq("order_id", selectedOrderId);
      await supabase.from("order_items").insert(items.map((i) => ({ order_id: selectedOrderId, item_name: i.name, quantity: i.quantity, price: i.price })));
      toast.success("อัพเดทคำสั่งซื้อสำเร็จ");
      setIsEditMode(false);
    } else {
      const { data: orderData, error } = await supabase.from("orders").insert({ order_number: orderNumber, order_date: orderDate, customer_name: customerName, phone, address, total_amount: totalAmount, status: "pending" }).select().single();
      if (error || !orderData) { toast.error("ไม่สามารถบันทึกคำสั่งซื้อได้"); setShowConfirmDialog(false); return; }
      await supabase.from("order_items").insert(items.map((i) => ({ order_id: orderData.id, item_name: i.name, quantity: i.quantity, price: i.price })));
      setSelectedOrderId(orderData.id);
      setCurrentStatus("pending");
      toast.success("บันทึกคำสั่งซื้อสำเร็จ");
    }

    setIsNewOrder(false);
    setShowConfirmDialog(false);
    loadOrders();
  };

  const createNewOrder = async () => {
    setSelectedOrderId("");
    setSelectedCustomerId("");
    setOrderNumber(await generateOrderNumber());
    setOrderDate(new Date().toLocaleDateString("th-TH"));
    setCustomerName(""); setPhone(""); setAddress("");
    setItems([]); setIsNewOrder(true); setIsEditMode(false); setCurrentStatus("pending");
  };

  const updateOrderStatus = async () => {
    if (!selectedOrderId) return;
    const { data: orderData } = await supabase.from("orders").select("*").eq("id", selectedOrderId).single();
    const { data: orderItems } = await supabase.from("order_items").select("*").eq("order_id", selectedOrderId);
    if (!orderData) { toast.error("ไม่สามารถดึงข้อมูลได้"); return; }

    await supabase.from("orders").update({ status: currentStatus }).eq("id", selectedOrderId);

    if (orderData.line_id && orderData.bot_id) {
      try {
        const sc = statusConfig[currentStatus] || { label: currentStatus, emoji: '📦', color: '#667EEA' };
        const productItems = (orderItems || []).map((item, index) => ({
          type: "box", layout: "horizontal",
          contents: [
            { type: "text", text: `${index + 1}. ${item.item_name}`, size: "sm", color: "#2D3748", flex: 3, wrap: true, weight: "bold" },
            { type: "text", text: `x${item.quantity}`, size: "sm", color: "#4A5568", flex: 1, align: "center" },
            { type: "text", text: `฿${(item.quantity * Number(item.price)).toLocaleString()}`, size: "sm", color: "#667EEA", flex: 1, align: "end", weight: "bold" }
          ],
          backgroundColor: index % 2 === 0 ? "#FFFFFF" : "#F7FAFC", paddingAll: "8px", cornerRadius: "4px", margin: "xs"
        }));

        const notificationMessage = {
          type: "flex", altText: `อัพเดทสถานะคำสั่งซื้อ ${orderData.order_number}`,
          contents: {
            type: "bubble", size: "giga",
            header: { type: "box", layout: "vertical", contents: [{ type: "box", layout: "vertical", contents: [{ type: "text", text: `${sc.emoji} อัพเดทสถานะคำสั่งซื้อ`, size: "xl", color: "#FFFFFF", weight: "bold", align: "center" }, { type: "text", text: sc.label, size: "lg", color: "#FFFFFF", align: "center", margin: "md" }] }], paddingAll: "20px", backgroundColor: sc.color, spacing: "md", cornerRadius: "8px", margin: "lg" },
            body: { type: "box", layout: "vertical", contents: [
              { type: "box", layout: "horizontal", contents: [{ type: "text", text: "เลขที่คำสั่งซื้อ", size: "sm", color: "#718096", flex: 0 }, { type: "text", text: orderData.order_number, size: "sm", color: "#2D3748", weight: "bold", align: "end" }] },
              { type: "separator", margin: "md" },
              { type: "box", layout: "horizontal", contents: [{ type: "text", text: "วันที่สั่งซื้อ", size: "sm", color: "#718096", flex: 0 }, { type: "text", text: orderData.order_date, size: "sm", color: "#2D3748", align: "end" }], margin: "md" },
              { type: "separator", margin: "md" },
              { type: "box", layout: "horizontal", contents: [{ type: "text", text: "ชื่อลูกค้า", size: "sm", color: "#718096", flex: 0 }, { type: "text", text: orderData.customer_name, size: "sm", color: "#2D3748", weight: "bold", align: "end" }], margin: "md" },
              { type: "separator", margin: "xl" },
              { type: "text", text: "รายการสินค้า", size: "md", color: "#2D3748", weight: "bold", margin: "md" },
              { type: "box", layout: "vertical", contents: productItems, margin: "md", spacing: "sm" },
              { type: "separator", margin: "xl" },
              { type: "box", layout: "horizontal", contents: [{ type: "text", text: "ยอดรวมทั้งหมด", size: "lg", color: "#2D3748", weight: "bold", flex: 0 }, { type: "text", text: `฿${Number(orderData.total_amount).toLocaleString()}`, size: "xl", color: "#667EEA", weight: "bold", align: "end" }], margin: "md" }
            ], spacing: "sm", paddingAll: "20px" },
            footer: { type: "box", layout: "vertical", contents: [{ type: "text", text: "ขอบคุณที่ใช้บริการค่ะ 🙏", size: "sm", color: "#667EEA", align: "center", weight: "bold" }], paddingAll: "15px" },
            styles: { footer: { separator: true } }
          }
        };

        const { error: sendError } = await supabase.functions.invoke('send-line-message', {
          body: { botId: orderData.bot_id, recipients: [orderData.line_id], messages: [notificationMessage], sendingMethod: 'push' }
        });

        if (sendError) toast.error("อัพเดทสถานะสำเร็จ แต่ไม่สามารถส่งแจ้งเตือนทาง LINE ได้");
        else toast.success("อัพเดทสถานะและส่งแจ้งเตือน Flex Message สำเร็จ");
      } catch { toast.error("อัพเดทสถานะสำเร็จ แต่เกิดข้อผิดพลาดในการส่งแจ้งเตือน"); }
    } else {
      toast.success("อัพเดทสถานะสำเร็จ");
    }

    setShowStatusDialog(false);
    loadOrders();
  };

  const handleCustomerSelect = (customerId: string) => {
    setSelectedCustomerId(customerId);
    const c = customers.find(c => c.id === customerId);
    if (c) { setCustomerName(c.name); setPhone(c.phone_number || ""); setAddress(c.notes || ""); }
  };

  const addItem = () => {
    if (!itemName) { toast.error("กรุณากรอกชื่อสินค้า"); return; }
    setItems([...items, { name: itemName, quantity: itemQuantity, price: itemPrice }]);
    setItemName(""); setItemQuantity(1); setItemPrice(0);
  };

  const filteredOrders = orders.filter((o) => {
    const matchesSearch = !searchQuery || o.customer_name.toLowerCase().includes(searchQuery.toLowerCase()) || o.order_number.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDate = !dateFilter || o.order_date.includes(dateFilter);
    const matchesStatus = statusFilter === "all" || o.status === statusFilter;
    return matchesSearch && matchesDate && matchesStatus;
  });

  const handlePrint = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    const labelContent = document.getElementById("shipping-label-preview");
    if (!labelContent) return;

    printWindow.document.write(`<html><head><title>ใบปะหน้าคำสั่งซื้อ</title><style>
      @page { size: A4; margin: 10mm; }
      @media print { html, body { width: 100%; height: 100%; margin: 0; padding: 0; } .label-container { width: 100% !important; height: auto !important; max-width: 100%; page-break-inside: avoid; } }
      body { margin: 0; padding: 0; font-family: 'Sarabun', sans-serif; }
      .label-container { width: 100%; min-height: 100%; padding: 15mm; box-sizing: border-box; background: white; }
      table { width: 100%; border-collapse: collapse; } th, td { border: 1px solid #000; padding: 4mm; }
      th { background: #f0f0f0; font-weight: bold; }
    </style></head><body>${labelContent.innerHTML}</body></html>`);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => { printWindow.print(); printWindow.close(); }, 250);
  };

  const totalAmount = items.reduce((s, i) => s + i.quantity * i.price, 0);

  return (
    <div className="space-y-6 animate-fade-in">
      <ShippingHeader orders={orders} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Order Management */}
        <div className="space-y-4">
          <OrderSelector
            orders={orders}
            filteredOrders={filteredOrders}
            selectedOrderId={selectedOrderId}
            searchQuery={searchQuery}
            dateFilter={dateFilter}
            statusFilter={statusFilter}
            isNewOrder={isNewOrder}
            isEditMode={isEditMode}
            onSearchChange={setSearchQuery}
            onDateFilterChange={setDateFilter}
            onStatusFilterChange={setStatusFilter}
            onClearFilters={() => { setSearchQuery(""); setDateFilter(""); setStatusFilter("all"); }}
            onSelectOrder={(id) => { setSelectedOrderId(id); loadOrderDetails(id); }}
            onCreateNew={createNewOrder}
            onEnableEdit={() => { if (selectedOrderId) { setIsEditMode(true); toast.info("เปิดโหมดแก้ไข"); } }}
            onChangeStatus={() => setShowStatusDialog(true)}
          />

          <OrderDetailsForm
            isNewOrder={isNewOrder}
            isEditMode={isEditMode}
            orderNumber={orderNumber}
            orderDate={orderDate}
            customerName={customerName}
            phone={phone}
            address={address}
            currentStatus={currentStatus}
            items={items}
            customers={customers}
            products={products}
            selectedCustomerId={selectedCustomerId}
            itemName={itemName}
            itemQuantity={itemQuantity}
            itemPrice={itemPrice}
            onOrderNumberChange={setOrderNumber}
            onOrderDateChange={setOrderDate}
            onCustomerNameChange={setCustomerName}
            onPhoneChange={setPhone}
            onAddressChange={setAddress}
            onCustomerSelect={handleCustomerSelect}
            onProductSelect={setItemName}
            onItemNameChange={setItemName}
            onItemQuantityChange={setItemQuantity}
            onItemPriceChange={setItemPrice}
            onAddItem={addItem}
            onRemoveItem={(i) => setItems(items.filter((_, idx) => idx !== i))}
          />
        </div>

        {/* Right Column: Preview & Actions */}
        <div className="space-y-4">
          {/* Action Buttons */}
          <div className="flex gap-2">
            {(isNewOrder || isEditMode) && (
              <Button onClick={handleSaveClick} className="flex-1" variant="outline" size="lg">
                <Save className="w-4 h-4 mr-2" />
                {isEditMode ? "บันทึกการแก้ไข" : "บันทึกคำสั่งซื้อ"}
              </Button>
            )}
            <Button onClick={handlePrint} className="flex-1" size="lg">
              <Printer className="w-4 h-4 mr-2" />
              พิมพ์ใบปะหน้า
            </Button>
          </div>

          <LabelPreview
            orderNumber={orderNumber}
            orderDate={orderDate}
            customerName={customerName}
            phone={phone}
            address={address}
            items={items}
          />
        </div>
      </div>

      {/* Confirm Save Dialog */}
      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{isEditMode ? "ยืนยันการแก้ไข" : "ยืนยันการบันทึก"}</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3">
                <p>กรุณาตรวจสอบข้อมูลก่อนบันทึก:</p>
                <div className="bg-muted p-3 rounded-lg space-y-1 text-foreground text-sm">
                  <div><strong>เลขคำสั่งซื้อ:</strong> {orderNumber}</div>
                  <div><strong>ลูกค้า:</strong> {customerName}</div>
                  <div><strong>เบอร์โทร:</strong> {phone}</div>
                  <div><strong>สินค้า:</strong> {items.length} รายการ</div>
                  <div><strong>ยอดรวม:</strong> ฿{totalAmount.toLocaleString()}</div>
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>ยกเลิก</AlertDialogCancel>
            <AlertDialogAction onClick={saveOrder}>{isEditMode ? "ยืนยันการแก้ไข" : "ยืนยันการบันทึก"}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Status Dialog */}
      <AlertDialog open={showStatusDialog} onOpenChange={setShowStatusDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>เปลี่ยนสถานะคำสั่งซื้อ</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-4">
                <div>
                  <div className="mb-1">คำสั่งซื้อ: <strong className="text-foreground">{orderNumber}</strong></div>
                  <div>ลูกค้า: <strong className="text-foreground">{customerName}</strong></div>
                </div>
                <div className="space-y-1.5">
                  <Label>เลือกสถานะใหม่</Label>
                  <SearchableSelect
                    options={Object.entries(statusConfig).map(([key, cfg]) => ({
                      value: key,
                      label: `${cfg.emoji} ${cfg.label}`,
                    }))}
                    value={currentStatus}
                    onValueChange={setCurrentStatus}
                    placeholder="เลือกสถานะ"
                    searchPlaceholder="ค้นหาสถานะ..."
                  />
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>ยกเลิก</AlertDialogCancel>
            <AlertDialogAction onClick={updateOrderStatus}>บันทึกสถานะ</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
