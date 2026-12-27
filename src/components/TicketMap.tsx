import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { ExternalLink } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import SlaBadge from "@/components/ticket/SlaBadge";
import type { SlaTicket } from "@/lib/sla";

// Fix default marker icons
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

const priorityColors: Record<string, string> = {
  Critical: "#dc2626",
  High: "#ea580c",
  Medium: "#eab308",
  Low: "#22c55e",
};

const createColoredIcon = (color: string) => {
  return L.divIcon({
    className: "custom-marker",
    html: `<div style="background-color: ${color}; width: 24px; height: 24px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 6px rgba(0,0,0,0.3);"></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -12],
  });
};

interface Ticket extends SlaTicket {
  id: string;
  ticket_number: string;
  customer_name: string;
  issue: string;
  priority: string;
  dispatcher_name: string;
  location_address?: string;
  latitude?: number;
  longitude?: number;
  asset_name?: string;
  sla?: string;
  created_at?: string;
}

interface TicketMapProps {
  tickets: Ticket[];
}

export default function TicketMap({ tickets }: TicketMapProps) {
  const ticketsWithLocation = tickets.filter((t) => t.latitude && t.longitude);

  if (ticketsWithLocation.length === 0) {
    return (
      <div className="bg-card rounded-lg border p-12 text-center">
        <div className="text-muted-foreground text-sm">No tickets with location data. Add locations to tickets to see them on the map.</div>
      </div>
    );
  }

  const center: [number, number] = ticketsWithLocation.length > 0
    ? [Number(ticketsWithLocation[0].latitude), Number(ticketsWithLocation[0].longitude)]
    : [20.5937, 78.9629];

  return (
    <div className="bg-card rounded-lg border overflow-hidden relative z-0" style={{ height: "500px" }}>
      <MapContainer
        center={center}
        zoom={5}
        style={{ height: "100%", width: "100%" }}
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {ticketsWithLocation.map((ticket) => (
          <Marker
            key={ticket.id}
            position={[Number(ticket.latitude), Number(ticket.longitude)]}
            icon={createColoredIcon(priorityColors[ticket.priority] || priorityColors.Medium)}
          >
            <Popup>
              <div className="min-w-[220px]">
                <div className="flex items-center justify-between mb-2">
                  <a
                    href={`/tickets/${ticket.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-primary font-semibold text-sm hover:underline flex items-center gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {ticket.ticket_number}
                    <ExternalLink size={12} />
                  </a>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${
                    ticket.priority === "Critical" || ticket.priority === "High" ? "bg-red-100 text-red-700" :
                    ticket.priority === "Medium" ? "bg-yellow-100 text-yellow-700" : "bg-green-100 text-green-700"
                  }`}>{ticket.priority}</span>
                </div>
                <div className="font-medium text-sm mb-1">{ticket.issue}</div>
                <div className="text-xs text-gray-600 mb-1">{ticket.customer_name}</div>
                {ticket.asset_name && <div className="text-xs text-gray-600 mb-1">🔧 {ticket.asset_name}</div>}
                {ticket.location_address && <div className="text-xs text-gray-500 mb-1">📍 {ticket.location_address}</div>}
                {ticket.created_at && (
                  <div className="text-xs text-gray-500 mb-2">
                    📅 {new Date(ticket.created_at).toLocaleDateString()} · {formatDistanceToNow(new Date(ticket.created_at), { addSuffix: false })} old
                  </div>
                )}
                <div className="flex items-center justify-between text-xs pt-2 border-t border-gray-100">
                  <span className="text-gray-600">{ticket.dispatcher_name}</span>
                  <span className={`font-medium ${ticket.status === "Resolved" ? "text-green-600" : ticket.status === "Escalated" ? "text-red-600" : "text-blue-600"}`}>{ticket.status}</span>
                </div>
                {ticket.resolution_due_at && (
                  <div className="text-xs mt-1 text-gray-500">
                    SLA: <SlaBadge ticket={ticket} />
                  </div>
                )}
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}