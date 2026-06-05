import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, MessageSquare, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface ChatLogsFiltersProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  filterMode: "all" | "no-reply";
  onFilterChange: (mode: "all" | "no-reply") => void;
  noReplyCount: number;
}

export const ChatLogsFilters = ({
  searchQuery,
  onSearchChange,
  filterMode,
  onFilterChange,
  noReplyCount,
}: ChatLogsFiltersProps) => {
  return (
    <div className="space-y-3">
      {/* Filter Tabs */}
      <div className="flex gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onFilterChange("all")}
          className={cn(
            "flex-1 sm:flex-none h-10 gap-2 rounded-xl transition-all duration-200",
            filterMode === "all" && "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground shadow-md"
          )}
        >
          <MessageSquare className="h-4 w-4" />
          ทั้งหมด
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onFilterChange("no-reply")}
          className={cn(
            "flex-1 sm:flex-none h-10 gap-2 rounded-xl transition-all duration-200",
            filterMode === "no-reply" && "bg-warning text-warning-foreground hover:bg-warning/90 hover:text-warning-foreground shadow-md"
          )}
        >
          <AlertCircle className="h-4 w-4" />
          รอตอบกลับ
          {noReplyCount > 0 && (
            <span className={cn(
              "ml-1 rounded-full px-2 py-0.5 text-xs font-bold",
              filterMode === "no-reply" ? "bg-warning-foreground/20 text-warning-foreground" : "bg-warning/15 text-warning"
            )}>
              {noReplyCount}
            </span>
          )}
        </Button>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="ค้นหาข้อความ, ชื่อผู้ใช้, User ID..."
          className="pl-10 h-11"
        />
      </div>
    </div>
  );
};
