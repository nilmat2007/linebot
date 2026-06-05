import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Zap, Plus, Search } from "lucide-react";
import { AutoReply } from "./types";
import { AutoReplyCard } from "./AutoReplyCard";
import { useState, useMemo } from "react";

interface AutoReplyListProps {
  autoReplies: AutoReply[];
  onEdit: (reply: AutoReply) => void;
  onDelete: (id: string) => void;
  onToggle: (reply: AutoReply) => void;
  onCreateRule: () => void;
  selectedBotId: string;
}

export const AutoReplyList = ({
  autoReplies,
  onEdit,
  onDelete,
  onToggle,
  onCreateRule,
  selectedBotId,
}: AutoReplyListProps) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<string>("all");

  const filteredReplies = useMemo(() => {
    return autoReplies.filter(reply => {
      const matchesSearch = searchQuery === "" || 
        reply.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        reply.trigger_keywords.some(kw => kw.toLowerCase().includes(searchQuery.toLowerCase()));
      
      const matchesType = filterType === "all" || 
        (filterType === "active" && reply.is_active) ||
        (filterType === "inactive" && !reply.is_active) ||
        reply.trigger_type === filterType;
      
      return matchesSearch && matchesType;
    });
  }, [autoReplies, searchQuery, filterType]);

  return (
    <div className="space-y-4">
      {/* Filter Bar */}
      <Card className="border-border/60">
        <CardContent className="p-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาชื่อ Rule หรือ Keywords..."
                className="pl-10 bg-background"
              />
            </div>
            <Tabs value={filterType} onValueChange={setFilterType} className="w-full sm:w-auto">
              <TabsList className="grid w-full grid-cols-4 sm:w-auto h-9">
                <TabsTrigger value="all" className="text-xs px-3">ทั้งหมด</TabsTrigger>
                <TabsTrigger value="active" className="text-xs px-3">เปิด</TabsTrigger>
                <TabsTrigger value="keyword" className="text-xs px-3">Keyword</TabsTrigger>
                <TabsTrigger value="postback" className="text-xs px-3">Postback</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </CardContent>
      </Card>

      {/* Rules List */}
      {filteredReplies.length === 0 ? (
        <Card className="border-dashed border-border/60">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-2xl bg-primary/10">
              <Zap className="h-10 w-10 text-primary/50" />
            </div>
            {autoReplies.length === 0 ? (
              <>
                <h3 className="text-lg font-semibold">ยังไม่มี Auto Reply Rule</h3>
                <p className="mt-2 max-w-sm text-sm text-muted-foreground">สร้าง Rule แรกเพื่อเริ่มต้นการตอบกลับอัตโนมัติ</p>
                <Button className="mt-6 shadow-lg shadow-primary/20" onClick={onCreateRule} disabled={!selectedBotId}>
                  <Plus className="mr-2 h-4 w-4" />
                  สร้าง Rule แรก
                </Button>
              </>
            ) : (
              <>
                <h3 className="text-lg font-semibold">ไม่พบ Rule ที่ตรงกับการค้นหา</h3>
                <p className="mt-2 text-sm text-muted-foreground">ลองเปลี่ยนคำค้นหาหรือตัวกรอง</p>
              </>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {filteredReplies.map(reply => (
            <AutoReplyCard
              key={reply.id}
              reply={reply}
              onEdit={() => onEdit(reply)}
              onDelete={() => onDelete(reply.id)}
              onToggle={() => onToggle(reply)}
            />
          ))}
        </div>
      )}

      {/* Results count */}
      {autoReplies.length > 0 && (
        <p className="text-center text-xs text-muted-foreground">
          แสดง {filteredReplies.length} จาก {autoReplies.length} Rule
        </p>
      )}
    </div>
  );
};
