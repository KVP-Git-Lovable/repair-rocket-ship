import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

interface Props {
  title: string;
  summary?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

export default function CollapsibleSection({ title, summary, defaultOpen = false, children }: Props) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Collapsible open={open} onOpenChange={setOpen} className="bg-card rounded-lg border">
      <CollapsibleTrigger type="button" className="flex w-full items-center gap-3 px-4 py-3 text-left">
        <span className="font-semibold text-sm text-foreground shrink-0">{title}</span>
        <span className="flex-1 min-w-0 truncate text-right text-xs text-muted-foreground">{summary}</span>
        <ChevronDown size={16} className={cn("shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
      </CollapsibleTrigger>
      <CollapsibleContent className="border-t p-4 space-y-4">{children}</CollapsibleContent>
    </Collapsible>
  );
}
