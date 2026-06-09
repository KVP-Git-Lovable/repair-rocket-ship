import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { PermissionAction } from "@/lib/modules";

interface PermissionRow {
  module_key: string;
  can_view: boolean;
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
  can_approve: boolean;
  can_export: boolean;
}

export function usePermissions() {
  const { user } = useAuth();
  const [permissions, setPermissions] = useState<PermissionRow[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!user) {
        setPermissions([]);
        setIsAdmin(false);
        setLoading(false);
        return;
      }
      setLoading(true);

      const [{ data: roleRow }, { data: profile }] = await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", user.id).eq("role", "admin").maybeSingle(),
        supabase.from("profiles").select("role_id").eq("id", user.id).maybeSingle(),
      ]);

      const admin = !!roleRow;
      let perms: PermissionRow[] = [];
      if (!admin && profile?.role_id) {
        const { data } = await supabase
          .from("role_permissions")
          .select("module_key, can_view, can_create, can_edit, can_delete, can_approve, can_export")
          .eq("role_id", profile.role_id);
        perms = data || [];
      }
      if (cancelled) return;
      setIsAdmin(admin);
      setPermissions(perms);
      setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const hasPermission = (moduleKey: string, action: PermissionAction = "view"): boolean => {
    if (isAdmin) return true;
    const p = permissions.find((x) => x.module_key === moduleKey);
    if (!p) {
      const parent = moduleKey.split(".")[0];
      if (parent !== moduleKey) {
        const pp = permissions.find((x) => x.module_key === parent);
        if (pp) return !!pp[`can_${action}` as keyof PermissionRow];
      }
      return false;
    }
    return !!p[`can_${action}` as keyof PermissionRow];
  };

  return { permissions, isAdmin, loading, hasPermission };
}
