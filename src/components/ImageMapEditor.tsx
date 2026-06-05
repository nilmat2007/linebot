import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAppData } from "@/contexts/AppDataContext";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Map, Plus, Trash2, Image as ImgIcon, Save } from "lucide-react";

interface ImgArea {
  area: { x: number; y: number; width: number; height: number };
  action:
    | { type: "message"; text: string; label?: string }
    | { type: "uri"; linkUri: string; label?: string }
    | { type: "postback"; data: string; displayText?: string; label?: string };
}

const BASE_SIZE = 1040; // LINE imagemap baseSize.width
const MAX_AREAS = 50; // LINE limit
const LINE_SIZES = [240, 300, 460, 700, 1040];

const resizeToBlob = (file: File, targetWidth: number, ratio: number): Promise<Blob> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = targetWidth;
      canvas.height = Math.round(targetWidth * ratio);
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("canvas ctx"));
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob"))), "image/jpeg", 0.9);
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });

export const ImageMapEditor = () => {
  const { templates, addTemplate, deleteTemplate } = useAppData();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [name, setName] = useState("");
  const [altText, setAltText] = useState("ImageMap");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageHeight, setImageHeight] = useState(1040);
  const [imagePreview, setImagePreview] = useState("");
  const [areas, setAreas] = useState<ImgArea[]>([]);
  const imgRef = useRef<HTMLImageElement>(null);
  const [drawing, setDrawing] = useState<{ x: number; y: number } | null>(null);
  const [tempRect, setTempRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  const onPickFile = (f: File) => {
    setImageFile(f);
    const url = URL.createObjectURL(f);
    setImagePreview(url);
  };

  const onImageLoaded = () => {
    if (!imgRef.current) return;
    const ratio = imgRef.current.naturalHeight / imgRef.current.naturalWidth;
    setImageHeight(Math.round(BASE_SIZE * ratio));
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!imgRef.current) return;
    const rect = imgRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setDrawing({ x, y });
    setTempRect({ x, y, w: 0, h: 0 });
  };
  const handleMouseMove = (e: React.MouseEvent) => {
    if (!drawing || !imgRef.current) return;
    const rect = imgRef.current.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    setTempRect({
      x: Math.min(drawing.x, cx),
      y: Math.min(drawing.y, cy),
      w: Math.abs(cx - drawing.x),
      h: Math.abs(cy - drawing.y),
    });
  };
  const handleMouseUp = () => {
    if (!tempRect || !imgRef.current || tempRect.w < 10 || tempRect.h < 10) {
      setDrawing(null); setTempRect(null); return;
    }
    if (areas.length >= MAX_AREAS) {
      toast({ title: "เกินจำนวนที่ LINE อนุญาต", description: `ImageMap รองรับสูงสุด ${MAX_AREAS} areas`, variant: "destructive" });
      setDrawing(null); setTempRect(null); return;
    }
    const rect = imgRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) { setDrawing(null); setTempRect(null); return; }
    const realHeight = imgRef.current.naturalHeight && imgRef.current.naturalWidth
      ? Math.round(BASE_SIZE * (imgRef.current.naturalHeight / imgRef.current.naturalWidth))
      : imageHeight;
    const sx = BASE_SIZE / rect.width;
    const sy = realHeight / rect.height;
    const x = Math.max(0, Math.round(tempRect.x * sx));
    const y = Math.max(0, Math.round(tempRect.y * sy));
    const w = Math.max(1, Math.round(tempRect.w * sx));
    const h = Math.max(1, Math.round(tempRect.h * sy));
    if (![x, y, w, h].every(Number.isFinite)) { setDrawing(null); setTempRect(null); return; }
    setAreas([
      ...areas,
      {
        area: { x, y, width: w, height: h },
        action: { type: "message", label: "Action", text: "" },
      },
    ]);
    setDrawing(null); setTempRect(null);
  };

  const updateArea = (idx: number, patch: any) => {
    const next = [...areas];
    next[idx].action = { ...next[idx].action, ...patch } as any;
    setAreas(next);
  };
  const removeArea = (idx: number) => setAreas(areas.filter((_, i) => i !== idx));

  const handleSaveTemplate = async () => {
    if (!name || !imageFile || areas.length === 0) {
      toast({ title: "กรอกข้อมูลให้ครบ", description: "ต้องมีชื่อ, รูปภาพ และอย่างน้อย 1 area", variant: "destructive" });
      return;
    }
    setUploading(true);
    try {
      const id = crypto.randomUUID();
      const ratio = imageHeight / BASE_SIZE;

      // upload all required LINE sizes to storage as imagemaps/{id}/{size}
      for (const w of LINE_SIZES) {
        const blob = await resizeToBlob(imageFile, w, ratio);
        const path = `imagemaps/${id}/${w}`;
        const { error } = await supabase.storage
          .from("rich-menus")
          .upload(path, blob, { upsert: true, contentType: "image/jpeg" });
        if (error) throw error;
      }

      const { data: pub } = supabase.storage
        .from("rich-menus")
        .getPublicUrl(`imagemaps/${id}`);
      // public URL ends with /imagemaps/{id} — LINE will request {baseUrl}/{size}
      const baseUrl = pub.publicUrl.replace(/\/$/, "");

      const json = {
        type: "imagemap",
        baseUrl,
        altText,
        baseSize: { width: BASE_SIZE, height: imageHeight },
        actions: areas.map((a) => {
          const base: any = { type: a.action.type, label: a.action.label, area: a.area };
          if (a.action.type === "message") base.text = (a.action as any).text;
          else if (a.action.type === "uri") base.linkUri = (a.action as any).linkUri;
          else if (a.action.type === "postback") {
            base.data = (a.action as any).data;
            if ((a.action as any).displayText) base.displayText = (a.action as any).displayText;
          }
          return base;
        }),
      };

      const r = await addTemplate({
        name,
        type: "imagemap",
        content: JSON.stringify(json, null, 2),
        altText,
      });
      if (r) {
        toast({ title: "บันทึก ImageMap Template แล้ว" });
        setOpen(false);
        setName(""); setImageFile(null); setImagePreview(""); setAreas([]); setAltText("ImageMap");
      }
    } catch (e: any) {
      toast({ title: "ผิดพลาด", description: String(e.message || e), variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };


  const imagemapTemplates = templates.filter((t) => t.type === "imagemap");

  return (
    <div className="space-y-5">
      <Card className="overflow-hidden">
        <CardHeader className="bg-gradient-to-r from-primary/10 to-transparent">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <CardTitle className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-lg bg-primary/15 flex items-center justify-center">
                <Map className="w-5 h-5 text-primary" />
              </div>
              ImageMap Editor
            </CardTitle>
            <Button onClick={() => setOpen(true)}>
              <Plus className="w-4 h-4 mr-1" /> สร้าง ImageMap
            </Button>
          </div>
        </CardHeader>
        <CardContent className="pt-5">
          {imagemapTemplates.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <ImgIcon className="w-12 h-12 mx-auto mb-2 opacity-40" />
              ยังไม่มี ImageMap template — สร้างเพื่อนำไปส่งในหน้าส่งข้อความ
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {imagemapTemplates.map((t) => {
                let parsed: any = null;
                try { parsed = JSON.parse(t.content); } catch {}
                return (
                  <Card key={t.id}>
                    <CardContent className="p-3 space-y-2">
                      {parsed?.baseUrl && (
                        <img src={`${parsed.baseUrl}/700`} alt={t.name} className="w-full rounded" />
                      )}
                      <div className="font-semibold">{t.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {parsed?.actions?.length || 0} actions
                      </div>
                      <Button size="sm" variant="outline" className="text-destructive"
                        onClick={async () => { if (confirm("ลบ?")) await deleteTemplate(t.id); }}>
                        <Trash2 className="w-3.5 h-3.5 mr-1" /> ลบ
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>สร้าง ImageMap</DialogTitle>
            <DialogDescription>วางลิงก์รูปแล้ววาด area คลิกได้</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div>
                <Label>ชื่อ Template *</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div>
                <Label>Alt Text</Label>
                <Input value={altText} onChange={(e) => setAltText(e.target.value)} />
              </div>
              <div>
                <Label>รูปภาพ *</Label>
                <Input type="file" accept="image/png,image/jpeg" onChange={(e) => e.target.files?.[0] && onPickFile(e.target.files[0])} />
                <p className="text-xs text-muted-foreground mt-1">ระบบจะ resize เป็น 240/300/460/700/1040 อัตโนมัติแล้วเก็บใน Supabase Storage</p>
              </div>
            </div>
            <div className="space-y-2">
              <Label>วาด Area ({areas.length}/{MAX_AREAS})</Label>
              {imagePreview ? (
                <div
                  className="relative inline-block border rounded overflow-hidden cursor-crosshair select-none"
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseUp}
                  onMouseLeave={() => { setDrawing(null); setTempRect(null); }}
                >
                  <img ref={imgRef} src={imagePreview} alt="preview" className="block max-w-full" draggable={false} onLoad={onImageLoaded} />
                  {imgRef.current && areas.map((a, i) => {
                    const rect = imgRef.current!.getBoundingClientRect();
                    const sx = rect.width / BASE_SIZE;
                    const sy = rect.height / imageHeight;
                    return (
                      <div key={i} className="absolute border-2 border-primary bg-primary/20 text-xs font-bold text-primary flex items-center justify-center pointer-events-none"
                        style={{
                          left: a.area.x * sx,
                          top: a.area.y * sy,
                          width: a.area.width * sx,
                          height: a.area.height * sy,
                        }}>
                        {i + 1}
                      </div>
                    );
                  })}
                  {tempRect && (
                    <div className="absolute border-2 border-dashed border-amber-500 bg-amber-500/20 pointer-events-none"
                      style={{ left: tempRect.x, top: tempRect.y, width: tempRect.w, height: tempRect.h }} />
                  )}
                </div>
              ) : (
                <div className="aspect-[3/2] border-2 border-dashed rounded flex items-center justify-center text-muted-foreground">
                  ใส่ URL รูปเพื่อเริ่มวาด
                </div>
              )}
            </div>
          </div>

          {areas.length > 0 && (
            <div className="space-y-2">
              <Label>ตั้งค่าแต่ละ Area</Label>
              {areas.map((a, i) => (
                <div key={i} className="border rounded p-3 space-y-2 bg-muted/30">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-primary">Area {i + 1}</span>
                    <Button size="sm" variant="ghost" onClick={() => removeArea(i)}><Trash2 className="w-3.5 h-3.5" /></Button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <SearchableSelect
                      options={[
                        { value: "message", label: "ส่งข้อความ" },
                        { value: "uri", label: "เปิด URL" },
                        { value: "postback", label: "Postback (สำหรับ Auto-reply)" },
                      ]}
                      value={a.action.type}
                      onValueChange={(v) => updateArea(i, { type: v, label: a.action.label, text: "", linkUri: "", data: "", displayText: "" })}
                    />
                    <Input placeholder="Label" value={a.action.label || ""} onChange={(e) => updateArea(i, { label: e.target.value })} />
                    {a.action.type === "message" && (
                      <Input placeholder="ข้อความ" value={(a.action as any).text || ""} onChange={(e) => updateArea(i, { text: e.target.value })} />
                    )}
                    {a.action.type === "uri" && (
                      <Input placeholder="https://..." value={(a.action as any).linkUri || ""} onChange={(e) => updateArea(i, { linkUri: e.target.value })} />
                    )}
                    {a.action.type === "postback" && (
                      <Input placeholder="postback data (เช่น action=buy)" value={(a.action as any).data || ""} onChange={(e) => updateArea(i, { data: e.target.value })} />
                    )}
                  </div>
                  {a.action.type === "postback" && (
                    <Input placeholder="Display text (ข้อความที่ user เห็นในแชต - ไม่บังคับ)" value={(a.action as any).displayText || ""} onChange={(e) => updateArea(i, { displayText: e.target.value })} />
                  )}
                </div>
              ))}
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>ยกเลิก</Button>
            <Button onClick={handleSaveTemplate} disabled={uploading}>
              <Save className="w-4 h-4 mr-1" /> {uploading ? "กำลังอัปโหลด..." : "บันทึกเป็น Template"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
