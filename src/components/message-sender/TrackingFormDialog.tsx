import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Package, Plus, Trash2, Search } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import type { Message, TrackingForm } from "./types";

interface TrackingFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trackingForm: TrackingForm;
  setTrackingForm: (form: TrackingForm) => void;
  savedCustomers: Array<{ id: string; name: string; phone_number: string | null; notes: string | null }>;
  messages: Message[];
  setMessages: (messages: Message[]) => void;
}

export const TrackingFormDialog = ({
  open,
  onOpenChange,
  trackingForm,
  setTrackingForm,
  savedCustomers,
  messages,
  setMessages
}: TrackingFormDialogProps) => {
  const { toast } = useToast();
  const [customerSearchTerm, setCustomerSearchTerm] = useState('');

  const getCarrierHeroImage = (carrier: string) => {
    const carrierImages: Record<string, string> = {
      flash: 'https://lh3.googleusercontent.com/d/1uBJ-EYv7BxfklxUdfe_Ar40dOoIqdM6D',
      kerry: 'https://lh3.googleusercontent.com/d/191gTLkNDHXqXTZfsIKEihGwdEzvGfiXx',
      thailandpost: 'https://lh3.googleusercontent.com/d/1yb1f-36aoH8e2hAd6_-0pT6SHAd8lhGj',
      jnt: 'https://lh3.googleusercontent.com/d/1Xia7gGnZIthzLrUdADwaF7RKl83SkIwH',
      dhl: 'https://lh3.googleusercontent.com/d/1mZCSe42rouc0RfOJH5oy0tjoho8R0QN_',
      ninjavan: 'https://lh3.googleusercontent.com/d/1v-uHotQKDlnVMIlYT1J0-SsU0OzBLRkv',
      best: 'https://lh3.googleusercontent.com/d/1e3SRVakXH4DQ7ZoBzVBA5Z-S7MU7xaXz',
      scg: 'https://lh3.googleusercontent.com/d/10HoOaCL7BWkHgLrOkpfunMcbZs_RkpW_',
      lalamove: 'https://lh3.googleusercontent.com/d/1Lvb8k17y4Jpabscz4e5YqhYiuFs0KrSN',
      grab: 'https://lh3.googleusercontent.com/d/1BBEpC9xEeYvoJ_-orWfmIBPCSVT1PrZ3'
    };
    return carrierImages[carrier] || carrierImages.flash;
  };

  const getTrackingUrl = (carrier: string, trackingNumber: string) => {
    const carriers: Record<string, string> = {
      flash: `https://www.flashexpress.com/tracking/?se=${trackingNumber}`,
      kerry: `https://th.kerryexpress.com/th/track/?track=${trackingNumber}`,
      thailandpost: `https://track.thailandpost.co.th/?trackNumber=${trackingNumber}`,
      jnt: `https://www.jtexpress.co.th/service/track?billno=${trackingNumber}`,
      dhl: `https://www.dhl.com/th-th/home/tracking.html?tracking-id=${trackingNumber}`,
      ninjavan: `https://www.ninjavan.co/th-th/tracking?id=${trackingNumber}`,
      best: `https://www.best-inc.co.th/track/index?nu=${trackingNumber}`,
      scg: `https://www.scgexpress.co.th/tracking/${trackingNumber}`,
      lalamove: `https://www.lalamove.com/th/tracking/${trackingNumber}`,
      grab: `https://www.grab.com/th/express/tracking/?trackingId=${trackingNumber}`
    };
    return carriers[carrier] || carriers.flash;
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

  const addTrackingMessage = async () => {
    if (!trackingForm.date || !trackingForm.trackingNumber || !trackingForm.recipientName || !trackingForm.phoneNumber) {
      toast({
        title: "ข้อผิดพลาด",
        description: "กรุณากรอกข้อมูลให้ครบถ้วน",
        variant: "destructive"
      });
      return;
    }

    await saveCustomerName(trackingForm.recipientName, trackingForm.phoneNumber, trackingForm.customerNotes);

    if (messages.length >= 5) {
      toast({
        title: "ข้อจำกัด",
        description: "สามารถเพิ่มได้สูงสุด 5 ข้อความ",
        variant: "destructive"
      });
      return;
    }

    const trackingFlexMessage = {
      type: "bubble",
      hero: {
        type: "image",
        url: trackingForm.heroImage,
        size: "full",
        aspectRatio: "20:6",
        aspectMode: "cover",
        backgroundColor: "#FFFFFF"
      },
      body: {
        type: "box",
        layout: "vertical",
        spacing: "md",
        contents: [
          {
            type: "text",
            text: "📦 ติดตามพัสดุของคุณ",
            weight: "bold",
            size: "xl",
            color: "#1E1E1E",
            align: "center"
          },
          {
            type: "box",
            layout: "vertical",
            spacing: "sm",
            contents: [
              { type: "text", text: `วันที่: ${trackingForm.date}`, size: "md", color: "#666666" },
              { type: "text", text: `เลขพัสดุ: ${trackingForm.trackingNumber}`, weight: "bold", size: "md", color: "#333333" },
              { type: "text", text: `ชื่อ: ${trackingForm.recipientName}`, size: "md", color: "#666666" },
              { type: "text", text: `โทร: ${trackingForm.phoneNumber}`, size: "md", color: "#666666" }
            ]
          }
        ]
      },
      footer: {
        type: "box",
        layout: "vertical",
        spacing: "sm",
        contents: [
          {
            type: "button",
            style: "primary",
            height: "sm",
            action: {
              type: "uri",
              label: "ติดตามพัสดุ",
              uri: getTrackingUrl(trackingForm.carrier, trackingForm.trackingNumber)
            },
            color: "#667EEA"
          }
        ]
      }
    };

    const newMessage: Message = {
      id: Date.now().toString(),
      type: 'flex',
      content: JSON.stringify(trackingFlexMessage),
      altText: `ติดตามพัสดุ: ${trackingForm.trackingNumber}`,
      quickReplies: []
    };

    setMessages([...messages, newMessage]);
    
    // Reset form
    setTrackingForm({
      date: '',
      trackingNumber: '',
      recipientName: '',
      phoneNumber: '',
      customerNotes: '',
      heroImage: getCarrierHeroImage('flash'),
      carrier: 'flash'
    });

    onOpenChange(false);
    
    toast({
      title: "สำเร็จ!",
      description: "เพิ่มข้อความติดตามพัสดุเรียบร้อยแล้ว"
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="w-5 h-5 text-primary" />
            📦 สร้างข้อความติดตามพัสดุ
          </DialogTitle>
          <DialogDescription>
            กรอกข้อมูลเพื่อสร้าง Flex Message สำหรับติดตามพัสดุ
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>วันที่</Label>
              <Input
                type="date"
                value={trackingForm.date}
                onChange={(e) => setTrackingForm({ ...trackingForm, date: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>บริษัทขนส่ง</Label>
              <Select
                value={trackingForm.carrier}
                onValueChange={(value) => setTrackingForm({ 
                  ...trackingForm, 
                  carrier: value,
                  heroImage: getCarrierHeroImage(value)
                })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="flash">Flash Express</SelectItem>
                  <SelectItem value="kerry">Kerry Express</SelectItem>
                  <SelectItem value="thailandpost">ไปรษณีย์ไทย</SelectItem>
                  <SelectItem value="jnt">J&T Express</SelectItem>
                  <SelectItem value="dhl">DHL</SelectItem>
                  <SelectItem value="ninjavan">Ninja Van</SelectItem>
                  <SelectItem value="best">Best Express</SelectItem>
                  <SelectItem value="scg">SCG Express</SelectItem>
                  <SelectItem value="lalamove">Lalamove</SelectItem>
                  <SelectItem value="grab">Grab Express</SelectItem>
                </SelectContent>
              </Select>
              {trackingForm.carrier && (
                <img 
                  src={trackingForm.heroImage} 
                  alt="Banner"
                  className="w-full h-20 object-cover rounded mt-2"
                />
              )}
            </div>
            <div className="space-y-2">
              <Label>เลขพัสดุ</Label>
              <Input
                placeholder="TH04026TU0J95C"
                value={trackingForm.trackingNumber}
                onChange={(e) => setTrackingForm({ ...trackingForm, trackingNumber: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label>ชื่อผู้รับ</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="ชื่อผู้รับพัสดุ"
                  value={trackingForm.recipientName}
                  onChange={(e) => setTrackingForm({ ...trackingForm, recipientName: e.target.value })}
                  className="flex-1"
                />
                {savedCustomers.length > 0 && (
                  <Select
                    value=""
                    onValueChange={(value) => {
                      const customer = savedCustomers.find(c => c.name === value);
                      setTrackingForm({ 
                        ...trackingForm, 
                        recipientName: value,
                        phoneNumber: customer?.phone_number || '',
                        customerNotes: customer?.notes || ''
                      });
                    }}
                  >
                    <SelectTrigger className="w-[120px]">
                      <SelectValue placeholder="เลือก" />
                    </SelectTrigger>
                    <SelectContent>
                      {savedCustomers.map((customer) => (
                        <SelectItem key={customer.id} value={customer.name}>
                          {customer.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            </div>
            <div className="space-y-2">
              <Label>เบอร์โทรศัพท์</Label>
              <Input
                placeholder="083-694-4599"
                value={trackingForm.phoneNumber}
                onChange={(e) => setTrackingForm({ ...trackingForm, phoneNumber: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>หมายเหตุ (ไม่บังคับ)</Label>
            <Textarea
              placeholder="บันทึกเพิ่มเติม..."
              value={trackingForm.customerNotes}
              onChange={(e) => setTrackingForm({ ...trackingForm, customerNotes: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              ยกเลิก
            </Button>
            <Button onClick={addTrackingMessage} disabled={messages.length >= 5}>
              <Plus className="w-4 h-4 mr-2" />
              เพิ่มข้อความติดตามพัสดุ
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
