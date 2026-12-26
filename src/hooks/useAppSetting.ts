import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";

/** A company-wide setting stored in the database; `fallback` shows until one is saved. */
export function useAppSetting<T>(key: string, fallback: T): [T, (value: T) => Promise<void>] {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: ["app-setting", key],
    queryFn: async () => {
      const { data, error } = await supabase.from("app_settings").select("value").eq("key", key).maybeSingle();
      if (error) throw error;
      return (data?.value ?? null) as T | null;
    },
  });

  const save = async (value: T) => {
    const { error } = await supabase.from("app_settings").upsert({ key, value: value as unknown as Json });
    if (error) throw error;
    await queryClient.invalidateQueries({ queryKey: ["app-setting", key] });
  };

  return [data ?? fallback, save];
}
