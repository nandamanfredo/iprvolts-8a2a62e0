
ALTER TABLE public.ministries
  ADD COLUMN IF NOT EXISTS whatsapp_template_name text,
  ADD COLUMN IF NOT EXISTS whatsapp_template_lang text NOT NULL DEFAULT 'pt_BR';
