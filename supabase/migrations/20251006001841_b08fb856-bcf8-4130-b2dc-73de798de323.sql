-- Create a table for saving quick reply sets
CREATE TABLE public.saved_quick_replies (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  quick_replies JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.saved_quick_replies ENABLE ROW LEVEL SECURITY;

-- Create policy for all operations
CREATE POLICY "Allow all operations on saved_quick_replies" 
ON public.saved_quick_replies 
FOR ALL 
USING (true)
WITH CHECK (true);

-- Add trigger for automatic timestamp updates
CREATE TRIGGER update_saved_quick_replies_updated_at
BEFORE UPDATE ON public.saved_quick_replies
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();