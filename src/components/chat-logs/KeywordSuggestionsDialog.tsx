import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Lightbulb, TrendingUp, Plus, Loader2, Sparkles } from "lucide-react";

interface KeywordSuggestion {
  keyword: string;
  count: number;
  samples: string[];
}

interface KeywordSuggestionsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  suggestions: KeywordSuggestion[];
  isLoading: boolean;
  onCreateRule: (suggestion: KeywordSuggestion) => void;
}

export const KeywordSuggestionsDialog = ({
  open,
  onOpenChange,
  suggestions,
  isLoading,
  onCreateRule,
}: KeywordSuggestionsDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader className="pb-4">
          <DialogTitle className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-yellow-500/10">
              <Sparkles className="h-5 w-5 text-yellow-500" />
            </div>
            <div>
              <h2 className="text-lg font-semibold">Keywords ยอดนิยม</h2>
              <p className="text-sm font-normal text-muted-foreground">ข้อความที่ถูกถามซ้ำแต่ยังไม่มี Auto-Reply</p>
            </div>
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto -mx-6 px-6">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-16">
              <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
              <p className="text-muted-foreground">กำลังวิเคราะห์ข้อความ...</p>
            </div>
          ) : suggestions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="rounded-full bg-muted/50 p-4 mb-4">
                <Lightbulb className="h-10 w-10 text-muted-foreground/50" />
              </div>
              <p className="font-medium text-foreground mb-1">ไม่พบ Keywords ที่ถูกถามซ้ำ</p>
              <p className="text-sm text-muted-foreground">ต้องมีข้อความเดียวกันอย่างน้อย 2 ครั้ง</p>
            </div>
          ) : (
            <div className="space-y-3 pb-4">
              {suggestions.map((suggestion, idx) => (
                <Card key={idx} className="group hover:shadow-md hover:border-primary/30 transition-all duration-200">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary font-bold">
                        #{idx + 1}
                      </div>
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            <p className="font-medium text-foreground line-clamp-2">{suggestion.keyword}</p>
                            <Badge variant="secondary" className="gap-1">
                              <TrendingUp className="h-3 w-3" />
                              ถูกถาม {suggestion.count} ครั้ง
                            </Badge>
                          </div>
                          <Button 
                            size="sm" 
                            onClick={() => onCreateRule(suggestion)}
                            className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <Plus className="h-4 w-4 mr-1" />
                            สร้าง Rule
                          </Button>
                        </div>
                        {suggestion.samples.length > 0 && (
                          <p className="text-xs text-muted-foreground truncate">
                            ตัวอย่าง: {suggestion.samples.slice(0, 2).join(", ")}
                          </p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
