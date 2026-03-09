import { useState } from "react";
import { Search, Filter, Plus, Package, Calendar, Shield, Wrench, MapPin, ChevronRight, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useIsMobile } from "@/hooks/use-mobile";
import { toast } from "sonner";

interface ServiceRecord {
  date: string;
  type: string;
  technician: string;
  notes: string;
  ticketId: string;
}

interface Asset {
  id: string;
  name: string;
  category: string;
  model: string;
  serialNumber: string;
  customer: string;
  location: string;
  installDate: string;
  warrantyExpiry: string;
  amcExpiry: string;
  status: "Operational" | "Needs Repair" | "Under Maintenance" | "Decommissioned";
  lastService: string;
  serviceHistory: ServiceRecord[];
}

const mockAssets: Asset[] = [
  {
    id: "AST-001", name: "Central HVAC Unit", category: "HVAC", model: "Daikin VRV-X", serialNumber: "DK-2024-98712",
    customer: "Acme Corp", location: "Acme Corp HQ, Mumbai - Floor 3", installDate: "2024-06-15", warrantyExpiry: "2027-06-15",
    amcExpiry: "2026-12-31", status: "Operational", lastService: "2026-02-20",
    serviceHistory: [
      { date: "2026-02-20", type: "Preventive Maintenance", technician: "Raj Kumar", notes: "Filter replaced, refrigerant topped up", ticketId: "TKT-1020" },
      { date: "2025-11-10", type: "Repair", technician: "Amit Patel", notes: "Compressor bearing replaced", ticketId: "TKT-0987" },
      { date: "2025-08-05", type: "Preventive Maintenance", technician: "Raj Kumar", notes: "Quarterly inspection — all OK", ticketId: "TKT-0901" },
    ],
  },
  {
    id: "AST-002", name: "UPS System 40kVA", category: "Power", model: "APC Smart-UPS", serialNumber: "APC-40K-55231",
    customer: "TechNova Ltd", location: "TechNova Office, Pune - Server Room", installDate: "2025-01-10", warrantyExpiry: "2028-01-10",
    amcExpiry: "2026-06-30", status: "Operational", lastService: "2026-03-01",
    serviceHistory: [
      { date: "2026-03-01", type: "Battery Check", technician: "Priya Singh", notes: "Battery health 92%, no replacement needed", ticketId: "TKT-1035" },
      { date: "2025-09-15", type: "Preventive Maintenance", technician: "Priya Singh", notes: "Firmware updated, load test passed", ticketId: "TKT-0945" },
    ],
  },
  {
    id: "AST-003", name: "Chiller Unit 500TR", category: "HVAC", model: "Carrier 30XA", serialNumber: "CR-500-77841",
    customer: "City Hospital", location: "City Hospital, Delhi - Basement", installDate: "2023-03-20", warrantyExpiry: "2026-03-20",
    amcExpiry: "2026-09-30", status: "Needs Repair", lastService: "2026-03-08",
    serviceHistory: [
      { date: "2026-03-08", type: "Emergency Repair", technician: "Amit Patel", notes: "Coolant leak detected, temporary patch applied", ticketId: "TKT-1039" },
      { date: "2025-12-01", type: "Preventive Maintenance", technician: "Amit Patel", notes: "Annual overhaul completed", ticketId: "TKT-1005" },
      { date: "2025-06-18", type: "Inspection", technician: "Meera Joshi", notes: "Vibration analysis normal", ticketId: "TKT-0880" },
      { date: "2024-12-10", type: "Preventive Maintenance", technician: "Amit Patel", notes: "Condenser coils cleaned", ticketId: "TKT-0810" },
    ],
  },
  {
    id: "AST-004", name: "Fire Alarm Panel", category: "Safety", model: "Honeywell Notifier NFS2", serialNumber: "HN-NFS2-33102",
    customer: "Metro Mall", location: "Metro Mall, Bangalore - Control Room", installDate: "2024-11-01", warrantyExpiry: "2027-11-01",
    amcExpiry: "2026-10-31", status: "Under Maintenance", lastService: "2026-03-07",
    serviceHistory: [
      { date: "2026-03-07", type: "Repair", technician: "Sanjay Verma", notes: "Zone 3 sensor replaced, panel recalibrated", ticketId: "TKT-1038" },
    ],
  },
  {
    id: "AST-005", name: "Passenger Elevator #1", category: "Elevator", model: "Otis Gen2", serialNumber: "OT-G2-44920",
    customer: "Pine Residences", location: "Pine Residences, Hyderabad - Lobby", installDate: "2023-08-12", warrantyExpiry: "2025-08-12",
    amcExpiry: "2026-08-12", status: "Operational", lastService: "2026-03-07",
    serviceHistory: [
      { date: "2026-03-07", type: "Inspection", technician: "Meera Joshi", notes: "Annual safety inspection passed", ticketId: "TKT-1037" },
      { date: "2025-09-20", type: "Preventive Maintenance", technician: "Meera Joshi", notes: "Door sensors recalibrated, ropes inspected", ticketId: "TKT-0950" },
    ],
  },
  {
    id: "AST-006", name: "DG Set 250kVA", category: "Power", model: "Cummins C250D5", serialNumber: "CM-250-66318",
    customer: "Global Mfg", location: "Global Mfg Plant, Chennai - Generator Yard", installDate: "2024-02-28", warrantyExpiry: "2026-02-28",
    amcExpiry: "2026-12-31", status: "Operational", lastService: "2026-03-08",
    serviceHistory: [
      { date: "2026-03-08", type: "Preventive Maintenance", technician: "Priya Singh", notes: "Oil & filter changed, load bank test OK", ticketId: "TKT-1040" },
    ],
  },
];

