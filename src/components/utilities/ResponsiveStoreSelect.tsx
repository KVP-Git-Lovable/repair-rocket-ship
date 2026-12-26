import * as React from "react";
import { Check, ChevronsUpDown, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  SearchableSelect,
  type SearchableSelectOption,
} from "@/components/ui/searchable-select";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

type ResponsiveStoreSelectProps = {
  options: SearchableSelectOption[];
  value: string;
  onValueChange: (value: string) => void;
  onOpenChange?: (open: boolean) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  disabled?: boolean;
  className?: string;
};

function matchesQuery(option: SearchableSelectOption, query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [option.label, option.subtitle, option.value]
    .filter(Boolean)
    .some((entry) => entry!.toLowerCase().includes(q));
}

export function ResponsiveStoreSelect({
  options,
  value,
  onValueChange,
  onOpenChange,
  placeholder = "Select location",
  searchPlaceholder = "Search Location...",
  emptyMessage = "No locations found.",
  disabled = false,
  className,
}: ResponsiveStoreSelectProps) {
  const isMobile = useIsMobile();
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const rootRef = React.useRef<HTMLDivElement>(null);
  const deferredSearch = React.useDeferredValue(search);

  const handleOpenChange = React.useCallback(
    (next: boolean) => {
      setOpen(next);
      if (!next) setSearch("");
      onOpenChange?.(next);
    },
    [onOpenChange]
  );

  const selectedOption = React.useMemo(
    () => options.find((o) => o.value === value),
    [options, value]
  );

  const filteredOptions = React.useMemo(() => {
    if (!deferredSearch.trim()) return options;
    return options.filter((o) => matchesQuery(o, deferredSearch));
  }, [options, deferredSearch]);

  React.useEffect(() => {
    if (!open) return;
    const closeOnOutsidePress = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        handleOpenChange(false);
      }
    };
    document.addEventListener("pointerdown", closeOnOutsidePress);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePress);
  }, [open, handleOpenChange]);

  if (!isMobile) {
    return (
      <SearchableSelect
        options={options}
        value={value}
        onValueChange={onValueChange}
        onOpenChange={onOpenChange}
        placeholder={placeholder}
        searchPlaceholder={searchPlaceholder}
        emptyMessage={emptyMessage}
        disabled={disabled}
        className={className}
      />
    );
  }

  const triggerLabel = selectedOption?.label || placeholder;

  return (
    <div ref={rootRef} className={cn("relative w-full", className)}>
      <Button
        type="button"
        variant="outline"
        role="combobox"
        aria-expanded={open}
        aria-label="Select location"
        disabled={disabled}
        onClick={() => handleOpenChange(true)}
        className={cn(
          "min-h-11 w-full touch-manipulation justify-between px-3 py-3 text-left font-normal",
          !selectedOption && "text-muted-foreground"
        )}
      >
        <span className="truncate">{triggerLabel}</span>
        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
      </Button>

      {open && (
        <div className="mt-2 overflow-hidden rounded-lg border bg-popover text-popover-foreground shadow-lg">
          <div className="border-b px-3 py-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={searchPlaceholder}
                className="h-11 pl-9"
                autoComplete="off"
              />
            </div>
          </div>

          <div
            className="max-h-[48dvh] overflow-y-auto overscroll-contain"
            style={{ WebkitOverflowScrolling: "touch", touchAction: "pan-y" }}
          >
            {filteredOptions.length > 0 ? (
              <div className="py-1">
                {filteredOptions.map((option) => {
                  const isSelected = option.value === value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => {
                        onValueChange(option.value);
                        handleOpenChange(false);
                      }}
                      className={cn(
                        "flex w-full touch-manipulation items-center gap-3 px-4 py-3 text-left transition-colors",
                        isSelected
                          ? "bg-accent text-accent-foreground"
                          : "text-foreground active:bg-accent/50"
                      )}
                    >
                      <Check
                        className={cn(
                          "h-4 w-4 shrink-0 text-primary",
                          isSelected ? "opacity-100" : "opacity-0"
                        )}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium">
                          {option.label}
                        </div>
                        {option.subtitle && (
                          <div className="truncate text-xs text-muted-foreground">
                            {option.subtitle}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="px-4 py-10 text-center text-sm text-muted-foreground">
                {emptyMessage}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
