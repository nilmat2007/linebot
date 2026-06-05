-- Add picture_url column to recipients table
ALTER TABLE public.recipients ADD COLUMN IF NOT EXISTS picture_url text;