-- Create auto_replies table for managing automatic responses
CREATE TABLE public.auto_replies (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  bot_id UUID NOT NULL REFERENCES public.bots(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  trigger_type TEXT NOT NULL CHECK (trigger_type IN ('keyword', 'postback', 'follow', 'unfollow')),
  trigger_keywords TEXT[] DEFAULT '{}',
  match_type TEXT NOT NULL DEFAULT 'exact' CHECK (match_type IN ('exact', 'contains', 'starts_with')),
  response_type TEXT NOT NULL CHECK (response_type IN ('text', 'image', 'sticker', 'flex')),
  response_content JSONB NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  priority INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.auto_replies ENABLE ROW LEVEL SECURITY;

-- Create policy for all operations
CREATE POLICY "Allow all operations on auto_replies" 
ON public.auto_replies 
FOR ALL 
USING (true)
WITH CHECK (true);

-- Create trigger for updated_at
CREATE TRIGGER update_auto_replies_updated_at
BEFORE UPDATE ON public.auto_replies
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create index for faster lookups
CREATE INDEX idx_auto_replies_bot_id ON public.auto_replies(bot_id);
CREATE INDEX idx_auto_replies_trigger_type ON public.auto_replies(trigger_type);
CREATE INDEX idx_auto_replies_is_active ON public.auto_replies(is_active);