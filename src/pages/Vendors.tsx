import { useState, useEffect, Fragment } from "react";
import { Plus, Search, Building2, IndianRupee, Loader2, Trash2, ChevronDown, ChevronRight, Pencil, Star } from "lucide-react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/dashboard/StatCard";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { vendorSchema, type VendorFormData } from "@/lib/schemas";
import { supabase } from "@/integrations/supabase/client";
import { VendorDetailsDialog } from "@/components/vendors/VendorDetailsDialog";

const categories = ["HVAC", "Security", "Power", "IT", "Safety", "Cleaning", "Electrical", "Plumbing"];

const vendorTypes = [
  { value: "oem", label: "OEM" },
  { value: "distributor", label: "Distributor" },
  { value: "service-partner", label: "Service Partner" },
  { value: "distributor-service", label: "Both Distributor and Service" },
  { value: "consultant", label: "Consultant" },
];

type VendorContact = {
  id: string;
  vendor_id: string;
  contact_person: string;
  phone: string;
  email: string;
  designation: string | null;
  is_primary: boolean;
};

type Vendor = {
  id: string;
  name: string;
  category: string;
  vendor_type: string;
  contact_person: string;
  phone: string;
  email: string;
  status: string;
  contacts?: VendorContact[];
};

const stats = [
  { title: "Total Vendors", value: "32", icon: Building2, iconColor: "bg-primary/10 text-primary" },
  { title: "Active Contracts", value: "24", icon: Building2, iconColor: "bg-success/10 text-success" },
  { title: "Monthly Payouts", value: "₹4.2L", icon: IndianRupee, iconColor: "bg-warning/10 text-warning" },
  { title: "Pending Payments", value: "₹85K", icon: IndianRupee, iconColor: "bg-info/10 text-info" },
];

const emptyContact = { contactPerson: "", phone: "", email: "", designation: "" };

