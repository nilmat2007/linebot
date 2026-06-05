
-- Credit accounts: one per customer per bot
CREATE TABLE public.credit_accounts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  bot_id UUID NOT NULL REFERENCES public.bots(id) ON DELETE CASCADE,
  line_user_id TEXT NOT NULL,
  display_name TEXT NOT NULL DEFAULT 'Unknown',
  picture_url TEXT,
  total_balance NUMERIC NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(bot_id, line_user_id)
);

-- Credit transactions: individual entries
CREATE TABLE public.credit_transactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  account_id UUID NOT NULL REFERENCES public.credit_accounts(id) ON DELETE CASCADE,
  bot_id UUID NOT NULL REFERENCES public.bots(id) ON DELETE CASCADE,
  type TEXT NOT NULL DEFAULT 'charge', -- 'charge', 'payment', 'adjustment'
  amount NUMERIC NOT NULL DEFAULT 0,
  description TEXT,
  reference_image_url TEXT,
  ai_extracted_data JSONB,
  confirmed_by TEXT DEFAULT 'ai', -- 'ai', 'admin', 'auto'
  is_confirmed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Credit settings per bot
CREATE TABLE public.credit_settings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  bot_id UUID NOT NULL REFERENCES public.bots(id) ON DELETE CASCADE UNIQUE,
  is_enabled BOOLEAN NOT NULL DEFAULT false,
  payment_qr_url TEXT,
  payment_info TEXT,
  auto_confirm_payments BOOLEAN NOT NULL DEFAULT false,
  reminder_message TEXT DEFAULT 'คุณมียอดค้างชำระ {amount} บาท กรุณาชำระเงินด้วยนะคะ',
  check_balance_keywords TEXT[] DEFAULT ARRAY['ยอดฉัน', 'ยอดค้าง', 'เช็คยอด', 'ยอดเท่าไหร่'],
  add_credit_keywords TEXT[] DEFAULT ARRAY['เพิ่มยอด', 'ซื้อเชื่อ', 'ลงบัญชี'],
  pay_keywords TEXT[] DEFAULT ARRAY['ชำระเงิน', 'จ่ายเงิน', 'โอนเงิน'],
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.credit_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_settings ENABLE ROW LEVEL SECURITY;

-- RLS Policies (public access like other tables)
CREATE POLICY "Allow all operations on credit_accounts" ON public.credit_accounts FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on credit_transactions" ON public.credit_transactions FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on credit_settings" ON public.credit_settings FOR ALL USING (true) WITH CHECK (true);

-- Triggers for updated_at
CREATE TRIGGER update_credit_accounts_updated_at BEFORE UPDATE ON public.credit_accounts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_credit_settings_updated_at BEFORE UPDATE ON public.credit_settings FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Index for fast lookups
CREATE INDEX idx_credit_accounts_bot_user ON public.credit_accounts(bot_id, line_user_id);
CREATE INDEX idx_credit_transactions_account ON public.credit_transactions(account_id);
CREATE INDEX idx_credit_transactions_bot ON public.credit_transactions(bot_id);
