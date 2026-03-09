import { useState } from "react";
import { Search, Plus, Package, AlertTriangle, TrendingDown, TrendingUp, ArrowLeft, History, MapPin, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useIsMobile } from "@/hooks/use-mobile";
import { toast } from "sonner";

interface UsageRecord {
  date: string;
  quantity: number;
  ticketId: string;
  technician: string;
  customer: string;
  type: "Used" | "Restocked" | "Returned" | "Damaged";
}

interface SparePart {
  id: string;
  name: string;
  sku: string;
  category: string;
  stockQty: number;
  minStock: number;
  maxStock: number;
  unitPrice: number;
  location: string;
  supplier: string;
  lastRestocked: string;
  usageHistory: UsageRecord[];
}

const mockParts: SparePart[] = [
  {
    id: "SP-001", name: "HVAC Compressor Belt", sku: "HVC-BLT-2024", category: "HVAC",
    stockQty: 12, minStock: 5, maxStock: 30, unitPrice: 450, location: "Warehouse A - Rack 3",
    supplier: "Daikin Parts Co.", lastRestocked: "2026-02-28",
    usageHistory: [
      { date: "2026-03-08", quantity: 2, ticketId: "TKT-1042", technician: "Raj Kumar", customer: "Acme Corp", type: "Used" },
      { date: "2026-03-01", quantity: 1, ticketId: "TKT-1030", technician: "Amit Patel", customer: "City Hospital", type: "Used" },
      { date: "2026-02-28", quantity: 20, ticketId: "-", technician: "Stock Manager", customer: "-", type: "Restocked" },
      { date: "2026-02-20", quantity: 3, ticketId: "TKT-1015", technician: "Raj Kumar", customer: "Metro Mall", type: "Used" },
    ],
  },
  {
    id: "SP-002", name: "UPS Battery 12V 7Ah", sku: "UPS-BAT-12V7", category: "Power",
    stockQty: 3, minStock: 10, maxStock: 50, unitPrice: 1200, location: "Warehouse A - Rack 7",
    supplier: "APC Electronics", lastRestocked: "2026-01-15",
    usageHistory: [
      { date: "2026-03-05", quantity: 4, ticketId: "TKT-1035", technician: "Priya Singh", customer: "TechNova Ltd", type: "Used" },
      { date: "2026-02-18", quantity: 2, ticketId: "TKT-1010", technician: "Priya Singh", customer: "Global Mfg", type: "Used" },
      { date: "2026-01-15", quantity: 15, ticketId: "-", technician: "Stock Manager", customer: "-", type: "Restocked" },
    ],
  },
  {
    id: "SP-003", name: "Refrigerant R410A (1kg)", sku: "REF-R410A-1K", category: "HVAC",
    stockQty: 25, minStock: 10, maxStock: 60, unitPrice: 850, location: "Cold Storage - Bay 2",
    supplier: "Honeywell Refrigerants", lastRestocked: "2026-03-01",
    usageHistory: [
      { date: "2026-03-09", quantity: 2, ticketId: "TKT-1042", technician: "Raj Kumar", customer: "Acme Corp", type: "Used" },
      { date: "2026-03-01", quantity: 30, ticketId: "-", technician: "Stock Manager", customer: "-", type: "Restocked" },
    ],
  },
  {
    id: "SP-004", name: "Fire Sensor Module", sku: "FIR-SNS-MOD1", category: "Safety",
    stockQty: 8, minStock: 5, maxStock: 25, unitPrice: 2200, location: "Warehouse B - Rack 1",
    supplier: "Honeywell Safety", lastRestocked: "2026-02-10",
    usageHistory: [
      { date: "2026-03-07", quantity: 2, ticketId: "TKT-1038", technician: "Sanjay Verma", customer: "Metro Mall", type: "Used" },
      { date: "2026-02-10", quantity: 10, ticketId: "-", technician: "Stock Manager", customer: "-", type: "Restocked" },
    ],
  },
  {
    id: "SP-005", name: "Elevator Door Sensor", sku: "ELV-DR-SNS", category: "Elevator",
    stockQty: 6, minStock: 4, maxStock: 20, unitPrice: 3500, location: "Warehouse B - Rack 5",
    supplier: "Otis Parts Division", lastRestocked: "2026-02-25",
    usageHistory: [
      { date: "2026-02-25", quantity: 8, ticketId: "-", technician: "Stock Manager", customer: "-", type: "Restocked" },
      { date: "2026-02-20", quantity: 1, ticketId: "TKT-1012", technician: "Meera Joshi", customer: "Pine Residences", type: "Used" },
    ],
  },
  {
    id: "SP-006", name: "Generator Oil Filter", sku: "GEN-OIL-FLT", category: "Power",
    stockQty: 15, minStock: 8, maxStock: 40, unitPrice: 320, location: "Warehouse A - Rack 9",
    supplier: "Cummins Parts", lastRestocked: "2026-03-05",
    usageHistory: [
      { date: "2026-03-08", quantity: 1, ticketId: "TKT-1040", technician: "Priya Singh", customer: "Global Mfg", type: "Used" },
      { date: "2026-03-05", quantity: 20, ticketId: "-", technician: "Stock Manager", customer: "-", type: "Restocked" },
    ],
  },
  {
    id: "SP-007", name: "Chiller Coolant Pump", sku: "CHL-CLT-PMP", category: "HVAC",
    stockQty: 2, minStock: 3, maxStock: 10, unitPrice: 8500, location: "Warehouse A - Rack 2",
    supplier: "Carrier Parts", lastRestocked: "2025-12-20",
    usageHistory: [
      { date: "2026-03-08", quantity: 1, ticketId: "TKT-1039", technician: "Amit Patel", customer: "City Hospital", type: "Used" },
      { date: "2025-12-20", quantity: 4, ticketId: "-", technician: "Stock Manager", customer: "-", type: "Restocked" },
    ],
  },
  {
    id: "SP-008", name: "BMS Controller Module", sku: "BMS-CTL-MOD", category: "Automation",
    stockQty: 4, minStock: 2, maxStock: 8, unitPrice: 12000, location: "Warehouse B - Rack 3",
    supplier: "Siemens Building Tech", lastRestocked: "2026-01-28",
    usageHistory: [
      { date: "2026-01-28", quantity: 5, ticketId: "-", technician: "Stock Manager", customer: "-", type: "Restocked" },
    ],
  },
];

