
-- Add video, FAQ, and dislike support to knowledge_articles
ALTER TABLE public.knowledge_articles ADD COLUMN IF NOT EXISTS video_url TEXT;
ALTER TABLE public.knowledge_articles ADD COLUMN IF NOT EXISTS faqs JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.knowledge_articles ADD COLUMN IF NOT EXISTS dislike_count INTEGER DEFAULT 0;
ALTER TABLE public.knowledge_articles ADD COLUMN IF NOT EXISTS service_types TEXT[] DEFAULT '{}'::text[];
ALTER TABLE public.knowledge_articles ADD COLUMN IF NOT EXISTS author_name TEXT;

-- Knowledge article comments
CREATE TABLE public.knowledge_comments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  article_id UUID NOT NULL REFERENCES public.knowledge_articles(id) ON DELETE CASCADE,
  user_id UUID,
  author_name TEXT NOT NULL DEFAULT 'Anonymous',
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.knowledge_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated can view knowledge_comments" ON public.knowledge_comments FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert knowledge_comments" ON public.knowledge_comments FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update knowledge_comments" ON public.knowledge_comments FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete knowledge_comments" ON public.knowledge_comments FOR DELETE TO authenticated USING (true);
