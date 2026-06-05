-- Create table for saved products
CREATE TABLE public.saved_products (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL UNIQUE,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Create table for saved customers
CREATE TABLE public.saved_customers (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL UNIQUE,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.saved_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_customers ENABLE ROW LEVEL SECURITY;

-- Create policies for public access (since this is admin-only app)
CREATE POLICY "Allow all operations on saved_products"
ON public.saved_products
FOR ALL
USING (true)
WITH CHECK (true);

CREATE POLICY "Allow all operations on saved_customers"
ON public.saved_customers
FOR ALL
USING (true)
WITH CHECK (true);