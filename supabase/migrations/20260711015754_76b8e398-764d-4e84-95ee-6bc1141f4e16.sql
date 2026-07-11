
GRANT USAGE ON SCHEMA private TO authenticated, anon;
GRANT EXECUTE ON FUNCTION private.is_ministry_member_of_schedule(uuid, uuid) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION private.has_role(uuid, app_role) TO authenticated, anon;

-- Allow admins and leaders to view all schedule_assignments
DROP POLICY IF EXISTS "Admin e lider veem todas convocacoes" ON public.schedule_assignments;
CREATE POLICY "Admin e lider veem todas convocacoes"
  ON public.schedule_assignments FOR SELECT
  TO authenticated
  USING (private.has_role(auth.uid(), 'admin'::app_role) OR private.has_role(auth.uid(), 'lider'::app_role));
