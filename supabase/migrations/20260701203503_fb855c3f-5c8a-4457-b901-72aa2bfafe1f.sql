
-- Restrict leader access to profiles: only members of ministries they lead
DROP POLICY IF EXISTS "Líderes veem todos os perfis" ON public.profiles;
CREATE POLICY "Líderes veem perfis de seus ministérios"
  ON public.profiles FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'lider'::public.app_role) AND EXISTS (
      SELECT 1 FROM public.ministry_members mm
      JOIN public.ministries m ON m.id = mm.ministry_id
      WHERE mm.user_id = profiles.id AND m.leader_id = auth.uid()
    )
  );

-- Restrict ministry_members INSERT to admins and the ministry's leader
DROP POLICY IF EXISTS "Usuário se inscreve em ministério" ON public.ministry_members;
CREATE POLICY "Admins e líderes adicionam membros"
  ON public.ministry_members FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'admin'::public.app_role)
    OR EXISTS (
      SELECT 1 FROM public.ministries m
      WHERE m.id = ministry_id AND m.leader_id = auth.uid()
    )
  );

-- Lock down SECURITY DEFINER trigger function from direct call surface
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM authenticated;

-- Remove anon execute on role-check helpers (still callable by authenticated for RLS)
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM anon;
REVOKE EXECUTE ON FUNCTION public.get_primary_role(uuid) FROM anon;
