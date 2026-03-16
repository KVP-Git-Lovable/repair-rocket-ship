
CREATE POLICY "Authenticated can delete contracts" ON public.contracts FOR DELETE TO authenticated USING (true);
