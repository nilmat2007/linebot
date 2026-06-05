-- Add linked_template_ids column to welcome_templates
ALTER TABLE public.welcome_templates
ADD COLUMN linked_template_ids jsonb NOT NULL DEFAULT '[]'::jsonb;

-- Comment for the new column
COMMENT ON COLUMN public.welcome_templates.linked_template_ids IS 'Array of template IDs to send after welcome message';