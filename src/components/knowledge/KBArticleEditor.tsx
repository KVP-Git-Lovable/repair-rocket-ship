import { useState, useEffect } from "react";
import { Plus, Trash2, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const categories = ["Troubleshooting", "How-To", "Safety", "Maintenance", "Installation", "General"];
const assetCategories = ["HVAC", "Power", "Safety", "Elevator", "Plumbing", "Electrical", "Fire System", "General"];
const serviceTypes = ["Preventive Maintenance", "Breakdown Repair", "Installation", "Inspection", "Commissioning", "Annual Overhaul"];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  article: any | null;
}

interface FAQ {
  question: string;
  answer: string;
}

export default function KBArticleEditor({ open, onOpenChange, article }: Props) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [form, setForm] = useState({
    title: "", content: "", category: "General", video_url: "",
    tagsInput: "", keywordsInput: "", product_id: "", product_category_id: "",
  });
  const [selectedAssets, setSelectedAssets] = useState<string[]>([]);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [faqs, setFaqs] = useState<FAQ[]>([]);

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

  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id],
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("full_name").eq("id", user!.id).single();
      return data;
    },
    enabled: !!user,
  });

  useEffect(() => {
    if (article) {
      setForm({
        title: article.title, content: article.content, category: article.category,
        video_url: article.video_url || "", tagsInput: (article.tags || []).join(", "),
        keywordsInput: (article.issue_keywords || []).join(", "),
        product_id: article.product_id || "", product_category_id: article.product_category_id || "",
      });
      setSelectedAssets(article.asset_types || []);
      setSelectedServices(article.service_types || []);
      setFaqs((article.faqs as FAQ[]) || []);
    } else {
      setForm({ title: "", content: "", category: "General", video_url: "", tagsInput: "", keywordsInput: "", product_id: "", product_category_id: "" });
      setSelectedAssets([]);
      setSelectedServices([]);
      setFaqs([]);
    }
  }, [article, open]);

  const toggleAsset = (ac: string) => {
    setSelectedAssets((prev) => prev.includes(ac) ? prev.filter((a) => a !== ac) : [...prev, ac]);
  };
  const toggleService = (st: string) => {
    setSelectedServices((prev) => prev.includes(st) ? prev.filter((s) => s !== st) : [...prev, st]);
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      const tags = form.tagsInput.split(",").map((t) => t.trim()).filter(Boolean);
      const keywords = form.keywordsInput.split(",").map((k) => k.trim()).filter(Boolean);
      const payload = {
        title: form.title, content: form.content, category: form.category,
        video_url: form.video_url || null, tags, issue_keywords: keywords,
        asset_types: selectedAssets, service_types: selectedServices,
        faqs: faqs as any, author_name: profile?.full_name || "Unknown",
        product_id: form.product_id || null, product_category_id: form.product_category_id || null,
        updated_at: new Date().toISOString(),
      };
      if (article) {
        const { error } = await supabase.from("knowledge_articles").update(payload).eq("id", article.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("knowledge_articles").insert({ ...payload, created_by: user?.id });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["knowledge-articles"] });
      queryClient.invalidateQueries({ queryKey: ["knowledge-article"] });
      onOpenChange(false);
      toast.success(article ? "Article updated" : "Article created");
    },
    onError: (e) => toast.error(e.message),
  });

  const addFaq = () => setFaqs([...faqs, { question: "", answer: "" }]);
  const removeFaq = (i: number) => setFaqs(faqs.filter((_, idx) => idx !== i));
  const updateFaq = (i: number, field: keyof FAQ, value: string) => {
    const updated = [...faqs];
    updated[i][field] = value;
    setFaqs(updated);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{article ? "Edit Article" : "New Knowledge Article"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {/* Title & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <Label className="text-xs">Title</Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Article title" />
            </div>
            <div>
              <Label className="text-xs">Category</Label>
              <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>

          {/* Content */}
          <div>
            <Label className="text-xs">Content</Label>
            <Textarea
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              rows={8}
              placeholder="Write your article content here... Use line breaks for paragraphs."
              className="font-mono text-sm"
            />
          </div>

          {/* Product & Category */}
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

          {/* Video URL */}
          <div>
            <Label className="text-xs">Video URL (YouTube or direct link)</Label>
            <Input value={form.video_url} onChange={(e) => setForm({ ...form, video_url: e.target.value })} placeholder="https://youtube.com/watch?v=..." />
          </div>

          {/* Asset Types */}
          <div>
            <Label className="text-xs font-semibold">Linked Asset Types</Label>
            <p className="text-[11px] text-muted-foreground mb-2">Select which asset types this article applies to (for auto-suggestions)</p>
            <div className="flex flex-wrap gap-2">
              {assetCategories.map((ac) => (
                <label key={ac} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Checkbox checked={selectedAssets.includes(ac)} onCheckedChange={() => toggleAsset(ac)} />
                  {ac}
                </label>
              ))}
            </div>
          </div>

          {/* Service Types */}
          <div>
            <Label className="text-xs font-semibold">Linked Service Types</Label>
            <p className="text-[11px] text-muted-foreground mb-2">Select which service types this article is relevant for</p>
            <div className="flex flex-wrap gap-2">
              {serviceTypes.map((st) => (
                <label key={st} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Checkbox checked={selectedServices.includes(st)} onCheckedChange={() => toggleService(st)} />
                  {st}
                </label>
              ))}
            </div>
          </div>

          {/* Tags & Keywords */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Tags (comma-separated)</Label>
              <Input value={form.tagsInput} onChange={(e) => setForm({ ...form, tagsInput: e.target.value })} placeholder="HVAC, compressor, maintenance" />
            </div>
            <div>
              <Label className="text-xs">Issue Keywords (comma-separated)</Label>
              <Input value={form.keywordsInput} onChange={(e) => setForm({ ...form, keywordsInput: e.target.value })} placeholder="not cooling, noise, vibration" />
            </div>
          </div>

          {/* FAQ Section */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <Label className="text-xs font-semibold flex items-center gap-1.5">
                <HelpCircle size={13} /> FAQ Section
              </Label>
              <Button variant="outline" size="sm" onClick={addFaq} className="gap-1 h-7 text-xs">
                <Plus size={12} /> Add Q&A
              </Button>
            </div>
            {faqs.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-3 border rounded-lg border-dashed">No FAQs yet. Add common questions and answers.</p>
            ) : (
              <div className="space-y-3">
                {faqs.map((faq, i) => (
                  <div key={i} className="p-3 border rounded-lg bg-muted/30 space-y-2">
                    <div className="flex items-start gap-2">
                      <span className="text-xs text-muted-foreground font-mono mt-2 w-4 shrink-0">Q{i + 1}</span>
                      <div className="flex-1 space-y-2">
                        <Input
                          value={faq.question}
                          onChange={(e) => updateFaq(i, "question", e.target.value)}
                          placeholder="Question"
                          className="h-8 text-sm"
                        />
                        <Textarea
                          value={faq.answer}
                          onChange={(e) => updateFaq(i, "answer", e.target.value)}
                          placeholder="Answer"
                          rows={2}
                          className="text-sm"
                        />
                      </div>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive shrink-0" onClick={() => removeFaq(i)}>
                        <Trash2 size={12} />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => saveMutation.mutate()} disabled={!form.title || !form.content || saveMutation.isPending}>
            {saveMutation.isPending ? "Saving..." : article ? "Update Article" : "Publish Article"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
