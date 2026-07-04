"use client"

import * as React from "react"
import { Combobox as ComboboxPrimitive } from "@base-ui/react/combobox"
import { ChevronDownIcon, SearchIcon, CheckIcon } from "lucide-react"

import { cn } from "@/lib/utils"

export interface ComboboxOption {
  value: string
  label: string
  disabled?: boolean
  note?: string
}

interface ComboboxProps {
  options: ComboboxOption[]
  value?: string
  onValueChange?: (value: string) => void
  placeholder?: string
  searchPlaceholder?: string
  emptyText?: string
  disabled?: boolean
  className?: string
  id?: string
}

function Combobox({
  options,
  value,
  onValueChange,
  placeholder = "Selecciona una opción",
  searchPlaceholder = "Buscar...",
  emptyText = "Sin resultados",
  disabled,
  className,
  id,
}: ComboboxProps) {
  const selected = options.find((o) => o.value === value) ?? null

  return (
    <ComboboxPrimitive.Root<ComboboxOption>
      items={options}
      value={selected}
      onValueChange={(item) => onValueChange?.(item?.value ?? "")}
      itemToStringLabel={(item) => item.label}
      itemToStringValue={(item) => item.value}
      isItemEqualToValue={(item, v) => item.value === v.value}
      disabled={disabled}
    >
      <ComboboxPrimitive.Trigger
        id={id}
        className={cn(
          "flex h-10 w-full items-center justify-between gap-1.5 rounded-lg border border-border bg-input/50 px-3 text-left text-base outline-none transition-colors hover:bg-input/70 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          className
        )}
      >
        <ComboboxPrimitive.Value>
          {(item: ComboboxOption | null) => (
            <span className={cn("flex-1 truncate", !item && "text-muted-foreground")}>
              {item?.label ?? placeholder}
            </span>
          )}
        </ComboboxPrimitive.Value>
        <ComboboxPrimitive.Icon
          render={<ChevronDownIcon className="pointer-events-none size-4 shrink-0 text-muted-foreground" />}
        />
      </ComboboxPrimitive.Trigger>

      <ComboboxPrimitive.Portal>
        <ComboboxPrimitive.Positioner side="bottom" sideOffset={4} align="start" className="isolate z-50">
          <ComboboxPrimitive.Popup className="w-(--anchor-width) min-w-48 origin-(--transform-origin) overflow-hidden rounded-lg bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95">
            <ComboboxPrimitive.InputGroup className="flex items-center gap-2 border-b border-border px-3">
              <SearchIcon className="size-4 shrink-0 text-muted-foreground" />
              <ComboboxPrimitive.Input
                placeholder={searchPlaceholder}
                className="h-10 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
            </ComboboxPrimitive.InputGroup>

            <ComboboxPrimitive.Empty className="px-3 py-6 text-center text-sm text-muted-foreground">
              {emptyText}
            </ComboboxPrimitive.Empty>

            <ComboboxPrimitive.List className="max-h-64 overflow-y-auto p-1">
              {(item: ComboboxOption) => (
                <ComboboxPrimitive.Item
                  key={item.value}
                  value={item}
                  disabled={item.disabled}
                  className={cn(
                    "relative flex w-full cursor-default items-center justify-between gap-2 rounded-md py-2 pr-2 pl-2.5 text-sm outline-hidden select-none",
                    "data-[highlighted]:bg-primary/10 data-[highlighted]:text-primary",
                    "data-[disabled]:pointer-events-none data-[disabled]:opacity-50"
                  )}
                >
                  <span className="flex flex-col">
                    <span>{item.label}</span>
                    {item.note && (
                      <span className="text-xs text-muted-foreground">{item.note}</span>
                    )}
                  </span>
                  <ComboboxPrimitive.ItemIndicator className="shrink-0">
                    <CheckIcon className="size-4 text-primary" />
                  </ComboboxPrimitive.ItemIndicator>
                </ComboboxPrimitive.Item>
              )}
            </ComboboxPrimitive.List>
          </ComboboxPrimitive.Popup>
        </ComboboxPrimitive.Positioner>
      </ComboboxPrimitive.Portal>
    </ComboboxPrimitive.Root>
  )
}

export { Combobox }
