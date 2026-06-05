import { useEffect, useRef, useState } from "react";
import { useAppData } from "@/contexts/AppDataContext";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { useToast } from "@/hooks/use-toast";
import {
  LayoutGrid, Plus, Trash2, Star, Upload, Image as ImgIcon, Copy, Pencil, Link as LinkIcon,
  Unlink, Tag, Grid3x3,
} from "lucide-react";

// ---------------- Types ----------------
type ActionType =
  | "message" | "uri" | "postback" | "datetimepicker"
  | "camera" | "cameraRoll" | "location" | "richmenuswitch";

interface Action {
  type: ActionType;
  label?: string;
  text?: string;
  uri?: string;
  data?: string;
  displayText?: string;
  mode?: "date" | "time" | "datetime";
  initial?: string;
  min?: string;
  max?: string;
  richMenuAliasId?: string;
}

interface Area {
  bounds: { x: number; y: number; width: number; height: number };
  action: Action;
}

interface RichMenu {
  id: string;
  bot_id: string;
  name: string;
  chat_bar_text: string;
  size: { width: number; height: number };
  areas: Area[];
  selected: boolean;
  image_url: string | null;
  line_rich_menu_id: string | null;
  is_default: boolean;
  alias_id: string | null;
}

const SIZE_OPTIONS = [
  { value: "large", label: "ใหญ่ 2500x1686", w: 2500, h: 1686 },
  { value: "compact", label: "เล็ก 2500x843", w: 2500, h: 843 },
];

// ---------------- Grid Templates ----------------
type Tmpl = { id: string; label: string; sizeKey: "large" | "compact"; rects: { x: number; y: number; w: number; h: number }[] };
const TEMPLATES: Tmpl[] = [
  { id: "L-2x3", label: "ใหญ่ 2 แถว × 3 คอลัมน์ (6)", sizeKey: "large", rects: gridRects(3, 2, 2500, 1686) },
  { id: "L-1x3", label: "ใหญ่ 1 แถว × 3 คอลัมน์ (3)", sizeKey: "large", rects: gridRects(3, 1, 2500, 1686) },
  { id: "L-2x2", label: "ใหญ่ 2 แถว × 2 คอลัมน์ (4)", sizeKey: "large", rects: gridRects(2, 2, 2500, 1686) },
  { id: "L-bigleft", label: "ใหญ่ Big-Left (1+4)", sizeKey: "large", rects: bigLeftLayout(2500, 1686) },
  { id: "C-1x3", label: "เล็ก 1 แถว × 3 คอลัมน์ (3)", sizeKey: "compact", rects: gridRects(3, 1, 2500, 843) },
  { id: "C-1x2", label: "เล็ก 1 แถว × 2 คอลัมน์ (2)", sizeKey: "compact", rects: gridRects(2, 1, 2500, 843) },
  { id: "C-1x4", label: "เล็ก 1 แถว × 4 คอลัมน์ (4)", sizeKey: "compact", rects: gridRects(4, 1, 2500, 843) },
];
function gridRects(cols: number, rows: number, W: number, H: number) {
  const w = Math.floor(W / cols), h = Math.floor(H / rows);
  const rects: { x: number; y: number; w: number; h: number }[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++)
    rects.push({ x: c * w, y: r * h, w, h });
  return rects;
}
function bigLeftLayout(W: number, H: number) {
  const half = Math.floor(W / 2), q = Math.floor(H / 2);
  return [
    { x: 0, y: 0, w: half, h: H },
    { x: half, y: 0, w: half, h: q }, { x: half, y: q, w: half, h: q },
    { x: half, y: 0, w: Math.floor(half / 2), h: q }, // overlap fix below
  ].slice(0, 3).concat([
    { x: half, y: 0, w: Math.floor(half / 2), h: q },
    { x: half + Math.floor(half / 2), y: 0, w: Math.floor(half / 2), h: q },
    { x: half, y: q, w: Math.floor(half / 2), h: q },
    { x: half + Math.floor(half / 2), y: q, w: Math.floor(half / 2), h: q },
  ]);
}

const ACTION_TYPE_OPTIONS = [
  { value: "message", label: "ส่งข้อความ" },
  { value: "uri", label: "เปิด URL" },
  { value: "postback", label: "Postback" },
  { value: "datetimepicker", label: "เลือกวัน/เวลา" },
  { value: "camera", label: "เปิดกล้อง" },
  { value: "cameraRoll", label: "เปิดคลังรูป" },
  { value: "location", label: "ส่งตำแหน่ง" },
  { value: "richmenuswitch", label: "สลับเมนู (Switch)" },
];

