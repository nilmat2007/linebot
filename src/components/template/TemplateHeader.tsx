import { FileText, Code, Image, Map, Search, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SearchableSelect, type SearchableSelectOption } from "@/components/ui/searchable-select";
import type { Template } from "@/contexts/AppDataContext";

interface TemplateHeaderProps {
  templates: Template[];
  searchQuery: string;
  onSearchChange: (query: string) => void;
  filterType: string;
  onFilterChange: (type: string) => void;
  onCreateNew: () => void;
}

const filterOptions: SearchableSelectOption[] = [
  { value: 'all', label: 'ทุกประเภท', icon: <FileText className="w-3.5 h-3.5" /> },
  { value: 'text', label: 'Text', icon: <FileText className="w-3.5 h-3.5 text-blue-500" /> },
  { value: 'flex', label: 'Flex Message', icon: <Code className="w-3.5 h-3.5 text-purple-500" /> },
  { value: 'image', label: 'Image', icon: <Image className="w-3.5 h-3.5 text-emerald-500" /> },
  { value: 'imagemap', label: 'ImageMap', icon: <Map className="w-3.5 h-3.5 text-amber-500" /> },
];

export const TemplateHeader: React.FC<TemplateHeaderProps> = ({
  templates,
  searchQuery,
  onSearchChange,
  filterType,
  onFilterChange,
  onCreateNew,
}) => {
  const stats = {
    total: templates.length,
    text: templates.filter(t => t.type === 'text').length,
    flex: templates.filter(t => t.type === 'flex').length,
    image: templates.filter(t => t.type === 'image').length,
    imagemap: templates.filter(t => t.type === 'imagemap').length,
  };

  const statCards = [
    { label: 'ทั้งหมด', value: stats.total, icon: FileText, color: 'bg-primary/10 text-primary' },
    { label: 'Text', value: stats.text, icon: FileText, color: 'bg-blue-500/10 text-blue-600' },
    { label: 'Flex', value: stats.flex, icon: Code, color: 'bg-purple-500/10 text-purple-600' },
    { label: 'Image', value: stats.image, icon: Image, color: 'bg-emerald-500/10 text-emerald-600' },
    { label: 'ImageMap', value: stats.imagemap, icon: Map, color: 'bg-amber-500/10 text-amber-600' },
  ];

  return (
    <div className="space-y-4">
      {/* Title Row */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
              <FileText className="w-5 h-5 text-primary" />
            </div>
            จัดการ Template
          </h1>
          <p className="text-sm text-muted-foreground mt-1">สร้างและจัดการ Template สำหรับข้อความที่ใช้บ่อย</p>
        </div>
        <Button onClick={onCreateNew} size="lg" className="gap-2 shadow-md">
          <Plus className="w-4 h-4" />
          สร้าง Template ใหม่
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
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
            placeholder="ค้นหา Template ตามชื่อ..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9 h-10"
          />
        </div>
        <SearchableSelect
          options={filterOptions}
          value={filterType}
          onValueChange={onFilterChange}
          placeholder="ประเภททั้งหมด"
          searchPlaceholder="ค้นหาประเภท..."
          triggerClassName="w-full sm:w-48 h-10"
        />
      </div>
    </div>
  );
};
