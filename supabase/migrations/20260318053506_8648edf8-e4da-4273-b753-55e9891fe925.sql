
CREATE TABLE public.knowledge_articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  content text NOT NULL,
  category text NOT NULL DEFAULT 'General',
  tags text[] DEFAULT '{}',
  asset_types text[] DEFAULT '{}',
  issue_keywords text[] DEFAULT '{}',
  views integer DEFAULT 0,
  helpful_count integer DEFAULT 0,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.knowledge_articles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view knowledge_articles" ON public.knowledge_articles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert knowledge_articles" ON public.knowledge_articles FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update knowledge_articles" ON public.knowledge_articles FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete knowledge_articles" ON public.knowledge_articles FOR DELETE TO authenticated USING (true);
