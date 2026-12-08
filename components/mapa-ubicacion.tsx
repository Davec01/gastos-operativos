"use client"

// Mapa liviano de solo lectura: arma la vista con imágenes de OpenStreetMap
// (sin librerías) y pone el punto del vehículo en el centro. Las imágenes las
// descarga el celular directamente; el formulario no espera a que carguen.
import { MapPin, ExternalLink } from "lucide-react"

const TAM = 256 // tamaño de cada imagen del mapa en px
const ZOOM = 16

function aPixeles(lat: number, lon: number, zoom: number) {
  const n = 2 ** zoom
  const latRad = (lat * Math.PI) / 180
  const x = ((lon + 180) / 360) * n * TAM
  const y = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n * TAM
  return { x, y, n }
}

export function MapaUbicacion({ lat, lon, alto = 170 }: { lat: number; lon: number; alto?: number }) {
  const { x, y, n } = aPixeles(lat, lon, ZOOM)
  const tx0 = Math.floor(x / TAM)
  const ty0 = Math.floor(y / TAM)

  const imagenes: { key: string; src: string; left: number; top: number }[] = []
  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) {
      const tx = (((tx0 + dx) % n) + n) % n
      const ty = ty0 + dy
      if (ty < 0 || ty >= n) continue
      imagenes.push({
        key: `${dx}:${dy}`,
        src: `https://tile.openstreetmap.org/${ZOOM}/${tx}/${ty}.png`,
        left: (tx0 + dx) * TAM - x,
        top: ty * TAM - y,
      })
    }
  }

  const urlGoogle = `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`

  return (
    <div className="flex flex-col gap-2">
      <div
        className="relative w-full overflow-hidden rounded-xl bg-[#e8e7ef]"
        style={{ height: alto }}
        role="img"
        aria-label={`Mapa con la última ubicación del vehículo (${lat.toFixed(5)}, ${lon.toFixed(5)})`}
      >
        {imagenes.map((im) => (
          <img
            key={im.key}
            src={im.src}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            draggable={false}
            width={TAM}
            height={TAM}
            className="pointer-events-none absolute max-w-none select-none"
            style={{ left: `calc(50% + ${im.left}px)`, top: `calc(50% + ${im.top}px)` }}
          />
        ))}
        {/* Punto del vehículo */}
        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full drop-shadow-[0_2px_3px_rgba(12,0,62,.45)]">
          <MapPin className="h-9 w-9 fill-vt-navy text-white" strokeWidth={1.6} aria-hidden="true" />
        </span>
        <a
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noopener noreferrer"
          className="absolute bottom-0 right-0 rounded-tl-md bg-white/85 px-1.5 py-0.5 text-[10px] text-vt-body"
        >
          © OpenStreetMap
        </a>
      </div>
      <a
        href={urlGoogle}
        target="_blank"
        rel="noopener noreferrer"
        className="flex h-11 items-center justify-center gap-2 rounded-xl border-[1.5px] border-vt-line bg-white text-sm font-semibold text-vt-navy active:scale-[0.99]"
      >
        <ExternalLink className="h-4 w-4" aria-hidden="true" />
        Ver en Google Maps
      </a>
    </div>
  )
}
