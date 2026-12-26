import { useAuth } from "./useAuth";

/** HR users (admins, managers, roles with Employee edit access) manage everyone; others see their own records. */
export function useAttendanceRole() {
  const { isHr } = useAuth();
  return { isManager: isHr, isEmployee: !isHr };
}
