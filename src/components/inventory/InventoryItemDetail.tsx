import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { format, startOfDay, endOfDay, startOfWeek, endOfWeek, subWeeks, startOfMonth, endOfMonth } from "date-fns";
import { ArrowDownLeft, ArrowUpRight, Package, CalendarDays } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Label } from "@/components/ui/label";

interface Props {
  itemId: string;
  itemName: string;
  unit: string;
}

interface InwardEntry {
  id: string;
  quantity: number;
  date: string;
  requisition_number: string;
  store_name: string;
  status: string;
}

interface OutwardEntry {
  id: string;
  quantity: number;
  date: string;
  purpose: string;
  store_name: string;
  logged_by: string;
  consumed_by: string;
}

type TimeFilter = "today" | "this_week" | "last_week" | "this_month" | "custom" | "all";

export function InventoryItemDetail({ itemId, itemName, unit }: Props) {
  const [inwardEntries, setInwardEntries] = useState<InwardEntry[]>([]);
  const [outwardEntries, setOutwardEntries] = useState<OutwardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeFilter, setTimeFilter] = useState<TimeFilter>("all");
  const [customFrom, setCustomFrom] = useState<Date | undefined>();
  const [customTo, setCustomTo] = useState<Date | undefined>();

  useEffect(() => {
    fetchData();
  }, [itemId]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch inward: GRN line items where GRN status is "delivered"
      const { data: grnLineItems } = await (supabase.from("grn_line_items") as any)
        .select(`
          id, received_quantity, created_at, item_name, inventory_item_id,
          grn!inner(grn_number, status, store_id, requisition_id, stores(name))
        `)
        .eq("inventory_item_id", itemId)
        .in("grn.status", ["delivered", "completed"]);

      const inward: InwardEntry[] = (grnLineItems || []).map((li: any) => ({
        id: li.id,
        quantity: li.received_quantity ?? 0,
        date: li.created_at,
        requisition_number: li.grn?.grn_number || "-",
        store_name: li.grn?.stores?.name || "-",
        status: "delivered",
      })).filter((e: InwardEntry) => e.quantity > 0);

      // Fetch outward: consumption logs for this item
      const { data: consumptions } = await (supabase
        .from("consumption_logs") as any)
        .select("id, quantity, consumption_date, purpose, logged_by, consumed_by, store_id, stores(name)")
        .eq("item_id", itemId)
        .order("consumption_date", { ascending: false });

      const outward: OutwardEntry[] = (consumptions || []).map((c: any) => ({
        id: c.id,
        quantity: c.quantity,
        date: c.consumption_date,
        purpose: c.purpose,
        store_name: c.stores?.name || "-",
        logged_by: c.logged_by || "-",
        consumed_by: c.consumed_by || "-",
      }));

      setInwardEntries(inward);
      setOutwardEntries(outward);
    } catch (e) {
      console.error("Error fetching inventory detail:", e);
    } finally {
      setLoading(false);
    }
  };

  const getDateRange = (): { from: Date | null; to: Date | null } => {
    const now = new Date();
    switch (timeFilter) {
      case "today":
        return { from: startOfDay(now), to: endOfDay(now) };
      case "this_week":
        return { from: startOfWeek(now, { weekStartsOn: 1 }), to: endOfWeek(now, { weekStartsOn: 1 }) };
      case "last_week": {
        const lastWeek = subWeeks(now, 1);
        return { from: startOfWeek(lastWeek, { weekStartsOn: 1 }), to: endOfWeek(lastWeek, { weekStartsOn: 1 }) };
      }
      case "this_month":
        return { from: startOfMonth(now), to: endOfMonth(now) };
      case "custom":
        return { from: customFrom || null, to: customTo ? endOfDay(customTo) : null };
      default:
        return { from: null, to: null };
    }
  };

  const filterByDate = <T extends { date: string }>(entries: T[]): T[] => {
    const { from, to } = getDateRange();
    if (!from && !to) return entries;
    return entries.filter(e => {
      const d = new Date(e.date);
      if (from && d < from) return false;
      if (to && d > to) return false;
      return true;
    });
  };

  const filteredInward = useMemo(() => filterByDate(inwardEntries), [inwardEntries, timeFilter, customFrom, customTo]);
  const filteredOutward = useMemo(() => filterByDate(outwardEntries), [outwardEntries, timeFilter, customFrom, customTo]);

  const totalInward = filteredInward.reduce((s, e) => s + e.quantity, 0);
  const totalOutward = filteredOutward.reduce((s, e) => s + e.quantity, 0);
  const availableStock = totalInward - totalOutward;

  const renderInwardTable = () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Date</TableHead>
          <TableHead>GRN #</TableHead>
          <TableHead>Location</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Quantity</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {filteredInward.length === 0 ? (
          <TableRow>
            <TableCell colSpan={5} className="text-center py-6 text-muted-foreground">No inward records found.</TableCell>
          </TableRow>
        ) : (
          filteredInward.map((entry) => (
            <TableRow key={entry.id}>
              <TableCell>{format(new Date(entry.date), "dd MMM yyyy")}</TableCell>
              <TableCell>
                <Badge variant="outline">{entry.requisition_number}</Badge>
              </TableCell>
              <TableCell>{entry.store_name}</TableCell>
              <TableCell>
                <Badge className="bg-green-100 text-green-800 capitalize">{entry.status}</Badge>
              </TableCell>
              <TableCell className="text-right font-medium text-green-600">+{entry.quantity} {unit}</TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );

  const renderOutwardTable = () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Date</TableHead>
          <TableHead>Purpose</TableHead>
          <TableHead>Consumed By</TableHead>
          <TableHead>Location</TableHead>
          <TableHead>Logged By</TableHead>
          <TableHead className="text-right">Quantity</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {filteredOutward.length === 0 ? (
          <TableRow>
             <TableCell colSpan={6} className="text-center py-6 text-muted-foreground">No outward records found.</TableCell>
          </TableRow>
        ) : (
          filteredOutward.map((entry) => (
            <TableRow key={entry.id}>
              <TableCell>{format(new Date(entry.date), "dd MMM yyyy")}</TableCell>
              <TableCell>{entry.purpose}</TableCell>
              <TableCell>{entry.consumed_by}</TableCell>
              <TableCell>{entry.store_name}</TableCell>
              <TableCell>{entry.logged_by}</TableCell>
              <TableCell className="text-right font-medium text-red-600">-{entry.quantity} {unit}</TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );

  return (
    <div className="space-y-4 py-4">
      {/* Time Filter */}
      <div className="flex items-center gap-3">
        <CalendarDays className="h-4 w-4 text-muted-foreground" />
        <Select value={timeFilter} onValueChange={(v) => setTimeFilter(v as TimeFilter)}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Time period" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Time</SelectItem>
            <SelectItem value="today">Today</SelectItem>
            <SelectItem value="this_week">This Week</SelectItem>
            <SelectItem value="last_week">Last Week</SelectItem>
            <SelectItem value="this_month">This Month</SelectItem>
            <SelectItem value="custom">Custom Range</SelectItem>
          </SelectContent>
        </Select>

        {timeFilter === "custom" && (
          <div className="flex items-center gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm">
                  {customFrom ? format(customFrom, "dd MMM yyyy") : "From"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={customFrom} onSelect={setCustomFrom} /></PopoverContent>
            </Popover>
            <span className="text-muted-foreground">→</span>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm">
                  {customTo ? format(customTo, "dd MMM yyyy") : "To"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={customTo} onSelect={setCustomTo} /></PopoverContent>
            </Popover>
          </div>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <ArrowDownLeft className="h-3 w-3 text-green-600" /> Total Inward
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold text-green-600">{totalInward} {unit}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <ArrowUpRight className="h-3 w-3 text-red-600" /> Total Outward
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold text-red-600">{totalOutward} {unit}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1">
              <Package className="h-3 w-3" /> Available Stock
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold">{availableStock} {unit}</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabbed View */}
      <Tabs defaultValue="inward">
        <TabsList>
          <TabsTrigger value="inward">Inward ({filteredInward.length})</TabsTrigger>
          <TabsTrigger value="outward">Outward ({filteredOutward.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="inward">
          <Card><CardContent className="p-0">{loading ? <p className="p-4 text-center text-muted-foreground">Loading...</p> : renderInwardTable()}</CardContent></Card>
        </TabsContent>
        <TabsContent value="outward">
          <Card><CardContent className="p-0">{loading ? <p className="p-4 text-center text-muted-foreground">Loading...</p> : renderOutwardTable()}</CardContent></Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
