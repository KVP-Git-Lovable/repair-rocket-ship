import { useState } from "react";
import { Plus, Edit, Trash2, Search, Package, Tags, BookOpen, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// ── Category Detail View ──
function CategoryDetail({ category, onBack }: { category: any; onBack: () => void }) {
  const { data: products = [] } = useQuery({
    queryKey: ["category-products", category.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*, brands(name)").eq("category_id", category.id).order("name");
      if (error) throw error;
      return data;
    },
  });

  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <Button variant="ghost" size="sm" onClick={onBack}>← Back</Button>
        <div>
          <h2 className="text-lg font-semibold text-foreground">{category.name}</h2>
          {category.description && <p className="text-xs text-muted-foreground">{category.description}</p>}
        </div>
      </div>
      <h3 className="text-sm font-semibold mb-3 flex items-center gap-2"><Package size={14} /> Products ({products.length})</h3>
      {products.length === 0 ? (
        <div className="bg-card rounded-lg border p-8 text-center text-sm text-muted-foreground">No products in this category.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {products.map((p: any) => (
            <a key={p.id} href={`/products?view=product&id=${p.id}`} target="_blank" rel="noreferrer" className="bg-card rounded-lg border p-4 hover:shadow-md transition-shadow block">
              <div className="font-semibold text-sm text-foreground">{p.name}</div>
              <div className="text-xs text-muted-foreground">{(p as any).brands?.name || p.brand || "—"}</div>
              {p.model_number && <div className="text-xs text-muted-foreground mt-1">Model: {p.model_number}</div>}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Product Detail View ──
function ProductDetail({ product, onBack }: { product: any; onBack: () => void }) {
  const { data: kbArticles = [] } = useQuery({
    queryKey: ["product-kb", product.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("knowledge_articles")
        .select("id, title, category, updated_at")
        .eq("product_id", product.id)
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  return (
    <div>
      <div className="flex items-center gap-3 mb-4">
        <Button variant="ghost" size="sm" onClick={onBack}>← Back</Button>
        <div>
          <h2 className="text-lg font-semibold text-foreground">{product.name}</h2>
          <p className="text-xs text-muted-foreground">
            {product.product_categories?.name || "Uncategorized"}
            {product.brands?.name && <> · {product.brands.name}</>}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-card rounded-lg border p-4 space-y-2 text-sm">
          {product.brand && <div><span className="text-muted-foreground">Brand:</span> {product.brands?.name || product.brand}</div>}
          {product.model_number && <div><span className="text-muted-foreground">Model:</span> {product.model_number}</div>}
          {product.description && <div><span className="text-muted-foreground">Description:</span> {product.description}</div>}
          {product.specifications && <div><span className="text-muted-foreground">Specs:</span> <pre className="text-xs mt-1 whitespace-pre-wrap font-mono">{product.specifications}</pre></div>}
        </div>
      </div>

      <h3 className="text-sm font-semibold mb-3 flex items-center gap-2"><BookOpen size={14} /> Knowledge Base Articles ({kbArticles.length})</h3>
      {kbArticles.length === 0 ? (
        <div className="bg-card rounded-lg border p-8 text-center text-sm text-muted-foreground">No knowledge articles linked to this product.</div>
      ) : (
        <div className="bg-card rounded-lg border divide-y">
          {kbArticles.map((art: any) => (
            <a key={art.id} href={`/knowledge-base?article=${art.id}`} target="_blank" rel="noreferrer" className="flex items-center gap-3 p-3 hover:bg-muted/30 transition-colors">
              <BookOpen size={14} className="text-primary shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-foreground truncate">{art.title}</div>
                <div className="text-xs text-muted-foreground">{art.category}</div>
              </div>
              <ExternalLink size={12} className="text-muted-foreground" />
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Category Management Tab ──
function CategoryManager() {
  const queryClient = useQueryClient();
  const [catOpen, setCatOpen] = useState(false);
  const [catForm, setCatForm] = useState<any>({});
  const [selectedCat, setSelectedCat] = useState<any>(null);

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ["product-categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("product_categories").select("*").order("name");
      if (error) throw error;
      return data;
    },
  });

  const saveCat = useMutation({
    mutationFn: async () => {
      if (catForm.id) {
        const { error } = await supabase.from("product_categories").update({ name: catForm.name, description: catForm.description || null, updated_at: new Date().toISOString() }).eq("id", catForm.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("product_categories").insert({ name: catForm.name, description: catForm.description || null });
        if (error) throw error;
      }
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["product-categories"] }); setCatOpen(false); setCatForm({}); toast.success("Category saved"); },
    onError: (e) => toast.error(e.message),
  });

  const deleteCat = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("product_categories").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["product-categories"] }); toast.success("Category deleted"); },
  });

  if (selectedCat) return <CategoryDetail category={selectedCat} onBack={() => setSelectedCat(null)} />;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-muted-foreground">{categories.length} categories</p>
        <Button size="sm" onClick={() => { setCatForm({}); setCatOpen(true); }} className="gap-1.5"><Plus size={14} /> Add Category</Button>
      </div>

      {isLoading ? (
        <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Loading...</div>
      ) : categories.length === 0 ? (
        <div className="bg-card rounded-lg border p-12 text-center">
          <Tags size={40} className="text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">No categories yet.</p>
        </div>
      ) : (
        <div className="bg-card rounded-lg border divide-y">
          {categories.map((cat: any) => (
            <div key={cat.id} className="flex items-center gap-3 p-4 hover:bg-muted/30 transition-colors cursor-pointer" onClick={() => setSelectedCat(cat)}>
              <Tags size={16} className="text-primary shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm text-foreground">{cat.name}</div>
                {cat.description && <div className="text-xs text-muted-foreground">{cat.description}</div>}
              </div>
              <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setCatForm(cat); setCatOpen(true); }}><Edit size={13} /></Button>
                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => deleteCat.mutate(cat.id)}><Trash2 size={13} /></Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={catOpen} onOpenChange={setCatOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{catForm.id ? "Edit Category" : "New Category"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label className="text-xs">Category Name</Label><Input value={catForm.name || ""} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} placeholder="e.g. HVAC Systems" /></div>
            <div><Label className="text-xs">Description</Label><Textarea value={catForm.description || ""} onChange={(e) => setCatForm({ ...catForm, description: e.target.value })} rows={2} placeholder="Optional description..." /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCatOpen(false)}>Cancel</Button>
            <Button onClick={() => saveCat.mutate()} disabled={!catForm.name || saveCat.isPending}>{saveCat.isPending ? "Saving..." : catForm.id ? "Update" : "Create"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ── Product List Tab ──
function ProductList() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [prodOpen, setProdOpen] = useState(false);
  const [form, setForm] = useState<any>({});
  const [selectedProduct, setSelectedProduct] = useState<any>(null);

  const { data: products = [], isLoading } = useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*, product_categories(name), brands(name)").order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["product-categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("product_categories").select("*").order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: brands = [] } = useQuery({
    queryKey: ["brands"],
    queryFn: async () => {
      const { data, error } = await supabase.from("brands").select("*").order("name");
      if (error) throw error;
      return data;
    },
  });

  const saveProd = useMutation({
    mutationFn: async () => {
      const cat = categories.find((c: any) => c.id === form.category_id);
      const brandObj = brands.find((b: any) => b.id === form.brand_id);
      const payload = {
        name: form.name,
        description: form.description || null,
        category_id: form.category_id || null,
        category_name: cat?.name || null,
        brand_id: form.brand_id || null,
        brand: brandObj?.name || form.brand || null,
        model_number: form.model_number || null,
        specifications: form.specifications || null,
        updated_at: new Date().toISOString(),
      };
      if (form.id) {
        const { error } = await supabase.from("products").update(payload).eq("id", form.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("products").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["products"] }); setProdOpen(false); setForm({}); toast.success("Product saved"); },
    onError: (e) => toast.error(e.message),
  });

  const deleteProd = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("products").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["products"] }); toast.success("Product deleted"); },
  });

  const filtered = products.filter((p: any) =>
    !search || p.name.toLowerCase().includes(search.toLowerCase()) || (p.brand || "").toLowerCase().includes(search.toLowerCase()) || (p.model_number || "").toLowerCase().includes(search.toLowerCase())
  );

  if (selectedProduct) return <ProductDetail product={selectedProduct} onBack={() => setSelectedProduct(null)} />;

  return (
    <div>
      <div className="flex items-center justify-between mb-4 gap-3">
        <div className="flex items-center gap-2 bg-card border rounded-md px-3 py-1.5 flex-1 max-w-xs">
          <Search size={14} className="text-muted-foreground" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products..." className="bg-transparent text-sm outline-none w-full placeholder:text-muted-foreground" />
        </div>
        <Button size="sm" onClick={() => { setForm({}); setProdOpen(true); }} className="gap-1.5"><Plus size={14} /> Add Product</Button>
      </div>

      {isLoading ? (
        <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-card rounded-lg border p-12 text-center">
          <Package size={40} className="text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">No products found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((prod: any) => (
            <div key={prod.id} className="bg-card rounded-lg border p-4 hover:shadow-md transition-shadow cursor-pointer group" onClick={() => setSelectedProduct(prod)}>
              <div className="flex items-start gap-3 mb-2">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0"><Package size={20} className="text-primary" /></div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm text-foreground truncate">{prod.name}</div>
                  <div className="text-xs text-muted-foreground">{prod.product_categories?.name || "Uncategorized"}</div>
                </div>
              </div>
              {(prod as any).brands?.name && <div className="text-xs text-muted-foreground mb-1">Brand: {(prod as any).brands.name}</div>}
              {prod.model_number && <div className="text-xs text-muted-foreground mb-1">Model: {prod.model_number}</div>}
              {prod.description && <div className="text-xs text-muted-foreground line-clamp-2 mb-2">{prod.description}</div>}
              <div className="flex items-center gap-1 pt-2 border-t" onClick={(e) => e.stopPropagation()}>
                <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={() => { setForm({ ...prod, brand_id: prod.brand_id || "" }); setProdOpen(true); }}><Edit size={12} /> Edit</Button>
                <Button variant="ghost" size="sm" className="h-7 text-xs gap-1 text-destructive" onClick={() => deleteProd.mutate(prod.id)}><Trash2 size={12} /> Delete</Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={prodOpen} onOpenChange={setProdOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{form.id ? "Edit Product" : "New Product"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div><Label className="text-xs">Product Name</Label><Input value={form.name || ""} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Split AC 1.5 Ton" /></div>
              <div><Label className="text-xs">Category</Label>
                <Select value={form.category_id || ""} onValueChange={(v) => setForm({ ...form, category_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                  <SelectContent>{categories.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label className="text-xs">Brand</Label>
                <Select value={form.brand_id || ""} onValueChange={(v) => setForm({ ...form, brand_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Select brand" /></SelectTrigger>
                  <SelectContent>{brands.map((b: any) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label className="text-xs">Model Number</Label><Input value={form.model_number || ""} onChange={(e) => setForm({ ...form, model_number: e.target.value })} placeholder="e.g. FTKF50TV16U" /></div>
            </div>
            <div><Label className="text-xs">Description</Label><Textarea value={form.description || ""} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} placeholder="Product description..." /></div>
            <div><Label className="text-xs">Specifications</Label><Textarea value={form.specifications || ""} onChange={(e) => setForm({ ...form, specifications: e.target.value })} rows={3} placeholder="Technical specifications..." className="font-mono text-xs" /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setProdOpen(false)}>Cancel</Button>
            <Button onClick={() => saveProd.mutate()} disabled={!form.name || saveProd.isPending}>{saveProd.isPending ? "Saving..." : form.id ? "Update" : "Create"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ── Main Page ──
export default function ProductMaster() {
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Product & Category Master</h1>
        <p className="page-subtitle">Manage your product catalog and categories — linked to assets, checklists, and knowledge base</p>
      </div>
      <Tabs defaultValue="products" className="space-y-4">
        <TabsList>
          <TabsTrigger value="products" className="gap-1.5"><Package size={14} /> Products</TabsTrigger>
          <TabsTrigger value="categories" className="gap-1.5"><Tags size={14} /> Categories</TabsTrigger>
        </TabsList>
        <TabsContent value="products"><ProductList /></TabsContent>
        <TabsContent value="categories"><CategoryManager /></TabsContent>
      </Tabs>
    </div>
  );
}
