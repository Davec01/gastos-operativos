"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Plus, Trash2, FileText, Utensils, Bed, Car, AlertCircle, AlertTriangle, ShieldX, Loader2, Check, CalendarDays, Bus, MapPin, Send, Upload, X,
} from "lucide-react"
import { cn } from "@/lib/utils"
import {
  VtCard, VtFieldLabel, VtNotice, VtSectionTitle, vtInputClass, vtPrimaryButtonClass,
} from "@/components/ui/vt"
import { MapaUbicacion } from "@/components/mapa-ubicacion"

// ────────────────────────────────────────────────────────────────────────────────
// Tipos y constantes
// ────────────────────────────────────────────────────────────────────────────────

type TipoGasto = "alimentacion" | "hospedaje" | "peajes" | "otros"

interface ArchivoAdjunto {
  nombre: string
  tipo: "pdf" | "image"
  base64: string
}

interface GastoOperativo {
  id: string
  tipo: TipoGasto | ""
  valorTotal?: string
  archivo?: ArchivoAdjunto
}

const ADMIN_PIN = "2039625899"

const TIPOS_GASTO: { value: TipoGasto; label: string; icon: any }[] = [
  { value: "alimentacion", label: "Alimentación", icon: Utensils },
  { value: "hospedaje", label: "Hospedaje", icon: Bed },
  { value: "peajes", label: "Peajes", icon: Car },
  { value: "otros", label: "Otros imprevistos", icon: AlertCircle },
]

// ────────────────────────────────────────────────────────────────────────────────
/** Helpers */
// ────────────────────────────────────────────────────────────────────────────────

function nuevoGasto(): GastoOperativo {
  return { id: String(Date.now()), tipo: "" }
}