// ---------------- Component ----------------
export const RichMenuManagement = () => {
  const { activeBots, recipients } = useAppData();
  const { toast } = useToast();
  const [selectedBot, setSelectedBot] = useState("");
  const [menus, setMenus] = useState<RichMenu[]>([]);
  const [loading, setLoading] = useState(false);
  const [openDialog, setOpenDialog] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // form
  const [name, setName] = useState("");
  const [chatBarText, setChatBarText] = useState("Menu");
  const [sizeKey, setSizeKey] = useState<"large" | "compact">("large");
  const [selected, setSelected] = useState(true);
  const [areas, setAreas] = useState<Area[]>([]);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [snap, setSnap] = useState(true);
  const [snapCols, setSnapCols] = useState(6);
  const [snapRows, setSnapRows] = useState(2);

  const imgRef = useRef<HTMLImageElement>(null);
  const [drawing, setDrawing] = useState<{ x: number; y: number } | null>(null);
  const [tempRect, setTempRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  // drag state for moving / resizing existing areas
  const [interaction, setInteraction] = useState<
    | null
    | { mode: "move"; idx: number; sx: number; sy: number; orig: Area["bounds"] }
    | { mode: "resize"; idx: number; sx: number; sy: number; orig: Area["bounds"]; corner: "se" }
  >(null);

  // alias dialog
  const [aliasDialog, setAliasDialog] = useState<{ open: boolean; menuId?: string; aliasId: string }>({ open: false, aliasId: "" });
  // link user dialog
  const [linkDialog, setLinkDialog] = useState<{ open: boolean; menuId?: string; lineUserId: string }>({ open: false, lineUserId: "" });

  const sizeOpt = SIZE_OPTIONS.find((s) => s.value === sizeKey)!;
  const userOptions = recipients.filter((r) => r.type === "user" && (!selectedBot || r.bot_id === selectedBot))
    .map((r) => ({ value: r.line_id, label: r.name }));

  useEffect(() => {
    if (activeBots.length && !selectedBot) setSelectedBot(activeBots[0].id);
  }, [activeBots]);

  useEffect(() => {
    if (selectedBot) loadMenus();
  }, [selectedBot]);

  const loadMenus = async () => {
    const { data } = await supabase
      .from("rich_menus")
      .select("*")
      .eq("bot_id", selectedBot)
      .order("created_at", { ascending: false });
    setMenus((data as any) || []);
  };

  const resetForm = () => {
    setName(""); setChatBarText("Menu"); setSizeKey("large"); setSelected(true);
    setAreas([]); setImageFile(null); setImagePreview(""); setEditingId(null);
  };

  const compressToJpegUnder1MB = (file: File, targetW: number, targetH: number): Promise<File> =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = targetW; canvas.height = targetH;
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const tryQ = (q: number) => {
          canvas.toBlob((b) => {
            if (!b) return reject(new Error("toBlob failed"));
            if (b.size <= 1024 * 1024 || q <= 0.4) {
              resolve(new File([b], file.name.replace(/\.[^.]+$/, ".jpg"), { type: "image/jpeg" }));
            } else tryQ(q - 0.1);
          }, "image/jpeg", q);
        };
        tryQ(0.92);
      };
      img.onerror = reject;
      img.src = URL.createObjectURL(file);
    });

  const onPickImage = async (f: File) => {
    try {
      const compressed = await compressToJpegUnder1MB(f, sizeOpt.w, sizeOpt.h);
      setImageFile(compressed);
      const r = new FileReader();
      r.onload = () => setImagePreview(r.result as string);
      r.readAsDataURL(compressed);
    } catch {
      toast({ title: "ผิดพลาด", description: "ไม่สามารถบีบอัดรูปได้", variant: "destructive" });
    }
  };

  // --- Snap helpers ---
  const snapValue = (v: number, step: number) => snap ? Math.round(v / step) * step : Math.round(v);
  const stepX = () => sizeOpt.w / Math.max(1, snapCols);
  const stepY = () => sizeOpt.h / Math.max(1, snapRows);

  // --- Mouse handlers on image ---
  const getImgPoint = (e: React.MouseEvent) => {
    const rect = imgRef.current!.getBoundingClientRect();
    const sx = sizeOpt.w / rect.width;
    const sy = sizeOpt.h / rect.height;
    return { px: (e.clientX - rect.left) * sx, py: (e.clientY - rect.top) * sy, rect };
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!imgRef.current) return;
    const target = e.target as HTMLElement;
    if (target.dataset.areaIdx) return; // handled by area handlers
    const { px, py } = getImgPoint(e);
    setDrawing({ x: px, y: py });
    setTempRect({ x: px, y: py, w: 0, h: 0 });
  };
  const handleMouseMove = (e: React.MouseEvent) => {
    if (!imgRef.current) return;
    if (interaction) {
      const { px, py } = getImgPoint(e);
      const next = [...areas];
      const o = interaction.orig;
      if (interaction.mode === "move") {
        const nx = clamp(snapValue(o.x + (px - interaction.sx), stepX()), 0, sizeOpt.w - o.width);
        const ny = clamp(snapValue(o.y + (py - interaction.sy), stepY()), 0, sizeOpt.h - o.height);
        next[interaction.idx].bounds = { ...o, x: nx, y: ny };
      } else {
        const nw = clamp(snapValue(o.width + (px - interaction.sx), stepX()), 10, sizeOpt.w - o.x);
        const nh = clamp(snapValue(o.height + (py - interaction.sy), stepY()), 10, sizeOpt.h - o.y);
        next[interaction.idx].bounds = { ...o, width: nw, height: nh };
      }
      setAreas(next);
      return;
    }
    if (!drawing) return;
    const { px, py } = getImgPoint(e);
    setTempRect({
      x: Math.min(drawing.x, px),
      y: Math.min(drawing.y, py),
      w: Math.abs(px - drawing.x),
      h: Math.abs(py - drawing.y),
    });
  };
  const handleMouseUp = () => {
    if (interaction) { setInteraction(null); return; }
    if (!tempRect || !imgRef.current || tempRect.w < 10 || tempRect.h < 10) {
      setDrawing(null); setTempRect(null); return;
    }
    const newArea: Area = {
      bounds: {
        x: clamp(snapValue(tempRect.x, stepX()), 0, sizeOpt.w - 10),
        y: clamp(snapValue(tempRect.y, stepY()), 0, sizeOpt.h - 10),
        width: clamp(snapValue(tempRect.w, stepX()), 10, sizeOpt.w),
        height: clamp(snapValue(tempRect.h, stepY()), 10, sizeOpt.h),
      },
      action: { type: "message", label: "Action", text: "" },
    };
    setAreas([...areas, newArea]);
    setDrawing(null); setTempRect(null);
  };

  const startAreaInteraction = (e: React.MouseEvent, idx: number, mode: "move" | "resize") => {
    e.stopPropagation();
    const { px, py } = getImgPoint(e);
    setInteraction({ mode, idx, sx: px, sy: py, orig: { ...areas[idx].bounds }, corner: "se" } as any);
  };

  const updateAreaAction = (idx: number, patch: Partial<Action>) => {
    const next = [...areas];
    next[idx].action = { ...next[idx].action, ...patch } as Action;
    setAreas(next);
  };
  const updateAreaType = (idx: number, t: ActionType) => {
    const next = [...areas];
    next[idx].action = { type: t, label: next[idx].action.label || "Action" };
    setAreas(next);
  };
  const removeArea = (idx: number) => setAreas(areas.filter((_, i) => i !== idx));

  // --- Apply template ---
  const applyTemplate = (tmplId: string) => {
    const t = TEMPLATES.find((x) => x.id === tmplId);
    if (!t) return;
    setSizeKey(t.sizeKey);
    setAreas(t.rects.map((r) => ({
      bounds: { x: r.x, y: r.y, width: r.w, height: r.h },
      action: { type: "message", label: "Action", text: "" },
    })));
  };

  // --- Open Edit ---
  const openEdit = (m: RichMenu) => {
    setEditingId(m.id);
    setName(m.name);
    setChatBarText(m.chat_bar_text);
    setSizeKey(m.size.height >= 1500 ? "large" : "compact");
    setAreas(m.areas || []);
    setSelected(m.selected);
    setImageFile(null);
    setImagePreview(m.image_url || "");
    setOpenDialog(true);
  };

  // --- Validate area actions ---
  const validateAreas = (): string | null => {
    for (const a of areas) {
      const ac = a.action;
      if (!ac.label || ac.label.length > 20) return "Label ทุก area ต้องไม่ว่างและไม่เกิน 20 ตัวอักษร";
      if (ac.type === "message" && !ac.text) return "กรุณากรอกข้อความใน Action 'ส่งข้อความ'";
      if (ac.type === "uri" && !/^https?:\/\//.test(ac.uri || "")) return "URL ต้องขึ้นต้นด้วย http(s)://";
      if (ac.type === "postback" && !ac.data) return "Postback data ห้ามว่าง";
      if (ac.type === "richmenuswitch" && !ac.richMenuAliasId) return "Switch ต้องระบุ Alias ID";
    }
    return null;
  };

  // --- Create / Update ---
  const handleSave = async () => {
    if (!selectedBot || !name || areas.length === 0) {
      toast({ title: "กรอกข้อมูลให้ครบ", description: "ต้องมีชื่อ และอย่างน้อย 1 area", variant: "destructive" });
      return;
    }
    if (!editingId && !imageFile) {
      toast({ title: "ต้องอัปโหลดรูป", variant: "destructive" }); return;
    }
    const err = validateAreas();
    if (err) { toast({ title: "Action ไม่ถูกต้อง", description: err, variant: "destructive" }); return; }

    setLoading(true);
    try {
      const lineAreas = areas.map((a) => ({ bounds: a.bounds, action: cleanAction(a.action) }));

      // Upload image to storage if any (used both for create and update)
      let storagePath: string | undefined;
      let contentType: string | undefined;
      if (imageFile) {
        const ext = "jpg";
        const idForPath = editingId || crypto.randomUUID();
        storagePath = `${selectedBot}/${idForPath}.${ext}`;
        contentType = imageFile.type;
        const upStor = await supabase.storage.from("rich-menus")
          .upload(storagePath, imageFile, { upsert: true, contentType });
        if (upStor.error) throw new Error(upStor.error.message);
      }

      if (editingId) {
        // update
        const r = await supabase.functions.invoke("rich-menu", {
          body: {
            action: "update",
            botId: selectedBot,
            menuId: editingId,
            name, chatBarText, selected,
            size: { width: sizeOpt.w, height: sizeOpt.h },
            areas: lineAreas,
            storagePath, contentType,
          },
        });
        if (r.error || r.data?.error) throw new Error(r.data?.error || r.error?.message);
        if (storagePath) {
          const { data: pub } = supabase.storage.from("rich-menus").getPublicUrl(storagePath);
          await supabase.from("rich_menus").update({ image_url: pub.publicUrl }).eq("id", editingId);
        }
        toast({ title: "อัปเดตแล้ว" });
      } else {
        // create
        const created = await supabase.functions.invoke("rich-menu", {
          body: {
            action: "create",
            botId: selectedBot,
            name, chatBarText, selected,
            size: { width: sizeOpt.w, height: sizeOpt.h },
            areas: lineAreas,
          },
        });
        if (created.error || created.data?.error) throw new Error(created.data?.error || created.error?.message);
        const menuRow = created.data.menu as RichMenu;

        // move uploaded path to use real id
        const finalPath = `${selectedBot}/${menuRow.id}.jpg`;
        if (storagePath && storagePath !== finalPath) {
          const { data: blob } = await supabase.storage.from("rich-menus").download(storagePath);
          if (blob) {
            await supabase.storage.from("rich-menus").upload(finalPath, blob, { upsert: true, contentType });
            await supabase.storage.from("rich-menus").remove([storagePath]);
          }
        }
        const up = await supabase.functions.invoke("rich-menu", {
          body: { action: "uploadImage", botId: selectedBot, menuId: menuRow.id, storagePath: finalPath, contentType },
        });
        if (up.error || up.data?.error) throw new Error(up.data?.error || up.error?.message);
        const { data: pub } = supabase.storage.from("rich-menus").getPublicUrl(finalPath);
        await supabase.from("rich_menus").update({ image_url: pub.publicUrl }).eq("id", menuRow.id);
        toast({ title: "สร้างแล้ว", description: name });
      }
      setOpenDialog(false); resetForm(); loadMenus();
    } catch (e: any) {
      toast({ title: "ผิดพลาด", description: String(e.message || e), variant: "destructive" });
    } finally { setLoading(false); }
  };

  const handleClone = async (m: RichMenu) => {
    setLoading(true);
    const r = await supabase.functions.invoke("rich-menu", {
      body: { action: "clone", botId: selectedBot, menuId: m.id },
    });
    if (r.error || r.data?.error) {
      toast({ title: "ผิดพลาด", description: String(r.data?.error || r.error?.message), variant: "destructive" });
    } else {
      toast({ title: "Clone สำเร็จ" });
      loadMenus();
    }
    setLoading(false);
  };

  const handleSetDefault = async (m: RichMenu) => {
    setLoading(true);
    const r = await supabase.functions.invoke("rich-menu", {
      body: { action: "setDefault", botId: selectedBot, menuId: m.id },
    });
    if (r.error || r.data?.error) {
      toast({ title: "ผิดพลาด", description: String(r.data?.error || r.error?.message), variant: "destructive" });
    } else { toast({ title: "ตั้งเป็น Default แล้ว" }); loadMenus(); }
    setLoading(false);
  };

  const handleCancelDefault = async () => {
    setLoading(true);
    await supabase.functions.invoke("rich-menu", {
      body: { action: "cancelDefault", botId: selectedBot },
    });
    toast({ title: "ยกเลิก Default แล้ว" });
    loadMenus();
    setLoading(false);
  };

  const handleDelete = async (m: RichMenu) => {
    if (!confirm(`ลบ "${m.name}"?`)) return;
    setLoading(true);
    await supabase.functions.invoke("rich-menu", {
      body: { action: "delete", botId: selectedBot, menuId: m.id },
    });
    toast({ title: "ลบแล้ว" });
    loadMenus();
    setLoading(false);
  };

  const submitAlias = async () => {
    if (!aliasDialog.menuId || !aliasDialog.aliasId) return;
    setLoading(true);
    const r = await supabase.functions.invoke("rich-menu", {
      body: { action: "setAlias", botId: selectedBot, menuId: aliasDialog.menuId, aliasId: aliasDialog.aliasId },
    });
    if (r.error || r.data?.error) {
      toast({ title: "ผิดพลาด", description: String(r.data?.error || r.error?.message), variant: "destructive" });
    } else {
      toast({ title: `ตั้ง Alias = ${aliasDialog.aliasId}` });
      setAliasDialog({ open: false, aliasId: "" });
      loadMenus();
    }
    setLoading(false);
  };

  const removeAlias = async (m: RichMenu) => {
    if (!m.alias_id) return;
    if (!confirm(`ลบ alias "${m.alias_id}"?`)) return;
    setLoading(true);
    await supabase.functions.invoke("rich-menu", {
      body: { action: "deleteAlias", botId: selectedBot, aliasId: m.alias_id },
    });
    toast({ title: "ลบ Alias แล้ว" });
    loadMenus();
    setLoading(false);
  };

  const submitLinkUser = async () => {
    if (!linkDialog.menuId || !linkDialog.lineUserId) return;
    setLoading(true);
    const r = await supabase.functions.invoke("rich-menu", {
      body: { action: "linkUser", botId: selectedBot, menuId: linkDialog.menuId, lineUserId: linkDialog.lineUserId },
    });
    if (r.error || r.data?.error) {
      toast({ title: "ผิดพลาด", description: String(r.data?.error || r.error?.message), variant: "destructive" });
    } else {
      toast({ title: "ผูกกับ user แล้ว" });
      setLinkDialog({ open: false, lineUserId: "" });
    }
    setLoading(false);
  };

  const unlinkUser = async (lineUserId: string) => {
    setLoading(true);
    const r = await supabase.functions.invoke("rich-menu", {
      body: { action: "unlinkUser", botId: selectedBot, lineUserId },
    });
    if (r.error || r.data?.error) {
      toast({ title: "ผิดพลาด", description: String(r.data?.error || r.error?.message), variant: "destructive" });
    } else toast({ title: "ยกเลิกผูกกับ user แล้ว" });
    setLoading(false);
  };

  const botOptions = activeBots.map((b) => ({ value: b.id, label: b.name }));

  return (
    <div className="space-y-5">
      <Card className="overflow-hidden">
        <CardHeader className="bg-gradient-to-r from-primary/10 to-transparent">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <CardTitle className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-lg bg-primary/15 flex items-center justify-center">
                <LayoutGrid className="w-5 h-5 text-primary" />
              </div>
              Rich Menu
            </CardTitle>
            <div className="flex items-center gap-2 flex-wrap">
              <SearchableSelect
                options={botOptions}
                value={selectedBot}
                onValueChange={setSelectedBot}
                placeholder="เลือกบอท"
                searchPlaceholder="ค้นหาบอท..."
                triggerClassName="w-[220px]"
              />
              <Button onClick={() => { resetForm(); setOpenDialog(true); }} disabled={!selectedBot}>
                <Plus className="w-4 h-4 mr-1" /> สร้าง
              </Button>
              <Button variant="outline" onClick={handleCancelDefault} disabled={!selectedBot || loading}>
                ยกเลิก Default
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-5">
          {menus.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <ImgIcon className="w-12 h-12 mx-auto mb-2 opacity-40" />
              ยังไม่มี Rich Menu สำหรับบอทนี้
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {menus.map((m) => (
                <Card key={m.id} className="overflow-hidden">
                  <div className="relative bg-muted">
                    {m.image_url ? (
                      <img src={m.image_url} alt={m.name} className="w-full h-auto" />
                    ) : (
                      <div className="aspect-[3/2] flex items-center justify-center text-muted-foreground">
                        <ImgIcon className="w-10 h-10" />
                      </div>
                    )}
                    {m.is_default && (
                      <Badge className="absolute top-2 left-2 bg-amber-500 text-white">
                        <Star className="w-3 h-3 mr-1" /> Default
                      </Badge>
                    )}
                    {m.alias_id && (
                      <Badge className="absolute top-2 right-2 bg-primary text-primary-foreground">
                        <Tag className="w-3 h-3 mr-1" /> {m.alias_id}
                      </Badge>
                    )}
                  </div>
                  <CardContent className="p-3 space-y-2">
                    <div className="font-semibold">{m.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {m.size.width}x{m.size.height} • {m.areas?.length || 0} areas • {m.chat_bar_text}
                    </div>
                    <div className="flex gap-1 flex-wrap pt-1">
                      <Button size="sm" variant="outline" onClick={() => openEdit(m)}>
                        <Pencil className="w-3.5 h-3.5 mr-1" /> แก้ไข
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleClone(m)} disabled={loading}>
                        <Copy className="w-3.5 h-3.5 mr-1" /> Clone
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleSetDefault(m)} disabled={m.is_default || loading}>
                        <Star className="w-3.5 h-3.5 mr-1" /> Default
                      </Button>
                      <Button size="sm" variant="outline"
                        onClick={() => setAliasDialog({ open: true, menuId: m.id, aliasId: m.alias_id || "" })}>
                        <Tag className="w-3.5 h-3.5 mr-1" /> Alias
                      </Button>
                      {m.alias_id && (
                        <Button size="sm" variant="outline" onClick={() => removeAlias(m)}>
                          <Unlink className="w-3.5 h-3.5" />
                        </Button>
                      )}
                      <Button size="sm" variant="outline"
                        onClick={() => setLinkDialog({ open: true, menuId: m.id, lineUserId: "" })}>
                        <LinkIcon className="w-3.5 h-3.5 mr-1" /> ผูก User
                      </Button>
                      <Button size="sm" variant="outline" className="text-destructive" onClick={() => handleDelete(m)} disabled={loading}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create / Edit Dialog */}
      <Dialog open={openDialog} onOpenChange={(o) => { setOpenDialog(o); if (!o) resetForm(); }}>
        <DialogContent className="max-w-5xl max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? "แก้ไข Rich Menu" : "สร้าง Rich Menu"}</DialogTitle>
            <DialogDescription>วาดสี่เหลี่ยม / ลากย้าย / ปรับขนาดมุมล่างขวาเพื่อกำหนด area</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div>
                <Label>ชื่อ *</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={300} />
              </div>
              <div>
                <Label>ข้อความบน Chat Bar (≤14)</Label>
                <Input value={chatBarText} onChange={(e) => setChatBarText(e.target.value)} maxLength={14} />
              </div>
              <div>
                <Label>ขนาด</Label>
                <SearchableSelect
                  options={SIZE_OPTIONS.map((s) => ({ value: s.value, label: s.label }))}
                  value={sizeKey}
                  onValueChange={(v) => setSizeKey(v as any)}
                />
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={selected} onCheckedChange={setSelected} />
                <Label className="cursor-pointer">เปิดเมนูทันทีเมื่อเข้าแชท (selected)</Label>
              </div>

              <div className="border rounded p-3 space-y-2 bg-muted/30">
                <Label className="flex items-center gap-2">
                  <Grid3x3 className="w-4 h-4" /> Template สำเร็จรูป
                </Label>
                <SearchableSelect
                  options={TEMPLATES.filter((t) => t.sizeKey === sizeKey).map((t) => ({ value: t.id, label: t.label }))}
                  value=""
                  onValueChange={applyTemplate}
                  placeholder="เลือก layout เพื่อสร้าง areas อัตโนมัติ"
                />
                <div className="flex items-center gap-2 pt-2">
                  <Switch checked={snap} onCheckedChange={setSnap} />
                  <Label className="cursor-pointer text-sm">Snap to grid</Label>
                  <Input type="number" className="w-16 h-8" value={snapCols} min={1} max={12}
                    onChange={(e) => setSnapCols(Number(e.target.value) || 1)} />
                  <span className="text-xs">×</span>
                  <Input type="number" className="w-16 h-8" value={snapRows} min={1} max={6}
                    onChange={(e) => setSnapRows(Number(e.target.value) || 1)} />
                </div>
              </div>

              <div>
                <Label>รูปภาพ ({sizeOpt.w}x{sizeOpt.h}, ≤1MB) {editingId && "— ไม่อัปก็ได้ (ใช้รูปเดิม)"}</Label>
                <Input type="file" accept="image/png,image/jpeg" onChange={(e) => e.target.files?.[0] && onPickImage(e.target.files[0])} />
              </div>
            </div>

            <div className="space-y-2">
              <Label>พื้นที่กด ({areas.length})</Label>
              {imagePreview ? (
                <div
                  className="relative inline-block border rounded overflow-hidden cursor-crosshair select-none"
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseUp}
                  onMouseLeave={() => { setDrawing(null); setTempRect(null); setInteraction(null); }}
                >
                  <img ref={imgRef} src={imagePreview} alt="preview" className="block max-w-full" draggable={false} />
                  {/* grid overlay when snap on */}
                  {snap && imgRef.current && (
                    <div className="absolute inset-0 pointer-events-none opacity-40"
                      style={{
                        backgroundImage: `
                          linear-gradient(to right, hsl(var(--primary) / 0.4) 1px, transparent 1px),
                          linear-gradient(to bottom, hsl(var(--primary) / 0.4) 1px, transparent 1px)
                        `,
                        backgroundSize: `${100 / snapCols}% ${100 / snapRows}%`,
                      }}
                    />
                  )}
                  {imgRef.current && areas.map((a, i) => {
                    const rect = imgRef.current!.getBoundingClientRect();
                    const sx = rect.width / sizeOpt.w;
                    const sy = rect.height / sizeOpt.h;
                    return (
                      <div
                        key={i}
                        data-area-idx={i}
                        onMouseDown={(e) => startAreaInteraction(e, i, "move")}
                        className="absolute border-2 border-primary bg-primary/20 text-xs font-bold text-primary flex items-center justify-center cursor-move"
                        style={{
                          left: a.bounds.x * sx,
                          top: a.bounds.y * sy,
                          width: a.bounds.width * sx,
                          height: a.bounds.height * sy,
                        }}
                      >
                        {i + 1}
                        <div
                          data-area-idx={i}
                          onMouseDown={(e) => startAreaInteraction(e, i, "resize")}
                          className="absolute right-0 bottom-0 w-3 h-3 bg-primary cursor-se-resize"
                        />
                      </div>
                    );
                  })}
                  {tempRect && (
                    <div className="absolute border-2 border-dashed border-amber-500 bg-amber-500/20 pointer-events-none"
                      style={{
                        left: (tempRect.x / sizeOpt.w) * 100 + "%",
                        top: (tempRect.y / sizeOpt.h) * 100 + "%",
                        width: (tempRect.w / sizeOpt.w) * 100 + "%",
                        height: (tempRect.h / sizeOpt.h) * 100 + "%",
                      }} />
                  )}
                </div>
              ) : (
                <div className="aspect-[3/2] border-2 border-dashed rounded flex items-center justify-center text-muted-foreground">
                  <Upload className="w-8 h-8" />
                </div>
              )}
              <p className="text-xs text-muted-foreground">
                ลากบนพื้นที่ว่าง = วาด area ใหม่ • ลากบน area = ย้าย • ลากมุมขวาล่าง = ปรับขนาด
              </p>
            </div>
          </div>

          {areas.length > 0 && (
            <div className="space-y-2">
              <Label>ตั้งค่าแต่ละ Area</Label>
              {areas.map((a, i) => (
                <div key={i} className="border rounded p-3 space-y-2 bg-muted/30">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-primary">Area {i + 1} <span className="text-xs text-muted-foreground font-normal">{a.bounds.x},{a.bounds.y} {a.bounds.width}×{a.bounds.height}</span></span>
                    <Button size="sm" variant="ghost" onClick={() => removeArea(i)}><Trash2 className="w-3.5 h-3.5" /></Button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <SearchableSelect
                      options={ACTION_TYPE_OPTIONS}
                      value={a.action.type}
                      onValueChange={(v) => updateAreaType(i, v as ActionType)}
                    />
                    <Input
                      placeholder="Label (≤20)"
                      value={a.action.label || ""}
                      onChange={(e) => updateAreaAction(i, { label: e.target.value })}
                      maxLength={20}
                    />
                    {a.action.type === "message" && (
                      <Input placeholder="ข้อความที่ส่ง" value={a.action.text || ""}
                        onChange={(e) => updateAreaAction(i, { text: e.target.value })} />
                    )}
                    {a.action.type === "uri" && (
                      <Input placeholder="https://..." value={a.action.uri || ""}
                        onChange={(e) => updateAreaAction(i, { uri: e.target.value })} />
                    )}
                    {a.action.type === "postback" && (
                      <>
                        <Input placeholder="data" value={a.action.data || ""}
                          onChange={(e) => updateAreaAction(i, { data: e.target.value })} />
                        <Input placeholder="displayText (optional)" value={a.action.displayText || ""}
                          onChange={(e) => updateAreaAction(i, { displayText: e.target.value })} />
                      </>
                    )}
                    {a.action.type === "datetimepicker" && (
                      <>
                        <SearchableSelect
                          options={[{ value: "date", label: "date" }, { value: "time", label: "time" }, { value: "datetime", label: "datetime" }]}
                          value={a.action.mode || "datetime"}
                          onValueChange={(v) => updateAreaAction(i, { mode: v as any })}
                        />
                        <Input placeholder="data" value={a.action.data || ""}
                          onChange={(e) => updateAreaAction(i, { data: e.target.value })} />
                      </>
                    )}
                    {a.action.type === "richmenuswitch" && (
                      <>
                        <Input placeholder="richMenuAliasId" value={a.action.richMenuAliasId || ""}
                          onChange={(e) => updateAreaAction(i, { richMenuAliasId: e.target.value })} />
                        <Input placeholder="data" value={a.action.data || ""}
                          onChange={(e) => updateAreaAction(i, { data: e.target.value })} />
                      </>
                    )}
                    {(a.action.type === "camera" || a.action.type === "cameraRoll" || a.action.type === "location") && (
                      <div className="text-xs text-muted-foreground self-center">ไม่ต้องตั้งค่าเพิ่ม</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenDialog(false)}>ยกเลิก</Button>
            <Button onClick={handleSave} disabled={loading}>
              {loading ? "กำลังบันทึก..." : (editingId ? "บันทึกการแก้ไข" : "สร้าง Rich Menu")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Alias Dialog */}
      <Dialog open={aliasDialog.open} onOpenChange={(o) => setAliasDialog((p) => ({ ...p, open: o }))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ตั้งค่า Rich Menu Alias</DialogTitle>
            <DialogDescription>
              ใช้กับ action "richmenuswitch" เพื่อสลับเมนู (เช่น menu-a / menu-b)
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Alias ID</Label>
            <Input
              placeholder="เช่น menu-a"
              value={aliasDialog.aliasId}
              onChange={(e) => setAliasDialog((p) => ({ ...p, aliasId: e.target.value }))}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAliasDialog({ open: false, aliasId: "" })}>ยกเลิก</Button>
            <Button onClick={submitAlias} disabled={loading}>บันทึก</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Link User Dialog */}
      <Dialog open={linkDialog.open} onOpenChange={(o) => setLinkDialog((p) => ({ ...p, open: o }))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ผูก Rich Menu กับ User รายคน</DialogTitle>
            <DialogDescription>เลือก user หรือกรอก LINE userId</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>เลือกจากรายการ</Label>
              <SearchableSelect
                options={userOptions}
                value={linkDialog.lineUserId}
                onValueChange={(v) => setLinkDialog((p) => ({ ...p, lineUserId: v }))}
                placeholder="เลือก user"
                searchPlaceholder="ค้นหา..."
              />
            </div>
            <div>
              <Label>หรือกรอก userId เอง</Label>
              <Input
                placeholder="Uxxxxxxxx..."
                value={linkDialog.lineUserId}
                onChange={(e) => setLinkDialog((p) => ({ ...p, lineUserId: e.target.value }))}
              />
            </div>
            {linkDialog.lineUserId && (
              <Button variant="outline" size="sm" onClick={() => unlinkUser(linkDialog.lineUserId)}>
                <Unlink className="w-3.5 h-3.5 mr-1" /> ยกเลิกผูก user นี้
              </Button>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLinkDialog({ open: false, lineUserId: "" })}>ปิด</Button>
            <Button onClick={submitLinkUser} disabled={loading || !linkDialog.lineUserId}>ผูก</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// ---------------- Helpers ----------------
function clamp(v: number, lo: number, hi: number) { return Math.max(lo, Math.min(hi, v)); }

function cleanAction(a: Action): any {
  const out: any = { type: a.type };
  if (a.label) out.label = a.label;
  switch (a.type) {
    case "message": out.text = a.text; break;
    case "uri": out.uri = a.uri; break;
    case "postback":
      out.data = a.data;
      if (a.displayText) out.displayText = a.displayText;
      break;
    case "datetimepicker":
      out.data = a.data || "datetime";
      out.mode = a.mode || "datetime";
      if (a.initial) out.initial = a.initial;
      if (a.min) out.min = a.min;
      if (a.max) out.max = a.max;
      break;
    case "richmenuswitch":
      out.richMenuAliasId = a.richMenuAliasId;
      out.data = a.data || "switch";
      break;
    // camera, cameraRoll, location: only type + label
  }
  return out;
}
