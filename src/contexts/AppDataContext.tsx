import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './AuthContext';

const getOwnerId = async (): Promise<string | null> => {
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
};

// Types
export interface Bot {
  id: string;
  name: string;
  channel_token: string;
  channel_secret: string;
  status: 'ACTIVE' | 'INACTIVE';
  created_at: string;
  updated_at: string;
  avatar_url?: string;
  destination_id?: string;
}

export interface Template {
  id: string;
  name: string;
  content: string;
  type: 'text' | 'flex' | 'image' | 'imagemap';
  altText?: string;
}

export interface Recipient {
  id: string;
  line_id: string;
  name: string;
  type: 'user' | 'group';
  picture_url?: string;
  bot_id?: string;
}

export interface QuickReplyItem {
  type: 'action';
  imageUrl?: string;
  action: {
    type: 'message' | 'postback' | 'uri';
    label: string;
    text?: string;
    data?: string;
    uri?: string;
  };
}

export interface SavedQuickReply {
  id: string;
  name: string;
  quick_replies: QuickReplyItem[];
}

export interface SavedProduct {
  id: string;
  name: string;
}

export interface SavedCustomer {
  id: string;
  name: string;
  phone_number: string | null;
  notes: string | null;
}

export interface AutoReply {
  id: string;
  bot_id: string;
  name: string;
  trigger_type: 'keyword' | 'postback' | 'follow' | 'unfollow';
  trigger_keywords: string[];
  match_type: 'exact' | 'contains' | 'starts_with';
  response_type: 'text' | 'image' | 'sticker' | 'flex';
  response_content: any;
  is_active: boolean;
  priority: number;
}

interface AppDataContextType {
  // Data
  bots: Bot[];
  activeBots: Bot[];
  templates: Template[];
  recipients: Recipient[];
  savedQuickReplies: SavedQuickReply[];
  savedProducts: SavedProduct[];
  savedCustomers: SavedCustomer[];
  
  // Loading states
  isLoading: boolean;
  
  // Actions
  refreshBots: () => Promise<void>;
  refreshTemplates: () => Promise<void>;
  refreshRecipients: () => Promise<void>;
  refreshQuickReplies: () => Promise<void>;
  refreshProducts: () => Promise<void>;
  refreshCustomers: () => Promise<void>;
  refreshAll: () => Promise<void>;
  
  // CRUD helpers
  addBot: (bot: Omit<Bot, 'id' | 'created_at' | 'updated_at'>) => Promise<Bot | null>;
  updateBot: (id: string, updates: Partial<Bot>) => Promise<boolean>;
  deleteBot: (id: string) => Promise<boolean>;
  
  addTemplate: (template: Omit<Template, 'id'>) => Promise<Template | null>;
  updateTemplate: (id: string, updates: Partial<Template>) => Promise<boolean>;
  deleteTemplate: (id: string) => Promise<boolean>;
  
  addRecipient: (recipient: Omit<Recipient, 'id'>) => Promise<Recipient | null>;
  updateRecipient: (id: string, updates: Partial<Recipient>) => Promise<boolean>;
  deleteRecipient: (id: string) => Promise<boolean>;
  
  addQuickReplySet: (name: string, quickReplies: QuickReplyItem[]) => Promise<SavedQuickReply | null>;
  deleteQuickReplySet: (id: string) => Promise<boolean>;
  
  addProduct: (name: string) => Promise<SavedProduct | null>;
  deleteProduct: (id: string) => Promise<boolean>;
  
  addCustomer: (customer: Omit<SavedCustomer, 'id'>) => Promise<SavedCustomer | null>;
  updateCustomer: (id: string, updates: Partial<SavedCustomer>) => Promise<boolean>;
  deleteCustomer: (id: string) => Promise<boolean>;
}

const AppDataContext = createContext<AppDataContextType | undefined>(undefined);

