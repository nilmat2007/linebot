import {
  Bot,
  Send,
  FileText,
  History,
  Package,
  Zap,
  Database,
  Settings,
  Menu,
  MessageSquare,
  LogOut,
  CreditCard,
  Sparkles,
  LayoutGrid,
  Map,
  Shield,
  BookOpen,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";

interface MobileNavProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  onLogout?: () => void;
}

const baseMenuItems = [
  { id: "bots", label: "จัดการบอท", icon: Bot, group: "main" },
  { id: "auto-reply", label: "Auto Reply", icon: Zap, group: "main" },
  { id: "rich-menu", label: "Rich Menu", icon: LayoutGrid, group: "main" },
  { id: "imagemap", label: "ImageMap", icon: Map, group: "main" },
  { id: "chat-logs", label: "Chat Logs", icon: Database, group: "main" },
  { id: "message", label: "ส่งข้อความ", icon: Send, group: "tools" },
  { id: "templates", label: "Template", icon: FileText, group: "tools" },
  { id: "shipping", label: "ใบปะหน้า", icon: Package, group: "tools" },
  { id: "credit-line", label: "เงินเชื่อ", icon: CreditCard, group: "tools" },
  { id: "history", label: "ประวัติ", icon: History, group: "tools" },
  { id: "guide", label: "คู่มือใช้งาน", icon: BookOpen, group: "help" },
  { id: "settings", label: "ตั้งค่า", icon: Settings, group: "system" },
];

const bottomNavItems = [
  { id: "bots", label: "บอท", icon: Bot },
  { id: "message", label: "ส่ง", icon: Send },
  { id: "chat-logs", label: "แชท", icon: Database },
  { id: "shipping", label: "ออเดอร์", icon: Package },
  { id: "credit-line", label: "เงินเชื่อ", icon: CreditCard },
];

const groups = [
  { key: "main", label: "หลัก" },
  { key: "tools", label: "เครื่องมือ" },
  { key: "help", label: "ช่วยเหลือ" },
  { key: "admin", label: "ผู้ดูแล" },
  { key: "system", label: "ระบบ" },
];

export const MobileNav = ({ activeTab, onTabChange, onLogout }: MobileNavProps) => {
  const { isAdmin } = useAuth();
  const menuItems = isAdmin
    ? [...baseMenuItems, { id: "admin", label: "Admin Panel", icon: Shield, group: "admin" }]
    : baseMenuItems;
  const [isOpen, setIsOpen] = useState(false);

  const handleTabChange = (tab: string) => {
    onTabChange(tab);
    setIsOpen(false);
  };

  return (
    <>
      {/* Mobile Header */}
      <header className="fixed left-0 right-0 top-0 z-50 flex h-14 items-center justify-between border-b border-border/60 bg-card/90 backdrop-blur-lg px-4 lg:hidden">
        <div className="flex items-center gap-2.5">
          <div className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-primary shadow-sm">
            <MessageSquare className="h-4 w-4 text-primary-foreground" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-bold leading-tight text-foreground">LINE Bot</span>
            <span className="text-2xs text-muted-foreground leading-tight">Manager</span>
          </div>
        </div>

        <Sheet open={isOpen} onOpenChange={setIsOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-lg">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-72 p-0 border-l border-border/60">
            <SheetHeader className="border-b border-border/60 p-4">
              <SheetTitle className="flex items-center gap-3">
                <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-primary shadow-glow">
                  <MessageSquare className="h-5 w-5 text-primary-foreground" />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-bold">LINE Bot</span>
                  <span className="text-2xs text-muted-foreground flex items-center gap-1">
                    <Sparkles className="h-3 w-3" />
                    Manager Pro
                  </span>
                </div>
              </SheetTitle>
            </SheetHeader>

            <nav className="flex-1 px-3 py-4 space-y-4">
              {groups.map((group) => {
                const items = menuItems.filter(i => i.group === group.key);
                return (
                  <div key={group.key} className="space-y-0.5">
                    <span className="px-3 text-2xs font-semibold uppercase tracking-wider text-muted-foreground/70">
                      {group.label}
                    </span>
                    {items.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeTab === item.id;

                      return (
                        <button
                          key={item.id}
                          onClick={() => handleTabChange(item.id)}
                          className={cn(
                            "relative flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                            isActive
                              ? "bg-primary text-primary-foreground shadow-md"
                              : "text-muted-foreground hover:bg-muted hover:text-foreground"
                          )}
                        >
                          {isActive && (
                            <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-primary-foreground/40" />
                          )}
                          <Icon className="h-[18px] w-[18px]" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </nav>

            {onLogout && (
              <div className="border-t border-border/60 p-3">
                <button
                  onClick={() => {
                    setIsOpen(false);
                    onLogout();
                  }}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-destructive/80 transition-all duration-200 hover:bg-destructive/10 hover:text-destructive"
                >
                  <LogOut className="h-[18px] w-[18px]" />
                  <span>ออกจากระบบ</span>
                </button>
              </div>
            )}
          </SheetContent>
        </Sheet>
      </header>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border/60 bg-card/90 backdrop-blur-lg lg:hidden safe-area-bottom">
        <div className="grid h-16 grid-cols-5">
          {bottomNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-0.5 text-2xs font-medium transition-all duration-200",
                  isActive ? "text-primary" : "text-muted-foreground"
                )}
              >
                {isActive && (
                  <span className="absolute top-0 left-1/2 -translate-x-1/2 h-0.5 w-6 rounded-full bg-primary" />
                )}
                <Icon className={cn(
                  "h-5 w-5 transition-transform duration-200",
                  isActive && "scale-110"
                )} />
                <span className="truncate px-1">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
