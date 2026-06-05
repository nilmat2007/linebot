import { Eye } from "lucide-react";
import type { OrderItem } from "./types";

interface LabelPreviewProps {
  orderNumber: string;
  orderDate: string;
  customerName: string;
  phone: string;
  address: string;
  items: OrderItem[];
}

export const LabelPreview: React.FC<LabelPreviewProps> = ({
  orderNumber, orderDate, customerName, phone, address, items,
}) => {
  const total = items.reduce((sum, item) => sum + item.quantity * item.price, 0);

  return (
    <div className="rounded-xl border bg-card overflow-hidden">
      <div className="flex items-center justify-between px-5 py-3 bg-gradient-to-r from-primary/5 to-transparent border-b">
        <h3 className="font-semibold flex items-center gap-2 text-sm">
          <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
            <Eye className="w-3.5 h-3.5 text-primary" />
          </div>
          ตัวอย่างใบปะหน้า
        </h3>
        <span className="text-[10px] text-muted-foreground bg-muted px-2 py-0.5 rounded-full">A4 - Fit to Page</span>
      </div>

      <div className="p-4">
        <div className="flex justify-center overflow-auto bg-muted/20 rounded-xl p-4 border border-dashed">
          <div
            id="shipping-label-preview"
            className="label-container bg-white border shadow-lg"
            style={{
              width: "210mm",
              minHeight: "297mm",
              padding: "15mm",
              fontSize: "12pt",
              transform: "scale(0.45)",
              transformOrigin: "top center",
            }}
          >
            <div style={{ textAlign: "center", borderBottom: "3px solid #000", paddingBottom: "8mm", marginBottom: "8mm" }}>
              <h1 style={{ margin: 0, fontSize: "28pt", fontWeight: "bold" }}>ใบปะหน้าคำสั่งซื้อ</h1>
              <div style={{ fontSize: "14pt", marginTop: "4mm" }}>
                <div>คำสั่งซื้อเลขที่: {orderNumber || "-"}</div>
                <div>วันที่: {orderDate}</div>
              </div>
            </div>

            <div style={{ marginBottom: "8mm" }}>
              <div style={{ fontWeight: "bold", fontSize: "16pt", marginBottom: "3mm", color: "#333" }}>ผู้รับ:</div>
              <div style={{ fontSize: "14pt", lineHeight: "1.6" }}>
                <div><strong>{customerName || "-"}</strong></div>
                <div>Tel: {phone || "-"}</div>
              </div>
            </div>

            <div style={{ marginBottom: "8mm" }}>
              <div style={{ fontWeight: "bold", fontSize: "16pt", marginBottom: "3mm", color: "#333" }}>ที่อยู่จัดส่ง:</div>
              <div style={{ fontSize: "14pt", lineHeight: "1.6", whiteSpace: "pre-wrap" }}>
                {address || "-"}
              </div>
            </div>

            {items.length > 0 && (
              <>
                <div style={{ marginBottom: "8mm" }}>
                  <div style={{ fontWeight: "bold", fontSize: "16pt", marginBottom: "3mm", color: "#333" }}>รายการสินค้า:</div>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12pt", marginTop: "5mm" }}>
                    <thead>
                      <tr>
                        <th style={{ border: "1px solid #000", padding: "4mm", background: "#f0f0f0", fontWeight: "bold", fontSize: "13pt" }}>สินค้า</th>
                        <th style={{ border: "1px solid #000", padding: "4mm", background: "#f0f0f0", textAlign: "center", fontWeight: "bold", fontSize: "13pt" }}>จำนวน</th>
                        <th style={{ border: "1px solid #000", padding: "4mm", background: "#f0f0f0", textAlign: "right", fontWeight: "bold", fontSize: "13pt" }}>ราคา</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item, index) => (
                        <tr key={index}>
                          <td style={{ border: "1px solid #000", padding: "4mm" }}>{item.name}</td>
                          <td style={{ border: "1px solid #000", padding: "4mm", textAlign: "center" }}>{item.quantity}</td>
                          <td style={{ border: "1px solid #000", padding: "4mm", textAlign: "right" }}>
                            ฿{(item.quantity * item.price).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div style={{ textAlign: "right", fontWeight: "bold", fontSize: "18pt", marginTop: "8mm", paddingTop: "5mm", borderTop: "3px solid #000" }}>
                  ยอดรวมทั้งหมด: ฿{total.toLocaleString()}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
