-- Add notes column to saved_customers table
ALTER TABLE public.saved_customers 
ADD COLUMN IF NOT EXISTS notes TEXT;

-- Add index for better search performance
CREATE INDEX IF NOT EXISTS idx_saved_customers_name ON public.saved_customers USING gin(to_tsvector('english', name));
CREATE INDEX IF NOT EXISTS idx_saved_customers_notes ON public.saved_customers USING gin(to_tsvector('english', coalesce(notes, '')));