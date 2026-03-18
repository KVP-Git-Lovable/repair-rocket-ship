import { useState } from "react";
import { Plus, Edit, Trash2, GripVertical, ClipboardCheck, ChevronDown, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const assetCategories = ["General", "HVAC", "Power", "Safety", "Elevator", "Plumbing", "Electrical", "Fire System"];
const serviceTypes = ["Preventive Maintenance", "Breakdown Repair", "Installation", "Inspection", "Commissioning", "Annual Overhaul"];

// Product/category lookups will be fetched from DB

export default function ChecklistTemplates() {
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<any>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", asset_category: "General", service_type: "Preventive Maintenance", description: "", product_id: "", product_category_id: "" });
  const [items, setItems] = useState<{ title: string; description: string; is_required: boolean }[]>([]);

  const { data: products = [] } = useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("id, name, category_name").order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: productCategories = [] } = useQuery({
    queryKey: ["product-categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("product_categories").select("id, name").order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: templates = [], isLoading } = useQuery({
    queryKey: ["checklist-templates"],
    queryFn: async () => {
      const { data, error } = await supabase.from("checklist_templates").select("*, checklist_template_items(*)").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (editingTemplate) {
        // Update template
        const { error } = await supabase.from("checklist_templates").update({
          name: form.name, asset_category: form.asset_category, service_type: form.service_type, description: form.description || null,
          product_id: form.product_id || null, product_category_id: form.product_category_id || null,
          updated_at: new Date().toISOString(),
        }).eq("id", editingTemplate.id);
        if (error) throw error;
        // Delete old items and re-insert
        await supabase.from("checklist_template_items").delete().eq("template_id", editingTemplate.id);
        if (items.length > 0) {
          const { error: itemErr } = await supabase.from("checklist_template_items").insert(
            items.map((item, i) => ({ template_id: editingTemplate.id, item_order: i, title: item.title, description: item.description || null, is_required: item.is_required }))
          );
          if (itemErr) throw itemErr;
        }
      } else {
        // Create template
        const { data: tmpl, error } = await supabase.from("checklist_templates").insert({
          name: form.name, asset_category: form.asset_category, service_type: form.service_type, description: form.description || null,
          product_id: form.product_id || null, product_category_id: form.product_category_id || null,
        }).select().single();
        if (error) throw error;
        if (items.length > 0) {
          const { error: itemErr } = await supabase.from("checklist_template_items").insert(
            items.map((item, i) => ({ template_id: tmpl.id, item_order: i, title: item.title, description: item.description || null, is_required: item.is_required }))
          );
          if (itemErr) throw itemErr;
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["checklist-templates"] });
      closeDialog();
      toast.success(editingTemplate ? "Template updated" : "Template created");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("checklist_templates").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["checklist-templates"] });
      toast.success("Template deleted");
    },
  });

  const closeDialog = () => {
    setCreateOpen(false);
    setEditingTemplate(null);
    setForm({ name: "", asset_category: "General", service_type: "Preventive Maintenance", description: "", product_id: "", product_category_id: "" });
    setItems([]);
  };

  const openEdit = (tmpl: any) => {
    setEditingTemplate(tmpl);
    setForm({ name: tmpl.name, asset_category: tmpl.asset_category, service_type: tmpl.service_type, description: tmpl.description || "", product_id: tmpl.product_id || "", product_category_id: tmpl.product_category_id || "" });
    const sorted = [...(tmpl.checklist_template_items || [])].sort((a: any, b: any) => a.item_order - b.item_order);
    setItems(sorted.map((i: any) => ({ title: i.title, description: i.description || "", is_required: i.is_required })));
    setCreateOpen(true);
  };

  const addItem = () => setItems([...items, { title: "", description: "", is_required: true }]);
  const removeItem = (idx: number) => setItems(items.filter((_, i) => i !== idx));
  const updateItem = (idx: number, field: string, value: any) => {
    const updated = [...items];
    (updated[idx] as any)[field] = value;
    setItems(updated);
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between page-header gap-3">
        <div>
          <h1 className="page-title">Checklist Templates</h1>
          <p className="page-subtitle">Define inspection checklists by asset type and service category</p>
        </div>
        <Button size="sm" onClick={() => setCreateOpen(true)} className="gap-1.5">
          <Plus size={14} /> New Template
        </Button>
      </div>

      {isLoading ? (
        <div className="bg-card rounded-lg border p-12 text-center text-sm text-muted-foreground">Loading...</div>
      ) : templates.length === 0 ? (
        <div className="bg-card rounded-lg border p-12 text-center">
          <ClipboardCheck size={40} className="text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">No checklist templates yet. Create one to standardize your service inspections.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {templates.map((tmpl: any) => {
            const isExpanded = expandedId === tmpl.id;
            const sortedItems = [...(tmpl.checklist_template_items || [])].sort((a: any, b: any) => a.item_order - b.item_order);
            return (
              <div key={tmpl.id} className="bg-card rounded-lg border">
                <div
                  className="flex items-center gap-3 p-4 cursor-pointer hover:bg-muted/30 transition-colors"
                  onClick={() => setExpandedId(isExpanded ? null : tmpl.id)}
                >
                  {isExpanded ? <ChevronDown size={16} className="text-muted-foreground" /> : <ChevronRight size={16} className="text-muted-foreground" />}
                  <ClipboardCheck size={18} className="text-primary shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm text-foreground">{tmpl.name}</div>
                    <div className="text-xs text-muted-foreground">{tmpl.asset_category} · {tmpl.service_type} · {sortedItems.length} items</div>
                  </div>
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(tmpl)}><Edit size={13} /></Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => deleteMutation.mutate(tmpl.id)}><Trash2 size={13} /></Button>
                  </div>
                </div>
                {isExpanded && sortedItems.length > 0 && (
                  <div className="border-t px-4 py-3 space-y-2">
                    {sortedItems.map((item: any, i: number) => (
                      <div key={item.id} className="flex items-start gap-3 text-sm">
                        <span className="text-xs text-muted-foreground font-mono mt-0.5 w-5 shrink-0">{i + 1}.</span>
                        <div>
                          <div className="text-foreground">{item.title}{item.is_required && <span className="text-destructive ml-1">*</span>}</div>
                          {item.description && <div className="text-xs text-muted-foreground">{item.description}</div>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={createOpen} onOpenChange={(o) => { if (!o) closeDialog(); else setCreateOpen(true); }}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editingTemplate ? "Edit Template" : "New Checklist Template"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-xs">Template Name</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. HVAC Quarterly PM Checklist" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Asset Category</Label>
                <Select value={form.asset_category} onValueChange={(v) => setForm({ ...form, asset_category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{assetCategories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Service Type</Label>
                <Select value={form.service_type} onValueChange={(v) => setForm({ ...form, service_type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{serviceTypes.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Product Category</Label>
                <Select value={form.product_category_id} onValueChange={(v) => setForm({ ...form, product_category_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Select product category" /></SelectTrigger>
                  <SelectContent>{productCategories.map((c: any) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Product</Label>
                <Select value={form.product_id} onValueChange={(v) => setForm({ ...form, product_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Select product" /></SelectTrigger>
                  <SelectContent>{products.map((p: any) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} placeholder="Optional description..." />
            </div>

            {/* Items */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label className="text-xs font-semibold">Checklist Items</Label>
                <Button variant="outline" size="sm" onClick={addItem} className="gap-1 h-7 text-xs"><Plus size={12} /> Add Item</Button>
              </div>
              {items.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-4 border rounded-lg border-dashed">No items yet. Add checklist items above.</p>
              ) : (
                <div className="space-y-2">
                  {items.map((item, i) => (
                    <div key={i} className="flex items-start gap-2 p-3 border rounded-lg bg-muted/30">
                      <span className="text-xs text-muted-foreground font-mono mt-2.5 w-4 shrink-0">{i + 1}</span>
                      <div className="flex-1 space-y-2">
                        <Input value={item.title} onChange={(e) => updateItem(i, "title", e.target.value)} placeholder="Check item title" className="h-8 text-sm" />
                        <Input value={item.description} onChange={(e) => updateItem(i, "description", e.target.value)} placeholder="Optional description/instructions" className="h-8 text-xs" />
                        <label className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Checkbox checked={item.is_required} onCheckedChange={(v) => updateItem(i, "is_required", v)} />
                          Required
                        </label>
                      </div>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive shrink-0" onClick={() => removeItem(i)}><Trash2 size={12} /></Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeDialog}>Cancel</Button>
            <Button onClick={() => saveMutation.mutate()} disabled={!form.name || saveMutation.isPending}>
              {saveMutation.isPending ? "Saving..." : editingTemplate ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
