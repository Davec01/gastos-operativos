import type { Metadata, Viewport } from 'next'
import { Archivo, Inter } from 'next/font/google'
// import './globals.css'
import "@/styles/globals.css"

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })
const archivo = Archivo({ subsets: ['latin'], weight: ['600', '700', '800'], variable: '--font-archivo', display: 'swap' })

// Celular / Telegram WebApp: ancho del dispositivo y zonas seguras (notch, barra inferior)
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0c003e',
}

export const metadata: Metadata = {
  title: 'Viacotur - Gastos operativos',
  description: 'Formulario de gastos operativos Viacotur S.A',
  generator: 'v0.app',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es" className={`${inter.variable} ${archivo.variable}`}>
      <body className="min-h-screen bg-vt-bg font-sans antialiased">
        {children}
      </body>
    </html>
  )
}
