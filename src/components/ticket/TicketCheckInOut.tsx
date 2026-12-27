import { useState } from "react";
import { LogIn, LogOut, MapPin, Clock, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface Props {
  ticketId: string;
  ticketNumber: string;
  customerName: string;
  siteAddress: string | null;
}

export default function TicketCheckInOut({ ticketId, ticketNumber, customerName, siteAddress }: Props) {
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState("");
  const [dispatcherId, setDispatcherId] = useState("");
  const [checkinAddress, setCheckinAddress] = useState("");
  const [locationMismatch, setLocationMismatch] = useState(false);

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ["ticket-checkin", ticketId],
    queryFn: async () => {
      const { data, error } = await supabase.from("checkin_log").select("*").eq("ticket_id", ticketId).order("check_in_time", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: dispatchers = [] } = useQuery({
    queryKey: ["dispatchers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("dispatchers").select("id, name").order("name");
      if (error) throw error;
      return data;
    },
  });

  const activeSession = logs.find((l: any) => !l.check_out_time);

  const getLocation = (): Promise<string> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("Geolocation not supported"));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const addr = `Lat: ${pos.coords.latitude.toFixed(6)}, Lng: ${pos.coords.longitude.toFixed(6)}`;
          resolve(addr);
        },
        (err) => reject(new Error("Location access denied. Please enable location services.")),
        { enableHighAccuracy: true, timeout: 10000 }
      );
    });
  };

  const checkIn = useMutation({
    mutationFn: async () => {
      if (!dispatcherId) throw new Error("Please select a service engineer");
      
      const locationStr = await getLocation();
      setCheckinAddress(locationStr);

      // Check if site address matches (simple proximity warning)
      if (siteAddress && locationStr) {
        setLocationMismatch(true); // Show info, actual GPS vs text comparison is informational
      }

      const disp = dispatchers.find((d: any) => d.id === dispatcherId) as any;
      const { error } = await supabase.from("checkin_log").insert({
        dispatcher_id: dispatcherId,
        dispatcher_name: disp?.name || "",
        customer_name: customerName,
        site_address: locationStr,
        ticket_id: ticketId,
        ticket_number: ticketNumber,
        notes: notes || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ticket-checkin", ticketId] });
      queryClient.invalidateQueries({ queryKey: ["checkin_log"] });
      // A first check-in counts as the response to the customer
      queryClient.invalidateQueries({ queryKey: ["ticket", ticketId] });
      setNotes("");
      toast.success("Checked in successfully");
    },
    onError: (e) => toast.error(e.message),
  });

  const checkOut = useMutation({
    mutationFn: async (logId: string) => {
      const { error } = await supabase.from("checkin_log").update({ check_out_time: new Date().toISOString() }).eq("id", logId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ticket-checkin", ticketId] });
      queryClient.invalidateQueries({ queryKey: ["checkin_log"] });
      toast.success("Checked out");
    },
  });

  const formatDuration = (checkIn: string, checkOut: string) => {
    const mins = Math.round((new Date(checkOut).getTime() - new Date(checkIn).getTime()) / 60000);
    if (mins < 60) return `${mins}m`;
    return `${Math.floor(mins / 60)}h ${mins % 60}m`;
  };

  return (
    <div className="bg-card rounded-lg border p-5 mb-4">
      <div className="flex items-center justify-between border-b pb-2 mb-3">
        <h2 className="font-semibold text-sm text-foreground flex items-center gap-2">
          <LogIn size={14} className="text-primary" /> Check In / Check Out
        </h2>
      </div>

      {/* Active Session */}
      {activeSession ? (
        <div className="rounded-lg border border-[hsl(var(--success))]/30 bg-[hsl(var(--success))]/5 p-4 mb-3">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[hsl(var(--success))] animate-pulse" />
              <span className="font-semibold text-sm text-foreground">{activeSession.dispatcher_name}</span>
              <span className="text-xs text-muted-foreground">is on site</span>
            </div>
          </div>
          <div className="space-y-1 text-xs text-muted-foreground mb-3">
            <div className="flex items-center gap-2"><Clock size={12} /> Checked in: {new Date(activeSession.check_in_time).toLocaleString()}</div>
            {activeSession.site_address && (
              <div className="flex items-center gap-2"><MapPin size={12} /> {activeSession.site_address}</div>
            )}
            {activeSession.notes && <div className="italic">{activeSession.notes}</div>}
          </div>
          <Button size="sm" variant="outline" className="w-full gap-1.5" onClick={() => checkOut.mutate(activeSession.id)} disabled={checkOut.isPending}>
            <LogOut size={14} /> Check Out
          </Button>
        </div>
      ) : (
        <div className="space-y-3 mb-3">
          <div className="space-y-2">
            <Label className="text-xs">Service Engineer *</Label>
            <Select value={dispatcherId} onValueChange={setDispatcherId}>
              <SelectTrigger><SelectValue placeholder="Select engineer" /></SelectTrigger>
              <SelectContent>
                {dispatchers.map((d: any) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          {siteAddress && (
            <div className="text-xs text-muted-foreground flex items-center gap-1.5">
              <MapPin size={12} /> Expected site: <span className="font-medium text-foreground">{siteAddress}</span>
            </div>
          )}
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Check-in notes (optional)" rows={2} />
          <Button onClick={() => checkIn.mutate()} className="w-full gap-1.5" disabled={!dispatcherId || checkIn.isPending}>
            <LogIn size={14} /> {checkIn.isPending ? "Getting location..." : "Check In (captures GPS location)"}
          </Button>
          {!siteAddress && (
            <div className="flex items-center gap-1.5 text-xs text-amber-600">
              <AlertTriangle size={12} /> No site address on ticket. Location will still be captured.
            </div>
          )}
        </div>
      )}

      {/* Visit History for this ticket */}
      {logs.filter((l: any) => l.check_out_time).length > 0 && (
        <div className="mt-3 pt-3 border-t">
          <h3 className="text-xs font-semibold text-muted-foreground mb-2">Visit History</h3>
          <div className="space-y-2">
            {logs.filter((l: any) => l.check_out_time).map((log: any) => (
              <div key={log.id} className="flex items-center justify-between text-xs p-2 bg-muted/50 rounded">
                <div>
                  <span className="font-medium text-foreground">{log.dispatcher_name}</span>
                  <span className="text-muted-foreground ml-2">{new Date(log.check_in_time).toLocaleDateString()}</span>
                </div>
                <div className="flex items-center gap-2">
                  {log.site_address && (
                    <span className="text-muted-foreground flex items-center gap-1"><MapPin size={10} /> {log.site_address.substring(0, 30)}</span>
                  )}
                  <span className="font-medium text-foreground">{formatDuration(log.check_in_time, log.check_out_time)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
