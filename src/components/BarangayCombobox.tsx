import { useState } from "react";
import { AlertTriangle, Check, ChevronsUpDown, MapPin, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { BarangayOption } from "@/types/civic";

interface BarangayComboboxProps {
  barangays: BarangayOption[];
  selectedBarangayId: number | null;
  selectedBarangayName: string;
  isManuallyOverridden: boolean;
  isOutOfBounds: boolean;
  onManualSelect: (barangay: BarangayOption) => void;
  onResetToPinned: () => void;
  labels: {
    autoDetected: string;
    manualOverride: string;
    outsideBarangays: string;
    selectPlaceholder: string;
    searchPlaceholder: string;
    noResults: string;
    changeLabel: string;
    resetLabel: string;
    subtext: string;
  };
}

export function BarangayCombobox({
  barangays,
  selectedBarangayId,
  selectedBarangayName,
  isManuallyOverridden,
  isOutOfBounds,
  onManualSelect,
  onResetToPinned,
  labels,
}: BarangayComboboxProps) {
  const [open, setOpen] = useState(false);

  return (
    <Card className="border-slate-200 bg-white py-0 shadow-none">
      <CardContent className="p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-start gap-2.5">
            <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <MapPin className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="truncate text-sm font-semibold text-slate-900">
                  {selectedBarangayName || labels.selectPlaceholder}
                </span>
                {selectedBarangayId !== null && !isManuallyOverridden && (
                  <Badge
                    variant="secondary"
                    className="h-5 bg-emerald-50 px-1.5 text-[10px] font-medium text-emerald-700"
                  >
                    {labels.autoDetected}
                  </Badge>
                )}
                {selectedBarangayId !== null && isManuallyOverridden && (
                  <Badge
                    variant="secondary"
                    className="h-5 bg-amber-50 px-1.5 text-[10px] font-medium text-amber-700"
                  >
                    {labels.manualOverride}
                  </Badge>
                )}
              </div>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {labels.subtext}
              </p>
            </div>
          </div>

          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                role="combobox"
                aria-expanded={open}
                className="h-8 shrink-0 gap-1 px-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"
              >
                {labels.changeLabel}
                <ChevronsUpDown className="h-3.5 w-3.5 opacity-60" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[290px] p-0" align="end">
              <Command>
                <CommandInput placeholder={labels.searchPlaceholder} />
                <CommandList className="max-h-[220px]">
                  <CommandEmpty>{labels.noResults}</CommandEmpty>
                  <CommandGroup>
                    {barangays.map((bgy) => (
                      <CommandItem
                        key={bgy.psgcCode}
                        value={bgy.name}
                        onSelect={() => {
                          onManualSelect(bgy);
                          setOpen(false);
                        }}
                      >
                        <Check
                          className={cn(
                            "mr-2 h-4 w-4 text-emerald-600",
                            selectedBarangayId === bgy.psgcCode
                              ? "opacity-100"
                              : "opacity-0"
                          )}
                        />
                        <span>{bgy.name}</span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </div>

        {/* Out-of-bounds warning badge when pin falls outside all 49 polygons */}
        {isOutOfBounds && selectedBarangayId === null && (
          <div className="mt-2.5 flex items-center">
            <Badge
              variant="outline"
              className="gap-1.5 border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800 whitespace-normal"
            >
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              {labels.outsideBarangays}
            </Badge>
          </div>
        )}

        {/* Reset override button when citizen manually overrode auto-detection */}
        {isManuallyOverridden && (
          <div className="mt-2 flex justify-end border-t border-slate-100 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onResetToPinned}
              className="h-7 gap-1.5 text-[11px] text-slate-700"
            >
              <RotateCcw className="h-3 w-3" />
              {labels.resetLabel}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
