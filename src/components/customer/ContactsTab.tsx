import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { Eye, Edit, Plus, Mail, Phone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import RelatedSection from "./RelatedSection";

type Contact = Tables<"customer_contacts">;

const blank = { name: "", designation: "", email: "", phone: "", notes: "", is_primary: false };

export default function ContactsTab({ customerId, query }: { customerId: string; query: UseQueryResult<Contact[]> }) {
  const queryClient = useQueryClient();
  const contacts = query.data ?? [];
  const [dialog, setDialog] = useState<{ mode: "view" | "form"; contact?: Contact } | null>(null);
  const [form, setForm] = useState(blank);

  const openForm = (contact?: Contact) => {
    setForm(contact ? {
      name: contact.name, designation: contact.designation ?? "", email: contact.email ?? "",
      phone: contact.phone ?? "", notes: contact.notes ?? "", is_primary: contact.is_primary,
    } : { ...blank, is_primary: contacts.length === 0 });
    setDialog({ mode: "form", contact });
  };

  const save = useMutation({
    mutationFn: async () => {
      const payload = {
        customer_id: customerId, name: form.name.trim(), designation: form.designation || null, email: form.email || null,
        phone: form.phone || null, notes: form.notes || null, is_primary: form.is_primary,
      };
      const id = dialog?.contact?.id;
      const { error } = id
        ? await supabase.from("customer_contacts").update(payload).eq("id", id)
        : await supabase.from("customer_contacts").insert(payload);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["customer-contacts", customerId] });
      // The primary contact is also shown on the customer itself
      queryClient.invalidateQueries({ queryKey: ["customer", customerId] });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      toast.success(dialog?.contact ? "Contact updated" : "Contact added");
      setDialog(null);
    },
    onError: (e) => toast.error(e.message),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (form.name.trim()) save.mutate();
  };

  // The current primary stays primary until another contact is marked as primary
  const primaryLocked = !!dialog?.contact?.is_primary || contacts.length === 0;
  const viewing = dialog?.mode === "view" ? dialog.contact : undefined;

  return (
    <>
    <RelatedSection
      title="Contacts"
      action={<Button size="sm" onClick={() => openForm()} className="gap-1.5"><Plus size={14} /> Add Contact</Button>}
      query={query}
      isEmpty={contacts.length === 0}
      emptyText="No contacts yet"
    >
      <div className="divide-y">
        {contacts.map((c) => (
          <div key={c.id} data-testid="contact-row" className="px-4 py-3 flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[200px]">
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setDialog({ mode: "view", contact: c })} className="text-sm font-medium text-primary hover:underline">{c.name}</button>
                {c.is_primary && <span className="status-badge status-resolved text-[10px]">Primary</span>}
              </div>
              <div className="text-xs text-muted-foreground mt-0.5 flex flex-wrap gap-x-3 gap-y-1">
                {c.designation && <span>{c.designation}</span>}
                {c.email && <a href={`mailto:${c.email}`} className="inline-flex items-center gap-1 hover:text-foreground"><Mail size={11} /> {c.email}</a>}
                {c.phone && <a href={`tel:${c.phone}`} className="inline-flex items-center gap-1 hover:text-foreground"><Phone size={11} /> {c.phone}</a>}
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={() => setDialog({ mode: "view", contact: c })} className="h-7 text-xs gap-1"><Eye size={12} /> View</Button>
            <Button variant="outline" size="sm" onClick={() => openForm(c)} className="h-7 text-xs gap-1"><Edit size={12} /> Edit</Button>
          </div>
        ))}
      </div>
    </RelatedSection>

      <Dialog open={!!dialog} onOpenChange={(open) => !open && setDialog(null)}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{viewing ? "Contact Details" : dialog?.contact ? "Edit Contact" : "Add Contact"}</DialogTitle></DialogHeader>
          {viewing ? (
            <>
              <dl className="grid grid-cols-2 gap-3 text-sm">
                {([["Name", viewing.name], ["Designation", viewing.designation], ["Email", viewing.email], ["Phone", viewing.phone], ["Primary contact", viewing.is_primary ? "Yes" : "No"], ["Notes", viewing.notes]] as const).map(([label, value]) => (
                  <div key={label} className="min-w-0"><dt className="text-xs text-muted-foreground">{label}</dt><dd className="text-foreground break-words">{value || "—"}</dd></div>
                ))}
              </dl>
              <DialogFooter><Button onClick={() => openForm(viewing)} className="gap-1.5"><Edit size={14} /> Edit</Button></DialogFooter>
            </>
          ) : (
            <form onSubmit={submit} className="space-y-3">
              <div><Label htmlFor="contact-name" className="text-xs">Name *</Label><Input id="contact-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div><Label htmlFor="contact-designation" className="text-xs">Designation</Label><Input id="contact-designation" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label htmlFor="contact-email" className="text-xs">Email</Label><Input id="contact-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                <div><Label htmlFor="contact-phone" className="text-xs">Phone</Label><Input id="contact-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
              </div>
              <label className="flex items-center gap-2 text-sm text-foreground">
                <Checkbox checked={form.is_primary} disabled={primaryLocked} onCheckedChange={(v) => setForm({ ...form, is_primary: v === true })} />
                Primary contact
              </label>
              <div><Label htmlFor="contact-notes" className="text-xs">Notes</Label><Textarea id="contact-notes" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setDialog(null)}>Cancel</Button>
                <Button type="submit" disabled={!form.name.trim() || save.isPending}>{save.isPending ? "Saving..." : "Save"}</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
