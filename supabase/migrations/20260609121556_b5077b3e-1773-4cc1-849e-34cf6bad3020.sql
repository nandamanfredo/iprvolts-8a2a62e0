
-- 1. Promove Paulo a admin
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::app_role FROM public.profiles WHERE email = 'pwoytecken@gmail.com'
ON CONFLICT DO NOTHING;

-- 2. Converter ministry_slug de enum para text (libera criação dinâmica)
ALTER TABLE public.ministries ALTER COLUMN slug TYPE text USING slug::text;

-- 3. Admin pode criar/remover ministérios
CREATE POLICY "Admin cria ministérios" ON public.ministries
  FOR INSERT TO authenticated
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admin remove ministérios" ON public.ministries
  FOR DELETE TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- 4. Tabela de cargos por ministério
CREATE TABLE public.ministry_positions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ministry_id uuid NOT NULL REFERENCES public.ministries(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (ministry_id, name)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ministry_positions TO authenticated;
GRANT ALL ON public.ministry_positions TO service_role;

ALTER TABLE public.ministry_positions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Cargos visíveis a autenticados" ON public.ministry_positions
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admin e líder gerenciam cargos (insert)" ON public.ministry_positions
  FOR INSERT TO authenticated
  WITH CHECK (has_role(auth.uid(),'admin'::app_role) OR has_role(auth.uid(),'lider'::app_role));

CREATE POLICY "Admin e líder gerenciam cargos (update)" ON public.ministry_positions
  FOR UPDATE TO authenticated
  USING (has_role(auth.uid(),'admin'::app_role) OR has_role(auth.uid(),'lider'::app_role))
  WITH CHECK (has_role(auth.uid(),'admin'::app_role) OR has_role(auth.uid(),'lider'::app_role));

CREATE POLICY "Admin e líder removem cargos" ON public.ministry_positions
  FOR DELETE TO authenticated
  USING (has_role(auth.uid(),'admin'::app_role) OR has_role(auth.uid(),'lider'::app_role));

CREATE TRIGGER update_ministry_positions_updated_at
  BEFORE UPDATE ON public.ministry_positions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 5. Cargo do membro e da escala
ALTER TABLE public.ministry_members
  ADD COLUMN position_id uuid REFERENCES public.ministry_positions(id) ON DELETE SET NULL;

ALTER TABLE public.schedule_assignments
  ADD COLUMN position_id uuid REFERENCES public.ministry_positions(id) ON DELETE SET NULL;

-- 6. Cargos padrão
DO $$
DECLARE
  louvor_id uuid;
  midia_id uuid;
BEGIN
  SELECT id INTO louvor_id FROM public.ministries WHERE slug='louvor' LIMIT 1;
  SELECT id INTO midia_id  FROM public.ministries WHERE slug='midia'  LIMIT 1;

  IF louvor_id IS NOT NULL THEN
    INSERT INTO public.ministry_positions (ministry_id, name, sort_order) VALUES
      (louvor_id,'Vocal',1),
      (louvor_id,'Back vocal',2),
      (louvor_id,'Violão',3),
      (louvor_id,'Guitarra',4),
      (louvor_id,'Baixo',5),
      (louvor_id,'Teclado',6),
      (louvor_id,'Bateria',7)
    ON CONFLICT DO NOTHING;
  END IF;

  IF midia_id IS NOT NULL THEN
    INSERT INTO public.ministry_positions (ministry_id, name, sort_order) VALUES
      (midia_id,'Som',1),
      (midia_id,'Projeção',2),
      (midia_id,'Câmera',3),
      (midia_id,'Transmissão',4),
      (midia_id,'Edição',5)
    ON CONFLICT DO NOTHING;
  END IF;
END $$;
