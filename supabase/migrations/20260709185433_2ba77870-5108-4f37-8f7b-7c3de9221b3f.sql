-- Allow ministry members to see all schedule_assignments (confirmations) for schedules belonging to their ministries.
CREATE OR REPLACE FUNCTION public.is_ministry_member_of_schedule(_user_id uuid, _schedule_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.schedules s
    JOIN public.ministry_members mm ON mm.ministry_id = s.ministry_id
    WHERE s.id = _schedule_id AND mm.user_id = _user_id
  )
$$;

CREATE POLICY "Membros do ministerio veem convocacoes da equipe"
ON public.schedule_assignments
FOR SELECT
TO authenticated
USING (public.is_ministry_member_of_schedule(auth.uid(), schedule_id));