import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useAuth } from "@/contexts/AuthContext";
import { useFieldRules } from "@/hooks/useFieldRules";
import { supabase } from "@/integrations/supabase/client";

/** Company-wide Yes/No choices for field service. Only admins can change them. */
export default function FieldServiceRules() {
  const { user } = useAuth();
  const rules = useFieldRules();
  const { data: isAdmin = false } = useQuery({
    queryKey: ["is-app-admin", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("is_app_admin", { _user_id: user!.id });
      if (error) throw error;
      return data;
    },
  });

  const choices = [
    {
      question: "Can a case be closed without the customer's signature?",
      help: "No means a signature is needed to close. Cases fixed remotely are exempt.",
      value: rules.allowUnsigned,
      save: rules.setAllowUnsigned,
    },
    {
      question: "Must a remote fix be tried before a site visit is booked?",
      help: "Yes blocks booking until a remote attempt is logged. Planned maintenance and follow-ups after a check-in are exempt.",
      value: rules.requireRemoteFix,
      save: rules.setRequireRemoteFix,
    },
  ];

  return (
    <div className="space-y-3">
      <div>
        <h2 className="text-lg font-semibold">Field Service Rules</h2>
        <p className="text-sm text-muted-foreground">
          Choose how your company delivers service.{!isAdmin && " Only admins can change these."}
        </p>
      </div>
      <Card>
        <CardContent className="divide-y p-0">
          {choices.map((c) => (
            <div key={c.question} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-foreground">{c.question}</p>
                <p className="text-xs text-muted-foreground">{c.help}</p>
              </div>
              <RadioGroup
                aria-label={c.question}
                className="flex shrink-0 gap-4"
                disabled={!isAdmin}
                value={c.value ? "yes" : "no"}
                onValueChange={(v) =>
                  c.save(v === "yes").then(
                    () => toast.success("Setting saved"),
                    (e: Error) => toast.error(e.message),
                  )
                }
              >
                {["yes", "no"].map((option) => (
                  <label key={option} className="flex cursor-pointer items-center gap-1.5 text-sm">
                    <RadioGroupItem value={option} aria-label={option === "yes" ? "Yes" : "No"} />
                    {option === "yes" ? "Yes" : "No"}
                  </label>
                ))}
              </RadioGroup>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
