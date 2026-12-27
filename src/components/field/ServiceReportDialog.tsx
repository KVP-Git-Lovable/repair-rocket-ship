import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Loader2, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import SignaturePad from "@/components/field/SignaturePad";
import { supabase } from "@/integrations/supabase/client";
import { buildServiceReport, fetchReportData } from "@/lib/serviceReport";

export default function ServiceReportDialog({ ticketId, onClose }: { ticketId: string; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [signature, setSignature] = useState<string | null>(null);

  // Rebuilt on every opening so the PDF matches the records as they are now
  const report = useQuery({
    queryKey: ["service-report", ticketId],
    gcTime: 0,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const data = await fetchReportData(ticketId);
      return { data, ...(await buildServiceReport(data)) };
    },
  });

  const sign = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase
        .from("case_closures")
        .update({ signature_data: signature, signed_by_name: name.trim(), signed_at: new Date().toISOString() })
        .eq("id", report.data!.data.closure.id)
        .is("signature_data", null)
        .select("id");
      if (error) throw error;
      if (!data.length) throw new Error("This case is already signed.");
    },
    onSuccess: () => toast.success("Signature saved"),
    onError: (e) => toast.error(e.message),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["case-closures"] });
      queryClient.invalidateQueries({ queryKey: ["service-report", ticketId] });
    },
  });

  const data = report.data?.data;
  const fileName = data ? `Service-Report-${data.ticket.ticket_number}.pdf` : "Service-Report.pdf";
  const file = report.data ? new File([report.data.blob], fileName, { type: "application/pdf" }) : null;
  const canShare = !!file && !!navigator.canShare?.({ files: [file] });

  const download = () => {
    const url = URL.createObjectURL(report.data!.blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  };

  const share = () =>
    navigator.share({ files: [file!], title: fileName }).catch((e: DOMException) => {
      if (e.name !== "AbortError") toast.error("Couldn't share. Download the PDF instead.");
    });

  const count = (stage: string) => data?.photos.filter((p) => p.stage === stage).length ?? 0;
  const items = data?.checklists.reduce((sum, c) => sum + c.ticket_checklist_items.length, 0) ?? 0;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Service Report{data ? `: ${data.ticket.ticket_number}` : ""}</DialogTitle>
          <DialogDescription>A PDF for the customer. It shows no prices or internal notes.</DialogDescription>
        </DialogHeader>

        {report.error && <p className="text-sm text-destructive">{report.error.message}</p>}
        {report.isFetching && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 size={14} className="animate-spin" /> Preparing report...</p>
        )}

        {data && !report.isFetching && (
          <>
            <ul className="text-sm text-foreground space-y-1">
              <li>Checklist items: {items}</li>
              <li>Parts used: {data.parts.length}</li>
              <li>Photos: {count("before")} before, {count("after")} after</li>
              <li>
                Signature: {data.closure.signature_data ? `signed by ${data.closure.signed_by_name}` : data.closure.closed_remotely ? "not needed, fixed remotely" : "not signed yet"}
              </li>
            </ul>
            {!!report.data!.missingPhotos && (
              <p role="alert" className="text-xs text-destructive">{report.data!.missingPhotos} photo(s) could not be loaded and are left out.</p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button className="gap-1.5" onClick={download}><Download size={14} /> Download PDF</Button>
              {canShare && <Button variant="outline" className="gap-1.5" onClick={share}><Share2 size={14} /> Share</Button>}
            </div>

            {!data.closure.signature_data && !data.closure.closed_remotely && (
              <div className="space-y-2 border-t pt-3">
                <p className="text-sm font-medium text-foreground">Get the customer's signature</p>
                <div className="space-y-1">
                  <Label htmlFor="sign-name" className="text-xs">Signer's name</Label>
                  <Input id="sign-name" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <SignaturePad onChange={setSignature} />
                <Button variant="outline" disabled={!signature || !name.trim() || sign.isPending} onClick={() => sign.mutate()}>
                  {sign.isPending ? "Saving..." : "Save signature"}
                </Button>
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
