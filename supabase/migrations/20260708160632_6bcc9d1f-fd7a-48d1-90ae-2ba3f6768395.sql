
-- Remove the SECURITY DEFINER view flagged by the linter.
DROP VIEW IF EXISTS public.ministry_member_directory;

-- The validation trigger runs implicitly as the trigger owner; no one needs
-- to be able to call it directly. Revoke execute from all client roles.
REVOKE ALL ON FUNCTION public.validate_whatsapp_to_phone() FROM PUBLIC, anon, authenticated;
