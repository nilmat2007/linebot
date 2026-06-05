import { useState, useMemo } from "react";
import { FileText, ChevronLeft, ChevronRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { useAppData, type Template } from "@/contexts/AppDataContext";
import { TemplateHeader, TemplateCard, TemplateDialog } from "@/components/template";
import type { TemplateFormData } from "@/components/template";

export const TemplateManagement = () => {
  const { templates, refreshTemplates } = useAppData();
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<Template | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const filteredTemplates = useMemo(() => {
    return templates.filter(t => {
      const matchesSearch = !searchQuery || t.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesType = filterType === 'all' || t.type === filterType;
      return matchesSearch && matchesType;
    });
  }, [templates, searchQuery, filterType]);

  const totalPages = Math.ceil(filteredTemplates.length / pageSize);
  const paginatedTemplates = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredTemplates.slice(start, start + pageSize);
  }, [filteredTemplates, currentPage, pageSize]);

  const handleSearchChange = (q: string) => { setSearchQuery(q); setCurrentPage(1); };
  const handleFilterChange = (t: string) => { setFilterType(t); setCurrentPage(1); };

  const validateContent = (type: string, content: string): string | null => {
    if (type === 'flex' || type === 'imagemap') {
      try {
        const json = JSON.parse(content);
        if (type === 'flex' && (!json.type || !['bubble', 'carousel'].includes(json.type))) {
          return 'Flex Message ต้องมี type เป็น bubble หรือ carousel';
        }
      } catch (e) {
        return `JSON ไม่ถูกต้อง: ${e instanceof Error ? e.message : 'รูปแบบไม่ถูกต้อง'}`;
      }
    }
    return null;
  };

  const handleSave = async (data: TemplateFormData) => {
    if (!data.name || !data.content) {
      toast({ title: "ข้อผิดพลาด", description: "กรุณากรอกชื่อและเนื้อหา", variant: "destructive" });
      return;
    }
    const validationError = validateContent(data.type, data.content);
    if (validationError) {
      toast({ title: "ข้อผิดพลาด", description: validationError, variant: "destructive" });
      return;
    }

    setIsLoading(true);
    try {
      if (editingTemplate) {
        const { error } = await supabase.from('templates').update({
          name: data.name, content: data.content, type: data.type,
          alt_text: data.type === 'flex' ? data.altText : null,
          updated_at: new Date().toISOString()
        }).eq('id', editingTemplate.id);
        if (error) throw error;
        toast({ title: "สำเร็จ!", description: "แก้ไข Template เรียบร้อยแล้ว" });
      } else {
        const { error } = await supabase.from('templates').insert([{
          name: data.name, content: data.content, type: data.type,
          alt_text: data.type === 'flex' ? data.altText : null
        }]);
        if (error) throw error;
        toast({ title: "สำเร็จ!", description: "เพิ่ม Template เรียบร้อยแล้ว" });
      }
      await refreshTemplates();
      setDialogOpen(false);
      setEditingTemplate(null);
    } catch (error) {
      console.error('Error saving template:', error);
      toast({ title: "ข้อผิดพลาด", description: "ไม่สามารถบันทึก Template ได้", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase.from('templates').delete().eq('id', id);
      if (error) throw error;
      await refreshTemplates();
      toast({ title: "สำเร็จ!", description: "ลบ Template เรียบร้อยแล้ว" });
    } catch (error) {
      console.error('Error deleting template:', error);
      toast({ title: "ข้อผิดพลาด", description: "ไม่สามารถลบ Template ได้", variant: "destructive" });
    }
  };

  const handleEdit = (template: Template) => {
    setEditingTemplate(template);
    setDialogOpen(true);
  };

  const handleDuplicate = (template: Template) => {
    setEditingTemplate(null);
    handleSave({
      name: `${template.name} (สำเนา)`,
      type: template.type,
      content: template.content,
      altText: template.altText || ''
    });
  };

  const handleCreateNew = () => {
    setEditingTemplate(null);
    setDialogOpen(true);
  };

  const pageSizeOptions = [
    { value: '5', label: '5 รายการ' },
    { value: '10', label: '10 รายการ' },
    { value: '20', label: '20 รายการ' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <TemplateHeader
        templates={templates}
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        filterType={filterType}
        onFilterChange={handleFilterChange}
        onCreateNew={handleCreateNew}
      />

      <div className="space-y-3">
        {filteredTemplates.length > 0 && (
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              แสดง {paginatedTemplates.length} จาก {filteredTemplates.length} รายการ
            </p>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">แสดง:</span>
              <SearchableSelect
                options={pageSizeOptions}
                value={pageSize.toString()}
                onValueChange={(v) => { setPageSize(Number(v)); setCurrentPage(1); }}
                triggerClassName="w-28 h-8 text-xs"
                searchPlaceholder="จำนวน..."
              />
            </div>
          </div>
        )}

        {filteredTemplates.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground rounded-xl border border-dashed bg-muted/20">
            <FileText className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="font-medium">
              {searchQuery || filterType !== 'all' ? 'ไม่พบ Template ที่ตรงกับเงื่อนไข' : 'ยังไม่มี Template ในระบบ'}
            </p>
            <p className="text-sm mt-1">
              {searchQuery || filterType !== 'all' ? 'ลองเปลี่ยนคำค้นหาหรือตัวกรอง' : 'กดปุ่ม "สร้าง Template ใหม่" เพื่อเริ่มต้น'}
            </p>
          </div>
        ) : (
          <>
            <div className="grid gap-3">
              {paginatedTemplates.map((template) => (
                <TemplateCard
                  key={template.id}
                  template={template}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  onDuplicate={handleDuplicate}
                />
              ))}
            </div>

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
          </>
        )}
      </div>

      <TemplateDialog
        open={dialogOpen}
        onOpenChange={(open) => { setDialogOpen(open); if (!open) setEditingTemplate(null); }}
        editingTemplate={editingTemplate}
        onSave={handleSave}
        isLoading={isLoading}
      />
    </div>
  );
};
