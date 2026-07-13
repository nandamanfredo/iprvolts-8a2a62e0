DROP TRIGGER IF EXISTS trg_prevent_double_booking ON public.schedule_assignments;
DROP FUNCTION IF EXISTS public.prevent_double_booking();