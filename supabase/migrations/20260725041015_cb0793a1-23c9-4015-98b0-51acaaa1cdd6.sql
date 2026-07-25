
-- Allow multiple positions per (user, ministry)
ALTER TABLE public.ministry_members DROP CONSTRAINT IF EXISTS ministry_members_ministry_id_user_id_key;

-- Admin can update / delete any membership row
DROP POLICY IF EXISTS "Admins editam vínculos" ON public.ministry_members;
CREATE POLICY "Admins editam vínculos" ON public.ministry_members
  FOR UPDATE TO authenticated
  USING (private.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (private.has_role(auth.uid(), 'admin'::app_role));

DROP POLICY IF EXISTS "Admins removem vínculos" ON public.ministry_members;
CREATE POLICY "Admins removem vínculos" ON public.ministry_members
  FOR DELETE TO authenticated
  USING (private.has_role(auth.uid(), 'admin'::app_role));

-- Storage policies for avatars bucket
-- Path layout: {user_id}/filename
DROP POLICY IF EXISTS "Avatars owner read" ON storage.objects;
CREATE POLICY "Avatars owner read" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'avatars' AND (
      (auth.uid())::text = (storage.foldername(name))[1]
      OR private.has_role(auth.uid(), 'admin'::app_role)
      OR private.has_role(auth.uid(), 'lider'::app_role)
      OR private.has_role(auth.uid(), 'voluntario'::app_role)
    )
  );

DROP POLICY IF EXISTS "Avatars self insert" ON storage.objects;
CREATE POLICY "Avatars self insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'avatars' AND (
      (auth.uid())::text = (storage.foldername(name))[1]
      OR private.has_role(auth.uid(), 'admin'::app_role)
    )
  );

DROP POLICY IF EXISTS "Avatars self update" ON storage.objects;
CREATE POLICY "Avatars self update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'avatars' AND (
      (auth.uid())::text = (storage.foldername(name))[1]
      OR private.has_role(auth.uid(), 'admin'::app_role)
    )
  );

DROP POLICY IF EXISTS "Avatars self delete" ON storage.objects;
CREATE POLICY "Avatars self delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'avatars' AND (
      (auth.uid())::text = (storage.foldername(name))[1]
      OR private.has_role(auth.uid(), 'admin'::app_role)
    )
  );
