/** Location-level restrictions are not used in this app: everyone sees every location. */
export function useStoreAccess() {
  return {
    accessibleStoreIds: new Set<string>(),
    isAdmin: true,
    loading: false,
    filterByStore: <T,>(data: T[]) => data,
    hasAccess: (_storeId: string) => true,
  };
}
