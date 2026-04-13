import { useState } from "react";
import { Plus, Edit, Trash2, Search, Tag, Package, BookOpen, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export default function Brands() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<any>({});
  const [selectedBrand, setSelectedBrand] = useState<any>(null);

  const { data: brands = [], isLoading } = useQuery({
    queryKey: ["brands"],
    queryFn: async () => {
      const { data, error } = await supabase.from("brands").select("*").order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: brandProducts = [] } = useQuery({
    queryKey: ["brand-products", selectedBrand?.id],
    enabled: !!selectedBrand,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*, product_categories(name)")
        .eq("brand_id", selectedBrand.id)
        .order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: brandKBArticles = [] } = useQuery({
    queryKey: ["brand-kb-articles", selectedBrand?.id, brandProducts],
    enabled: !!selectedBrand && brandProducts.length > 0,
    queryFn: async () => {
      const productIds = brandProducts.map((p: any) => p.id);
      const { data, error } = await supabase
        .from("knowledge_articles")
        .select("id, title, category, updated_at")
        .in("product_id", productIds)
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const save = useMutation({
    mutationFn: async () => {
      const payload = {
        name: form.name,
        description: form.description || null,
        logo_url: form.logo_url || null,
        website: form.website || null,
        updated_at: new Date().toISOString(),
      };
      if (form.id) {
        const { error } = await supabase.from("brands").update(payload).eq("id", form.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("brands").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["brands"] });
      setOpen(false);
      setForm({});
      toast.success("Brand saved");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteBrand = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("brands").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["brands"] });
      if (selectedBrand) setSelectedBrand(null);
      toast.success("Brand deleted");
    },
    onError: (e) => toast.error(e.message),
  });

  const filtered = brands.filter(
    (b: any) =>
      !search ||
      b.name.toLowerCase().includes(search.toLowerCase()) ||
      (b.description || "").toLowerCase().includes(search.toLowerCase())
  );

  if (selectedBrand) {
    return (
      <div>
        <div className="page-header">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => setSelectedBrand(null)}>← Back</Button>
            <div>
              <h1 className="page-title">{selectedBrand.name}</h1>
              {selectedBrand.description && <p className="page-subtitle">{selectedBrand.description}</p>}
            </div>
          </div>
          {selectedBrand.website && (
            <a href={selectedBrand.website} target="_blank" rel="noreferrer" className="text-xs text-primary flex items-center gap-1 hover:underline">
              <ExternalLink size={12} /> Website
            </a>
          )}
        </div>

        <div className="space-y-6">
          {/* Products under this brand */}
          <div>
            <h2 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <Package size={15} /> Products ({brandProducts.length})
            </h2>
            {brandProducts.length === 0 ? (
              <div className="bg-card rounded-lg border p-8 text-center text-sm text-muted-foreground">
                No products linked to this brand yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {brandProducts.map((prod: any) => (
                  <a
                    key={prod.id}
                    href={`/products?view=product&id=${prod.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="bg-card rounded-lg border p-4 hover:shadow-md transition-shadow block"
                  >
                    <div className="font-semibold text-sm text-foreground">{prod.name}</div>
                    <div className="text-xs text-muted-foreground">{prod.product_categories?.name || "Uncategorized"}</div>
                    {prod.model_number && <div className="text-xs text-muted-foreground mt-1">Model: {prod.model_number}</div>}
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Knowledge articles linked to products of this brand */}
          <div>
            <h2 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <BookOpen size={15} /> Knowledge Base Articles ({brandKBArticles.length})
            </h2>
            {brandKBArticles.length === 0 ? (
              <div className="bg-card rounded-lg border p-8 text-center text-sm text-muted-foreground">
                No knowledge articles linked to products of this brand.
              </div>
            ) : (
              <div className="bg-card rounded-lg border divide-y">
                {brandKBArticles.map((art: any) => (
                  <a
                    key={art.id}
                    href={`/knowledge-base?article=${art.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-3 p-3 hover:bg-muted/30 transition-colors"
                  >
                    <BookOpen size={14} className="text-primary shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-foreground truncate">{art.title}</div>
                      <div className="text-xs text-muted-foreground">{art.category}</div>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Brands</h1>
        <p className="page-subtitle">Manage product brands — view products and knowledge articles per brand</p>
      </div>

      <div className="flex items-center justify-between mb-4 gap-3">
        <div className="flex items-center gap-2 bg-card border rounded-md px-3 py-1.5 flex-1 max-w-xs">
          <Search size={14} className="text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search brands..."
            className="bg-transparent text-sm outline-none w-full placeholder:text-muted-foreground"
          />
        </div>
        <Button size="sm" onClick={() => { setForm({}); setOpen(true); }} className="gap-1.5">
          <Plus size={14} /> Add Brand
        </Button>
      </div>

      {isLoading ? (
        <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Loading...</div>
      ) : filtered.length === 0 ? (
        <div className="bg-card rounded-lg border p-12 text-center">
          <Tag size={40} className="text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">No brands found. Create your first brand.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((brand: any) => (
            <div
              key={brand.id}
              className="bg-card rounded-lg border p-4 hover:shadow-md transition-shadow cursor-pointer group"
              onClick={() => setSelectedBrand(brand)}
            >
              <div className="flex items-start gap-3 mb-2">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <Tag size={20} className="text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm text-foreground truncate">{brand.name}</div>
                  {brand.website && <div className="text-xs text-muted-foreground truncate">{brand.website}</div>}
                </div>
              </div>
              {brand.description && <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{brand.description}</p>}
              <div className="flex items-center gap-1 pt-2 border-t">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs gap-1"
                  onClick={(e) => { e.stopPropagation(); setForm(brand); setOpen(true); }}
                >
                  <Edit size={12} /> Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs gap-1 text-destructive"
                  onClick={(e) => { e.stopPropagation(); deleteBrand.mutate(brand.id); }}
                >
                  <Trash2 size={12} /> Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{form.id ? "Edit Brand" : "New Brand"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-xs">Brand Name</Label>
              <Input value={form.name || ""} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Daikin" />
            </div>
            <div>
              <Label className="text-xs">Description</Label>
              <Textarea value={form.description || ""} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} placeholder="Optional description..." />
            </div>
            <div>
              <Label className="text-xs">Website</Label>
              <Input value={form.website || ""} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => save.mutate()} disabled={!form.name || save.isPending}>
              {save.isPending ? "Saving..." : form.id ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
