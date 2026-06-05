-- Create chat_logs table to store conversation history for training
CREATE TABLE public.chat_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  bot_id UUID NOT NULL REFERENCES public.bots(id) ON DELETE CASCADE,
  user_id TEXT, -- LINE userId
  group_id TEXT, -- LINE groupId (null for 1:1 chat)
  room_id TEXT, -- LINE roomId (null for 1:1 chat)
  message_type TEXT NOT NULL, -- text, image, sticker, etc.
  message_text TEXT, -- message content
  message_id TEXT, -- LINE message ID
  reply_content JSONB, -- auto-reply response sent
  event_type TEXT NOT NULL, -- message, postback, follow, etc.
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.chat_logs ENABLE ROW LEVEL SECURITY;

-- Create policy for all operations
CREATE POLICY "Allow all operations on chat_logs" 
ON public.chat_logs 
FOR ALL 
USING (true)
WITH CHECK (true);

-- Create indexes for efficient querying
CREATE INDEX idx_chat_logs_bot_id ON public.chat_logs(bot_id);
CREATE INDEX idx_chat_logs_user_id ON public.chat_logs(user_id);
CREATE INDEX idx_chat_logs_created_at ON public.chat_logs(created_at DESC);