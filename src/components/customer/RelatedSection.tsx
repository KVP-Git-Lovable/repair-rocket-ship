import type { ReactNode } from "react";
import { format, parseISO } from "date-fns";

export const formatDate = (value: string | null | undefined) => (value ? format(parseISO(value), "d MMM yyyy") : "—");

interface Props {
  title: string;
  action?: ReactNode;
  query: { isLoading: boolean; error: unknown };
  isEmpty: boolean;
  emptyText: string;
  children: ReactNode;
}

/** Card holding one related list on the customer record. */
export default function RelatedSection({ title, action, query, isEmpty, emptyText, children }: Props) {
  return (
    <div className="bg-card rounded-lg border">
      <div className="px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold text-sm text-foreground">{title}</h2>
        <div className="flex items-center gap-2">{action}</div>
      </div>
      {query.isLoading ? (
        <div className="p-8 text-center text-sm text-muted-foreground">Loading...</div>
      ) : query.error ? (
        <div className="p-8 text-center text-sm text-destructive">Could not load: {(query.error as Error).message}</div>
      ) : isEmpty ? (
        <div className="p-8 text-center text-sm text-muted-foreground">{emptyText}</div>
      ) : (
        children
      )}
    </div>
  );
}
