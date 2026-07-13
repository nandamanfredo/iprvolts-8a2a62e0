
-- 1) Token de confirmação por convocação
ALTER TABLE public.schedule_assignments
  ADD COLUMN IF NOT EXISTS confirm_token uuid NOT NULL DEFAULT gen_random_uuid();
CREATE UNIQUE INDEX IF NOT EXISTS schedule_assignments_confirm_token_key
  ON public.schedule_assignments(confirm_token);

-- 2) Todos os autenticados veem todas as convocações
DROP POLICY IF EXISTS "Membros do ministerio veem convocacoes da equipe" ON public.schedule_assignments;
DROP POLICY IF EXISTS "Voluntário vê as próprias convocações" ON public.schedule_assignments;
DROP POLICY IF EXISTS "Admin e lider veem todas convocacoes" ON public.schedule_assignments;
CREATE POLICY "Convocacoes visiveis a autenticados"
  ON public.schedule_assignments
  FOR SELECT
  TO authenticated
  USING (true);

-- 3) Líder vê perfis completos (precisa contatar voluntários)
DROP POLICY IF EXISTS "Lideres veem todos os perfis" ON public.profiles;
CREATE POLICY "Lideres veem todos os perfis"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (private.has_role(auth.uid(), 'lider'::app_role));

-- 4) View pública mínima para exibição de equipes (sem PII)
DROP VIEW IF EXISTS public.profiles_basic;
CREATE VIEW public.profiles_basic
WITH (security_invoker = off) AS
  SELECT id, full_name, avatar_url FROM public.profiles;
GRANT SELECT ON public.profiles_basic TO authenticated;
