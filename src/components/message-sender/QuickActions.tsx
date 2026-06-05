import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { 
  ShoppingCart, 
  Package, 
  Users,
  Sparkles
} from "lucide-react";
import { BulkRecipientImport } from "../BulkRecipientImport";

interface QuickActionsProps {
  showOrderForm: boolean;
  showTrackingForm: boolean;
  showBulkImportModal: boolean;
  onToggleOrderForm: () => void;
  onToggleTrackingForm: () => void;
  onToggleBulkImportModal: (open: boolean) => void;
}

export const QuickActions = ({
  showOrderForm,
  showTrackingForm,
  showBulkImportModal,
  onToggleOrderForm,
  onToggleTrackingForm,
  onToggleBulkImportModal
}: QuickActionsProps) => {
  const actions = [
    {
      icon: ShoppingCart,
      label: "ยืนยันคำสั่งซื้อ",
      description: "สร้าง Flex Message ยืนยันออเดอร์",
      active: showOrderForm,
      onClick: onToggleOrderForm,
      color: "text-primary",
      bgColor: "bg-primary/10 group-hover:bg-primary/15"
    },
    {
      icon: Package,
      label: "ติดตามพัสดุ",
      description: "สร้าง Flex Message แจ้งเลขพัสดุ",
      active: showTrackingForm,
      onClick: onToggleTrackingForm,
      color: "text-primary",
      bgColor: "bg-primary/10 group-hover:bg-primary/15"
    }
  ];

  return (
    <div className="flex flex-wrap gap-3">
      <div className="flex items-center gap-2 mr-1">
        <Sparkles className="w-4 h-4 text-primary" />
        <span className="text-sm font-medium text-muted-foreground">เครื่องมือด่วน</span>
      </div>

      {actions.map((action) => (
        <Button
          key={action.label}
          variant={action.active ? "default" : "outline"}
          onClick={action.onClick}
          className={`group h-auto py-2.5 px-4 gap-3 transition-all ${
            action.active 
              ? "shadow-md" 
              : "hover:shadow-sm hover:border-primary/30"
          }`}
        >
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
            action.active ? "bg-primary-foreground/20" : action.bgColor
          }`}>
            <action.icon className={`w-4 h-4 ${action.active ? "" : action.color}`} />
          </div>
          <div className="text-left">
            <div className="text-sm font-medium">{action.label}</div>
            <div className={`text-[10px] ${action.active ? "opacity-70" : "text-muted-foreground"}`}>
              {action.description}
            </div>
          </div>
        </Button>
      ))}

      {/* Bulk Import */}
      <Dialog open={showBulkImportModal} onOpenChange={onToggleBulkImportModal}>
        <DialogTrigger asChild>
          <Button
            variant="outline"
            className="group h-auto py-2.5 px-4 gap-3 hover:shadow-sm hover:border-primary/30 transition-all"
          >
            <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-primary/10 group-hover:bg-primary/15">
              <Users className="w-4 h-4 text-primary" />
            </div>
            <div className="text-left">
              <div className="text-sm font-medium">นำเข้าผู้รับ</div>
              <div className="text-[10px] text-muted-foreground">CSV Import</div>
            </div>
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              เพิ่มผู้รับแบบชุด
            </DialogTitle>
            <DialogDescription>
              นำเข้าผู้รับจำนวนมากพร้อมกัน ผ่านไฟล์ CSV หรือการกรอกข้อมูลโดยตรง
            </DialogDescription>
          </DialogHeader>
          <BulkRecipientImport />
        </DialogContent>
      </Dialog>
    </div>
  );
};
