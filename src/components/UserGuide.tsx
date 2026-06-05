import { useState } from "react";
import {
  Bot, Send, FileText, History, Package, Zap, Database, Settings,
  CreditCard, LayoutGrid, Map, Shield, BookOpen, ChevronRight,
  MessageSquare, Sparkles, CheckCircle2, AlertCircle, Lightbulb, KeyRound,
} from "lucide-react";
import guideLine1 from "@/assets/guide-line-1-provider.jpg";
import guideLine2 from "@/assets/guide-line-2-secret.jpg";
import guideLine3 from "@/assets/guide-line-3-token.jpg";
import guideLine4 from "@/assets/guide-line-4-webhook.jpg";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { cn } from "@/lib/utils";

interface GuideStep {
  title: string;
  desc: string;
  image?: string;
  imageAlt?: string;
}

interface GuideSection {
  id: string;
  title: string;
  icon: any;
  badge?: string;
  intro: string;
  steps: GuideStep[];
  tips?: string[];
}

const sections: GuideSection[] = [
  {
    id: "getting-started",
    title: "เริ่มต้นใช้งาน",
    icon: Sparkles,
    badge: "เริ่มที่นี่",
    intro: "ขั้นตอนการตั้งค่าครั้งแรก ก่อนเริ่มใช้งานระบบ",
    steps: [
      { title: "1. สมัครสมาชิก / เข้าสู่ระบบ", desc: "สมัครด้วยอีเมลและรหัสผ่านที่หน้า Login (อีเมลแรกที่สมัครจะเป็น Admin โดยอัตโนมัติ)" },
      { title: "2. เพิ่มบอท LINE", desc: "ไปที่เมนู 'จัดการบอท' แล้วกรอก Channel Access Token และ Channel Secret จาก LINE Developers Console" },
      { title: "3. ตั้งค่า Webhook URL", desc: "คัดลอก Webhook URL จากหน้าจัดการบอทไปวางที่ LINE Developers Console เพื่อรับข้อความ" },
      { title: "4. ทดสอบการรับ-ส่งข้อความ", desc: "เพิ่มบอทเป็นเพื่อนใน LINE แล้วทักทาย ระบบจะบันทึกผู้ใช้ใน Chat Logs โดยอัตโนมัติ" },
    ],
    tips: [
      "ข้อมูลทั้งหมดของคุณจะถูกแยกออกจากผู้ใช้คนอื่น (Row Level Security)",
      "เฉพาะ Admin เท่านั้นที่เห็นข้อมูลของผู้ใช้ทุกคนได้",
    ],
  },
  {
    id: "connect-token",
    title: "เชื่อมต่อ Token บอท",
    icon: KeyRound,
    badge: "สำคัญ",
    intro: "วิธีขอ Channel Access Token / Channel Secret จาก LINE Developers Console และนำมาใส่ในระบบ พร้อมรูปประกอบทุกขั้นตอน",
    steps: [
      {
        title: "1. เข้า LINE Developers Console",
        desc: "เปิด https://developers.line.biz/console/ แล้วล็อกอินด้วยบัญชี LINE จากนั้นกด 'Create a new provider' เพื่อสร้าง Provider ใหม่ (ถ้ายังไม่มี)",
        image: guideLine1,
        imageAlt: "หน้า Providers ของ LINE Developers Console",
      },
      {
        title: "2. สร้าง Channel แบบ Messaging API",
        desc: "ภายใน Provider ที่สร้าง กด 'Create a Messaging API channel' กรอกชื่อบอท, คำอธิบาย, หมวดหมู่ แล้วกด Create",
      },
      {
        title: "3. คัดลอก Channel Secret",
        desc: "เข้าแท็บ 'Basic settings' เลื่อนลงหา 'Channel secret' กดปุ่ม Copy เพื่อคัดลอกไว้",
        image: guideLine2,
        imageAlt: "ตำแหน่ง Channel secret ในแท็บ Basic settings",
      },
      {
        title: "4. ออก Channel Access Token",
        desc: "เข้าแท็บ 'Messaging API' เลื่อนลงไปที่ 'Channel access token (long-lived)' กดปุ่ม 'Issue' เพื่อสร้าง Token แล้ว Copy เก็บไว้",
        image: guideLine3,
        imageAlt: "ปุ่ม Issue สำหรับสร้าง Channel access token",
      },
      {
        title: "5. นำ Token + Secret มาใส่ในระบบ",
        desc: "ที่เมนู 'จัดการบอท' → กด 'เพิ่มบอท' → กรอกชื่อบอท, วาง Channel Access Token และ Channel Secret ที่คัดลอกมา → กด 'บันทึก' ระบบจะแสดง Webhook URL ออกมาให้",
      },
      {
        title: "6. ตั้งค่า Webhook URL กลับไปที่ LINE",
        desc: "คัดลอก Webhook URL จากในระบบ → กลับไปที่ LINE Console แท็บ Messaging API → ใส่ในช่อง 'Webhook URL' → เปิด 'Use webhook' = ON → ปิด 'Auto-reply messages' = OFF → กด Save",
        image: guideLine4,
        imageAlt: "ตั้งค่า Webhook URL และเปิด Use webhook ปิด Auto-reply",
      },
      {
        title: "7. ทดสอบ",
        desc: "สแกน QR ของบอทจากแท็บ Messaging API เพื่อเพิ่มเป็นเพื่อน แล้วทักทาย — ถ้าตั้งค่าถูกต้อง ระบบจะแสดงข้อความใน 'ประวัติแชท' ทันที",
      },
    ],
    tips: [
      "Channel Secret และ Access Token ห้ามเผยแพร่ต่อสาธารณะ — ถ้าหลุดให้กด Re-issue ใน LINE Console ทันที",
      "ถ้าบอทไม่ตอบ ตรวจสอบว่า 'Auto-reply messages' และ 'Greeting messages' ใน LINE Official Account Manager ปิดอยู่",
      "Webhook URL จะแตกต่างกันตามบอท สามารถดูได้ที่หน้า 'จัดการบอท' ทุกตัว",
    ],
  },
  {
    id: "bots",
    title: "จัดการบอท",
    icon: Bot,
    intro: "เพิ่ม/แก้ไข/ลบ บอท LINE และตั้งค่าการเชื่อมต่อ",
    steps: [
      { title: "เพิ่มบอทใหม่", desc: "กดปุ่ม 'เพิ่มบอท' กรอกชื่อ, Channel Access Token, Channel Secret" },
      { title: "ตั้งสถานะ ACTIVE/INACTIVE", desc: "INACTIVE จะหยุดส่ง Push Message เพื่อประหยัดโควต้า แต่ยังรับ Webhook ได้" },
      { title: "อัปโหลด Avatar", desc: "ใส่รูปประจำบอท (สูงสุด 5MB) เพื่อให้แสดงในตัวอย่างแชท" },
    ],
  },
  {
    id: "auto-reply",
    title: "Auto Reply (ตอบกลับอัตโนมัติ)",
    icon: Zap,
    intro: "ตั้งคำตอบอัตโนมัติเมื่อลูกค้าพิมพ์คำที่กำหนด",
    steps: [
      { title: "เลือกประเภทการจับคู่", desc: "Exact = ตรงเป๊ะ, Contains = มีคำนี้ในข้อความ, Starts with = ขึ้นต้นด้วย" },
      { title: "เพิ่มข้อความตอบกลับ", desc: "ส่งได้สูงสุด 5 ข้อความต่อครั้ง (ผ่าน Reply API) ถ้าเกิน 5 ระบบจะใช้ Push API ให้อัตโนมัติ" },
      { title: "เพิ่ม Quick Reply", desc: "ปุ่มลัดที่แสดงให้ลูกค้ากดเลือก สูงสุด 13 ปุ่ม" },
    ],
    tips: ["ใช้ 'ชุด Quick Reply' เพื่อใช้ซ้ำในหลาย Auto Reply ได้"],
  },
  {
    id: "rich-menu",
    title: "Rich Menu",
    icon: LayoutGrid,
    intro: "เมนูภาพด้านล่างหน้าแชท LINE",
    steps: [
      { title: "อัปโหลดภาพ", desc: "ขนาดมาตรฐาน 2500x1686 หรือ 2500x843 px" },
      { title: "วาดพื้นที่คลิก", desc: "ลากกรอบบนภาพเพื่อกำหนดปุ่ม แต่ละปุ่มกำหนด action ได้ (ส่งข้อความ, เปิดลิงก์, อื่นๆ)" },
      { title: "Publish", desc: "กดเผยแพร่เพื่อให้ Rich Menu แสดงบนบอท" },
    ],
  },
  {
    id: "imagemap",
    title: "ImageMap",
    icon: Map,
    intro: "ส่งภาพที่กดได้หลายตำแหน่งในข้อความเดียว",
    steps: [
      { title: "อัปโหลดภาพหลัก", desc: "ภาพจะถูกแบ่งเป็นพื้นที่ที่กดได้" },
      { title: "วาดพื้นที่คลิก", desc: "กำหนดได้ว่าแต่ละพื้นที่กดแล้วทำอะไร" },
      { title: "บันทึกเป็น Template", desc: "นำไปใช้ส่งจากเมนู 'ส่งข้อความ' ได้" },
    ],
  },
  {
    id: "chat-logs",
    title: "Chat Logs (ประวัติแชท)",
    icon: Database,
    intro: "บันทึกข้อความเข้า-ออกทั้งหมดของบอท",
    steps: [
      { title: "ดูประวัติแชท", desc: "กรองตามบอท, ผู้รับ, วันที่, สถานะ (sent/failed)" },
      { title: "เทรนบอทจากแชท", desc: "เลือกข้อความลูกค้าที่ตอบบ่อย แล้วสร้าง Auto Reply ได้ทันที" },
      { title: "แนะนำคีย์เวิร์ด", desc: "ระบบวิเคราะห์คำที่ลูกค้าถามบ่อย แล้วแนะนำให้สร้าง Auto Reply" },
    ],
  },
  {
    id: "message",
    title: "ส่งข้อความ (Broadcast/Push)",
    icon: Send,
    intro: "ส่งข้อความไปหาลูกค้าหรือกลุ่มที่เลือก",
    steps: [
      { title: "เลือกบอทและผู้รับ", desc: "เลือกผู้รับทีละคน หรือใช้ 'นำเข้าผู้รับ' ทีละหลายคน" },
      { title: "เลือกประเภทข้อความ", desc: "ข้อความ, รูป, วิดีโอ, Flex Message, ImageMap, Template ที่บันทึกไว้" },
      { title: "เพิ่ม Quick Reply (ถ้าต้องการ)", desc: "Quick Reply จะติดไปกับข้อความสุดท้าย" },
      { title: "กดส่ง", desc: "ระบบจะส่งและบันทึกผลใน 'ประวัติ'" },
    ],
    tips: ["ตรวจสอบโควต้า Push API ที่ LINE Console ก่อนส่งจำนวนมาก"],
  },
  {
    id: "templates",
    title: "Template (เทมเพลตข้อความ)",
    icon: FileText,
    intro: "บันทึกข้อความ/Flex Message/ImageMap ที่ใช้บ่อย",
    steps: [
      { title: "สร้าง Template", desc: "เลือกประเภท แล้วใส่เนื้อหา (รองรับ Flex JSON)" },
      { title: "ตรวจสอบความถูกต้อง", desc: "ระบบจะ Validate JSON ของ Flex/ImageMap ก่อนบันทึก ป้องกัน Error 400" },
      { title: "ใช้งาน", desc: "เลือกจาก dropdown ในหน้า 'ส่งข้อความ' หรือ Auto Reply" },
    ],
  },
  {
    id: "shipping",
    title: "ใบปะหน้า (Shipping Label)",
    icon: Package,
    intro: "พิมพ์ใบปะหน้าพัสดุจากออเดอร์",
    steps: [
      { title: "เลือกออเดอร์", desc: "Order ID format: ORD-YYYYMMDD-XXX" },
      { title: "เลือกขนาดกระดาษ", desc: "A4 หรือ 100x150mm รองรับ Fit to page" },
      { title: "พิมพ์", desc: "รองรับขนส่ง 10 รายในไทย — Hero image จะเปลี่ยนตามขนส่งที่เลือก" },
    ],
  },
  {
    id: "credit-line",
    title: "เงินเชื่อ (Credit Line)",
    icon: CreditCard,
    intro: "บันทึกการให้เครดิตลูกค้า ตรวจสลิปด้วย AI",
    steps: [
      { title: "ตั้งวงเงินลูกค้า", desc: "กำหนด credit limit รายคน หรือแชร์ในกลุ่ม (Group ID เดียวกัน)" },
      { title: "อัปโหลดสลิปโอน", desc: "Gemini AI จะอ่านยอดและตรวจสลิปซ้ำ (ภายใน 30 นาที)" },
      { title: "ติดตาม transaction", desc: "ระบบเก็บ confidence score ของ AI เพื่อตรวจสอบภายหลัง" },
    ],
  },
  {
    id: "history",
    title: "ประวัติการส่ง",
    icon: History,
    intro: "ดูประวัติการส่งข้อความ Broadcast ทั้งหมด",
    steps: [
      { title: "ดูสถานะ", desc: "SUCCESS / FAILED / PENDING" },
      { title: "ดูรายละเอียด", desc: "ผู้รับ, ข้อความที่ส่ง, เวลา" },
    ],
  },
  {
    id: "settings",
    title: "ตั้งค่าบัญชี",
    icon: Settings,
    intro: "เปลี่ยนรหัสผ่าน อีเมล และจัดการบัญชี",
    steps: [
      { title: "เปลี่ยนรหัสผ่าน", desc: "ตั้งรหัสผ่านใหม่ได้ทันที" },
      { title: "ออกจากระบบ", desc: "กดปุ่ม 'ออกจากระบบ' ที่แถบเมนูด้านซ้าย" },
    ],
  },
  {
    id: "admin",
    title: "Admin Panel (เฉพาะผู้ดูแล)",
    icon: Shield,
    badge: "Admin",
    intro: "จัดการผู้ใช้ทั้งระบบ",
    steps: [
      { title: "ดูรายชื่อผู้ใช้", desc: "เห็นทุกบัญชีที่สมัครเข้าระบบ" },
      { title: "ตั้ง/ถอด Admin", desc: "กำหนดสิทธิ์ Admin ให้ผู้ใช้คนอื่น" },
      { title: "ดูข้อมูลรวม", desc: "Admin เห็นบอท/ออเดอร์/แชทของผู้ใช้ทุกคน" },
    ],
  },
];

