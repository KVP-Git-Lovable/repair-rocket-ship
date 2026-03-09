import { MapPin, Phone, Wrench, Star, CircleDot } from "lucide-react";

const dispatchers = [
  { name: "Raj Kumar", role: "Senior Technician", status: "On Site", location: "Acme Corp, Mumbai", skills: ["HVAC", "Electrical", "Plumbing"], rating: 4.8, tickets: 142, phone: "+91 98765 43210", avatar: "RK" },
  { name: "Priya Singh", role: "Technician", status: "Available", location: "Base Office", skills: ["Generator", "UPS", "Solar"], rating: 4.6, tickets: 98, phone: "+91 87654 32109", avatar: "PS" },
  { name: "Amit Patel", role: "Lead Engineer", status: "On Site", location: "City Hospital, Delhi", skills: ["Chiller", "HVAC", "BMS"], rating: 4.9, tickets: 210, phone: "+91 76543 21098", avatar: "AP" },
  { name: "Sanjay Verma", role: "Technician", status: "In Transit", location: "En route to Metro Mall", skills: ["Fire Safety", "Electrical"], rating: 4.5, tickets: 67, phone: "+91 65432 10987", avatar: "SV" },
  { name: "Meera Joshi", role: "Senior Technician", status: "Available", location: "Base Office", skills: ["Elevator", "Escalator", "HVAC"], rating: 4.7, tickets: 156, phone: "+91 54321 09876", avatar: "MJ" },
  { name: "Vikram Reddy", role: "Technician", status: "Off Duty", location: "—", skills: ["Plumbing", "Water Treatment"], rating: 4.3, tickets: 45, phone: "+91 43210 98765", avatar: "VR" },
];

const statusColors: Record<string, string> = {
  "On Site": "text-[hsl(var(--warning))]",
  Available: "text-[hsl(var(--success))]",
  "In Transit": "text-primary",
  "Off Duty": "text-muted-foreground",
};

export default function Dispatchers() {
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Dispatchers</h1>
        <p className="page-subtitle">Manage field engineers, availability, and skills</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {dispatchers.map((d) => (
          <div key={d.name} className="bg-card rounded-lg border p-4 md:p-5 hover:shadow-md transition-shadow">
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-semibold text-sm">
                {d.avatar}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-foreground">{d.name}</div>
                <div className="text-xs text-muted-foreground">{d.role}</div>
              </div>
              <div className={`flex items-center gap-1 text-xs font-medium ${statusColors[d.status]}`}>
                <CircleDot size={12} />
                {d.status}
              </div>
            </div>

            <div className="space-y-2 text-sm mb-4">
              <div className="flex items-center gap-2 text-muted-foreground">
                <MapPin size={14} /> <span className="truncate">{d.location}</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Phone size={14} /> {d.phone}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 mb-4">
              {d.skills.map((skill) => (
                <span key={skill} className="status-badge status-open">
                  <Wrench size={10} className="mr-1" /> {skill}
                </span>
              ))}
            </div>

            <div className="flex items-center justify-between pt-3 border-t text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Star size={12} className="text-[hsl(var(--warning))]" /> {d.rating}
              </span>
              <span>{d.tickets} tickets resolved</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
