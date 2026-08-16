"use client"

import * as React from "react"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { cn } from "@/lib/utils"

const DIAS = ["lu", "ma", "mi", "ju", "vi", "sá", "do"]

function toISODate(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

function isSameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

interface CalendarProps {
  value?: string
  onSelect: (isoDate: string) => void
  minDate?: Date
  className?: string
}

function Calendar({ value, onSelect, minDate, className }: CalendarProps) {
  const selectedDate = React.useMemo(() => {
    if (!value) return undefined
    const [y, m, d] = value.split("-").map(Number)
    if (!y || !m || !d) return undefined
    return new Date(y, m - 1, d)
  }, [value])

  const [viewDate, setViewDate] = React.useState(
    () => selectedDate ?? minDate ?? new Date()
  )

  const today = startOfDay(new Date())
  const min = minDate ? startOfDay(minDate) : undefined

  const year = viewDate.getFullYear()
  const month = viewDate.getMonth()

  const cells = React.useMemo(() => {
    const firstOfMonth = new Date(year, month, 1)
    const startWeekday = (firstOfMonth.getDay() + 6) % 7
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const daysInPrevMonth = new Date(year, month, 0).getDate()

    const result: { date: Date; currentMonth: boolean }[] = []

    for (let i = 0; i < startWeekday; i++) {
      const day = daysInPrevMonth - startWeekday + 1 + i
      result.push({ date: new Date(year, month - 1, day), currentMonth: false })
    }
    for (let d = 1; d <= daysInMonth; d++) {
      result.push({ date: new Date(year, month, d), currentMonth: true })
    }
    while (result.length < 42) {
      const day = result.length - (startWeekday + daysInMonth) + 1
      result.push({ date: new Date(year, month + 1, day), currentMonth: false })
    }
    return result
  }, [year, month])

  const rawMonthLabel = viewDate.toLocaleDateString("es-CL", {
    month: "long",
    year: "numeric",
  })
  const monthLabel = rawMonthLabel.charAt(0).toUpperCase() + rawMonthLabel.slice(1)

  const goToMonth = (offset: number) => {
    setViewDate(new Date(year, month + offset, 1))
  }

  const handleSelect = (date: Date) => {
    if (min && date < min) return
    onSelect(toISODate(date))
    setViewDate(date)
  }

  return (
    <div className={cn("w-[296px] select-none", className)}>
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => goToMonth(-1)}
          className="flex size-9 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors duration-200 hover:bg-primary/10 hover:text-primary active:scale-95"
          aria-label="Mes anterior"
        >
          <ChevronLeftIcon className="size-4" />
        </button>
        <span className="font-heading text-sm font-semibold text-foreground">
          {monthLabel}
        </span>
        <button
          type="button"
          onClick={() => goToMonth(1)}
          className="flex size-9 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors duration-200 hover:bg-primary/10 hover:text-primary active:scale-95"
          aria-label="Mes siguiente"
        >
          <ChevronRightIcon className="size-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-y-1">
        {DIAS.map((d) => (
          <div
            key={d}
            className="flex h-8 items-center justify-center text-xs font-medium text-muted-foreground"
          >
            {d}
          </div>
        ))}

        {cells.map(({ date, currentMonth }, i) => {
          const disabled = !!min && date < min
          const selected = !!selectedDate && isSameDay(date, selectedDate)
          const isToday = isSameDay(date, today)

          return (
            <div key={i} className="flex items-center justify-center">
              <button
                type="button"
                disabled={disabled}
                onClick={() => handleSelect(date)}
                aria-label={date.toLocaleDateString("es-CL", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
                aria-current={isToday ? "date" : undefined}
                aria-pressed={selected}
                className={cn(
                  "relative flex size-10 items-center justify-center rounded-full text-sm transition-colors duration-200",
                  currentMonth ? "text-foreground" : "text-muted-foreground/40",
                  disabled && "cursor-not-allowed opacity-30 hover:bg-transparent",
                  !disabled && "cursor-pointer",
                  !disabled && !selected && "hover:bg-primary/10 hover:text-primary active:scale-95",
                  selected &&
                    "bg-primary font-semibold text-primary-foreground shadow-[0_4px_16px_-4px_var(--color-primary)] hover:bg-primary",
                  !selected && isToday && "font-semibold text-primary"
                )}
              >
                {date.getDate()}
                {isToday && !selected && (
                  <span className="absolute bottom-1.5 size-1 rounded-full bg-primary" />
                )}
              </button>
            </div>
          )
        })}
      </div>

      <div className="mt-2 flex items-center justify-between border-t border-border pt-3">
        <button
          type="button"
          onClick={() => onSelect("")}
          className="cursor-pointer text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          Borrar
        </button>
        <button
          type="button"
          onClick={() => handleSelect(new Date())}
          className="cursor-pointer text-xs font-medium text-primary transition-colors hover:underline"
        >
          Hoy
        </button>
      </div>
    </div>
  )
}

export { Calendar, toISODate }