export const useAppData = () => {
  const context = useContext(AppDataContext);
  if (!context) {
    throw new Error('useAppData must be used within an AppDataProvider');
  }
  return context;
};

interface AppDataProviderProps {
  children: ReactNode;
}

export const AppDataProvider: React.FC<AppDataProviderProps> = ({ children }) => {
  const { user } = useAuth();
  const [bots, setBots] = useState<Bot[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [savedQuickReplies, setSavedQuickReplies] = useState<SavedQuickReply[]>([]);
  const [savedProducts, setSavedProducts] = useState<SavedProduct[]>([]);
  const [savedCustomers, setSavedCustomers] = useState<SavedCustomer[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Computed
  const activeBots = bots.filter(b => b.status === 'ACTIVE');

  // Refresh functions
  const refreshBots = useCallback(async () => {
    const { data, error } = await supabase
      .from('bots')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (!error && data) {
      setBots(data as Bot[]);
    }
  }, []);

  const refreshTemplates = useCallback(async () => {
    const { data, error } = await supabase
      .from('templates')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (!error && data) {
      setTemplates(data.map(t => ({
        id: t.id,
        name: t.name,
        content: t.content,
        type: t.type as Template['type'],
        altText: t.alt_text || undefined
      })));
    }
  }, []);

  const refreshRecipients = useCallback(async () => {
    const { data, error } = await supabase
      .from('recipients')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (!error && data) {
      // Deduplicate by (bot_id, line_id) — keep the most recent entry
      const seen = new Set<string>();
      const unique = data.filter((r: any) => {
        const key = `${r.bot_id || ''}::${r.line_id}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      setRecipients(unique.map((r: any) => ({
        id: r.id,
        line_id: r.line_id,
        name: r.name,
        type: r.type as 'user' | 'group',
        picture_url: r.picture_url || undefined,
        bot_id: r.bot_id || undefined,
      })));
    }
  }, []);

  const refreshQuickReplies = useCallback(async () => {
    const { data, error } = await supabase
      .from('saved_quick_replies')
      .select('*')
      .order('name');
    
    if (!error && data) {
      setSavedQuickReplies(data.map(qr => ({
        id: qr.id,
        name: qr.name,
        quick_replies: qr.quick_replies as unknown as QuickReplyItem[]
      })));
    }
  }, []);

  const refreshProducts = useCallback(async () => {
    const { data, error } = await supabase
      .from('saved_products')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (!error && data) {
      setSavedProducts(data);
    }
  }, []);

  const refreshCustomers = useCallback(async () => {
    const { data, error } = await supabase
      .from('saved_customers')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (!error && data) {
      setSavedCustomers(data);
    }
  }, []);

  const refreshAll = useCallback(async () => {
    setIsLoading(true);
    await Promise.all([
      refreshBots(),
      refreshTemplates(),
      refreshRecipients(),
      refreshQuickReplies(),
      refreshProducts(),
      refreshCustomers()
    ]);
    setIsLoading(false);
  }, [refreshBots, refreshTemplates, refreshRecipients, refreshQuickReplies, refreshProducts, refreshCustomers]);

  // CRUD: Bots
  const addBot = useCallback(async (bot: Omit<Bot, 'id' | 'created_at' | 'updated_at'>): Promise<Bot | null> => {
    const owner_id = await getOwnerId();
    const { data, error } = await supabase
      .from('bots')
      .insert([{
        name: bot.name,
        channel_token: bot.channel_token,
        channel_secret: bot.channel_secret,
        status: bot.status || 'ACTIVE',
        avatar_url: bot.avatar_url || null,
        owner_id,
      }])
      .select()
      .single();
    
    if (!error && data) {
      await refreshBots();
      return data as Bot;
    }
    return null;
  }, [refreshBots]);

  const updateBot = useCallback(async (id: string, updates: Partial<Bot>): Promise<boolean> => {
    const { error } = await supabase
      .from('bots')
      .update(updates)
      .eq('id', id);
    
    if (!error) {
      await refreshBots();
      return true;
    }
    return false;
  }, [refreshBots]);

  const deleteBot = useCallback(async (id: string): Promise<boolean> => {
    const { error } = await supabase
      .from('bots')
      .delete()
      .eq('id', id);
    
    if (!error) {
      await refreshBots();
      return true;
    }
    return false;
  }, [refreshBots]);

  // CRUD: Templates
  const addTemplate = useCallback(async (template: Omit<Template, 'id'>): Promise<Template | null> => {
    const owner_id = await getOwnerId();
    const { data, error } = await supabase
      .from('templates')
      .insert([{
        name: template.name,
        content: template.content,
        type: template.type,
        alt_text: template.altText || null,
        owner_id,
      }])
      .select()
      .single();
    
    if (!error && data) {
      await refreshTemplates();
      return {
        id: data.id,
        name: data.name,
        content: data.content,
        type: data.type as Template['type'],
        altText: data.alt_text || undefined
      };
    }
    return null;
  }, [refreshTemplates]);

  const updateTemplate = useCallback(async (id: string, updates: Partial<Template>): Promise<boolean> => {
    const updateData: any = {};
    if (updates.name) updateData.name = updates.name;
    if (updates.content) updateData.content = updates.content;
    if (updates.type) updateData.type = updates.type;
    if (updates.altText !== undefined) updateData.alt_text = updates.altText;
    
    const { error } = await supabase
      .from('templates')
      .update(updateData)
      .eq('id', id);
    
    if (!error) {
      await refreshTemplates();
      return true;
    }
    return false;
  }, [refreshTemplates]);

  const deleteTemplate = useCallback(async (id: string): Promise<boolean> => {
    const { error } = await supabase
      .from('templates')
      .delete()
      .eq('id', id);
    
    if (!error) {
      await refreshTemplates();
      return true;
    }
    return false;
  }, [refreshTemplates]);

  // CRUD: Recipients
  const addRecipient = useCallback(async (recipient: Omit<Recipient, 'id'>): Promise<Recipient | null> => {
    // Check for duplicate (bot_id, line_id)
    let query = supabase
      .from('recipients')
      .select('id, name')
      .eq('line_id', recipient.line_id);
    if (recipient.bot_id) query = query.eq('bot_id', recipient.bot_id);
    else query = query.is('bot_id', null);
    const { data: existing } = await query.maybeSingle();

    if (existing) {
      await supabase
        .from('recipients')
        .update({ name: recipient.name, picture_url: recipient.picture_url || null })
        .eq('id', existing.id);
      await refreshRecipients();
      return { id: existing.id, ...recipient };
    }

    const owner_id = await getOwnerId();
    const { data, error } = await supabase
      .from('recipients')
      .insert([{
        name: recipient.name,
        line_id: recipient.line_id,
        type: recipient.type,
        picture_url: recipient.picture_url || null,
        bot_id: recipient.bot_id || null,
        owner_id,
      }])
      .select()
      .single();
    
    if (!error && data) {
      await refreshRecipients();
      return {
        id: data.id,
        line_id: data.line_id,
        name: data.name,
        type: data.type as 'user' | 'group',
        picture_url: data.picture_url || undefined,
        bot_id: (data as any).bot_id || undefined,
      };
    }
    return null;
  }, [refreshRecipients]);

  const updateRecipient = useCallback(async (id: string, updates: Partial<Recipient>): Promise<boolean> => {
    const { error } = await supabase
      .from('recipients')
      .update(updates)
      .eq('id', id);
    
    if (!error) {
      await refreshRecipients();
      return true;
    }
    return false;
  }, [refreshRecipients]);

  const deleteRecipient = useCallback(async (id: string): Promise<boolean> => {
    const { error } = await supabase
      .from('recipients')
      .delete()
      .eq('id', id);
    
    if (!error) {
      await refreshRecipients();
      return true;
    }
    return false;
  }, [refreshRecipients]);

  // CRUD: Quick Reply Sets
  const addQuickReplySet = useCallback(async (name: string, quickReplies: QuickReplyItem[]): Promise<SavedQuickReply | null> => {
    const owner_id = await getOwnerId();
    const { data, error } = await supabase
      .from('saved_quick_replies')
      .insert([{
        name,
        quick_replies: quickReplies as any,
        owner_id,
      }])
      .select()
      .single();
    
    if (!error && data) {
      await refreshQuickReplies();
      return {
        id: data.id,
        name: data.name,
        quick_replies: data.quick_replies as unknown as QuickReplyItem[]
      };
    }
    return null;
  }, [refreshQuickReplies]);

  const deleteQuickReplySet = useCallback(async (id: string): Promise<boolean> => {
    const { error } = await supabase
      .from('saved_quick_replies')
      .delete()
      .eq('id', id);
    
    if (!error) {
      await refreshQuickReplies();
      return true;
    }
    return false;
  }, [refreshQuickReplies]);

  // CRUD: Products
  const addProduct = useCallback(async (name: string): Promise<SavedProduct | null> => {
    const owner_id = await getOwnerId();
    const { data, error } = await supabase
      .from('saved_products')
      .insert([{ name, owner_id }])
      .select()
      .single();
    
    if (!error && data) {
      await refreshProducts();
      return data;
    }
    return null;
  }, [refreshProducts]);

  const deleteProduct = useCallback(async (id: string): Promise<boolean> => {
    const { error } = await supabase
      .from('saved_products')
      .delete()
      .eq('id', id);
    
    if (!error) {
      await refreshProducts();
      return true;
    }
    return false;
  }, [refreshProducts]);

  // CRUD: Customers
  const addCustomer = useCallback(async (customer: Omit<SavedCustomer, 'id'>): Promise<SavedCustomer | null> => {
    const owner_id = await getOwnerId();
    const { data, error } = await supabase
      .from('saved_customers')
      .insert([{ ...customer, owner_id }])
      .select()
      .single();
    
    if (!error && data) {
      await refreshCustomers();
      return data;
    }
    return null;
  }, [refreshCustomers]);

  const updateCustomer = useCallback(async (id: string, updates: Partial<SavedCustomer>): Promise<boolean> => {
    const { error } = await supabase
      .from('saved_customers')
      .update(updates)
      .eq('id', id);
    
    if (!error) {
      await refreshCustomers();
      return true;
    }
    return false;
  }, [refreshCustomers]);

  const deleteCustomer = useCallback(async (id: string): Promise<boolean> => {
    const { error } = await supabase
      .from('saved_customers')
      .delete()
      .eq('id', id);
    
    if (!error) {
      await refreshCustomers();
      return true;
    }
    return false;
  }, [refreshCustomers]);

  // Initial load — only when user is logged in (RLS requires auth)
  useEffect(() => {
    if (user) {
      refreshAll();
    } else {
      setBots([]); setTemplates([]); setRecipients([]);
      setSavedQuickReplies([]); setSavedProducts([]); setSavedCustomers([]);
      setIsLoading(false);
    }
  }, [user, refreshAll]);

  const value: AppDataContextType = {
    bots,
    activeBots,
    templates,
    recipients,
    savedQuickReplies,
    savedProducts,
    savedCustomers,
    isLoading,
    refreshBots,
    refreshTemplates,
    refreshRecipients,
    refreshQuickReplies,
    refreshProducts,
    refreshCustomers,
    refreshAll,
    addBot,
    updateBot,
    deleteBot,
    addTemplate,
    updateTemplate,
    deleteTemplate,
    addRecipient,
    updateRecipient,
    deleteRecipient,
    addQuickReplySet,
    deleteQuickReplySet,
    addProduct,
    deleteProduct,
    addCustomer,
    updateCustomer,
    deleteCustomer
  };

  return (
    <AppDataContext.Provider value={value}>
      {children}
    </AppDataContext.Provider>
  );
};
