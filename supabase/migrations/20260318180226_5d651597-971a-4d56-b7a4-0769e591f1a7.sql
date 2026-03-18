
-- Create product_categories table
CREATE TABLE public.product_categories (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL UNIQUE,
  description text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.product_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view product_categories" ON public.product_categories FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert product_categories" ON public.product_categories FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update product_categories" ON public.product_categories FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete product_categories" ON public.product_categories FOR DELETE TO authenticated USING (true);

-- Create products table
CREATE TABLE public.products (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,
  description text,
  category_id uuid REFERENCES public.product_categories(id) ON DELETE SET NULL,
  category_name text,
  brand text,
  model_number text,
  specifications text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view products" ON public.products FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated can insert products" ON public.products FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Authenticated can update products" ON public.products FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Authenticated can delete products" ON public.products FOR DELETE TO authenticated USING (true);

-- Add product_id to customer_assets
ALTER TABLE public.customer_assets ADD COLUMN IF NOT EXISTS product_id uuid REFERENCES public.products(id) ON DELETE SET NULL;

-- Add product_id and category_id to checklist_templates
ALTER TABLE public.checklist_templates ADD COLUMN IF NOT EXISTS product_id uuid REFERENCES public.products(id) ON DELETE SET NULL;
ALTER TABLE public.checklist_templates ADD COLUMN IF NOT EXISTS product_category_id uuid REFERENCES public.product_categories(id) ON DELETE SET NULL;

-- Add product_id and category_id to knowledge_articles
ALTER TABLE public.knowledge_articles ADD COLUMN IF NOT EXISTS product_id uuid REFERENCES public.products(id) ON DELETE SET NULL;
ALTER TABLE public.knowledge_articles ADD COLUMN IF NOT EXISTS product_category_id uuid REFERENCES public.product_categories(id) ON DELETE SET NULL;
