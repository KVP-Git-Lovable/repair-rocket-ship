import { Outlet } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export default function EmployeeLayout() {
  const { isHr, loading } = useAuth();
  if (loading) return <p className="text-sm text-muted-foreground">Loading...</p>;

  return (
    <div className="space-y-4">
      {!isHr && (
        <div role="status" className="flex items-start gap-3 rounded-lg border bg-accent p-3 text-sm text-accent-foreground">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            You can see only your own employee records. To manage everyone, ask an admin to give your role Edit access to
            Employee under Permission Sets.
          </p>
        </div>
      )}
      <Outlet />
    </div>
  );
}