export default function Vendors() {
  const [searchQuery, setSearchQuery] = useState("");
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [detailsVendor, setDetailsVendor] = useState<Vendor | null>(null);
  const { toast } = useToast();

  const canCreate = true;
  const canEdit = true;

  const form = useForm<VendorFormData>({
    resolver: zodResolver(vendorSchema),
    defaultValues: {
      name: "",
      category: "",
      vendorType: "",
      contacts: [emptyContact],
    },
  });

  const { fields, append, remove } = useFieldArray({ control: form.control, name: "contacts" });

  useEffect(() => {
    fetchVendors();
  }, []);

  const fetchVendors = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("vendors")
      .select("*, contacts:vendor_contacts(*)")
      .order("created_at", { ascending: false });

    if (error) {
      toast({ title: "Error", description: "Failed to load vendors", variant: "destructive" });
    } else {
      setVendors((data as Vendor[]) || []);
    }
    setLoading(false);
  };

  const openCreate = () => {
    setEditingVendor(null);
    form.reset({ name: "", category: "", vendorType: "", contacts: [emptyContact] });
    setOpen(true);
  };

  const openEdit = (vendor: Vendor) => {
    setEditingVendor(vendor);
    const contacts = (vendor.contacts && vendor.contacts.length > 0)
      ? vendor.contacts
          .slice()
          .sort((a, b) => (b.is_primary ? 1 : 0) - (a.is_primary ? 1 : 0))
          .map(c => ({
            contactPerson: c.contact_person,
            phone: c.phone,
            email: c.email,
            designation: c.designation || "",
          }))
      : [{
          contactPerson: vendor.contact_person || "",
          phone: vendor.phone || "",
          email: vendor.email || "",
          designation: "",
        }];
    form.reset({
      name: vendor.name,
      category: vendor.category,
      vendorType: vendor.vendor_type,
      contacts,
    });
    setOpen(true);
  };

  const onSubmit = async (data: VendorFormData) => {
    const primary = data.contacts[0];
    const vendorPayload = {
      name: data.name,
      category: data.category,
      vendor_type: data.vendorType,
      contact_person: primary.contactPerson,
      phone: primary.phone,
      email: primary.email,
      status: "active",
    };

    let vendorId = editingVendor?.id;

    if (editingVendor) {
      const { error } = await supabase.from("vendors").update(vendorPayload).eq("id", editingVendor.id);
      if (error) {
        toast({ title: "Error", description: "Failed to update vendor", variant: "destructive" });
        return;
      }
      await supabase.from("vendor_contacts").delete().eq("vendor_id", editingVendor.id);
    } else {
      const { data: inserted, error } = await supabase.from("vendors").insert(vendorPayload).select("id").single();
      if (error || !inserted) {
        toast({ title: "Error", description: "Failed to add vendor", variant: "destructive" });
        return;
      }
      vendorId = inserted.id;
    }

    const contactsPayload = data.contacts.map((c, idx) => ({
      vendor_id: vendorId!,
      contact_person: c.contactPerson,
      phone: c.phone,
      email: c.email,
      designation: c.designation || null,
      is_primary: idx === 0,
    }));

    const { error: contactsError } = await supabase.from("vendor_contacts").insert(contactsPayload);
    if (contactsError) {
      toast({ title: "Error", description: "Failed to save contacts", variant: "destructive" });
      return;
    }

    toast({ title: editingVendor ? "Vendor updated" : "Vendor added", description: `${data.name} has been saved successfully.` });
    form.reset();
    setOpen(false);
    setEditingVendor(null);
    fetchVendors();
  };

  const filteredVendors = vendors.filter((vendor) => {
    const q = searchQuery.toLowerCase();
    if (!q) return true;
    if (
      vendor.name.toLowerCase().includes(q) ||
      vendor.category.toLowerCase().includes(q) ||
      (vendor.vendor_type && vendor.vendor_type.toLowerCase().includes(q))
    ) return true;
    return (vendor.contacts || []).some(c =>
      c.contact_person.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q)
    );
  });

  const getVendorTypeLabel = (value: string) => vendorTypes.find((t) => t.value === value)?.label || value;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-semibold">Vendor Management</h1>
          <p className="text-sm text-muted-foreground">Manage vendors and payouts</p>
        </div>
        {canCreate && (
          <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) setEditingVendor(null); }}>
            <DialogTrigger asChild>
              <Button className="gap-2 w-full sm:w-auto" onClick={openCreate}>
                <Plus className="h-4 w-4" />
                Add Vendor
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[640px] max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingVendor ? "Edit Vendor" : "Add New Vendor"}</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Vendor Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter vendor name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="vendorType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Vendor Type</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {vendorTypes.map((type) => (
                                <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="category"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Category</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select category" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {categories.map((cat) => (
                                <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <FormLabel className="text-sm">Contacts</FormLabel>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="gap-1"
                        onClick={() => append({ ...emptyContact })}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Contact
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">The first contact is treated as the primary contact.</p>

                    {fields.map((fieldItem, index) => (
                      <div key={fieldItem.id} className="rounded-lg border p-3 space-y-3 bg-muted/30">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-sm font-medium">
                            {index === 0 ? (
                              <Badge variant="default" className="gap-1"><Star className="h-3 w-3" /> Primary</Badge>
                            ) : (
                              <span>Contact {index + 1}</span>
                            )}
                          </div>
                          {fields.length > 1 && (
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              className="h-7 w-7 text-destructive"
                              onClick={() => remove(index)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <FormField
                            control={form.control}
                            name={`contacts.${index}.contactPerson` as const}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-xs">Contact Person</FormLabel>
                                <FormControl>
                                  <Input placeholder="Full name" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name={`contacts.${index}.designation` as const}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-xs">Designation (optional)</FormLabel>
                                <FormControl>
                                  <Input placeholder="e.g. Sales Manager" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name={`contacts.${index}.phone` as const}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-xs">Phone</FormLabel>
                                <FormControl>
                                  <Input inputMode="tel" placeholder="+91 98765 43210" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name={`contacts.${index}.email` as const}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-xs">Email</FormLabel>
                                <FormControl>
                                  <Input type="email" placeholder="email@example.com" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-4">
                    <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="submit">{editingVendor ? "Save Changes" : "Add Vendor"}</Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-full sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search vendors or contacts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <div className="rounded-xl border bg-card overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-8"></TableHead>
              <TableHead className="min-w-[150px]">Vendor Name</TableHead>
              <TableHead className="min-w-[130px]">Vendor Type</TableHead>
              <TableHead className="min-w-[100px]">Category</TableHead>
              <TableHead className="min-w-[130px]">Primary Contact</TableHead>
              <TableHead className="min-w-[120px]">Phone</TableHead>
              <TableHead className="min-w-[150px]">Email</TableHead>
              <TableHead className="min-w-[90px]">Contacts</TableHead>
              <TableHead className="min-w-[80px]">Status</TableHead>
              {canEdit && <TableHead className="w-16"></TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredVendors.map((vendor) => {
              const contactCount = vendor.contacts?.length || (vendor.contact_person ? 1 : 0);
              const isOpen = !!expanded[vendor.id];
              return (
                <Fragment key={vendor.id}>
                  <TableRow key={vendor.id}>
                    <TableCell>
                      {contactCount > 1 && (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-6 w-6"
                          onClick={() => setExpanded(prev => ({ ...prev, [vendor.id]: !prev[vendor.id] }))}
                        >
                          {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                        </Button>
                      )}
                    </TableCell>
                    <TableCell className="font-medium">
                      <button
                        type="button"
                        onClick={() => setDetailsVendor(vendor)}
                        className="text-left hover:text-primary hover:underline transition-colors"
                      >
                        {vendor.name}
                      </button>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{getVendorTypeLabel(vendor.vendor_type)}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{vendor.category}</Badge>
                    </TableCell>
                    <TableCell>{vendor.contact_person}</TableCell>
                    <TableCell>{vendor.phone}</TableCell>
                    <TableCell className="truncate max-w-[180px]">{vendor.email}</TableCell>
                    <TableCell>
                      <Badge variant={contactCount > 1 ? "default" : "secondary"}>{contactCount}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={vendor.status === "active" ? "default" : "secondary"}>
                        {vendor.status}
                      </Badge>
                    </TableCell>
                    {canEdit && (
                      <TableCell>
                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(vendor)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                  {isOpen && vendor.contacts && vendor.contacts.length > 0 && (
                    <TableRow key={`${vendor.id}-contacts`} className="bg-muted/40 hover:bg-muted/40">
                      <TableCell></TableCell>
                      <TableCell colSpan={canEdit ? 9 : 8} className="py-2">
                        <div className="text-xs font-medium text-muted-foreground mb-2">All Contacts</div>
                        <div className="grid gap-2 md:grid-cols-2">
                          {vendor.contacts
                            .slice()
                            .sort((a, b) => (b.is_primary ? 1 : 0) - (a.is_primary ? 1 : 0))
                            .map((c) => (
                              <div key={c.id} className="rounded-md border bg-background p-2 text-sm">
                                <div className="flex items-center justify-between gap-2">
                                  <div className="font-medium">
                                    {c.contact_person}
                                    {c.designation && <span className="text-muted-foreground font-normal"> · {c.designation}</span>}
                                  </div>
                                  {c.is_primary && (
                                    <Badge variant="default" className="gap-1 h-5">
                                      <Star className="h-3 w-3" /> Primary
                                    </Badge>
                                  )}
                                </div>
                                <div className="text-xs text-muted-foreground mt-1">{c.phone} · {c.email}</div>
                              </div>
                            ))}
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </Fragment>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <VendorDetailsDialog
        vendor={detailsVendor}
        open={!!detailsVendor}
        onOpenChange={(o) => { if (!o) setDetailsVendor(null); }}
        canEdit={canEdit}
        onEdit={(id) => { const v = vendors.find(x => x.id === id); setDetailsVendor(null); if (v) openEdit(v); }}
      />
    </div>
  );
}
