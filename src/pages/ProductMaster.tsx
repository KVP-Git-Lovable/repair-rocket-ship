import { useState } from "react";
import { Plus, Edit, Trash2, Search, Package, Tags, ArrowLeft, ChevronRight } from "lucide-react";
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

// ── Category Management Tab ──
function CategoryManager() {
  const queryClient = useQueryClient();
  const [catOpen, setCatOpen] = useState(false);
  const [catForm, setCatForm] = useState<any>({});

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
          <p className="text-sm text-muted-foreground">No categories yet. Create your first product category.</p>
        </div>
      ) : (
        <div className="bg-card rounded-lg border divide-y">
          {categories.map((cat: any) => (
            <div key={cat.id} className="flex items-center gap-3 p-4 hover:bg-muted/30 transition-colors">
              <Tags size={16} className="text-primary shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm text-foreground">{cat.name}</div>
                {cat.description && <div className="text-xs text-muted-foreground">{cat.description}</div>}
              </div>
              <div className="flex items-center gap-1">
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

// ── Product Master Tab ──
function ProductList() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [prodOpen, setProdOpen] = useState(false);
  const [form, setForm] = useState<any>({});

  const { data: products = [], isLoading } = useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*, product_categories(name)").order("name");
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

  const saveProd = useMutation({
    mutationFn: async () => {
      const cat = categories.find((c: any) => c.id === form.category_id);
      const payload = {
        name: form.name, description: form.description || null, category_id: form.category_id || null,
        category_name: cat?.name || null, brand: form.brand || null, model_number: form.model_number || null,
        specifications: form.specifications || null, updated_at: new Date().toISOString(),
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
          <p className="text-sm text-muted-foreground">No products found. Add your first product to the master list.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((prod: any) => (
            <div key={prod.id} className="bg-card rounded-lg border p-4 hover:shadow-md transition-shadow group">
              <div className="flex items-start gap-3 mb-2">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0"><Package size={20} className="text-primary" /></div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm text-foreground truncate">{prod.name}</div>
                  <div className="text-xs text-muted-foreground">{prod.product_categories?.name || "Uncategorized"}</div>
                </div>
              </div>
              {prod.brand && <div className="text-xs text-muted-foreground mb-1">Brand: {prod.brand}</div>}
              {prod.model_number && <div className="text-xs text-muted-foreground mb-1">Model: {prod.model_number}</div>}
              {prod.description && <div className="text-xs text-muted-foreground line-clamp-2 mb-2">{prod.description}</div>}
              <div className="flex items-center gap-1 pt-2 border-t">
                <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={() => { setForm(prod); setProdOpen(true); }}><Edit size={12} /> Edit</Button>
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
              <div><Label className="text-xs">Brand</Label><Input value={form.brand || ""} onChange={(e) => setForm({ ...form, brand: e.target.value })} placeholder="e.g. Daikin" /></div>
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
