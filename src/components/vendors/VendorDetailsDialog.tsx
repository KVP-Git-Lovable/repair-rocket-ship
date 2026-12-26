import { useEffect, useState } from "react";
import { Building2, Phone, Mail, Star, Package, FileText, IndianRupee, Loader2, User, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";

type VendorContact = {
  id: string;
  vendor_id?: string;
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

interface Props {
  vendor: Vendor | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit?: (vendorId: string) => void;
  canEdit?: boolean;
}

const vendorTypeLabels: Record<string, string> = {
  oem: "OEM",
  distributor: "Distributor",
  "service-partner": "Service Partner",
  "distributor-service": "Distributor & Service",
  consultant: "Consultant",
};

const formatCurrency = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n || 0);

export function VendorDetailsDialog({ vendor, open, onOpenChange, onEdit, canEdit }: Props) {
  const [loading, setLoading] = useState(false);
  const [parts, setParts] = useState<Array<{ id: string; name: string; sku: string | null; category: string; stock_qty: number; unit_price: number }>>([]);
  const [returns, setReturns] = useState<Array<{ id: string; rtv_number: string; reason: string; status: string; total_value: number; created_at: string }>>([]);

  useEffect(() => {
    if (!vendor || !open) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      const [partsRes, returnsRes] = await Promise.all([
        supabase.from("spare_parts").select("id, name, sku, category, stock_qty, unit_price").eq("vendor_id", vendor.id).order("name"),
        supabase.from("rtv").select("id, rtv_number, reason, status, total_value, created_at").eq("vendor_id", vendor.id).order("created_at", { ascending: false }),
      ]);
      if (!cancelled) {
        setParts(partsRes.data || []);
        setReturns(returnsRes.data || []);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [vendor, open]);

  if (!vendor) return null;

  const contacts = (vendor.contacts && vendor.contacts.length > 0)
    ? vendor.contacts.slice().sort((a, b) => (b.is_primary ? 1 : 0) - (a.is_primary ? 1 : 0))
    : [];

  const stockValue = parts.reduce((sum, p) => sum + p.stock_qty * p.unit_price, 0);
  const returnValue = returns.reduce((sum, r) => sum + Number(r.total_value || 0), 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[900px] max-h-[92vh] overflow-y-auto p-0">
        <DialogHeader className="px-6 pt-6 pb-4 border-b">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <Building2 className="h-6 w-6 text-primary" />
              </div>
              <div>
                <DialogTitle className="text-xl">{vendor.name}</DialogTitle>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <Badge variant="secondary">{vendorTypeLabels[vendor.vendor_type] || vendor.vendor_type}</Badge>
                  <Badge variant="outline">{vendor.category}</Badge>
                  <Badge variant={vendor.status === "active" ? "default" : "secondary"}>{vendor.status}</Badge>
                </div>
              </div>
            </div>
            {canEdit && onEdit && (
              <Button
                size="sm"
                variant="outline"
                className="gap-2 sm:self-start mr-6"
                onClick={() => {
                  onEdit(vendor.id);
                  onOpenChange(false);
                }}
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </Button>
            )}
          </div>
        </DialogHeader>

        <div className="px-6 py-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
            <StatBox icon={User} label="Contacts" value={String(contacts.length || 1)} />
            <StatBox icon={Package} label="Parts Supplied" value={String(parts.length)} />
            <StatBox icon={IndianRupee} label="Stock Value" value={formatCurrency(stockValue)} />
            <StatBox icon={FileText} label="Returns" value={`${returns.length} · ${formatCurrency(returnValue)}`} />
          </div>

          <Tabs defaultValue="contacts" className="w-full">
            <TabsList className="grid grid-cols-3 w-full">
              <TabsTrigger value="contacts">Contacts</TabsTrigger>
              <TabsTrigger value="parts">Parts</TabsTrigger>
              <TabsTrigger value="returns">Returns</TabsTrigger>
            </TabsList>

            <TabsContent value="contacts" className="mt-4">
              {contacts.length === 0 ? (
                <EmptyRow message="No contacts on file" />
              ) : (
                <div className="grid gap-2 md:grid-cols-2">
                  {contacts.map((c) => (
                    <div key={c.id} className="rounded-md border p-3 bg-muted/30">
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-medium">
                          {c.contact_person}
                          {c.designation && <span className="text-muted-foreground font-normal text-sm"> · {c.designation}</span>}
                        </div>
                        {c.is_primary && (
                          <Badge variant="default" className="gap-1 h-5">
                            <Star className="h-3 w-3" /> Primary
                          </Badge>
                        )}
                      </div>
                      <div className="flex flex-col gap-1 mt-2 text-sm text-muted-foreground">
                        <div className="flex items-center gap-2"><Phone className="h-3.5 w-3.5" />{c.phone || "—"}</div>
                        <div className="flex items-center gap-2"><Mail className="h-3.5 w-3.5" />{c.email || "—"}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="parts" className="mt-4">
              {loading ? (
                <LoadingRow />
              ) : parts.length === 0 ? (
                <EmptyRow message="No spare parts linked to this vendor" />
              ) : (
                <div className="rounded-md border overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Part</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Stock</TableHead>
                        <TableHead>Unit Cost</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {parts.map((p) => (
                        <TableRow key={p.id}>
                          <TableCell className="font-medium">
                            <div>{p.name}</div>
                            {p.sku && <div className="text-xs text-muted-foreground">{p.sku}</div>}
                          </TableCell>
                          <TableCell>{p.category}</TableCell>
                          <TableCell>{p.stock_qty}</TableCell>
                          <TableCell>{formatCurrency(Number(p.unit_price))}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </TabsContent>

            <TabsContent value="returns" className="mt-4">
              {loading ? (
                <LoadingRow />
              ) : returns.length === 0 ? (
                <EmptyRow message="No returns to this vendor" />
              ) : (
                <div className="rounded-md border overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Return #</TableHead>
                        <TableHead>Reason</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Value</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {returns.map((r) => (
                        <TableRow key={r.id}>
                          <TableCell className="font-medium">{r.rtv_number}</TableCell>
                          <TableCell>{r.reason}</TableCell>
                          <TableCell><Badge variant="outline">{r.status}</Badge></TableCell>
                          <TableCell>{formatCurrency(Number(r.total_value))}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </TabsContent>

          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function StatBox({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className="rounded-lg border bg-card p-3">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </div>
      <div className="text-lg font-semibold mt-1">{value}</div>
    </div>
  );
}

function EmptyRow({ message }: { message: string }) {
  return <div className="text-sm text-muted-foreground text-center py-6 border rounded-md bg-muted/20">{message}</div>;
}

function LoadingRow() {
  return (
    <div className="flex items-center justify-center py-8">
      <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
    </div>
  );
}
