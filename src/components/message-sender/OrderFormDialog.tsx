import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Card } from "@/components/ui/card";
import { ShoppingCart, Plus, Trash2, Search } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import type { Message, OrderForm } from "./types";

interface OrderFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderForm: OrderForm;
  setOrderForm: (form: OrderForm) => void;
  savedCustomers: Array<{ id: string; name: string; phone_number: string | null; notes: string | null }>;
  savedProducts: Array<{ id: string; name: string }>;
  messages: Message[];
  setMessages: (messages: Message[]) => void;
  generateOrderNumber: () => string;
}

export const OrderFormDialog = ({
  open,
  onOpenChange,
  orderForm,
  setOrderForm,
  savedCustomers,
  savedProducts,
  messages,
  setMessages,
  generateOrderNumber
}: OrderFormDialogProps) => {
  const { toast } = useToast();
  const [customerSearchTerm, setCustomerSearchTerm] = useState('');
  const [productSearchTerm, setProductSearchTerm] = useState('');

  const productNames = savedProducts.map(p => p.name);

  const addProduct = () => {
    if (orderForm.products.length >= 10) {
      toast({ title: "ข้อจำกัด", description: "เพิ่มได้สูงสุด 10 รายการ", variant: "destructive" });
      return;
    }
    setOrderForm({
      ...orderForm,
      products: [...orderForm.products, { id: Date.now().toString(), name: '', quantity: 1, price: 0 }]
    });
  };

  const removeProduct = (productId: string) => {
    if (orderForm.products.length <= 1) {
      toast({ title: "ข้อผิดพลาด", description: "ต้องมีสินค้าอย่างน้อย 1 รายการ", variant: "destructive" });
      return;
    }
    setOrderForm({
      ...orderForm,
      products: orderForm.products.filter(p => p.id !== productId)
    });
  };

  const updateProduct = (productId: string, field: string, value: any) => {
    setOrderForm({
      ...orderForm,
      products: orderForm.products.map(p => 
        p.id === productId ? { ...p, [field]: value } : p
      )
    });
  };

  const calculateTotal = () => {
    return orderForm.products.reduce((total, product) => 
      total + (product.quantity * product.price), 0
    );
  };

  const saveCustomerName = async (name: string, phoneNumber?: string, notes?: string) => {
    if (!name.trim()) return;
    const existingCustomer = savedCustomers.find(c => c.name === name.trim());
    if (existingCustomer) return;
    
    try {
      await supabase.from('saved_customers').insert([{ 
        name: name.trim(),
        phone_number: phoneNumber?.trim() || null,
        notes: notes?.trim() || null
      }]);
    } catch (error) {
      console.error('Error saving customer:', error);
    }
  };

  const saveProductName = async (name: string) => {
    if (!name.trim() || productNames.includes(name)) return;
    try {
      await supabase.from('saved_products').insert([{ name: name.trim() }]);
    } catch (error) {
      console.error('Error saving product:', error);
    }
  };

  const addOrderMessage = async () => {
    if (!orderForm.customerName || !orderForm.orderNumber || !orderForm.phone || !orderForm.address) {
      toast({
        title: "ข้อผิดพลาด",
        description: "กรุณากรอกข้อมูลให้ครบถ้วน",
        variant: "destructive"
      });
      return;
    }

    const hasEmptyProducts = orderForm.products.some(p => !p.name || p.quantity <= 0 || p.price < 0);
    if (hasEmptyProducts) {
      toast({
        title: "ข้อผิดพลาด",
        description: "กรุณากรอกข้อมูลสินค้าให้ครบถ้วน",
        variant: "destructive"
      });
      return;
    }

    if (messages.length >= 5) {
      toast({ title: "ข้อจำกัด", description: "สามารถเพิ่มได้สูงสุด 5 ข้อความ", variant: "destructive" });
      return;
    }

    // Save customer and products
    await saveCustomerName(orderForm.customerName, orderForm.phone, orderForm.customerNotes);
    for (const product of orderForm.products) {
      await saveProductName(product.name);
    }

    const total = calculateTotal();

    // Save to database
    try {
      const { data: orderData, error: orderError } = await supabase
        .from('orders')
        .insert([{
          order_number: orderForm.orderNumber,
          customer_name: orderForm.customerName,
          phone: orderForm.phone,
          address: orderForm.address,
          total_amount: total,
          status: 'pending',
          order_date: new Date().toLocaleDateString('th-TH')
        }])
        .select()
        .single();

      if (orderError) throw orderError;

      const orderItems = orderForm.products.map(product => ({
        order_id: orderData.id,
        item_name: product.name,
        quantity: product.quantity,
        price: product.price
      }));

      await supabase.from('order_items').insert(orderItems);
    } catch (error) {
      console.error('Error saving order:', error);
    }

    // Create Flex Message
    const productItems = orderForm.products.map((product, index) => ({
      type: "box",
      layout: "horizontal",
      contents: [
        { type: "text", text: `${index + 1}. ${product.name}`, size: "sm", color: "#2D3748", flex: 3, wrap: true, weight: "bold" },
        { type: "text", text: `${product.quantity}`, size: "sm", color: "#4A5568", flex: 1, align: "center" },
        { type: "text", text: `฿${product.price.toLocaleString()}`, size: "sm", color: "#4A5568", flex: 1, align: "center" },
        { type: "text", text: `฿${(product.quantity * product.price).toLocaleString()}`, size: "sm", color: "#667EEA", flex: 2, align: "end", weight: "bold" }
      ],
      backgroundColor: index % 2 === 0 ? "#FFFFFF" : "#F7FAFC",
      paddingAll: "8px",
      cornerRadius: "4px",
      margin: "xs"
    }));

    const orderFlexMessage = {
      type: "bubble",
      size: "giga",
      header: {
        type: "box",
        layout: "vertical",
        contents: [
          {
            type: "box",
            layout: "vertical",
            contents: [
              { type: "text", text: "🛒 ยืนยันคำสั่งซื้อ", weight: "bold", size: "xxl", color: "#FFFFFF", align: "center" },
              { type: "text", text: "ORDER CONFIRMATION", size: "xs", color: "#FFFFFF", align: "center", margin: "sm", style: "italic" }
            ],
            paddingAll: "20px",
            backgroundColor: "#667EEA",
            cornerRadius: "12px"
          }
        ],
        paddingAll: "0px"
      },
      body: {
        type: "box",
        layout: "vertical",
        spacing: "lg",
        paddingAll: "20px",
        contents: [
          {
            type: "box",
            layout: "vertical",
            spacing: "md",
            contents: [
              { type: "box", layout: "horizontal", contents: [
                { type: "text", text: "👤", size: "lg", flex: 0 },
                { type: "text", text: orderForm.customerName, size: "md", color: "#2D3748", weight: "bold", flex: 1, margin: "sm", wrap: true }
              ]},
              { type: "box", layout: "horizontal", contents: [
                { type: "text", text: "📋", size: "md", flex: 0 },
                { type: "text", text: orderForm.orderNumber, size: "sm", color: "#667EEA", weight: "bold", flex: 1, margin: "sm" }
              ]}
            ],
            backgroundColor: "#F7FAFC",
            cornerRadius: "8px",
            paddingAll: "16px"
          },
          { type: "box", layout: "vertical", contents: [
            { type: "text", text: "📦 รายการสินค้า", size: "md", color: "#2D3748", weight: "bold" },
            { type: "separator", margin: "md", color: "#E2E8F0" }
          ]},
          { type: "box", layout: "horizontal", contents: [
            { type: "text", text: "สินค้า", size: "xs", color: "#4A5568", weight: "bold", flex: 3 },
            { type: "text", text: "จำนวน", size: "xs", color: "#4A5568", weight: "bold", flex: 1, align: "center" },
            { type: "text", text: "ราคา", size: "xs", color: "#4A5568", weight: "bold", flex: 1, align: "center" },
            { type: "text", text: "รวม", size: "xs", color: "#4A5568", weight: "bold", flex: 2, align: "end" }
          ], backgroundColor: "#EDF2F7", paddingAll: "8px", cornerRadius: "6px" },
          ...productItems,
          { type: "separator", margin: "lg", color: "#E2E8F0" },
          { type: "box", layout: "horizontal", backgroundColor: "#667EEA", paddingAll: "16px", cornerRadius: "8px", contents: [
            { type: "text", text: "💰 ยอดรวมทั้งสิ้น", weight: "bold", size: "md", color: "#FFFFFF", flex: 1 },
            { type: "text", text: `฿${total.toLocaleString()}`, weight: "bold", size: "xl", color: "#FFFFFF", align: "end" }
          ]}
        ]
      },
      footer: {
        type: "box",
        layout: "vertical",
        contents: [
          { type: "text", text: "✅ ขอบคุณสำหรับการสั่งซื้อ", size: "sm", color: "#4A5568", align: "center", style: "italic" },
          { type: "text", text: new Date().toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric' }), size: "xs", color: "#A0AEC0", align: "center", margin: "sm" }
        ],
        backgroundColor: "#F7FAFC",
        paddingAll: "16px"
      }
    };

    const newMessage: Message = {
      id: Date.now().toString(),
      type: 'flex',
      content: JSON.stringify(orderFlexMessage),
      altText: `ยืนยันคำสั่งซื้อ: ${orderForm.orderNumber}`,
      quickReplies: []
    };

    setMessages([...messages, newMessage]);
    
    // Reset form
    setOrderForm({
      products: [{ id: Date.now().toString(), name: '', quantity: 1, price: 0 }],
      customerName: '',
      phone: '',
      address: '',
      customerNotes: '',
      orderNumber: generateOrderNumber()
    });

    onOpenChange(false);
    
    toast({ title: "สำเร็จ!", description: "เพิ่มข้อความยืนยันคำสั่งซื้อเรียบร้อยแล้ว" });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-primary" />
            🛒 สร้างข้อความยืนยันคำสั่งซื้อ
          </DialogTitle>
          <DialogDescription>
            กรอกข้อมูลเพื่อสร้าง Flex Message ยืนยันคำสั่งซื้อ
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-4">
          {/* Customer Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>ชื่อลูกค้า</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="ชื่อลูกค้า"
                  value={orderForm.customerName}
                  onChange={(e) => setOrderForm({ ...orderForm, customerName: e.target.value })}
                  className="flex-1"
                />
                {savedCustomers.length > 0 && (
                  <SearchableSelect
                    options={savedCustomers.map(c => ({ value: c.name, label: c.name }))}
                    value=""
                    onValueChange={(value) => {
                      const customer = savedCustomers.find(c => c.name === value);
                      setOrderForm({ 
                        ...orderForm, 
                        customerName: value,
                        phone: customer?.phone_number || '',
                        customerNotes: customer?.notes || ''
                      });
                    }}
                    placeholder="เลือก"
                    searchPlaceholder="ค้นหาลูกค้า..."
                    triggerClassName="w-[120px]"
                  />
                )}
              </div>
            </div>
            <div className="space-y-2">
              <Label>เลขที่คำสั่งซื้อ</Label>
              <div className="flex gap-2">
                <Input
                  value={orderForm.orderNumber}
                  onChange={(e) => setOrderForm({ ...orderForm, orderNumber: e.target.value })}
                  readOnly
                  className="flex-1"
                />
                <Button variant="outline" onClick={() => setOrderForm({ ...orderForm, orderNumber: generateOrderNumber() })}>
                  🔄
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label>เบอร์โทรศัพท์</Label>
              <Input
                placeholder="083-694-4599"
                value={orderForm.phone}
                onChange={(e) => setOrderForm({ ...orderForm, phone: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>ที่อยู่จัดส่ง</Label>
              <Input
                placeholder="ที่อยู่จัดส่ง"
                value={orderForm.address}
                onChange={(e) => setOrderForm({ ...orderForm, address: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>หมายเหตุ (ไม่บังคับ)</Label>
            <Textarea
              placeholder="บันทึกเพิ่มเติม..."
              value={orderForm.customerNotes}
              onChange={(e) => setOrderForm({ ...orderForm, customerNotes: e.target.value })}
            />
          </div>

          {/* Products */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-base font-semibold">รายการสินค้า</Label>
              <Button variant="outline" size="sm" onClick={addProduct} disabled={orderForm.products.length >= 10}>
                <Plus className="w-4 h-4 mr-1" />
                เพิ่มสินค้า
              </Button>
            </div>

            {orderForm.products.map((product, index) => (
              <Card key={product.id} className="p-4 bg-muted/30">
                <div className="grid grid-cols-12 gap-3 items-end">
                  <div className="col-span-5 space-y-1">
                    <Label className="text-xs">ชื่อสินค้า</Label>
                    <div className="flex gap-2">
                      <Input
                        placeholder="พิมพ์ชื่อสินค้า"
                        value={product.name}
                        onChange={(e) => updateProduct(product.id, 'name', e.target.value)}
                        className="flex-1"
                      />
                      {savedProducts.length > 0 && (
                        <SearchableSelect
                          options={productNames.map(name => ({ value: name, label: name }))}
                          value=""
                          onValueChange={(value) => updateProduct(product.id, 'name', value)}
                          placeholder="เลือก"
                          searchPlaceholder="ค้นหาสินค้า..."
                          triggerClassName="w-[100px]"
                        />
                      )}
                    </div>
                  </div>
                  <div className="col-span-2 space-y-1">
                    <Label className="text-xs">จำนวน</Label>
                    <Input
                      type="number"
                      min="1"
                      value={product.quantity}
                      onChange={(e) => updateProduct(product.id, 'quantity', parseInt(e.target.value) || 1)}
                    />
                  </div>
                  <div className="col-span-2 space-y-1">
                    <Label className="text-xs">ราคา/ชิ้น</Label>
                    <Input
                      type="number"
                      min="0"
                      value={product.price}
                      onChange={(e) => updateProduct(product.id, 'price', parseFloat(e.target.value) || 0)}
                    />
                  </div>
                  <div className="col-span-2 space-y-1">
                    <Label className="text-xs">รวม</Label>
                    <div className="h-10 flex items-center px-3 bg-background rounded-md border text-sm font-medium">
                      ฿{(product.quantity * product.price).toLocaleString()}
                    </div>
                  </div>
                  <div className="col-span-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeProduct(product.id)}
                      disabled={orderForm.products.length <= 1}
                      className="h-10 w-10 p-0 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}

            <div className="bg-primary/5 p-4 rounded-lg border">
              <div className="flex justify-between items-center text-lg font-bold">
                <span>ยอดรวมทั้งสิ้น:</span>
                <span className="text-primary">฿{calculateTotal().toLocaleString()}</span>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              ยกเลิก
            </Button>
            <Button onClick={addOrderMessage} disabled={messages.length >= 5}>
              <Plus className="w-4 h-4 mr-2" />
              เพิ่มข้อความยืนยันคำสั่งซื้อ
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
