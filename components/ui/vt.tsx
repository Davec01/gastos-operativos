"use client"

// Piezas visuales del rediseño Viacotur. Solo presentación: no contienen lógica de negocio.
import type React from "react"
import { ArrowLeft, Check, Lock } from "lucide-react"
import { cn } from "@/lib/utils"

export function VtCard({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("rounded-2xl bg-white p-4 shadow-[0_1px_2px_rgba(12,0,62,.06)]", className)}>{children}</div>
}

export function VtSectionTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="pb-1 text-xs font-bold uppercase tracking-wider text-vt-muted">{children}</h3>
}

export function VtFieldLabel({ htmlFor, children }: { htmlFor?: string; children: React.ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="mb-2 block text-sm font-semibold text-vt-ink">
      {children}
    </label>
  )
}

export const vtInputClass =
  "h-[50px] w-full rounded-xl border-[1.5px] border-vt-line bg-white px-3.5 text-base text-vt-ink outline-none transition focus:border-vt-navy focus:ring-2 focus:ring-vt-navy/15 disabled:cursor-not-allowed"

export function VtLockedField({ id, value, placeholder }: { id: string; value: string; placeholder?: string }) {
  return (
    <div className="flex h-[50px] items-center gap-2 rounded-xl bg-[#f1f1f6] px-3.5">
      <input
        id={id}
        value={value}
        placeholder={placeholder}
        readOnly
        disabled
        className="min-w-0 flex-1 cursor-not-allowed bg-transparent text-[15px] font-medium text-vt-body outline-none"
      />
      <Lock className="h-4 w-4 shrink-0 text-[#8a88a3]" aria-hidden="true" />
    </div>
  )
}

export function VtNotice({ tone, children }: { tone: "info" | "ok" | "error" | "warn"; children: React.ReactNode }) {
  const tones = {
    info: "bg-vt-soft text-vt-navy",
    ok: "bg-vt-okbg text-vt-oktext",
    error: "bg-red-50 text-red-700 border border-red-200",
    warn: "bg-vt-warnbg text-vt-warntext border border-[#f2c4a6]",
  }
  return <div className={cn("rounded-xl px-3.5 py-3 text-sm leading-snug", tones[tone])}>{children}</div>
}

/** Fila de casilla grande (checked = conforme). */
export function VtCheckRow({
  id,
  checked,
  onChange,
  label,
  hint,
}: {
  id: string
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
  hint?: string
}) {
  return (
    <button
      type="button"
      id={id}
      role="checkbox"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex min-h-[52px] w-full items-center gap-3 py-3 text-left"
    >
      <span
        className={cn(
          "flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-lg border-2 transition",
          checked ? "border-vt-ok bg-vt-ok" : "border-[#b9b6d3] bg-white",
        )}
      >
        {checked && <Check className="h-3.5 w-3.5 text-white" strokeWidth={3.2} aria-hidden="true" />}
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-[15px] font-semibold text-vt-ink">{label}</span>
        {hint && <span className="text-xs text-[#6b6886]">{hint}</span>}
      </span>
    </button>
  )
}

type Opcion = "conforme" | "no_conforme" | "no_aplica"

const OPCIONES: Record<Opcion, { label: string; on: string }> = {
  conforme: { label: "Conforme", on: "border-2 border-vt-ok bg-vt-okbg text-vt-oktext" },
  no_conforme: { label: "No conforme", on: "border-2 border-vt-warn bg-vt-warnbg text-vt-warntext" },
  no_aplica: { label: "No aplica", on: "border-2 border-vt-muted bg-[#ededf3] text-[#2b2840]" },
}

/** Grupo de botones grandes Conforme / No conforme / (No aplica). */
export function VtOptionGroup({
  label,
  hint,
  value,
  onChange,
  options,
}: {
  label: string
  hint?: string
  value: string
  onChange: (value: string) => void
  options: Opcion[]
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-col gap-2.5 py-3">
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-[15px] font-semibold text-vt-ink">{label}</span>
        {hint && <span className="text-xs text-[#6b6886]">{hint}</span>}
      </span>
      <div className={cn("grid gap-1.5", options.length === 3 ? "grid-cols-3" : "grid-cols-2")}>
        {options.map((op) => {
          const selected = value === op
          return (
            <button
              key={op}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(op)}
              className={cn(
                "min-h-11 min-w-0 rounded-[10px] px-1 py-1.5 text-[13px] font-semibold leading-tight transition",
                selected ? OPCIONES[op].on : "border-[1.5px] border-vt-line bg-white text-vt-body",
              )}
            >
              {OPCIONES[op].label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** Botonera inferior fija: Atrás (opcional) + acción principal. */
export function VtStepFooter({
  onBack,
  backDisabled,
  children,
}: {
  onBack?: () => void
  backDisabled?: boolean
  children: React.ReactNode
}) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 mt-6 flex gap-2.5 border-t border-[#e4e5ee] bg-white px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          disabled={backDisabled}
          aria-label="Atrás"
          className="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-[14px] border-[1.5px] border-vt-line bg-white text-vt-navy disabled:opacity-50"
        >
          <ArrowLeft className="h-5 w-5" strokeWidth={2.4} aria-hidden="true" />
        </button>
      )}
      {children}
    </div>
  )
}

export const vtPrimaryButtonClass =
  "flex h-[54px] flex-1 items-center justify-center gap-2 rounded-[14px] bg-vt-navy text-base font-bold text-white transition hover:bg-[#1b1464] disabled:cursor-not-allowed disabled:bg-[#b9b6d3]"
