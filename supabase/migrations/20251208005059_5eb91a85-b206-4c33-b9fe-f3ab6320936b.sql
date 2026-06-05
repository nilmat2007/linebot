-- Create welcome_templates table for per-bot welcome message customization
CREATE TABLE public.welcome_templates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  bot_id UUID NOT NULL REFERENCES public.bots(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'Welcome Template',
  is_active BOOLEAN NOT NULL DEFAULT true,
  -- Header section
  header_text TEXT NOT NULL DEFAULT 'ยินดีต้อนรับค่ะ',
  header_bg_color TEXT NOT NULL DEFAULT '#EBF8FF',
  header_text_color TEXT NOT NULL DEFAULT '#1A365D',
  -- Shop logo URL
  shop_logo_url TEXT,
  -- Body section
  body_text TEXT NOT NULL DEFAULT 'สำหรับลูกค้าคนพิเศษ สามารถสั่งผ่านช่องทางนี้ได้เลย',
  promo_badges JSONB NOT NULL DEFAULT '[]'::jsonb,
  footer_text TEXT,
  -- Products section
  products JSONB NOT NULL DEFAULT '[]'::jsonb,
  -- Button section
  button_text TEXT NOT NULL DEFAULT 'สอบถามเพิ่มเติม',
  button_action_text TEXT NOT NULL DEFAULT 'สอบถามเพิ่มเติม',
  button_color TEXT NOT NULL DEFAULT '#3182CE',
  -- Footer style
  footer_bg_color TEXT NOT NULL DEFAULT '#F9FAFB',
  -- Timestamps
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  -- Only one active template per bot
  CONSTRAINT unique_active_template_per_bot UNIQUE (bot_id)
);

-- Enable Row Level Security
ALTER TABLE public.welcome_templates ENABLE ROW LEVEL SECURITY;

-- Create policy for all operations
CREATE POLICY "Allow all operations on welcome_templates" 
ON public.welcome_templates 
FOR ALL 
USING (true)
WITH CHECK (true);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_welcome_templates_updated_at
BEFORE UPDATE ON public.welcome_templates
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();