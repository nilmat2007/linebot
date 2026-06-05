import { useState, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Upload, Download, Users, Plus, FileText } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAppData } from "@/contexts/AppDataContext";

interface Recipient {
  id: string;
  line_id: string;
  name: string;
  type: 'user' | 'group';
}

interface DuplicateEntry {
  existing: Recipient;
  new: { name: string; lineId: string; type: 'user' | 'group' };
}

export const BulkRecipientImport = () => {
  const { recipients, refreshRecipients } = useAppData();
  const [bulkText, setBulkText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const downloadTemplate = () => {
    const csvContent = "ชื่อ,LINE_ID,ประเภท\nผู้ใช้ทดสอบ 1,U1234567890abcdef1234567890abcdef,user\nกลุ่มทดสอบ 1,C1234567890abcdef1234567890abcdef,group\n";
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'recipient_template.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast({
      title: "ดาวน์โหลดเสร็จสิ้น",
      description: "ดาวน์โหลดไฟล์ Template แล้ว",
      variant: "default"
    });
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      processCsvContent(content);
    };
    reader.readAsText(file, 'UTF-8');
  };

  const processCsvContent = (content: string) => {
    const lines = content.split('\n').filter(line => line.trim());
    if (lines.length < 2) {
      toast({
        title: "ข้อผิدพลาด",
        description: "ไฟล์ CSV ไม่มีข้อมูล",
        variant: "destructive"
      });
      return;
    }

    const dataLines = lines.slice(1); // Skip header
    const parsedData = dataLines.map(line => {
      const [name, lineId, type] = line.split(',').map(item => item.trim().replace(/"/g, ''));
      return { name, lineId, type: type as 'user' | 'group' };
    }).filter(item => item.name && item.lineId && (item.type === 'user' || item.type === 'group'));

    setBulkText(parsedData.map(item => `${item.name},${item.lineId},${item.type}`).join('\n'));
  };

  const processBulkText = () => {
    const lines = bulkText.split('\n').filter(line => line.trim());
    const parsedData = lines.map(line => {
      const parts = line.split(',').map(item => item.trim());
      if (parts.length >= 2) {
        const name = parts[0];
        const lineId = parts[1];
        const type = (parts[2] === 'group' || parts[2] === 'กลุ่ม') ? 'group' : 'user';
        return { name, lineId, type: type as 'user' | 'group' };
      }
      return null;
    }).filter(item => item !== null);

    return parsedData as { name: string; lineId: string; type: 'user' | 'group' }[];
  };

  const checkForDuplicates = async (parsedData: { name: string; lineId: string; type: 'user' | 'group' }[]) => {
    // Check for duplicates in existing recipients and database
    const existingLineIds = recipients.map(r => r.line_id);
    const duplicateEntries: DuplicateEntry[] = [];
    
    // Also check database for any existing recipients not in current state
    const { data: dbRecipients } = await supabase
      .from('recipients')
      .select('*')
      .in('line_id', parsedData.map(item => item.lineId));
    
    const allExisting = [
      ...recipients,
      ...(dbRecipients || []).filter(db => !existingLineIds.includes(db.line_id))
        .map(item => ({
          id: item.id,
          line_id: item.line_id,
          name: item.name,
          type: item.type as 'user' | 'group'
        }))
    ];

    for (const newItem of parsedData) {
      const existing = allExisting.find(r => r.line_id === newItem.lineId);
      if (existing) {
        duplicateEntries.push({
          existing,
          new: newItem
        });
      }
    }

    return duplicateEntries;
  };

  const addBulkRecipients = async () => {
    if (!bulkText.trim()) {
      toast({
        title: "ข้อผิดพลาด",
        description: "กรุณาใส่ข้อมูลผู้รับ",
        variant: "destructive"
      });
      return;
    }

    const parsedData = processBulkText();
    if (parsedData.length === 0) {
      toast({
        title: "ข้อผิดพลาด",
        description: "ไม่พบข้อมูลที่ถูกต้อง",
        variant: "destructive"
      });
      return;
    }

    // Validate Group IDs
    const invalidGroups = parsedData.filter(item => 
      item.type === 'group' && !/^C[a-f0-9]{32}$/.test(item.lineId)
    );

    if (invalidGroups.length > 0) {
      toast({
        title: "ข้อผิดพลาด",
        description: `Group ID ไม่ถูกต้อง: ${invalidGroups.map(g => g.name).join(', ')}`,
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);

    try {
      // Check for duplicates and separate them
      const duplicateEntries = await checkForDuplicates(parsedData);
      
      if (duplicateEntries.length > 0) {
        // Auto-update duplicates and insert new ones
        await processAutoUpdate(parsedData, duplicateEntries);
      } else {
        // No duplicates, proceed with insertion
        await processFinalInsertion(parsedData);
      }
    } catch (error) {
      console.error('Error checking duplicates:', error);
      toast({
        title: "ข้อผิดพลาด",
        description: "เกิดข้อผิดพลาดในการตรวจสอบข้อมูล",
        variant: "destructive"
      });
      setIsLoading(false);
    }
  };

  const processAutoUpdate = async (
    allData: { name: string; lineId: string; type: 'user' | 'group' }[],
    duplicateEntries: DuplicateEntry[]
  ) => {
    try {
      const itemsToInsert: { name: string; lineId: string; type: 'user' | 'group' }[] = [];
      const itemsToUpdate: { id: string; name: string; type: 'user' | 'group' }[] = [];
      
      // Separate duplicates and new items
      const duplicateLineIds = duplicateEntries.map(d => d.new.lineId);
      const nonDuplicates = allData.filter(item => !duplicateLineIds.includes(item.lineId));
      itemsToInsert.push(...nonDuplicates);
      
      // Auto-update all duplicates
      for (const duplicate of duplicateEntries) {
        itemsToUpdate.push({
          id: duplicate.existing.id,
          name: duplicate.new.name,
          type: duplicate.new.type
        });
      }
      
      let updatedCount = 0;
      
      // Update existing records
      if (itemsToUpdate.length > 0) {
        for (const item of itemsToUpdate) {
          const { error } = await supabase
            .from('recipients')
            .update({
              name: item.name,
              type: item.type
            })
            .eq('id', item.id);
            
          if (error) throw error;
          updatedCount++;
        }
        
        // Update local state
        await refreshRecipients();
      }
      
      // Insert new records
      if (itemsToInsert.length > 0) {
        const { data, error } = await supabase
          .from('recipients')
          .insert(itemsToInsert.map(item => ({
            name: item.name,
            line_id: item.lineId,
            type: item.type
          })))
          .select();

        if (error) throw error;

        await refreshRecipients();
      }
      
      setBulkText('');
      
      toast({
        title: "สำเร็จ!",
        description: `เพิ่มใหม่ ${itemsToInsert.length} รายการ อัปเดท ${updatedCount} รายการ`,
        variant: "default"
      });
    } catch (error) {
      console.error('Error processing auto update:', error);
      toast({
        title: "ข้อผิดพลาด",
        description: "ไม่สามารถประมวลผลข้อมูลได้",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const processFinalInsertion = async (
    items: { name: string; lineId: string; type: 'user' | 'group' }[]
  ) => {
    try {
      const { data, error } = await supabase
        .from('recipients')
        .insert(items.map(item => ({
          name: item.name,
          line_id: item.lineId,
          type: item.type
        })))
        .select();

      if (error) throw error;

      await refreshRecipients();
      setBulkText('');
      
      toast({
        title: "สำเร็จ!",
        description: `เพิ่มผู้รับ ${items.length} คน/กลุ่มเรียบร้อยแล้ว`,
        variant: "default"
      });
    } catch (error) {
      console.error('Error adding recipients:', error);
      toast({
        title: "ข้อผิดพลาด",
        description: "ไม่สามารถเพิ่มผู้รับได้",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="bg-gradient-card shadow-lg border-0">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-xl">
          <Users className="w-5 h-5 text-primary" />
          เพิ่มผู้รับแบบชุด
        </CardTitle>
        <CardDescription>
          เพิ่มผู้รับหลายคนพร้อมกันโดยการอัปโหลดไฟล์หรือใส่ข้อมูลโดยตรง
          <div className="mt-2 p-2 bg-blue-50 rounded text-blue-800 text-sm">
            💡 <strong>การอัปเดทอัตโนมัติ:</strong> หาก LINE ID ซ้ำกัน ระบบจะอัปเดทชื่อเป็นข้อมูลใหม่โดยอัตโนมัติ
          </div>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Download Template */}
        <div className="space-y-2">
          <Label className="text-sm font-medium">ดาวน์โหลด Template</Label>
          <Button 
            variant="outline" 
            onClick={downloadTemplate}
            className="w-full sm:w-auto"
          >
            <Download className="w-4 h-4 mr-2" />
            ดาวน์โหลดไฟล์ตัวอย่าง CSV
          </Button>
          <p className="text-xs text-muted-foreground">
            ดาวน์โหลดไฟล์ CSV ตัวอย่างเพื่อใช้เป็น Template สำหรับการเพิ่มข้อมูล
          </p>
        </div>

        {/* File Upload */}
        <div className="space-y-2">
          <Label className="text-sm font-medium">อัปโหลดไฟล์ CSV</Label>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={handleFileUpload}
            className="hidden"
          />
          <Button 
            variant="outline" 
            onClick={() => fileInputRef.current?.click()}
            className="w-full sm:w-auto"
          >
            <Upload className="w-4 h-4 mr-2" />
            เลือกไฟล์ CSV
          </Button>
          <p className="text-xs text-muted-foreground">
            รองรับไฟล์ CSV รูปแบบ: ชื่อ,LINE_ID,ประเภท (user/group)
          </p>
        </div>

        {/* Manual Input */}
        <div className="space-y-2">
          <Label htmlFor="bulkText" className="text-sm font-medium">
            หรือใส่ข้อมูลโดยตรง
          </Label>
          <Textarea
            id="bulkText"
            placeholder="รูปแบบ: ชื่อ,LINE_ID,ประเภท (แต่ละบรรทัด)&#10;&#10;ตัวอย่าง:&#10;ผู้ใช้ทดสอบ 1,U1234567890abcdef1234567890abcdef,user&#10;กลุ่มทดสอบ 1,C1234567890abcdef1234567890abcdef,group"
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            rows={8}
            className="font-mono text-sm"
          />
          <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              <FileText className="w-3 h-3" />
              <span>รูปแบบ: ชื่อ,LINE_ID,ประเภท</span>
            </div>
            <div>• ประเภท: user หรือ group</div>
            <div>• Group ID ต้องขึ้นต้นด้วย C และยาว 33 ตัวอักษร</div>
          </div>
        </div>

        {/* Add Button */}
        <Button 
          onClick={addBulkRecipients} 
          disabled={isLoading || !bulkText.trim()}
          size="lg"
          className="w-full"
        >
          <Plus className="w-4 h-4 mr-2" />
          {isLoading ? 'กำลังประมวลผล...' : 'เพิ่มผู้รับทั้งหมด'}
        </Button>
      </CardContent>
    </Card>
  );
};