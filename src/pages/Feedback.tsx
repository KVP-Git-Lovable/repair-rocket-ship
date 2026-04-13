import { useState } from "react";
import { Star, Plus, ThumbsUp, ThumbsDown, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useIsMobile } from "@/hooks/use-mobile";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { format } from "date-fns";

const feedbackCategories = ["General", "Service Quality", "Timeliness", "Communication", "Technical Skill", "Professionalism"];

export default function Feedback() {
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [addOpen, setAddOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ ticket_id: "", rating: 5, feedback_text: "", category: "General", customer_name: "", customer_phone: "", customer_email: "", skill_ratings: [] as any[] });

  const { data: feedbacks = [] } = useQuery({
    queryKey: ["ticket-feedback"],
    queryFn: async () => {
      const { data, error } = await supabase.from("ticket_feedback").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: tickets = [] } = useQuery({
    queryKey: ["tickets-for-feedback"],
    queryFn: async () => {
      const { data, error } = await supabase.from("tickets").select("id, ticket_number, customer_name").order("created_at", { ascending: false }).limit(50);
      if (error) throw error;
      return data;
    },
  });

  const addFeedback = useMutation({
    mutationFn: async () => {
      const ticket = tickets.find((t: any) => t.id === form.ticket_id);
      const { error } = await supabase.from("ticket_feedback").insert({
        ticket_id: form.ticket_id,
        ticket_number: ticket?.ticket_number,
        customer_name: form.customer_name || ticket?.customer_name || "Unknown",
        rating: form.rating,
        feedback_text: form.feedback_text || null,
        category: form.category,
        submitted_by: user?.id,
        customer_phone: form.customer_phone || null,
        customer_email: form.customer_email || null,
        skill_ratings: form.skill_ratings.length > 0 ? form.skill_ratings : null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ticket-feedback"] });
      setAddOpen(false);
      setForm({ ticket_id: "", rating: 5, feedback_text: "", category: "General", customer_name: "", customer_phone: "", customer_email: "", skill_ratings: [] });
      toast.success("Feedback submitted");
    },
    onError: (e) => toast.error(e.message),
  });

  const avgRating = feedbacks.length ? (feedbacks.reduce((s: number, f: any) => s + f.rating, 0) / feedbacks.length).toFixed(1) : "—";
  const positive = feedbacks.filter((f: any) => f.rating >= 4).length;
  const negative = feedbacks.filter((f: any) => f.rating <= 2).length;

  const filtered = feedbacks.filter((f: any) => !search || (f.customer_name || "").toLowerCase().includes(search.toLowerCase()) || (f.ticket_number || "").toLowerCase().includes(search.toLowerCase()));

  const renderStars = (rating: number, interactive = false, onChange?: (r: number) => void) => (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          size={interactive ? 24 : 14}
          className={`${s <= rating ? "fill-[hsl(var(--warning))] text-[hsl(var(--warning))]" : "text-muted-foreground"} ${interactive ? "cursor-pointer" : ""}`}
          onClick={interactive && onChange ? () => onChange(s) : undefined}
        />
      ))}
    </div>
  );

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between page-header gap-3">
        <div><h1 className="page-title">Feedback & Ratings</h1><p className="page-subtitle">Customer feedback linked to service tickets</p></div>
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogTrigger asChild><Button className="gap-2" size={isMobile ? "sm" : "default"}><Plus size={16} /> Add Feedback</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Submit Feedback</DialogTitle></DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <Label>Service Ticket *</Label>
                <Select value={form.ticket_id} onValueChange={(v) => setForm({ ...form, ticket_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Select ticket" /></SelectTrigger>
                  <SelectContent>{tickets.map((t: any) => <SelectItem key={t.id} value={t.id}>{t.ticket_number} — {t.customer_name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Customer Name *</Label>
                <Input value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} placeholder="Full name of person giving feedback" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5"><Label>Phone</Label><Input value={form.customer_phone} onChange={(e) => setForm({ ...form, customer_phone: e.target.value })} placeholder="Phone number" /></div>
                <div className="space-y-1.5"><Label>Email</Label><Input value={form.customer_email} onChange={(e) => setForm({ ...form, customer_email: e.target.value })} placeholder="Email" /></div>
              </div>
              <div className="space-y-1.5">
                <Label>Rating</Label>
                {renderStars(form.rating, true, (r) => setForm({ ...form, rating: r }))}
              </div>
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{feedbackCategories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Comments</Label><Textarea value={form.feedback_text} onChange={(e) => setForm({ ...form, feedback_text: e.target.value })} placeholder="Customer comments..." rows={3} /></div>
              <Button onClick={() => addFeedback.mutate()} className="w-full" disabled={addFeedback.isPending || !form.ticket_id || !form.customer_name}>{addFeedback.isPending ? "Submitting..." : "Submit Feedback"}</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Total Reviews</div><div className="text-2xl font-bold text-foreground">{feedbacks.length}</div></div>
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Avg Rating</div><div className="text-2xl font-bold text-[hsl(var(--warning))]">{avgRating} ★</div></div>
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Positive (4-5★)</div><div className="text-2xl font-bold text-[hsl(var(--success))]">{positive}</div></div>
        <div className="stat-card"><div className="text-xs text-muted-foreground mb-1">Negative (1-2★)</div><div className="text-2xl font-bold text-destructive">{negative}</div></div>
      </div>

      <div className="flex items-center gap-2 bg-card border rounded-md px-3 py-1.5 mb-4 w-full sm:w-72">
        <Search size={14} className="text-muted-foreground" />
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by customer or ticket..." className="bg-transparent text-sm outline-none w-full placeholder:text-muted-foreground" />
      </div>

      <div className="space-y-3">
        {filtered.map((f: any) => (
          <div key={f.id} className="bg-card rounded-lg border p-4">
            <div className="flex items-start justify-between mb-2">
              <div>
                <div className="font-medium text-sm text-foreground">{f.customer_name}</div>
                <div className="text-xs text-muted-foreground">
                  {f.ticket_number} · {f.category} · {format(new Date(f.created_at), "MMM d, yyyy")}
                  {f.customer_phone && <span> · {f.customer_phone}</span>}
                  {f.customer_email && <span> · {f.customer_email}</span>}
                </div>
              </div>
              {renderStars(f.rating)}
            </div>
            {f.feedback_text && <p className="text-sm text-muted-foreground">{f.feedback_text}</p>}
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="bg-card rounded-lg border p-12 text-center">
            <Star size={40} className="text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No feedback yet. Submit the first customer review.</p>
          </div>
        )}
      </div>
    </div>
  );
}
