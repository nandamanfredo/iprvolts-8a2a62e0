
ALTER VIEW public.volunteer_service_stats SET (security_invoker = true);

REVOKE ALL ON FUNCTION public.prevent_double_booking() FROM PUBLIC, anon, authenticated;
