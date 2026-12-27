import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toJpeg } from "@/lib/images";
import { signedUrl } from "@/lib/storage";

const BUCKET = "service-photos";
const STAGES = [
  { value: "before", label: "Before" },
  { value: "after", label: "After" },
];

/** Before and after site photos for a ticket; they appear on the service report. */
export default function ServicePhotos({ ticketId }: { ticketId: string }) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const key = ["service-photos", ticketId];

  const { data: photos = [], error } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase.from("service_photos").select("*").eq("ticket_id", ticketId).order("created_at");
      if (error) throw error;
      return data;
    },
  });

  const upload = useMutation({
    mutationFn: async ({ stage, files }: { stage: string; files: File[] }) => {
      for (const file of files) {
        const { blob } = await toJpeg(file);
        const path = `${ticketId}/${stage}-${crypto.randomUUID()}.jpg`;
        const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg" });
        if (uploadError) throw uploadError;
        const { error } = await supabase.from("service_photos").insert({
          ticket_id: ticketId, stage, storage_path: path, file_url: await signedUrl(BUCKET, path), uploaded_by: user?.id,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => toast.success("Photo added"),
    onError: (e) => toast.error(e.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });

  const remove = useMutation({
    mutationFn: async (photo: { id: string; storage_path: string }) => {
      const { error } = await supabase.from("service_photos").delete().eq("id", photo.id);
      if (error) throw error;
      await supabase.storage.from(BUCKET).remove([photo.storage_path]);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key }),
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {error && <p className="text-xs text-destructive sm:col-span-2">Couldn't load photos. {error.message}</p>}
      {STAGES.map((stage) => {
        const mine = photos.filter((p) => p.stage === stage.value);
        const busy = upload.isPending && upload.variables?.stage === stage.value;
        return (
          <div key={stage.value} role="group" aria-label={`${stage.label} photos`} className="rounded-md border p-2.5">
            <p className="text-xs font-medium text-foreground mb-2">{stage.label} photos ({mine.length})</p>
            <div className="flex flex-wrap gap-2">
              {mine.map((photo, i) => (
                <div key={photo.id} className="relative h-16 w-16">
                  <a href={photo.file_url} target="_blank" rel="noopener noreferrer" className="block h-full w-full overflow-hidden rounded border">
                    <img src={photo.file_url} alt={`${stage.label} photo ${i + 1}`} className="h-full w-full object-cover" />
                  </a>
                  <button
                    type="button"
                    aria-label={`Remove ${stage.value} photo ${i + 1}`}
                    onClick={() => remove.mutate(photo)}
                    className="absolute -right-1.5 -top-1.5 rounded-full border bg-card p-0.5 text-destructive"
                  >
                    <X size={11} />
                  </button>
                </div>
              ))}
              <label className="flex h-16 w-16 cursor-pointer flex-col items-center justify-center gap-0.5 rounded border border-dashed text-[10px] text-muted-foreground hover:border-primary hover:text-primary focus-within:ring-2 focus-within:ring-ring">
                {busy ? <Loader2 size={16} className="animate-spin" /> : <Camera size={16} />}
                Add
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="sr-only"
                  aria-label={`Add ${stage.value} photo`}
                  disabled={upload.isPending}
                  onChange={(e) => {
                    const files = Array.from(e.target.files ?? []);
                    e.target.value = "";
                    if (files.length) upload.mutate({ stage: stage.value, files });
                  }}
                />
              </label>
            </div>
          </div>
        );
      })}
    </div>
  );
}