const categories = ["All", "HVAC", "Power", "Safety", "Elevator", "Automation"];

const stockStatus = (qty: number, min: number) => {
  if (qty <= 0) return { label: "Out of Stock", class: "text-destructive", badge: "status-critical" };
  if (qty < min) return { label: "Low Stock", class: "text-[hsl(var(--warning))]", badge: "status-progress" };
  return { label: "In Stock", class: "text-[hsl(var(--success))]", badge: "status-resolved" };
};

const usageTypeColor: Record<string, string> = {
  Used: "status-critical",
  Restocked: "status-resolved",
  Returned: "status-open",
  Damaged: "status-progress",
};

export default function SpareParts() {
  const isMobile = useIsMobile();
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedPart, setSelectedPart] = useState<SparePart | null>(null);
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);

  const filtered = mockParts.filter((p) => {
    const matchCategory = activeCategory === "All" || p.category === activeCategory;
    const matchSearch = !search || p.name.toLowerCase().includes(search.toLowerCase()) || p.sku.toLowerCase().includes(search.toLowerCase());
    const matchLowStock = !showLowStockOnly || p.stockQty < p.minStock;
    return matchCategory && matchSearch && matchLowStock;
  });

  const lowStockCount = mockParts.filter((p) => p.stockQty < p.minStock).length;
  const totalValue = mockParts.reduce((sum, p) => sum + p.stockQty * p.unitPrice, 0);

  // Detail view
  if (selectedPart) {
    const status = stockStatus(selectedPart.stockQty, selectedPart.minStock);
    const stockPercent = Math.min(100, (selectedPart.stockQty / selectedPart.maxStock) * 100);
    const usedThisMonth = selectedPart.usageHistory.filter((u) => u.type === "Used" && u.date.startsWith("2026-03")).reduce((sum, u) => sum + u.quantity, 0);

    return (
      <div>
        <button onClick={() => setSelectedPart(null)} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
          <ArrowLeft size={16} /> Back to Inventory
        </button>

        <div className="page-header">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
              <Package size={24} className="text-primary" />
            </div>
            <div>
              <h1 className="page-title">{selectedPart.name}</h1>
              <p className="page-subtitle">SKU: {selectedPart.sku} · {selectedPart.category}</p>
            </div>
            <span className={`status-badge ${status.badge} sm:ml-auto`}>{status.label}</span>
          </div>
        </div>

        {/* Stats cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          <div className="stat-card">
            <div className="text-xs text-muted-foreground mb-1">Current Stock</div>
            <div className="text-2xl font-bold text-foreground">{selectedPart.stockQty}</div>
            <div className="mt-2 h-2 rounded-full bg-muted overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${selectedPart.stockQty < selectedPart.minStock ? "bg-[hsl(var(--warning))]" : "bg-[hsl(var(--success))]"}`}
                style={{ width: `${stockPercent}%` }}
              />
            </div>
            <div className="text-[10px] text-muted-foreground mt-1">Min: {selectedPart.minStock} / Max: {selectedPart.maxStock}</div>
          </div>
          <div className="stat-card">
            <div className="text-xs text-muted-foreground mb-1">Unit Price</div>
            <div className="text-2xl font-bold text-foreground">₹{selectedPart.unitPrice.toLocaleString()}</div>
            <div className="text-xs text-muted-foreground mt-1">Total: ₹{(selectedPart.stockQty * selectedPart.unitPrice).toLocaleString()}</div>
          </div>
          <div className="stat-card">
            <div className="text-xs text-muted-foreground mb-1">Used This Month</div>
            <div className="text-2xl font-bold text-foreground">{usedThisMonth}</div>
            <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
              <TrendingDown size={12} /> From stock
            </div>
          </div>
          <div className="stat-card">
            <div className="text-xs text-muted-foreground mb-1">Last Restocked</div>
            <div className="text-lg font-bold text-foreground">{selectedPart.lastRestocked}</div>
            <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
              <Truck size={12} /> {selectedPart.supplier}
            </div>
          </div>
        </div>

        {/* Location & Supplier */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          <div className="bg-card rounded-lg border p-4">
            <div className="flex items-center gap-2 text-sm font-medium text-foreground mb-2">
              <MapPin size={16} className="text-muted-foreground" /> Storage Location
            </div>
            <div className="text-sm text-muted-foreground">{selectedPart.location}</div>
          </div>
          <div className="bg-card rounded-lg border p-4">
            <div className="flex items-center gap-2 text-sm font-medium text-foreground mb-2">
              <Truck size={16} className="text-muted-foreground" /> Supplier
            </div>
            <div className="text-sm text-muted-foreground">{selectedPart.supplier}</div>
          </div>
        </div>

        {/* Usage History */}
        <div className="bg-card rounded-lg border">
          <div className="px-5 py-4 border-b flex items-center gap-2">
            <History size={16} className="text-muted-foreground" />
            <h2 className="font-semibold text-foreground">Usage History</h2>
            <span className="text-xs text-muted-foreground ml-auto">{selectedPart.usageHistory.length} records</span>
          </div>
          {isMobile ? (
            <div className="divide-y">
              {selectedPart.usageHistory.map((u, i) => (
                <div key={i} className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className={`status-badge ${usageTypeColor[u.type]}`}>{u.type}</span>
                    <span className="text-xs text-muted-foreground">{u.date}</span>
                  </div>
                  <div className="text-sm font-medium text-foreground">Qty: {u.quantity}</div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span>{u.technician}</span>
                    {u.ticketId !== "-" && <span className="font-mono text-primary">{u.ticketId}</span>}
                  </div>
                  {u.customer !== "-" && <div className="text-xs text-muted-foreground">Customer: {u.customer}</div>}
                </div>
              ))}
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-left py-3 px-5 font-medium text-muted-foreground">Date</th>
                  <th className="text-left py-3 px-5 font-medium text-muted-foreground">Type</th>
                  <th className="text-left py-3 px-5 font-medium text-muted-foreground">Quantity</th>
                  <th className="text-left py-3 px-5 font-medium text-muted-foreground">Technician</th>
                  <th className="text-left py-3 px-5 font-medium text-muted-foreground">Customer</th>
                  <th className="text-left py-3 px-5 font-medium text-muted-foreground">Ticket</th>
                </tr>
              </thead>
              <tbody>
                {selectedPart.usageHistory.map((u, i) => (
                  <tr key={i} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                    <td className="py-3 px-5 text-muted-foreground whitespace-nowrap">{u.date}</td>
                    <td className="py-3 px-5"><span className={`status-badge ${usageTypeColor[u.type]}`}>{u.type}</span></td>
                    <td className="py-3 px-5 font-medium text-foreground">{u.quantity}</td>
                    <td className="py-3 px-5 text-muted-foreground">{u.technician}</td>
                    <td className="py-3 px-5 text-muted-foreground">{u.customer}</td>
                    <td className="py-3 px-5 font-mono text-primary">{u.ticketId}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    );
  }

  // List view
  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between page-header gap-3">
        <div>
          <h1 className="page-title">Spare Parts Inventory</h1>
          <p className="page-subtitle">Track stock levels, usage, and reorder parts</p>
        </div>
        <Button className="gap-2" size={isMobile ? "sm" : "default"}>
          <Plus size={16} /> {!isMobile && "Add Part"}
        </Button>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <div className="stat-card">
          <div className="text-xs text-muted-foreground mb-1">Total Parts</div>
          <div className="text-2xl font-bold text-foreground">{mockParts.length}</div>
        </div>
        <div className="stat-card">
          <div className="text-xs text-muted-foreground mb-1">Low Stock Items</div>
          <div className="text-2xl font-bold text-[hsl(var(--warning))]">{lowStockCount}</div>
        </div>
        <div className="stat-card">
          <div className="text-xs text-muted-foreground mb-1">Total Inventory Value</div>
          <div className="text-2xl font-bold text-foreground">₹{(totalValue / 1000).toFixed(0)}k</div>
        </div>
        <div className="stat-card">
          <div className="text-xs text-muted-foreground mb-1">Categories</div>
          <div className="text-2xl font-bold text-foreground">{categories.length - 1}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-4">
        <div className="flex bg-muted rounded-lg p-1 gap-0.5 overflow-x-auto w-full sm:w-auto">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-3 py-1.5 text-sm rounded-md transition-colors whitespace-nowrap ${
                activeCategory === cat
                  ? "bg-card text-foreground font-medium shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto sm:ml-auto">
          <button
            onClick={() => setShowLowStockOnly(!showLowStockOnly)}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-md border transition-colors ${
              showLowStockOnly ? "bg-[hsl(var(--warning))]/10 border-[hsl(var(--warning))]/30 text-[hsl(var(--warning))]" : "bg-card border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            <AlertTriangle size={14} /> Low Stock
          </button>
          <div className="flex items-center gap-2 bg-card border rounded-md px-3 py-1.5 flex-1 sm:flex-initial">
            <Search size={14} className="text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search parts..."
              className="bg-transparent text-sm outline-none w-full sm:w-40 placeholder:text-muted-foreground"
            />
          </div>
        </div>
      </div>

      {/* Parts grid/list */}
      {isMobile ? (
        <div className="space-y-3">
          {filtered.map((part) => {
            const status = stockStatus(part.stockQty, part.minStock);
            return (
              <div
                key={part.id}
                onClick={() => setSelectedPart(part)}
                className="bg-card rounded-lg border p-4 hover:shadow-md transition-shadow cursor-pointer"
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <div className="font-semibold text-sm text-foreground">{part.name}</div>
                    <div className="text-xs text-muted-foreground">SKU: {part.sku}</div>
                  </div>
                  <span className={`status-badge text-[10px] ${status.badge}`}>{status.label}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{part.category}</span>
                  <span className="font-medium text-foreground">Stock: {part.stockQty}</span>
                </div>
                <div className="mt-2 h-1.5 rounded-full bg-muted overflow-hidden">
                  <div
                    className={`h-full rounded-full ${part.stockQty < part.minStock ? "bg-[hsl(var(--warning))]" : "bg-[hsl(var(--success))]"}`}
                    style={{ width: `${Math.min(100, (part.stockQty / part.maxStock) * 100)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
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
              {filtered.map((part) => {
                const status = stockStatus(part.stockQty, part.minStock);
                return (
                  <tr
                    key={part.id}
                    onClick={() => setSelectedPart(part)}
                    className="border-b last:border-0 hover:bg-muted/30 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-5">
                      <div className="font-medium text-foreground">{part.name}</div>
                    </td>
                    <td className="py-3 px-5 font-mono text-xs text-muted-foreground">{part.sku}</td>
                    <td className="py-3 px-5 text-muted-foreground">{part.category}</td>
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-foreground">{part.stockQty}</span>
                        <div className="w-16 h-1.5 rounded-full bg-muted overflow-hidden">
                          <div
                            className={`h-full rounded-full ${part.stockQty < part.minStock ? "bg-[hsl(var(--warning))]" : "bg-[hsl(var(--success))]"}`}
                            style={{ width: `${Math.min(100, (part.stockQty / part.maxStock) * 100)}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-5"><span className={`status-badge ${status.badge}`}>{status.label}</span></td>
                    <td className="py-3 px-5 text-muted-foreground">₹{part.unitPrice.toLocaleString()}</td>
                    <td className="py-3 px-5 text-muted-foreground text-xs">{part.location}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {filtered.length === 0 && (
        <div className="bg-card rounded-lg border p-12 text-center">
          <Package size={40} className="text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">No parts found matching your filters</p>
        </div>
      )}
    </div>
  );
}