async function convertirArchivoABase64(file: File): Promise<ArchivoAdjunto | null> {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => {
      const base64 = reader.result as string
      // Remover el prefijo "data:application/pdf;base64," o "data:image/jpeg;base64,"
      const base64Data = base64.split(",")[1]

      // Determinar el tipo de archivo
      const esPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")
      const tipo: "pdf" | "image" = esPdf ? "pdf" : "image"

      resolve({
        nombre: file.name,
        tipo,
        base64: base64Data,
      })
    }
    reader.onerror = () => resolve(null)
    reader.readAsDataURL(file)
  })
}
// Fecha de hoy en la hora local del dispositivo (toISOString usa UTC y de noche daba el día siguiente)
function fechaLocalHoy() {
  const hoy = new Date()
  return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`
}
function iniciales(nombre: string) {
  return nombre.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("") || "?"
}
function parseMonto(s?: string) {
  if (!s) return 0
  const n = Number.parseFloat(s)
  return Number.isFinite(n) ? n : 0
}
function getTelegramIdFallback(): string | null {
  try {
    // Telegram WebApp
    const tg = (window as any)?.Telegram?.WebApp?.initDataUnsafe?.user?.id
    if (tg) return String(tg)
    // Querystring
    const url = new URL(window.location.href)
    const q = url.searchParams.get("telegram_id")
    if (q) return q
  } catch {}
  return null
}

const fmtCOP = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0, // cambia a 2 si quieres centavos
})
function formatCOP(v?: string | number | null) {
  if (v === null || v === undefined || v === "") return "—"
  const n = Number.parseFloat(String(v))
  return Number.isFinite(n) ? fmtCOP.format(n) : "—"
}

// ────────────────────────────────────────────────────────────────────────────────
/** Campos específicos por tipo */
// ────────────────────────────────────────────────────────────────────────────────

function CamposEspecificos({
  gasto,
  index,
  actualizar,
}: {
  gasto: GastoOperativo
  index: number
  actualizar: (campo: keyof GastoOperativo, valor: string | boolean | ArchivoAdjunto | undefined) => void
}) {
  const inputArchivoRef = useRef<HTMLInputElement>(null)
  const idValor = `valor-${gasto.id}`
  const idArchivo = `archivo-${gasto.id}`

  const handleArchivoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) {
      actualizar("archivo", undefined)
      return
    }

    const esPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")
    if (!esPdf) {
      alert("Solo se permiten archivos PDF.")
      e.target.value = ""
      actualizar("archivo", undefined)
      return
    }

    const archivo = await convertirArchivoABase64(file)
    if (archivo) {
      actualizar("archivo", archivo)
    }
  }

  const quitarArchivo = () => {
    actualizar("archivo", undefined)
    if (inputArchivoRef.current) inputArchivoRef.current.value = ""
  }

  if (!gasto.tipo) return null

  return (
    <>
      <div>
        <VtFieldLabel htmlFor={idValor}>Valor total facturas</VtFieldLabel>
        <div className="flex h-[50px] items-center gap-1.5 rounded-xl border-[1.5px] border-vt-line bg-white px-3 transition focus-within:border-vt-navy focus-within:ring-2 focus-within:ring-vt-navy/15">
          <span className="text-[15px] font-semibold text-vt-muted">$</span>
          <input
            id={idValor}
            type="number"
            inputMode="numeric"
            step="1"
            min="0"
            placeholder="65000"
            value={gasto.valorTotal || ""}
            onChange={(e) => actualizar("valorTotal", e.target.value)}
            className="w-full min-w-0 flex-1 bg-transparent text-[17px] font-semibold text-vt-ink outline-none placeholder:text-base placeholder:font-normal placeholder:text-[#9a98b0]"
            required
          />
        </div>
        <span className="mt-1.5 block text-xs font-semibold text-vt-ok">{formatCOP(gasto.valorTotal || 0)}</span>
      </div>

      <div className="flex flex-col gap-2.5">
        <span className="text-sm font-semibold text-vt-ink">Factura / soporte (PDF)</span>
        {gasto.archivo && (
          <div className="flex items-center gap-3 rounded-xl bg-vt-okbg p-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-white text-vt-ok">
              <FileText className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="min-w-0 flex-1 truncate text-sm font-semibold text-vt-oktext">{gasto.archivo.nombre}</span>
            <button
              type="button"
              aria-label={`Quitar archivo del gasto ${index + 1}`}
              onClick={quitarArchivo}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-vt-oktext"
            >
              <X className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
          </div>
        )}
        <label
          htmlFor={idArchivo}
          className="flex h-[50px] cursor-pointer items-center justify-center gap-2 rounded-xl border-[1.5px] border-vt-line bg-white text-[15px] font-semibold text-vt-navy active:scale-[0.99]"
        >
          <Upload className="h-[18px] w-[18px]" aria-hidden="true" />
          {gasto.archivo ? "Cambiar PDF" : "Seleccionar PDF"}
        </label>
        <input
          ref={inputArchivoRef}
          id={idArchivo}
          type="file"
          accept=".pdf,application/pdf"
          onChange={handleArchivoChange}
          className="sr-only"
        />
      </div>
    </>
  )
}

// ────────────────────────────────────────────────────────────────────────────────
/** Tarjeta de gasto */
// ────────────────────────────────────────────────────────────────────────────────

function GastoCard({
  gasto,
  index,
  sinTipo,
  onEliminar,
  onActualizar,
}: {
  gasto: GastoOperativo
  index: number
  sinTipo: boolean
  onEliminar: (id: string) => void
  onActualizar: (id: string, campo: keyof GastoOperativo, valor: string | boolean | ArchivoAdjunto | undefined) => void
}) {
  const actualizar = (campo: keyof GastoOperativo, valor: string | boolean | ArchivoAdjunto | undefined) => onActualizar(gasto.id, campo, valor)

  return (
    <VtCard className={cn("flex flex-col gap-4 transition", sinTipo && "ring-2 ring-vt-warn/60")}>
      <div className="flex items-center justify-between">
        <span className="font-display text-[17px] font-extrabold text-vt-ink">Gasto #{index + 1}</span>
        <button
          type="button"
          onClick={() => onEliminar(gasto.id)}
          aria-label={`Eliminar gasto ${index + 1}`}
          className="flex h-11 w-11 items-center justify-center rounded-xl border-[1.5px] border-[#f2c4a6] bg-vt-warnbg text-vt-warn active:scale-95"
        >
          <Trash2 className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>
      </div>

      <div>
        <span className="mb-2 block text-sm font-semibold text-vt-ink">Tipo de gasto</span>
        <div role="radiogroup" aria-label={`Tipo del gasto ${index + 1}`} className="grid grid-cols-2 gap-2">
          {TIPOS_GASTO.map((tipo) => {
            const Icon = tipo.icon
            const sel = gasto.tipo === tipo.value
            return (
              <button
                key={tipo.value}
                type="button"
                role="radio"
                aria-checked={sel}
                onClick={() => actualizar("tipo", tipo.value)}
                className={cn(
                  "flex min-h-16 min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl px-1.5 py-2 text-[13px] leading-tight transition active:scale-[0.98]",
                  sel
                    ? "border-2 border-vt-navy bg-[#f4f2fc] font-bold text-vt-navy"
                    : "border-[1.5px] border-vt-line bg-white font-semibold text-vt-body",
                )}
              >
                <Icon className={cn("h-5 w-5", sel ? "text-vt-navy" : "text-vt-muted")} aria-hidden="true" />
                {tipo.label}
              </button>
            )
          })}
        </div>
        {sinTipo && (
          <p className="mt-2.5 flex items-center gap-1.5 rounded-lg bg-vt-warnbg px-3 py-2 text-[13px] font-semibold text-vt-warntext">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            Seleccione el tipo de gasto
          </p>
        )}
      </div>

      <CamposEspecificos gasto={gasto} index={index} actualizar={actualizar} />
    </VtCard>
  )
}

// ────────────────────────────────────────────────────────────────────────────────
/** Componente principal */
// ────────────────────────────────────────────────────────────────────────────────

interface UbicacionVehiculo {
  lat: number | null
  lon: number | null
  placa: string | null
  timestamp: string | null
  vehiculo_nombre?: string
}

export function GastosOperativosForm() {
  const [gastosOperativos, setGastosOperativos] = useState<GastoOperativo[]>([])
  const [empleado, setEmpleado] = useState<string>("")
  const [conductorPin, setConductorPin] = useState<string>("")
  const [ubicacionVehiculo, setUbicacionVehiculo] = useState<UbicacionVehiculo | null>(null)
  const [cargandoVehiculo, setCargandoVehiculo] = useState<boolean>(false)

  // Estado para validación de usuario registrado
  const [usuarioRegistrado, setUsuarioRegistrado] = useState<boolean | null>(null) // null = cargando
  const [validandoUsuario, setValidandoUsuario] = useState<boolean>(true)

  // Estado para modo admin
  const [isAdmin, setIsAdmin] = useState<boolean>(false)
  const [conductores, setConductores] = useState<{ nombre: string; pin: string }[]>([])

  // Fecha del gasto (default hoy)
  const [fechaGasto, setFechaGasto] = useState<string>(fechaLocalHoy())
  const [fechaTexto, setFechaTexto] = useState<string>("")

  // Avisos de validación al enviar (sin gastos o gasto sin tipo)
  const [avisoEnvio, setAvisoEnvio] = useState<string | null>(null)
  const [marcarSinTipo, setMarcarSinTipo] = useState<boolean>(false)

  useEffect(() => {
    setFechaTexto(new Date().toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long" }))
  }, [])

  // Estado para prevenir doble envío
  const [enviando, setEnviando] = useState<boolean>(false)

  // Carga (o recarga) la ubicación del vehículo asociado a un PIN/telegram_id dado.
  // Se usa tanto para el conductor que abre su propio formulario como para el
  // conductor que el admin selecciona en el dropdown.
  const cargarUbicacionVehiculo = async (pinVehiculo: string) => {
    setCargandoVehiculo(true)
    setUbicacionVehiculo(null)
    try {
      const rVehiculo = await fetch(`/api/vehiculo-ubicacion?telegram_id=${encodeURIComponent(pinVehiculo)}`)
      if (rVehiculo.ok) {
        const dataVehiculo = await rVehiculo.json()
        if (dataVehiculo.success && dataVehiculo.ubicacion) {
          setUbicacionVehiculo({
            lat: dataVehiculo.ubicacion.lat,
            lon: dataVehiculo.ubicacion.lon,
            placa: dataVehiculo.placa,
            timestamp: dataVehiculo.ubicacion.timestamp,
            vehiculo_nombre: dataVehiculo.vehiculo_nombre,
          })
          console.log(`✅ Ubicación del vehículo cargada: Placa ${dataVehiculo.placa}`)
        } else {
          console.warn(`⚠️ No se encontró vehículo asociado (PIN ${pinVehiculo})`)
        }
      }
    } catch (eVehiculo) {
      console.error("Error obteniendo ubicación del vehículo:", eVehiculo)
    } finally {
      setCargandoVehiculo(false)
    }
  }

  // Cuando el admin selecciona un conductor en el dropdown, recarga el
  // vehículo/GPS asociado a ESE conductor (no al PIN del admin).
  const handleSeleccionarConductor = (nombreSeleccionado: string) => {
    setEmpleado(nombreSeleccionado)
    const conductor = conductores.find((c) => c.nombre === nombreSeleccionado)
    const pin = conductor?.pin || ""
    setConductorPin(pin)
    if (pin) {
      cargarUbicacionVehiculo(pin)
    } else {
      setUbicacionVehiculo(null)
    }
  }

  // Validar usuario registrado y autocompletar empleado
  useEffect(() => {
    const pin = getTelegramIdFallback()

    // Si no hay telegram_id, el usuario no está autorizado
    if (!pin) {
      setUsuarioRegistrado(false)
      setValidandoUsuario(false)
      return
    }

    ;(async () => {
      try {
        // PASO 1: Validar si el usuario está registrado en usuarios_registrados
        setValidandoUsuario(true)
        const validacionRes = await fetch(`/api/validar-usuario-registrado?telegram_id=${encodeURIComponent(pin)}`)
        const validacionData = await validacionRes.json()

        if (!validacionData.registrado) {
          console.warn(`🚫 Usuario con telegram_id ${pin} NO está registrado`)
          setUsuarioRegistrado(false)
          setValidandoUsuario(false)
          return // No continuar si no está registrado
        }

        // Usuario está registrado
        setUsuarioRegistrado(true)
        setValidandoUsuario(false)
        console.log(`✅ Usuario registrado: ${validacionData.nombre}`)

        // PASO 2: Buscar empleado o cargar lista si es admin
        if (pin === ADMIN_PIN) {
          setIsAdmin(true)
          const rLista = await fetch(`/api/usuario-por-pin?listar=true`)
          const jLista = await rLista.json()
          setConductores(jLista?.conductores || [])
          console.log(`✅ Admin detectado, conductores cargados: ${jLista?.conductores?.length}`)
          // El admin no tiene vehículo propio: el GPS del vehículo se carga
          // cuando seleccione un conductor (ver handleSeleccionarConductor).
        } else {
          const r = await fetch(`/api/usuario-por-pin?pin=${encodeURIComponent(pin)}`)
          const j = await r.json()
          const nombre = (j?.empleado || "").trim()
          if (nombre) {
            setEmpleado(nombre)
            console.log(`✅ Empleado encontrado por PIN: ${nombre}`)
          } else {
            if (validacionData.nombre) {
              setEmpleado(validacionData.nombre)
              console.log(`✅ Usando nombre de BD local: ${validacionData.nombre}`)
            } else {
              console.warn(`⚠️ No se encontró empleado con PIN: ${pin}`)
            }
          }

          // PASO 3: Obtener ubicación del vehículo propio del conductor
          setConductorPin(pin)
          await cargarUbicacionVehiculo(pin)
        }
      } catch (e) {
        console.error("Error en validación/carga inicial:", e)
        setUsuarioRegistrado(false)
        setValidandoUsuario(false)
      }
    })()
  }, [])

  const agregarGasto = () => setGastosOperativos((prev) => [...prev, nuevoGasto()])
  const eliminarGasto = (id: string) => setGastosOperativos((prev) => prev.filter((g) => g.id !== id))
  const actualizarGasto = (id: string, campo: keyof GastoOperativo, valor: string | boolean | ArchivoAdjunto | undefined) => {
    setGastosOperativos((prev) => prev.map((g) => (g.id === id ? { ...g, [campo]: valor } : g)))
  }

  const totalGeneralNum = useMemo(() => {
    return gastosOperativos.reduce((acc, g) => {
      return acc + parseMonto(g.valorTotal)
    }, 0)
  }, [gastosOperativos])

  const handleSubmit: React.FormEventHandler<HTMLFormElement> = async (e) => {
    e.preventDefault()

    // Prevenir doble envío
    if (enviando) return

    if (!empleado.trim()) {
      alert("No se detectó el empleado. Verifica Telegram o escribe tu nombre.")
      return
    }

    // Debe haber al menos un gasto y todos con tipo seleccionado
    if (gastosOperativos.length === 0) {
      setAvisoEnvio("Agrega al menos un gasto operativo antes de enviar.")
      window.scrollTo({ top: 0, behavior: "smooth" })
      return
    }
    if (gastosOperativos.some((g) => !g.tipo)) {
      setMarcarSinTipo(true)
      setAvisoEnvio("Selecciona el tipo de cada gasto antes de enviar.")
      window.scrollTo({ top: 0, behavior: "smooth" })
      return
    }
    setAvisoEnvio(null)
    setMarcarSinTipo(false)

    setEnviando(true)
  
    // 1) Detectar telegram_id (del WebApp o querystring)
    const tgId = getTelegramIdFallback()
  
    // 2) Consultar FastAPI por la última ubicación
    let loc: { lat: number|null; lon: number|null; ts: string|null; fresh: boolean } =
      { lat: null, lon: null, ts: null, fresh: false }
  
    if (tgId) {
      try {
        const rLoc = await fetch(
          `/api/ultima-ubicacion?telegram_id=${encodeURIComponent(tgId)}&max_age_min=60`,
          { headers: { Accept: "application/json" } }
        );
        if (rLoc.ok) loc = await rLoc.json()
      } catch (e) {
        console.error("No se pudo obtener última ubicación:", e)
      }
    }
  
    // 3) Enviar TODO a tu API interna
    try {
      const res = await fetch("/api/gastos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          telegram_id: tgId ? Number(tgId) : null,
          // PIN del conductor dueño del vehículo (puede ser distinto de telegram_id
          // cuando el admin llena el formulario en nombre de un conductor).
          vehiculo_telegram_id: conductorPin ? Number(conductorPin) : (tgId ? Number(tgId) : null),
          empleado,
          gastosOperativos,
          fecha_gasto: fechaGasto,
          ubicacion: {
            lat: loc.lat, lon: loc.lon, ts: loc.ts, fresh: loc.fresh
          }
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        console.error("❌ Error:", data)
        alert(data?.error || "Error al guardar")
        return
      }

      // Notificar al bot a través de la API proxy (evita CORS)
      // CRÍTICO: Hacer esto ANTES del alert porque el WebView de Telegram puede
      // interrumpir las promesas pendientes cuando se muestra el alert o se hace reload
      let botNotificado = false

      // DEBUG: Log para verificar que llegamos a esta sección
      console.log("🔍 DEBUG - Verificando condiciones para notificar al bot:")
      console.log("  - data.success:", data.success)
      console.log("  - data.ubicaciones:", data.ubicaciones)
      console.log("  - tgId:", tgId)

      if (data.success && data.ubicaciones && data.ubicaciones.length > 0 && tgId) {
        const idUbicacion = data.ubicaciones[0].id_ubicacion
        console.log("🔄 Notificando al bot con id_ubicacion:", idUbicacion)

        // Usar Promise.allSettled para asegurar que ambas llamadas se intenten
        // incluso si una falla, y esperar a que AMBAS terminen
        const botPromises = [
          // 1. Activar modo formulario en el bot
          fetch("/api/notificar-bot", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "set_pending_ubicacion",
              telegram_id: parseInt(tgId),
              id_ubicacion: idUbicacion
            }),
          }).then(async r => {
            const d = await r.json()
            console.log("📥 set_pending_ubicacion:", d)
            return { action: "set_pending", ...d }
          }).catch(e => {
            console.error("❌ set_pending_ubicacion falló:", e)
            return { action: "set_pending", ok: false, error: String(e) }
          }),

          // 2. Solicitar ubicación al usuario
          fetch("/api/notificar-bot", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "solicitar_ubicacion",
              telegram_id: parseInt(tgId)
            }),
          }).then(async r => {
            const d = await r.json()
            console.log("📥 solicitar_ubicacion:", d)
            return { action: "solicitar", ...d }
          }).catch(e => {
            console.error("❌ solicitar_ubicacion falló:", e)
            return { action: "solicitar", ok: false, error: String(e) }
          })
        ]

        // Esperar a que AMBAS promesas se resuelvan (éxito o error)
        const results = await Promise.allSettled(botPromises)
        console.log("📊 Resultados de notificación al bot:", results)

        // Verificar si al menos set_pending_ubicacion tuvo éxito
        const setPendingResult = results[0]
        if (setPendingResult.status === 'fulfilled' && setPendingResult.value?.ok) {
          botNotificado = true
          console.log("✅ Bot notificado correctamente con id_ubicacion")
        } else {
          console.warn("⚠️ No se pudo notificar set_pending_ubicacion al bot")
        }
      } else {
        console.warn("⚠️ Condiciones no cumplidas para notificar al bot:", {
          success: data.success,
          ubicaciones: data.ubicaciones,
          ubicacionesLength: data.ubicaciones?.length,
          tgId
        })
      }

      // AHORA mostrar mensaje y recargar (después de que las promesas terminaron)
      const mensajeExtra = botNotificado
        ? "📍 Ahora envía tu ubicación GPS desde Telegram."
        : "📍 Envía tu ubicación desde Telegram dentro de 10 minutos."

      alert(`✅ Gastos guardados para ${empleado}. Filas: ${data.inserted}.\n\n${mensajeExtra}`)

      // Recargar la página para resetear todo el formulario
      window.location.reload()
    } catch (err: any) {
      console.error("❌ Error de red:", err?.message)
      alert("No fue posible enviar el formulario")
      setEnviando(false) // Solo resetear si hay error para permitir reintentar
    }
  }
  

  // ── Piezas de presentación ────────────────────────────────────────────────
  const contenedor = (children: React.ReactNode, subtitulo?: React.ReactNode) => (
    <div className="mx-auto flex min-h-[var(--tg-viewport-stable-height,100dvh)] max-w-md flex-col bg-vt-bg">
      <header className="flex items-center justify-between border-b border-[#e4e5ee] bg-white px-4 py-2.5">
        <img src="/viacotur.png" alt="Viacotur S.A. – Transporte especial y de carga" className="h-10 w-auto" />
        <span className="rounded-full bg-vt-soft px-2.5 py-1.5 text-xs font-semibold text-vt-navy">Gastos operativos</span>
      </header>
      <section className="flex flex-col gap-1 bg-vt-navy px-5 pb-[18px] pt-4 text-white">
        {fechaTexto && <span className="text-[13px] capitalize text-vt-lavender">{fechaTexto}</span>}
        <h1 className="font-display text-2xl font-extrabold leading-tight">Gastos operativos</h1>
        {subtitulo && <span className="text-[13px] text-vt-lavender">{subtitulo}</span>}
      </section>
      {children}
    </div>
  )

  // Pantalla de carga mientras se valida el usuario
  if (validandoUsuario) {
    return contenedor(
      <div className="p-4">
        <VtCard className="flex flex-col items-center gap-3 p-8 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-vt-navy" aria-hidden="true" />
          <p className="text-[15px] text-vt-body">Validando acceso...</p>
        </VtCard>
      </div>,
    )
  }

  // Pantalla de acceso restringido si el usuario no está registrado
  if (usuarioRegistrado === false) {
    return contenedor(
      <div className="p-4">
        <VtCard className="flex flex-col items-center gap-3 p-6 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-50">
            <ShieldX className="h-8 w-8 text-red-600" aria-hidden="true" />
          </div>
          <h2 className="font-display text-[22px] font-extrabold text-vt-ink">Acceso restringido</h2>
          <p className="text-[15px] leading-snug text-vt-body">
            Tu cuenta de Telegram <strong>no está registrada</strong> en el sistema. Para acceder al formulario de gastos
            operativos debes estar registrado como usuario autorizado.
          </p>
          <div className="flex w-full gap-2.5 rounded-xl bg-vt-warnbg px-3.5 py-3 text-left">
            <AlertTriangle className="mt-0.5 h-[18px] w-[18px] shrink-0 text-vt-warn" aria-hidden="true" />
            <div className="text-xs leading-snug text-vt-warntext">
              <strong className="block text-[#7a2a08]">¿Necesitas acceso?</strong>
              Contacta al administrador del sistema para solicitar tu registro.
            </div>
          </div>
        </VtCard>
      </div>,
    )
  }

  return contenedor(
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-3.5 p-4 pb-0">
      {avisoEnvio && (
        <VtNotice tone="warn">
          <span className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            {avisoEnvio}
          </span>
        </VtNotice>
      )}

      {/* ── Conductor y fecha ───────────────────────────────────────────── */}
      <VtSectionTitle>Conductor y fecha</VtSectionTitle>
      <VtCard className="flex flex-col gap-4">
        {isAdmin ? (
          <div>
            <VtFieldLabel htmlFor="conductor">Conductor</VtFieldLabel>
            <Select value={empleado} onValueChange={handleSeleccionarConductor}>
              <SelectTrigger
                id="conductor"
                className="h-[50px] w-full rounded-xl border-[1.5px] border-vt-line bg-white px-3.5 text-base text-vt-ink data-[placeholder]:text-[#9a98b0]"
              >
                <SelectValue placeholder="Seleccionar conductor..." />
              </SelectTrigger>
              <SelectContent className="max-h-72 overflow-y-auto rounded-xl border-vt-line bg-white">
                {conductores.map((c, i) => (
                  <SelectItem key={c.pin || `conductor-${i}`} value={c.nombre} className="min-h-11 text-[15px]">
                    {c.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : (
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-vt-navy font-display text-lg font-bold text-white">
              {iniciales(empleado)}
            </div>
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-xs font-medium text-vt-muted">Conductor</span>
              <span className="break-words text-base font-bold text-vt-ink">{empleado || "Cargando conductor..."}</span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-vt-ok">
                <Check className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden="true" />
                Usuario validado desde Telegram
              </span>
            </div>
          </div>
        )}
        <div>
          <VtFieldLabel htmlFor="fecha-gasto">Fecha del gasto</VtFieldLabel>
          <div className="relative">
            <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-vt-muted" aria-hidden="true" />
            <input
              id="fecha-gasto"
              type="date"
              value={fechaGasto}
              max={fechaLocalHoy()}
              onChange={(e) => setFechaGasto(e.target.value)}
              className={`${vtInputClass} min-w-0 appearance-none pl-9`}
              required
            />
          </div>
        </div>
      </VtCard>

      {/* ── Vehículo ────────────────────────────────────────────────────── */}
      {(cargandoVehiculo || ubicacionVehiculo || !isAdmin || conductorPin) && <VtSectionTitle>Vehículo asignado</VtSectionTitle>}
      {cargandoVehiculo && (
        <VtNotice tone="info">
          <span className="flex items-center gap-2.5 font-semibold">
            <Loader2 className="h-[18px] w-[18px] shrink-0 animate-spin" aria-hidden="true" />
            Cargando información del vehículo...
          </span>
        </VtNotice>
      )}

      {ubicacionVehiculo && !cargandoVehiculo && (
        <VtCard className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-vt-navy">
              <Bus className="h-[22px] w-[22px] text-white" aria-hidden="true" />
            </div>
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-base font-bold tracking-wide text-vt-ink">{ubicacionVehiculo.placa}</span>
              {ubicacionVehiculo.vehiculo_nombre && (
                <span className="break-words text-[13px] text-vt-muted">{ubicacionVehiculo.vehiculo_nombre}</span>
              )}
            </div>
          </div>
          {Number.isFinite(ubicacionVehiculo.lat) && Number.isFinite(ubicacionVehiculo.lon) && (
            <MapaUbicacion lat={ubicacionVehiculo.lat as number} lon={ubicacionVehiculo.lon as number} />
          )}
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-xs text-vt-muted">
            <span>
              Última actualización:{" "}
              <strong className="font-semibold text-vt-body">
                {ubicacionVehiculo.timestamp
                  ? new Date(ubicacionVehiculo.timestamp).toLocaleString("es-CO", { dateStyle: "short", timeStyle: "short" })
                  : "N/A"}
              </strong>
            </span>
            {Number.isFinite(ubicacionVehiculo.lat) && Number.isFinite(ubicacionVehiculo.lon) && (
              <span className="font-mono">
                {ubicacionVehiculo.lat?.toFixed(5)}, {ubicacionVehiculo.lon?.toFixed(5)}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 rounded-[10px] bg-vt-okbg px-3 py-2.5 text-vt-oktext">
            <MapPin className="h-4 w-4 shrink-0 text-vt-ok" aria-hidden="true" />
            <span className="text-xs font-semibold">La ubicación del vehículo se registrará con este gasto</span>
          </div>
        </VtCard>
      )}

      {!ubicacionVehiculo && !cargandoVehiculo && (!isAdmin || conductorPin) && (
        <VtNotice tone="warn">
          <span className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-[18px] w-[18px] shrink-0" aria-hidden="true" />
            No se encontró un vehículo asociado a tu usuario. El gasto se registrará sin ubicación del vehículo.
          </span>
        </VtNotice>
      )}

      {/* ── Gastos ──────────────────────────────────────────────────────── */}
      <VtSectionTitle>Gastos</VtSectionTitle>
      {gastosOperativos.length === 0 && (
        <VtCard className="flex flex-col items-center gap-1 px-4 py-5 text-center">
          <span className="text-[15px] font-bold text-vt-ink">Aún no hay gastos</span>
          <span className="text-[13px] text-vt-muted">Agrega cada gasto con su factura en PDF.</span>
        </VtCard>
      )}
      {gastosOperativos.map((gasto, index) => (
        <GastoCard
          key={gasto.id}
          gasto={gasto}
          index={index}
          sinTipo={marcarSinTipo && !gasto.tipo}
          onEliminar={eliminarGasto}
          onActualizar={actualizarGasto}
        />
      ))}

      <button
        type="button"
        onClick={() => { agregarGasto(); setAvisoEnvio(null) }}
        className="flex min-h-14 items-center justify-center gap-2 rounded-[14px] border-[1.5px] border-dashed border-vt-navy bg-white text-[15px] font-bold text-vt-navy active:scale-[0.99]"
      >
        <Plus className="h-5 w-5" strokeWidth={2.4} aria-hidden="true" />
        {gastosOperativos.length === 0 ? "Agregar gasto operativo" : "Agregar otro gasto"}
      </button>

      {/* ── Total + acciones (fijo abajo) ──────────────────────────────── */}
      <div className="sticky bottom-0 z-10 -mx-4 mt-auto flex flex-col gap-2.5 border-t border-[#e4e5ee] bg-white px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3">
        <div className="flex items-baseline justify-between">
          <span className="text-[13px] font-semibold text-vt-muted">Total general</span>
          <span className="break-all font-display text-[22px] font-extrabold text-vt-navy">{formatCOP(totalGeneralNum)}</span>
        </div>
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={() => { setGastosOperativos([]); setAvisoEnvio(null); setMarcarSinTipo(false) }}
            className="h-[54px] shrink-0 rounded-[14px] border-[1.5px] border-vt-line bg-white px-[18px] text-[15px] font-bold text-vt-body"
          >
            Cancelar
          </button>
          <button type="submit" disabled={enviando} className={vtPrimaryButtonClass}>
            {enviando ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                Enviando...
              </>
            ) : (
              <>
                Enviar
                <Send className="h-[18px] w-[18px]" strokeWidth={2.2} aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </div>
    </form>,
    isAdmin ? "Modo administrador" : empleado ? `Bienvenido, ${empleado}` : undefined,
  )
}
