-- Add destination_id column to bots table to match LINE webhook destination
ALTER TABLE public.bots 
ADD COLUMN destination_id text UNIQUE;

-- Add comment explaining the column
COMMENT ON COLUMN public.bots.destination_id IS 'LINE user ID of the bot (from webhook destination field), used to identify which bot received the message';