-- Add new columns for button action types, quick replies, and linked auto-replies
ALTER TABLE public.welcome_templates 
ADD COLUMN IF NOT EXISTS button_action_type text NOT NULL DEFAULT 'message',
ADD COLUMN IF NOT EXISTS button_action_url text,
ADD COLUMN IF NOT EXISTS button_postback_data text,
ADD COLUMN IF NOT EXISTS quick_replies jsonb NOT NULL DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS linked_auto_reply_ids jsonb NOT NULL DEFAULT '[]'::jsonb;

-- Add comments for clarity
COMMENT ON COLUMN public.welcome_templates.button_action_type IS 'Type of button action: message, uri, postback';
COMMENT ON COLUMN public.welcome_templates.button_action_url IS 'URL for uri action type';
COMMENT ON COLUMN public.welcome_templates.button_postback_data IS 'Postback data for postback action type';
COMMENT ON COLUMN public.welcome_templates.quick_replies IS 'Array of quick reply buttons to show after welcome message';
COMMENT ON COLUMN public.welcome_templates.linked_auto_reply_ids IS 'Array of auto-reply IDs to include in the welcome sequence';