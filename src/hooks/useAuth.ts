import { useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth as useSession } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

export interface UserProfile {
  id: string;
  username: string;
  full_name: string;
  email: string;
  role_id: string | null;
  role_name?: string;
  reports_to: string | null;
  status: string;
  profile_photo_url: string | null;
  face_baseline_url: string | null;
}

/**
 * Session plus the signed-in user's profile and role.
 * `isHr` mirrors the database rule `can_manage_hr`: admins, managers and
 * roles granted Employee edit access in Permission Sets.
 */
export function useAuth() {
  const session = useSession();
  const userId = session.user?.id;

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["auth-profile", userId],
    enabled: !!userId,
    queryFn: async () => {
      const [profileRes, rolesRes, hrRes] = await Promise.all([
        supabase.from("profiles").select("*, user_roles_master(name)").eq("id", userId!).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", userId!),
        supabase.rpc("can_manage_hr", { _user_id: userId! }),
      ]);
      const row = profileRes.data;
      const roles = (rolesRes.data ?? []).map((r) => r.role);
      const profile: UserProfile | null = row
        ? {
            ...row,
            username: row.username || row.full_name || row.email || "",
            role_name: row.user_roles_master?.name ?? roles[0],
          }
        : null;
      return { profile, isAdmin: roles.includes("admin"), isHr: hrRes.data === true };
    },
  });

  const refreshProfile = useCallback(async () => {
    await refetch();
  }, [refetch]);

  return {
    ...session,
    loading: session.loading || (!!userId && isLoading),
    profile: data?.profile ?? null,
    isAdmin: data?.isAdmin ?? false,
    isHr: data?.isHr ?? false,
    refreshProfile,
  };
}
