-- Add phone_number column to saved_customers table
ALTER TABLE public.saved_customers 
ADD COLUMN phone_number text;