export const UserGuide = () => {
  const [activeId, setActiveId] = useState(sections[0].id);
  const active = sections.find((s) => s.id === activeId)!;
  const Icon = active.icon;

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-primary shadow-glow">
          <BookOpen className="h-6 w-6 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">คู่มือการใช้งาน</h1>
          <p className="text-sm text-muted-foreground mt-1">
            แนะนำวิธีใช้งานทุกฟีเจอร์ของระบบ LINE Bot Manager
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        {/* Sidebar list */}
        <Card className="p-2 h-fit lg:sticky lg:top-4">
          <nav className="space-y-0.5">
            {sections.map((s) => {
              const SIcon = s.icon;
              const isActive = s.id === activeId;
              return (
                <button
                  key={s.id}
                  onClick={() => setActiveId(s.id)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <SIcon className="h-4 w-4 flex-shrink-0" />
                  <span className="flex-1 text-left truncate">{s.title}</span>
                  {s.badge && (
                    <Badge variant={isActive ? "secondary" : "outline"} className="text-2xs">
                      {s.badge}
                    </Badge>
                  )}
                  <ChevronRight className={cn("h-3.5 w-3.5 transition-transform", isActive && "rotate-90")} />
                </button>
              );
            })}
          </nav>
        </Card>

        {/* Content */}
        <div className="space-y-5">
          <Card className="p-6">
            <div className="flex items-start gap-4 mb-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                <Icon className="h-6 w-6 text-primary" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-bold">{active.title}</h2>
                  {active.badge && <Badge>{active.badge}</Badge>}
                </div>
                <p className="text-sm text-muted-foreground mt-1">{active.intro}</p>
              </div>
            </div>

            <div className="space-y-3 mt-6">
              {active.steps.map((step, idx) => (
                <div key={idx} className="rounded-lg border border-border/60 p-4 hover:bg-muted/30 transition-colors">
                  <div className="flex gap-3">
                    <CheckCircle2 className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <h4 className="font-semibold text-sm">{step.title}</h4>
                      <p className="text-sm text-muted-foreground mt-1">{step.desc}</p>
                    </div>
                  </div>
                  {step.image && (
                    <div className="mt-3 ml-8 overflow-hidden rounded-lg border border-border/60 bg-muted/30">
                      <img
                        src={step.image}
                        alt={step.imageAlt || step.title}
                        loading="lazy"
                        width={1024}
                        height={640}
                        className="w-full h-auto"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>

            {active.tips && active.tips.length > 0 && (
              <div className="mt-6 rounded-lg border border-primary/20 bg-primary/5 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Lightbulb className="h-4 w-4 text-primary" />
                  <h4 className="text-sm font-semibold text-primary">เคล็ดลับ</h4>
                </div>
                <ul className="space-y-1.5">
                  {active.tips.map((tip, idx) => (
                    <li key={idx} className="text-sm text-foreground/80 flex gap-2">
                      <span className="text-primary">•</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>

          {/* FAQ */}
          {activeId === "getting-started" && (
            <Card className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <AlertCircle className="h-5 w-5 text-primary" />
                <h3 className="text-lg font-bold">คำถามที่พบบ่อย</h3>
              </div>
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="q1">
                  <AccordionTrigger className="text-sm">หาข้อมูล Channel Access Token / Secret ได้ที่ไหน?</AccordionTrigger>
                  <AccordionContent className="text-sm text-muted-foreground">
                    ที่ LINE Developers Console → เลือก Provider → เลือก Channel (Messaging API) → แท็บ Basic settings (ดู Channel Secret) และ Messaging API (กด Issue Channel Access Token)
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="q2">
                  <AccordionTrigger className="text-sm">ทำไมบอทไม่ตอบข้อความ?</AccordionTrigger>
                  <AccordionContent className="text-sm text-muted-foreground">
                    1) เช็ค Webhook URL ที่ตั้งใน LINE Console ว่าตรงกับที่ระบบให้ 2) เปิด Use webhook = ON 3) ปิด Auto-reply messages และ Greeting messages ใน LINE OA
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="q3">
                  <AccordionTrigger className="text-sm">ส่ง Push Message ไม่ได้ บอกว่าเกินโควต้า?</AccordionTrigger>
                  <AccordionContent className="text-sm text-muted-foreground">
                    บัญชี LINE OA ฟรีจำกัด Push Message ต่อเดือน ตรวจสอบที่ LINE Official Account Manager → Statistics → Messages หรืออัปเกรดแพ็กเกจ
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="q4">
                  <AccordionTrigger className="text-sm">ข้อมูลของฉันคนอื่นเห็นได้ไหม?</AccordionTrigger>
                  <AccordionContent className="text-sm text-muted-foreground">
                    ไม่ได้ ระบบใช้ Row Level Security แยกข้อมูลแต่ละบัญชี เฉพาะ Admin ของระบบเท่านั้นที่เห็นข้อมูลรวม
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </Card>
          )}

          <Card className="p-5 bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
            <div className="flex items-start gap-3">
              <MessageSquare className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-semibold">ต้องการความช่วยเหลือเพิ่มเติม?</p>
                <p className="text-muted-foreground mt-1">
                  ติดต่อผู้ดูแลระบบของคุณ หรือดูเอกสาร LINE Messaging API ที่{" "}
                  <a href="https://developers.line.biz/en/docs/messaging-api/" target="_blank" rel="noreferrer" className="text-primary underline">
                    developers.line.biz
                  </a>
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
