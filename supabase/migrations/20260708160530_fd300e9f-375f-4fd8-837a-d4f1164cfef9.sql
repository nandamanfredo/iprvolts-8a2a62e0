
-- =========================================================
-- 1) Move has_role out of the exposed public API schema
-- =========================================================
CREATE SCHEMA IF NOT EXISTS private;
GRANT USAGE ON SCHEMA private TO authenticated, service_role;

-- Preserve OID so existing RLS policies continue to reference this function
ALTER FUNCTION public.has_role(uuid, public.app_role) SET SCHEMA private;

-- Tighten execute privileges: only roles that need to evaluate RLS can call it
REVOKE ALL ON FUNCTION private.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.has_role(uuid, public.app_role) TO authenticated, service_role;

-- =========================================================
-- 2) Validate whatsapp_messages.to_phone server-side
-- =========================================================
CREATE OR REPLACE FUNCTION public.validate_whatsapp_to_phone()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_digits text;
BEGIN
  IF NEW.to_phone IS NULL OR length(btrim(NEW.to_phone)) = 0 THEN
    RAISE EXCEPTION 'to_phone é obrigatório';
  END IF;

  v_digits := regexp_replace(NEW.to_phone, '\D', '', 'g');

  IF NOT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE regexp_replace(COALESCE(p.whatsapp, ''), '\D', '', 'g') = v_digits
       OR regexp_replace(COALESCE(p.phone,    ''), '\D', '', 'g') = v_digits
  ) THEN
    RAISE EXCEPTION 'to_phone must match a known profile phone/whatsapp number';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validate_whatsapp_to_phone ON public.whatsapp_messages;
CREATE TRIGGER trg_validate_whatsapp_to_phone
  BEFORE INSERT OR UPDATE OF to_phone ON public.whatsapp_messages
  FOR EACH ROW EXECUTE FUNCTION public.validate_whatsapp_to_phone();

-- =========================================================
-- 3) Remove leader access to sensitive profile columns;
--    expose a safe directory view instead.
-- =========================================================
DROP POLICY IF EXISTS "Líderes veem perfis de seus ministérios" ON public.profiles;

-- Safe directory view: only non-sensitive columns.
-- Access rule enforced inside the view WHERE clause; view runs as owner
-- (bypasses RLS on profiles) but only ever returns safe columns.
CREATE OR REPLACE VIEW public.ministry_member_directory
WITH (security_invoker = false) AS
SELECT
  p.id,
  p.full_name,
  p.avatar_url,
  p.bio
FROM public.profiles p
WHERE
  -- owner
  auth.uid() = p.id
  -- admins
  OR private.has_role(auth.uid(), 'admin'::public.app_role)
  -- leaders viewing members of a ministry they lead
  OR (
    private.has_role(auth.uid(), 'lider'::public.app_role)
    AND EXISTS (
      SELECT 1
      FROM public.ministry_members mm
      JOIN public.ministries m ON m.id = mm.ministry_id
      WHERE mm.user_id = p.id
        AND m.leader_id = auth.uid()
    )
  );

REVOKE ALL ON public.ministry_member_directory FROM PUBLIC, anon;
GRANT SELECT ON public.ministry_member_directory TO authenticated;
