DO $$ BEGIN
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.announcements; EXCEPTION WHEN duplicate_object THEN NULL; END;
  BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.schedule_assignments; EXCEPTION WHEN duplicate_object THEN NULL; END;
END $$;
ALTER TABLE public.announcements REPLICA IDENTITY FULL;
ALTER TABLE public.schedule_assignments REPLICA IDENTITY FULL;