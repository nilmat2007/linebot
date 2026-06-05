import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  Users, 
  User, 
  UsersRound,
  Search, 
  Plus,
  CheckSquare,
  XSquare,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import type { NewRecipient } from "./types";
import type { Recipient } from "@/contexts/AppDataContext";

interface RecipientSelectorProps {
  recipients: Recipient[];
  selectedRecipients: string[];
  onSelectRecipients: (recipients: string[]) => void;
  newRecipient: NewRecipient;
  onNewRecipientChange: (recipient: NewRecipient) => void;
  onAddRecipient: () => void;
}

export const RecipientSelector = ({
  recipients,
  selectedRecipients,
  onSelectRecipients,
  newRecipient,
  onNewRecipientChange,
  onAddRecipient
}: RecipientSelectorProps) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [expandedSections, setExpandedSections] = useState<{users: boolean, groups: boolean}>({users: true, groups: true});

  const filteredRecipients = recipients.filter(recipient =>
    recipient.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    recipient.line_id.toLowerCase().includes(searchTerm.toLowerCase())
  );
  
  const filteredUsers = filteredRecipients.filter(r => r.type === 'user');
  const filteredGroups = filteredRecipients.filter(r => r.type === 'group');

  const toggleRecipient = (lineId: string) => {
    if (selectedRecipients.includes(lineId)) {
      onSelectRecipients(selectedRecipients.filter(id => id !== lineId));
    } else {
      onSelectRecipients([...selectedRecipients, lineId]);
    }
  };

  const selectAll = () => onSelectRecipients(filteredRecipients.map(r => r.line_id));
  const selectAllUsers = () => onSelectRecipients(filteredUsers.map(r => r.line_id));
  const clearAll = () => onSelectRecipients([]);

  return (
    <Card className="shadow-sm border overflow-hidden">
      <CardHeader className="pb-3 bg-gradient-to-r from-primary/5 to-transparent">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <Users className="w-4 h-4 text-primary" />
            </div>
            ผู้รับ
            {selectedRecipients.length > 0 && (
              <Badge className="ml-1 bg-primary/15 text-primary border-primary/20 hover:bg-primary/20">
                {selectedRecipients.length} เลือกแล้ว
              </Badge>
            )}
          </CardTitle>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => setShowAddForm(!showAddForm)}
            className="gap-1.5 hover:border-primary/30"
          >
            <Plus className="w-3.5 h-3.5" />
            เพิ่มผู้รับ
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 pt-3">
        {/* Add New Recipient Form */}
        {showAddForm && (
          <div className="p-4 rounded-xl border border-primary/20 bg-primary/5 space-y-3 animate-fade-in">
            <Label className="font-medium text-sm flex items-center gap-2">
              <Plus className="w-4 h-4 text-primary" />
              เพิ่มผู้รับใหม่
            </Label>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
              <Input
                placeholder="ชื่อผู้รับ"
                value={newRecipient.name}
                onChange={(e) => onNewRecipientChange({ ...newRecipient, name: e.target.value })}
                className="h-10"
              />
              <Input
                placeholder="User/Group ID"
                value={newRecipient.line_id}
                onChange={(e) => onNewRecipientChange({ ...newRecipient, line_id: e.target.value })}
                className="h-10 font-mono text-sm"
              />
              <SearchableSelect
                options={[
                  { value: "user", label: "User" },
                  { value: "group", label: "Group" },
                ]}
                value={newRecipient.type}
                onValueChange={(value) => onNewRecipientChange({ ...newRecipient, type: value as 'user' | 'group' })}
                placeholder="ประเภท"
                searchPlaceholder="ค้นหา..."
                triggerClassName="h-10"
              />
              <Button onClick={() => { onAddRecipient(); setShowAddForm(false); }} className="h-10">
                <Plus className="w-4 h-4 mr-1" />
                เพิ่ม
              </Button>
            </div>
          </div>
        )}

        {/* Search and Quick Actions */}
        {recipients.length > 0 && (
          <div className="space-y-3">
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="ค้นหาผู้รับ..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 h-10"
                />
              </div>
              <div className="flex gap-1.5">
                <Button variant="outline" size="sm" onClick={selectAll} className="whitespace-nowrap h-10 text-xs hover:border-primary/30">
                  <CheckSquare className="w-3.5 h-3.5 mr-1" />
                  ทั้งหมด
                </Button>
                <Button variant="outline" size="sm" onClick={selectAllUsers} className="whitespace-nowrap h-10 text-xs hover:border-primary/30">
                  <User className="w-3.5 h-3.5 mr-1" />
                  ผู้ใช้
                </Button>
                <Button variant="ghost" size="sm" onClick={clearAll} className="whitespace-nowrap h-10 text-xs text-muted-foreground">
                  <XSquare className="w-3.5 h-3.5 mr-1" />
                  ล้าง
                </Button>
              </div>
            </div>

            {/* Recipients Grid */}
            <div className="space-y-3">
              {/* Users Section */}
              {filteredUsers.length > 0 && (
                <div className="space-y-2">
                  <button 
                    onClick={() => setExpandedSections(s => ({...s, users: !s.users}))}
                    className="flex items-center gap-2 w-full pb-1.5 border-b border-border/60 hover:border-primary/30 transition-colors"
                  >
                    <div className="w-6 h-6 rounded-md bg-primary/10 flex items-center justify-center">
                      <User className="w-3.5 h-3.5 text-primary" />
                    </div>
                    <span className="font-medium text-sm">ผู้ใช้</span>
                    <Badge variant="secondary" className="ml-auto text-xs">{filteredUsers.length}</Badge>
                    {expandedSections.users ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                  </button>
                  {expandedSections.users && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 max-h-48 overflow-y-auto">
                      {filteredUsers.map(recipient => (
                        <RecipientItem
                          key={recipient.id}
                          recipient={recipient}
                          isSelected={selectedRecipients.includes(recipient.line_id)}
                          onToggle={() => toggleRecipient(recipient.line_id)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Groups Section */}
              {filteredGroups.length > 0 && (
                <div className="space-y-2">
                  <button 
                    onClick={() => setExpandedSections(s => ({...s, groups: !s.groups}))}
                    className="flex items-center gap-2 w-full pb-1.5 border-b border-border/60 hover:border-primary/30 transition-colors"
                  >
                    <div className="w-6 h-6 rounded-md bg-warning/10 flex items-center justify-center">
                      <UsersRound className="w-3.5 h-3.5 text-warning" />
                    </div>
                    <span className="font-medium text-sm">กลุ่ม</span>
                    <Badge variant="secondary" className="ml-auto text-xs">{filteredGroups.length}</Badge>
                    {expandedSections.groups ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                  </button>
                  {expandedSections.groups && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 max-h-48 overflow-y-auto">
                      {filteredGroups.map(recipient => (
                        <RecipientItem
                          key={recipient.id}
                          recipient={recipient}
                          isSelected={selectedRecipients.includes(recipient.line_id)}
                          onToggle={() => toggleRecipient(recipient.line_id)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* No Results */}
              {filteredUsers.length === 0 && filteredGroups.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  <Search className="w-10 h-10 mx-auto mb-2 opacity-30" />
                  {searchTerm ? (
                    <p className="text-sm">ไม่พบผู้รับที่ตรงกับ "{searchTerm}"</p>
                  ) : (
                    <p className="text-sm">ยังไม่มีผู้รับ กดปุ่ม "เพิ่มผู้รับ" เพื่อเริ่มต้น</p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Empty State */}
        {recipients.length === 0 && (
          <div className="text-center py-10 border-2 border-dashed rounded-xl bg-muted/20">
            <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-3">
              <Users className="w-7 h-7 text-primary/50" />
            </div>
            <p className="text-muted-foreground mb-3 text-sm">ยังไม่มีรายชื่อผู้รับ</p>
            <Button variant="outline" size="sm" onClick={() => setShowAddForm(true)} className="gap-1.5">
              <Plus className="w-4 h-4" />
              เพิ่มผู้รับคนแรก
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

interface RecipientItemProps {
  recipient: Recipient;
  isSelected: boolean;
  onToggle: () => void;
}

const RecipientItem = ({ recipient, isSelected, onToggle }: RecipientItemProps) => {
  return (
    <div
      onClick={onToggle}
      className={`
        flex items-center gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-all duration-150
        ${isSelected 
          ? 'bg-primary/8 border-primary/30 shadow-sm ring-1 ring-primary/15' 
          : 'bg-card hover:bg-accent/50 border-border/60 hover:border-primary/20'
        }
      `}
    >
      <Checkbox checked={isSelected} className="pointer-events-none" />
      <div className="flex items-center gap-2 flex-1 min-w-0">
        {recipient.picture_url ? (
          <img 
            src={recipient.picture_url} 
            alt={recipient.name} 
            className="w-7 h-7 rounded-full object-cover ring-1 ring-border/50"
          />
        ) : (
          <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center">
            {recipient.type === 'user' ? (
              <User className="w-3.5 h-3.5 text-muted-foreground" />
            ) : (
              <UsersRound className="w-3.5 h-3.5 text-muted-foreground" />
            )}
          </div>
        )}
        <span className="text-sm font-medium truncate">{recipient.name}</span>
      </div>
    </div>
  );
};
