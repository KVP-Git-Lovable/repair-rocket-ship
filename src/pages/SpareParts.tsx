import { useState } from "react";
import { Search, Plus, Package, AlertTriangle, ArrowLeft, History, MapPin, Truck, TrendingDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useIsMobile } from "@/hooks/use-mobile";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const categories = ["All", "HVAC", "Power", "Safety", "Elevator", "Automation", "General"];

const stockStatus = (qty: number, min: number) => {
  if (qty <= 0) return { label: "Out of Stock", badge: "status-critical" };
  if (qty < min) return { label: "Low Stock", badge: "status-progress" };
  return { label: "In Stock", badge: "status-resolved" };
};

export default function SpareParts() {
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);
  const [selectedPart, setSelectedPart] = useState<any>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ name: "", sku: "", category: "General", stock_qty: "0", min_stock: "1", max_stock: "100", unit_price: "0", location: "", supplier: "" });

  const { data: parts = [], isLoading } = useQuery({
    queryKey: ["spare-parts"],
    queryFn: async () => {
      const { data, error } = await supabase.from("spare_parts").select("*").order("name");
      if (error) throw error;
      return data;
    },
  });

  const addPart = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("spare_parts").insert({
        name: form.name,
        sku: form.sku || null,
        category: form.category,
        stock_qty: parseInt(form.stock_qty) || 0,
        min_stock: parseInt(form.min_stock) || 1,
        max_stock: parseInt(form.max_stock) || 100,
        unit_price: parseFloat(form.unit_price) || 0,
        location: form.location || null,
        supplier: form.supplier || null,
        created_by: user?.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["spare-parts"] });
      setAddOpen(false);
      setForm({ name: "", sku: "", category: "General", stock_qty: "0", min_stock: "1", max_stock: "100", unit_price: "0", location: "", supplier: "" });
      toast.success("Part added");
    },
    onError: (e) => toast.error(e.message),
  });

  const filtered = parts.filter((p: any) => {
    const matchCat = activeCategory === "All" || p.category === activeCategory;
    const matchSearch = !search || p.name.toLowerCase().includes(search.toLowerCase()) || (p.sku || "").toLowerCase().includes(search.toLowerCase());
    const matchLow = !showLowStockOnly || p.stock_qty < p.min_stock;
    return matchCat && matchSearch && matchLow;
  });

  const lowStockCount = parts.filter((p: any) => p.stock_qty < p.min_stock).length;
  const totalValue = parts.reduce((sum: number, p: any) => sum + p.stock_qty * p.unit_price, 0);

  if (selectedPart) {
    const status = stockStatus(selectedPart.stock_qty, selectedPart.min_stock);
    const stockPercent = Math.min(100, (selectedPart.stock_qty / selectedPart.max_stock) * 100);
    return (
      <div>
        <button onClick={() => setSelectedPart(null)} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
          <ArrowLeft size={16} /> Back to Inventory
        </button>
        <div className="page-header">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center"><Package size={24} className="text-primary" /></div>
            <div>
              <h1 className="page-title">{selectedPart.name}</h1>
              <p className="page-subtitle">SKU: {selectedPart.sku || "—"} · {selectedPart.category}</p>
            </div>
            <span className={`status-badge ${status.badge} sm:ml-auto`}>{status.label}</span>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          <div className="stat-card">
            <div className="text-xs text-muted-foreground mb-1">Current Stock</div>
            <div className="text-2xl font-bold text-foreground">{selectedPart.stock_qty}</div>
            <div className="mt-2 h-2 rounded-full bg-muted overflow-hidden">
              <div className={`h-full rounded-full ${selectedPart.stock_qty < selectedPart.min_stock ? "bg-[hsl(var(--warning))]" : "bg-[hsl(var(--success))]"}`} style={{ width: `${stockPercent}%` }} />
            </div>
            <div className="text-[10px] text-muted-foreground mt-1">Min: {selectedPart.min_stock} / Max: {selectedPart.max_stock}</div>
          </div>
          <div className="stat-card">
            <div className="text-xs text-muted-foreground mb-1">Unit Price</div>
            <div className="text-2xl font-bold text-foreground">₹{Number(selectedPart.unit_price).toLocaleString()}</div>
            <div className="text-xs text-muted-foreground mt-1">Total: ₹{(selectedPart.stock_qty * selectedPart.unit_price).toLocaleString()}</div>
          </div>
          <div className="stat-card">
            <div className="text-xs text-muted-foreground mb-1">Location</div>
            <div className="text-sm font-medium text-foreground flex items-center gap-1"><MapPin size={14} /> {selectedPart.location || "—"}</div>
          </div>
          <div className="stat-card">
            <div className="text-xs text-muted-foreground mb-1">Supplier</div>
            <div className="text-sm font-medium text-foreground flex items-center gap-1"><Truck size={14} /> {selectedPart.supplier || "—"}</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between page-header gap-3">
        <div>
          <h1 className="page-title">Spare Parts Inventory</h1>
          <p className="page-subtitle">Track stock levels, usage, and reorder parts</p>
        </div>
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2" size={isMobile ? "sm" : "default"}><Plus size={16} /> {!isMobile && "Add Part"}</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader><DialogTitle>Add Spare Part</DialogTitle></DialogHeader>
            <div className="space-y-3 pt-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5 col-span-2"><Label>Part Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. HVAC Compressor Belt" /></div>
                <div className="space-y-1.5"><Label>SKU</Label><Input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} placeholder="SKU code" /></div>
                <div className="space-y-1.5">
                  <Label>Category</Label>
                  <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{categories.filter(c => c !== "All").map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5"><Label>Stock Qty</Label><Input type="number" value={form.stock_qty} onChange={(e) => setForm({ ...form, stock_qty: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Min Stock</Label><Input type="number" value={form.min_stock} onChange={(e) => setForm({ ...form, min_stock: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Max Stock</Label><Input type="number" value={form.max_stock} onChange={(e) => setForm({ ...form, max_stock: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5"><Label>Unit Price (₹)</Label><Input type="number" value={form.unit_price} onChange={(e) => setForm({ ...form, unit_price: e.target.value })} /></div>
                <div className="space-y-1.5"><Label>Location</Label><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Warehouse / Rack" /></div>
              </div>
              <div className="space-y-1.5"><Label>Supplier</Label><Input value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} placeholder="Supplier name" /></div>
              <Button onClick={() => addPart.mutate()} className="w-full" disabled={addPart.isPending || !form.name}>{addPart.isPending ? "Adding..." : "Add Part"}</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Total Parts</div><div className="text-2xl font-bold text-foreground">{parts.length}</div></div>
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Low Stock</div><div className="text-2xl font-bold text-[hsl(var(--warning))]">{lowStockCount}</div></div>
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Total Value</div><div className="text-2xl font-bold text-foreground">₹{(totalValue / 1000).toFixed(0)}k</div></div>
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Categories</div><div className="text-2xl font-bold text-foreground">{new Set(parts.map((p: any) => p.category)).size}</div></div>
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-4">
        <div className="flex bg-muted rounded-lg p-1 gap-0.5 overflow-x-auto w-full sm:w-auto">
          {categories.map((cat) => (
            <button key={cat} onClick={() => setActiveCategory(cat)} className={`px-3 py-1.5 text-sm rounded-md transition-colors whitespace-nowrap ${activeCategory === cat ? "bg-card text-foreground font-medium shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>{cat}</button>
          ))}
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto sm:ml-auto">
          <button onClick={() => setShowLowStockOnly(!showLowStockOnly)} className={`flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-md border transition-colors ${showLowStockOnly ? "bg-[hsl(var(--warning))]/10 border-[hsl(var(--warning))]/30 text-[hsl(var(--warning))]" : "bg-card border-border text-muted-foreground hover:text-foreground"}`}>
            <AlertTriangle size={14} /> Low Stock
          </button>
          <div className="flex items-center gap-2 bg-card border rounded-md px-3 py-1.5 flex-1 sm:flex-initial">
            <Search size={14} className="text-muted-foreground" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search parts..." className="bg-transparent text-sm outline-none w-full sm:w-40 placeholder:text-muted-foreground" />
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Loading...</div>
      ) : (
        <div className="bg-card rounded-lg border overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="text-left py-3 px-5 font-medium text-muted-foreground">Part Name</th>
                <th className="text-left py-3 px-5 font-medium text-muted-foreground">SKU</th>
                <th className="text-left py-3 px-5 font-medium text-muted-foreground">Category</th>
                <th className="text-left py-3 px-5 font-medium text-muted-foreground">Stock</th>
                <th className="text-left py-3 px-5 font-medium text-muted-foreground">Status</th>
                <th className="text-left py-3 px-5 font-medium text-muted-foreground">Unit Price</th>
                <th className="text-left py-3 px-5 font-medium text-muted-foreground">Location</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((part: any) => {
                const status = stockStatus(part.stock_qty, part.min_stock);
                return (
                  <tr key={part.id} onClick={() => setSelectedPart(part)} className="border-b last:border-0 hover:bg-muted/30 transition-colors cursor-pointer">
                    <td className="py-3 px-5 font-medium text-foreground">{part.name}</td>
                    <td className="py-3 px-5 font-mono text-xs text-muted-foreground">{part.sku || "—"}</td>
                    <td className="py-3 px-5 text-muted-foreground">{part.category}</td>
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-foreground">{part.stock_qty}</span>
                        <div className="w-16 h-1.5 rounded-full bg-muted overflow-hidden">
                          <div className={`h-full rounded-full ${part.stock_qty < part.min_stock ? "bg-[hsl(var(--warning))]" : "bg-[hsl(var(--success))]"}`} style={{ width: `${Math.min(100, (part.stock_qty / part.max_stock) * 100)}%` }} />
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-5"><span className={`status-badge ${status.badge}`}>{status.label}</span></td>
                    <td className="py-3 px-5 text-muted-foreground">₹{Number(part.unit_price).toLocaleString()}</td>
                    <td className="py-3 px-5 text-muted-foreground text-xs">{part.location || "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {!isLoading && filtered.length === 0 && (
        <div className="bg-card rounded-lg border p-12 text-center">
          <Package size={40} className="text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">No parts found. Add your first spare part to get started.</p>
        </div>
      )}
    </div>
  );
}
