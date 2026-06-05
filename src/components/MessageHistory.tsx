import { useState, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { History, Search, Bot, Users, MessageSquare, Calendar, CheckCircle, XCircle, Clock, ChevronLeft, ChevronRight, Send } from "lucide-react";
import { SearchableSelect } from "@/components/ui/searchable-select";

interface BotInfo {
  id: string;
  name: string;
  avatar_url?: string;
}

interface HistoryRecord {
  id: string;
  botId: string;
  botName: string;
  recipients: string[];
  messages: any[];
  timestamp: Date;
  status: 'SUCCESS' | 'FAILED' | 'PENDING';
}

interface MessageHistoryProps {
  history: HistoryRecord[];
  bots?: BotInfo[];
}

export const MessageHistory = ({ history, bots = [] }: MessageHistoryProps) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [statusFilter, setStatusFilter] = useState('all');

  const getBotAvatar = (botId: string) => {
    return bots.find(b => b.id === botId)?.avatar_url || undefined;
  };

  const filteredHistory = useMemo(() => {
    return history.filter(record => {
      const matchesSearch = !searchTerm ||
        record.botName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        record.recipients.some(r => r.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchesStatus = statusFilter === 'all' || record.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [history, searchTerm, statusFilter]);

  const stats = useMemo(() => ({
    total: history.length,
    success: history.filter(h => h.status === 'SUCCESS').length,
    failed: history.filter(h => h.status === 'FAILED').length,
    pending: history.filter(h => h.status === 'PENDING').length,
  }), [history]);

  const paginatedHistory = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredHistory.slice(start, start + pageSize);
  }, [filteredHistory, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredHistory.length / pageSize);

  const statCards = [
    { label: 'ทั้งหมด', value: stats.total, icon: MessageSquare, color: 'bg-primary/10 text-primary' },
    { label: 'สำเร็จ', value: stats.success, icon: CheckCircle, color: 'bg-emerald-500/10 text-emerald-600' },
    { label: 'ล้มเหลว', value: stats.failed, icon: XCircle, color: 'bg-destructive/10 text-destructive' },
    { label: 'รอดำเนินการ', value: stats.pending, icon: Clock, color: 'bg-amber-500/10 text-amber-600' },
  ];

  const statusOptions = [
    { value: 'all', label: 'ทุกสถานะ' },
    { value: 'SUCCESS', label: 'สำเร็จ' },
    { value: 'FAILED', label: 'ล้มเหลว' },
    { value: 'PENDING', label: 'รอดำเนินการ' },
  ];

  const pageSizeOptions = [
    { value: '5', label: '5 รายการ' },
    { value: '10', label: '10 รายการ' },
    { value: '20', label: '20 รายการ' },
  ];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'SUCCESS':
        return <Badge className="bg-emerald-500/15 text-emerald-600 border-emerald-500/20 hover:bg-emerald-500/20 gap-1"><CheckCircle className="w-3 h-3" />สำเร็จ</Badge>;
      case 'FAILED':
        return <Badge variant="destructive" className="gap-1"><XCircle className="w-3 h-3" />ล้มเหลว</Badge>;
      case 'PENDING':
        return <Badge className="bg-amber-500/15 text-amber-600 border-amber-500/20 hover:bg-amber-500/20 gap-1"><Clock className="w-3 h-3" />รอดำเนินการ</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
              <History className="w-5 h-5 text-primary" />
            </div>
            ประวัติการส่งข้อความ
          </h1>
          <p className="text-sm text-muted-foreground mt-1">ดูประวัติการส่งข้อความทั้งหมด ({filteredHistory.length} รายการ)</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {statCards.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border bg-card p-3 flex items-center gap-3 hover:shadow-sm transition-shadow cursor-default"
          >
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${stat.color}`}>
              <stat.icon className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xl font-bold leading-none">{stat.value}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="ค้นหาประวัติ..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            className="pl-9 h-10"
          />
        </div>
        <SearchableSelect
          options={statusOptions}
          value={statusFilter}
          onValueChange={(v) => { setStatusFilter(v); setCurrentPage(1); }}
          placeholder="กรองสถานะ"
          searchPlaceholder="ค้นหาสถานะ..."
          triggerClassName="w-full sm:w-44 h-10"
        />
        <SearchableSelect
          options={pageSizeOptions}
          value={pageSize.toString()}
          onValueChange={(v) => { setPageSize(Number(v)); setCurrentPage(1); }}
          triggerClassName="w-full sm:w-32 h-10"
          searchPlaceholder="จำนวน..."
        />
      </div>

      {/* History List */}
      {filteredHistory.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground rounded-xl border border-dashed bg-muted/20">
          {history.length === 0 ? (
            <>
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-3">
                <Send className="w-7 h-7 text-primary/40" />
              </div>
              <p className="font-medium">ยังไม่มีประวัติการส่งข้อความ</p>
              <p className="text-sm mt-1">ส่งข้อความแรกของคุณเลย!</p>
            </>
          ) : (
            <>
              <Search className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="font-medium">ไม่พบประวัติที่ค้นหา</p>
              <p className="text-sm mt-1">ลองค้นหาด้วยคำอื่น</p>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {paginatedHistory.map((record, index) => (
            <Card
              key={record.id}
              className="border border-border/60 hover:shadow-md hover:border-primary/20 transition-all duration-200 rounded-xl overflow-hidden"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Avatar className="h-10 w-10 rounded-xl ring-2 ring-border/50 shadow-sm flex-shrink-0">
                    <AvatarImage src={getBotAvatar(record.botId)} alt={record.botName} className="rounded-xl" />
                    <AvatarFallback className="rounded-xl bg-primary/10 text-primary">
                      <Bot className="w-5 h-5" />
                    </AvatarFallback>
                  </Avatar>

                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold">{record.botName}</h3>
                      {getStatusBadge(record.status)}
                    </div>

                    <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {record.timestamp.toLocaleString('th-TH')}
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                        {record.recipients.length} ผู้รับ
                      </span>
                      <span className="flex items-center gap-1">
                        <MessageSquare className="w-3.5 h-3.5" />
                        {record.messages.length} ข้อความ
                      </span>
                    </div>

                    {/* Recipients */}
                    <div className="flex flex-wrap gap-1">
                      {record.recipients.slice(0, 5).map((recipient, i) => (
                        <Badge key={i} variant="outline" className="text-xs font-normal">
                          {recipient}
                        </Badge>
                      ))}
                      {record.recipients.length > 5 && (
                        <Badge variant="secondary" className="text-xs">
                          +{record.recipients.length - 5} อีก
                        </Badge>
                      )}
                    </div>

                    {/* Messages Preview */}
                    <div className="bg-muted/40 rounded-lg p-2.5 max-h-24 overflow-y-auto border border-border/40">
                      {record.messages.map((msg, i) => (
                        <div key={i} className="text-xs mb-1.5 last:mb-0 flex items-start gap-2">
                          <Badge variant="secondary" className="text-[10px] px-1.5 py-0 flex-shrink-0">
                            {msg.type}
                          </Badge>
                          <span className="text-muted-foreground">
                            {msg.type === 'text' && (msg.text?.substring(0, 80) + (msg.text?.length > 80 ? '...' : ''))}
                            {msg.type === 'flex' && `Flex: ${msg.altText}`}
                            {msg.type === 'image' && 'รูปภาพ'}
                            {msg.type === 'imagemap' && `ImageMap: ${msg.altText}`}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-1 mt-4">
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum;
                if (totalPages <= 5) pageNum = i + 1;
                else if (currentPage <= 3) pageNum = i + 1;
                else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
                else pageNum = currentPage - 2 + i;
                return (
                  <Button
                    key={pageNum}
                    variant={currentPage === pageNum ? "default" : "outline"}
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => setCurrentPage(pageNum)}
                  >
                    {pageNum}
                  </Button>
                );
              })}
              <Button
                variant="outline"
                size="icon"
                className="h-8 w-8"
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
