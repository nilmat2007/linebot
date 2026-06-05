import {
  Bot,
  Send,
  FileText,
  History,
  MessageSquare,
  Package,
  Zap,
  Database,
  Settings,
  ChevronLeft,
  ChevronRight,
  LogOut,
  CreditCard,
  Sparkles,
  LayoutGrid,
  Map,
  Shield,
  BookOpen,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useAuth } from "@/contexts/AuthContext";

interface AppSidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  onLogout?: () => void;
  isCollapsed: boolean;
  onCollapseChange: (collapsed: boolean) => void;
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
];

const groups = [
  { key: "main", label: "หลัก" },
  { key: "tools", label: "เครื่องมือ" },
  { key: "help", label: "ช่วยเหลือ" },
  { key: "admin", label: "ผู้ดูแล" },
];

export const AppSidebar = ({ activeTab, onTabChange, onLogout, isCollapsed, onCollapseChange }: AppSidebarProps) => {
  const { isAdmin } = useAuth();
  const menuItems = isAdmin
    ? [...baseMenuItems, { id: "admin", label: "Admin Panel", icon: Shield, group: "admin" }]
    : baseMenuItems;
  return (
    <TooltipProvider delayDuration={0}>
      <aside
        className={cn(
          "fixed left-0 top-0 z-40 flex h-full flex-col border-r border-sidebar-border bg-sidebar transition-all duration-300",
          isCollapsed ? "w-[68px]" : "w-[260px]"
        )}
      >
        {/* Header */}
        <div className={cn(
          "flex items-center border-b border-sidebar-border",
          isCollapsed ? "h-16 justify-center px-2" : "h-16 gap-3 px-5"
        )}>
          <div className="relative flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-primary shadow-glow">
            <MessageSquare className="h-5 w-5 text-primary-foreground" />
            <div className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-sidebar bg-success" />
          </div>
          {!isCollapsed && (
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-bold text-sidebar-foreground truncate">LINE Bot</span>
              <span className="text-2xs text-muted-foreground flex items-center gap-1">
                <Sparkles className="h-3 w-3" />
                Manager Pro
              </span>
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {groups.map((group) => {
            const items = menuItems.filter(i => i.group === group.key);
            return (
              <div key={group.key} className="space-y-1">
                {!isCollapsed && (
                  <span className="px-3 text-2xs font-semibold uppercase tracking-wider text-muted-foreground/70">
                    {group.label}
                  </span>
                )}
                {isCollapsed && (
                  <div className="mx-auto mb-1 h-px w-6 bg-sidebar-border" />
                )}
                <div className="space-y-0.5">
                  {items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;

                    return (
                      <Tooltip key={item.id}>
                        <TooltipTrigger asChild>
                          <button
                            onClick={() => onTabChange(item.id)}
                            className={cn(
                              "group relative flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                              isActive
                                ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-md"
                                : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                              isCollapsed && "justify-center px-0"
                            )}
                          >
                            {isActive && (
                              <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-sidebar-primary-foreground/40" />
                            )}
                            <Icon className={cn(
                              "h-[18px] w-[18px] flex-shrink-0 transition-transform duration-200",
                              !isActive && "group-hover:scale-110"
                            )} />
                            {!isCollapsed && (
                              <span className="truncate">{item.label}</span>
                            )}
                          </button>
                        </TooltipTrigger>
                        {isCollapsed && (
                          <TooltipContent side="right" className="font-medium text-xs">
                            {item.label}
                          </TooltipContent>
                        )}
                      </Tooltip>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* Footer — Settings & Logout */}
        <div className="border-t border-sidebar-border p-3 space-y-0.5">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={() => onTabChange("settings")}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                  activeTab === "settings"
                    ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-md"
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                  isCollapsed && "justify-center px-0"
                )}
              >
                <Settings className="h-[18px] w-[18px] flex-shrink-0" />
                {!isCollapsed && <span className="truncate">ตั้งค่า</span>}
              </button>
            </TooltipTrigger>
            {isCollapsed && (
              <TooltipContent side="right" className="font-medium text-xs">
                ตั้งค่า
              </TooltipContent>
            )}
          </Tooltip>

          {onLogout && (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={onLogout}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-destructive/80 transition-all duration-200 hover:bg-destructive/10 hover:text-destructive",
                    isCollapsed && "justify-center px-0"
                  )}
                >
                  <LogOut className="h-[18px] w-[18px] flex-shrink-0" />
                  {!isCollapsed && <span className="truncate">ออกจากระบบ</span>}
                </button>
              </TooltipTrigger>
              {isCollapsed && (
                <TooltipContent side="right" className="font-medium text-xs">
                  ออกจากระบบ
                </TooltipContent>
              )}
            </Tooltip>
          )}
        </div>

        {/* Collapse Toggle */}
        <button
          onClick={() => onCollapseChange(!isCollapsed)}
          className="absolute -right-3.5 top-20 flex h-7 w-7 items-center justify-center rounded-full border border-sidebar-border bg-sidebar shadow-md transition-all duration-200 hover:bg-sidebar-accent hover:shadow-lg"
        >
          {isCollapsed ? (
            <ChevronRight className="h-3.5 w-3.5 text-sidebar-foreground" />
          ) : (
            <ChevronLeft className="h-3.5 w-3.5 text-sidebar-foreground" />
          )}
        </button>
      </aside>
    </TooltipProvider>
  );
};
