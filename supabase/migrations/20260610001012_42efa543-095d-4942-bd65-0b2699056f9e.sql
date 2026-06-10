
-- 1. Função fixa em ministry_members
ALTER TABLE public.ministry_members
  ADD COLUMN IF NOT EXISTS is_fixed boolean NOT NULL DEFAULT false;

-- 2. Vagas/posições requeridas por escala
CREATE TABLE IF NOT EXISTS public.schedule_required_positions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  schedule_id uuid NOT NULL REFERENCES public.schedules(id) ON DELETE CASCADE,
  position_id uuid NOT NULL REFERENCES public.ministry_positions(id) ON DELETE CASCADE,
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity > 0 AND quantity <= 20),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (schedule_id, position_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.schedule_required_positions TO authenticated;
GRANT ALL ON public.schedule_required_positions TO service_role;

ALTER TABLE public.schedule_required_positions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "All authenticated can view required positions"
  ON public.schedule_required_positions FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admin/leader can manage required positions"
  ON public.schedule_required_positions FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'lider'))
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'lider'));

-- 3. Trigger: bloqueia o mesmo usuário em duas escalas do mesmo evento
CREATE OR REPLACE FUNCTION public.prevent_double_booking()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_event uuid;
  v_conflict_count int;
BEGIN
  SELECT event_id INTO v_event FROM public.schedules WHERE id = NEW.schedule_id;
  IF v_event IS NULL THEN RETURN NEW; END IF;

  SELECT count(*) INTO v_conflict_count
  FROM public.schedule_assignments sa
  JOIN public.schedules s ON s.id = sa.schedule_id
  WHERE s.event_id = v_event
    AND sa.user_id = NEW.user_id
    AND sa.id <> COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
    AND sa.status <> 'substituido';

  IF v_conflict_count > 0 THEN
    RAISE EXCEPTION 'Este voluntário já está escalado neste evento.' USING ERRCODE = 'unique_violation';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_double_booking ON public.schedule_assignments;
CREATE TRIGGER trg_prevent_double_booking
  BEFORE INSERT OR UPDATE ON public.schedule_assignments
  FOR EACH ROW EXECUTE FUNCTION public.prevent_double_booking();

-- 4. View de estatísticas de serviço
CREATE OR REPLACE VIEW public.volunteer_service_stats AS
SELECT
  p.id AS user_id,
  p.full_name,
  COUNT(sa.id) FILTER (WHERE sa.status IN ('confirmado','convocado')) AS served_count,
  MAX(e.starts_at) FILTER (WHERE sa.status IN ('confirmado','convocado')) AS last_served_at
FROM public.profiles p
LEFT JOIN public.schedule_assignments sa ON sa.user_id = p.id
LEFT JOIN public.schedules s ON s.id = sa.schedule_id
LEFT JOIN public.events e ON e.id = s.event_id
GROUP BY p.id, p.full_name;

GRANT SELECT ON public.volunteer_service_stats TO authenticated;
GRANT ALL ON public.volunteer_service_stats TO service_role;