const statusBadge: Record<string, string> = {
  Operational: "status-resolved",
  "Needs Repair": "status-critical",
  "Under Maintenance": "status-progress",
  Decommissioned: "status-open",
};

const warrantyStatus = (expiry: string) => {
  const exp = new Date(expiry);
  const now = new Date(2026, 2, 9);
  const daysLeft = Math.ceil((exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (daysLeft < 0) return { label: "Expired", class: "text-destructive" };
  if (daysLeft < 90) return { label: `${daysLeft}d left`, class: "text-[hsl(var(--warning))]" };
  return { label: "Active", class: "text-[hsl(var(--success))]" };
};

const categories = ["All", "HVAC", "Power", "Safety", "Elevator"];

export default function CustomerAssets() {
  const isMobile = useIsMobile();
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const filtered = mockAssets.filter((a) => {
    const matchCategory = activeCategory === "All" || a.category === activeCategory;
    const matchSearch = !search || a.name.toLowerCase().includes(search.toLowerCase()) || a.customer.toLowerCase().includes(search.toLowerCase()) || a.serialNumber.toLowerCase().includes(search.toLowerCase());
    return matchCategory && matchSearch;
  });

  // Detail view
  if (selectedAsset) {
    const w = warrantyStatus(selectedAsset.warrantyExpiry);
    const amc = warrantyStatus(selectedAsset.amcExpiry);
    return (
      <div>
        <button onClick={() => setSelectedAsset(null)} className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors">
          <ArrowLeft size={16} /> Back to Assets
        </button>

        <div className="page-header">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
              <Package size={24} className="text-primary" />
            </div>
            <div>
              <h1 className="page-title">{selectedAsset.name}</h1>
              <p className="page-subtitle">{selectedAsset.model} · {selectedAsset.serialNumber}</p>
            </div>
            <span className={`status-badge ${statusBadge[selectedAsset.status]} sm:ml-auto`}>{selectedAsset.status}</span>
          </div>
        </div>

        {/* Info cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="stat-card">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2"><MapPin size={14} /> Location</div>
            <div className="text-sm font-medium text-foreground">{selectedAsset.customer}</div>
            <div className="text-xs text-muted-foreground mt-0.5">{selectedAsset.location}</div>
          </div>
          <div className="stat-card">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2"><Calendar size={14} /> Installed</div>
            <div className="text-sm font-medium text-foreground">{selectedAsset.installDate}</div>
            <div className="text-xs text-muted-foreground mt-0.5">Last service: {selectedAsset.lastService}</div>
          </div>
          <div className="stat-card">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2"><Shield size={14} /> Warranty</div>
            <div className={`text-sm font-medium ${w.class}`}>{w.label}</div>
            <div className="text-xs text-muted-foreground mt-0.5">Expires: {selectedAsset.warrantyExpiry}</div>
          </div>
          <div className="stat-card">
            <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2"><Wrench size={14} /> AMC</div>
            <div className={`text-sm font-medium ${amc.class}`}>{amc.label}</div>
            <div className="text-xs text-muted-foreground mt-0.5">Expires: {selectedAsset.amcExpiry}</div>
          </div>
        </div>

        {/* Service History */}
        <div className="bg-card rounded-lg border">
          <div className="px-5 py-4 border-b">
            <h2 className="font-semibold text-foreground">Service History</h2>
            <p className="text-xs text-muted-foreground mt-0.5">{selectedAsset.serviceHistory.length} records</p>
          </div>
          {isMobile ? (
            <div className="divide-y">
              {selectedAsset.serviceHistory.map((s, i) => (
                <div key={i} className="p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-sm text-foreground">{s.type}</span>
                    <span className="text-xs font-mono text-primary">{s.ticketId}</span>
                  </div>
                  <div className="text-xs text-muted-foreground">{s.notes}</div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span>{s.date}</span>
                    <span>· {s.technician}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-left py-3 px-5 font-medium text-muted-foreground">Date</th>
                  <th className="text-left py-3 px-5 font-medium text-muted-foreground">Type</th>
                  <th className="text-left py-3 px-5 font-medium text-muted-foreground">Technician</th>
                  <th className="text-left py-3 px-5 font-medium text-muted-foreground">Notes</th>
                  <th className="text-left py-3 px-5 font-medium text-muted-foreground">Ticket</th>
                </tr>
              </thead>
              <tbody>
                {selectedAsset.serviceHistory.map((s, i) => (
                  <tr key={i} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                    <td className="py-3 px-5 text-muted-foreground whitespace-nowrap">{s.date}</td>
                    <td className="py-3 px-5 font-medium text-foreground">{s.type}</td>
                    <td className="py-3 px-5 text-muted-foreground">{s.technician}</td>
                    <td className="py-3 px-5 text-muted-foreground">{s.notes}</td>
                    <td className="py-3 px-5 font-mono text-primary">{s.ticketId}</td>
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
          <h1 className="page-title">Customer Assets</h1>
          <p className="page-subtitle">Track equipment, warranties, and service history</p>
        </div>
        <Button className="gap-2" size={isMobile ? "sm" : "default"}>
          <Plus size={16} /> {!isMobile && "Register Asset"}
        </Button>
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
          <div className="flex items-center gap-2 bg-card border rounded-md px-3 py-1.5 flex-1 sm:flex-initial">
            <Search size={14} className="text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search assets..."
              className="bg-transparent text-sm outline-none w-full sm:w-40 placeholder:text-muted-foreground"
            />
          </div>
        </div>
      </div>

      {/* Asset cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((asset) => {
          const w = warrantyStatus(asset.warrantyExpiry);
          const amc = warrantyStatus(asset.amcExpiry);
          return (
            <div
              key={asset.id}
              onClick={() => setSelectedAsset(asset)}
              className="bg-card rounded-lg border p-4 md:p-5 hover:shadow-md transition-shadow cursor-pointer group"
            >
              <div className="flex items-start gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <Package size={20} className="text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-foreground text-sm truncate">{asset.name}</div>
                  <div className="text-xs text-muted-foreground">{asset.model}</div>
                </div>
                <span className={`status-badge text-[10px] ${statusBadge[asset.status]}`}>{asset.status}</span>
              </div>

              <div className="space-y-1.5 text-xs text-muted-foreground mb-3">
                <div className="flex items-center gap-2"><MapPin size={12} /> <span className="truncate">{asset.customer} — {asset.location}</span></div>
                <div className="flex items-center gap-2"><Calendar size={12} /> Installed: {asset.installDate}</div>
              </div>

              <div className="flex items-center gap-4 pt-3 border-t text-xs">
                <div className="flex items-center gap-1.5">
                  <Shield size={12} className="text-muted-foreground" />
                  <span className="text-muted-foreground">Warranty:</span>
                  <span className={`font-medium ${w.class}`}>{w.label}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Wrench size={12} className="text-muted-foreground" />
                  <span className="text-muted-foreground">AMC:</span>
                  <span className={`font-medium ${amc.class}`}>{amc.label}</span>
                </div>
                <ChevronRight size={14} className="ml-auto text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="bg-card rounded-lg border p-12 text-center">
          <Package size={40} className="text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">No assets found matching your filters</p>
        </div>
      )}
    </div>
  );
}