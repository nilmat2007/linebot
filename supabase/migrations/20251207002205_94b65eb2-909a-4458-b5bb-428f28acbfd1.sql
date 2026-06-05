-- Create app_settings table to store PIN and other app settings
CREATE TABLE public.app_settings (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  key text NOT NULL UNIQUE,
  value text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- Allow read access (for PIN verification)
CREATE POLICY "Allow read access on app_settings" 
ON public.app_settings 
FOR SELECT 
USING (true);

-- Allow update access (for changing PIN)
CREATE POLICY "Allow update on app_settings" 
ON public.app_settings 
FOR UPDATE 
USING (true);

-- Insert default PIN (1234)
INSERT INTO public.app_settings (key, value) VALUES ('pin', '1234');

-- Create trigger for updated_at
CREATE TRIGGER update_app_settings_updated_at
BEFORE UPDATE ON public.app_settings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();