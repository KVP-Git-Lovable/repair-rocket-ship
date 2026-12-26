import { Outlet, useLocation } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

// Pages whose records only HR may see; the database enforces this
const HR_ONLY = ["dashboard", "recruitment", "performance", "performance-reviews", "feedback", "offboarding", "regularization"];

export default function EmployeeLayout() {
  const { isHr, loading } = useAuth();
  const { pathname } = useLocation();
  if (loading) return <p className="text-sm text-muted-foreground">Loading...</p>;

  const blocked = !isHr && HR_ONLY.includes(pathname.split("/")[2]);

  return (
    <div className="space-y-4">
      {!isHr && (
        <div role="status" className="flex items-start gap-3 rounded-lg border bg-accent p-3 text-sm text-accent-foreground">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            {blocked ? "This page is for HR users only." : "You can see only your own profile, attendance, leave and training."} To
            manage everyone, ask an admin to give your role Edit access to Employee under Permission Sets.
          </p>
        </div>
      )}
      {!blocked && <Outlet />}
    </div>
  );
}
