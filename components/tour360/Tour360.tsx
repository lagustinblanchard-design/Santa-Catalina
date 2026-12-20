'use client'

// Tour 360 de un loteo: fotos esféricas del dron (o de una cámara 360) con cada lote
// dibujado encima en su lugar real y pintado según la disponibilidad en vivo del CRM.
// Los lotes no se marcan a mano: salen del plano + la posición, altura y rumbo de cada
// foto (lib/tour360/proyeccion.ts). Tocar un lote abre su ficha con WhatsApp.
//
// Photo Sphere Viewer se carga recién en el navegador (usa WebGL), por eso el import
// dinámico dentro del efecto. Con ?ajustar=1 aparecen controles para calzar el rumbo y la
// altura de cada foto con el plano; los números se copian a lib/tour360/index.ts.
import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import '@photo-sphere-viewer/core/index.css'
import '@photo-sphere-viewer/markers-plugin/index.css'
import '@photo-sphere-viewer/virtual-tour-plugin/index.css'
import type { Viewer } from '@photo-sphere-viewer/core'
import type { MarkerConfig, MarkersPlugin } from '@photo-sphere-viewer/markers-plugin'
import type { VirtualTourNode, VirtualTourPlugin } from '@photo-sphere-viewer/virtual-tour-plugin'
import { STATUS_LABELS, type LotStatus } from '@/lib/data'
import type { LotFeature } from '@/components/lot-scene/geometry'
import type { Panorama360 } from '@/lib/tour360/tipos'
import { direccionHacia, poligonoEnFoto } from '@/lib/tour360/proyeccion'

// Mismos colores que el mapa 3D (components/lot-scene/constants.ts), sin cargar deck.gl.
const COLOR: Record<LotStatus, string> = {
  DISPONIBLE: '#16a34a',
  RESERVADO: '#ca8a04',
  VENDIDO: '#dc2626',
  FIDEICOMISO: '#9333ea',
  NO_COMERCIALIZABLE: '#9ca3af',
}

const RAD = Math.PI / 180

type Ajuste = { rumbo: number; altura: number }

export type Tour360Props = {
  nombre: string
  lotes: LotFeature[]
  panoramas: Panorama360[]
  /** Panorama con el que arranca (?punto=). */
  puntoInicial?: string
  /** Lote a resaltar y mirar al entrar (?lote=). */
  loteInicial?: string
  /** Controles para calzar rumbo y altura (?ajustar=1). */
  ajustar?: boolean
  /** Ruta del mapa 3D del loteo, para "Ver en el mapa". */
  rutaMapa: string
  waNumber: string
  esEjemplo?: boolean
}

const etiqueta = (l: LotFeature) => `Manzana ${l.block} · Lote ${l.etiqueta ?? l.lot}`

function marcadores(pano: Panorama360, lotes: LotFeature[], resaltado?: string): MarkerConfig[] {
  return lotes.map((l) => {
    const color = COLOR[l.status]
    const activo = l.id === resaltado
    return {
      id: l.id,
      polygon: poligonoEnFoto(pano, l.polygon),
      svgStyle: {
        fill: activo ? 'rgba(255,255,255,0.45)' : `${color}59`,
        stroke: activo ? '#ffffff' : color,
        strokeWidth: activo ? '3px' : '1.2px',
        cursor: 'pointer',
      },
      tooltip: { content: `${etiqueta(l)} — ${STATUS_LABELS[l.status]}`, position: 'top center' },
      data: { lote: l.id },
    }
  })
}

function nodos(panos: Panorama360[], lotes: LotFeature[], resaltado?: string): VirtualTourNode[] {
  return panos.map((p) => ({
    id: p.id,
    panorama: p.foto,
    name: p.nombre,
    caption: p.fecha ? `${p.nombre} · foto del ${p.fecha.split('-').reverse().join('/')}` : p.nombre,
    sphereCorrection: p.inclinacion ? { roll: p.inclinacion * RAD } : undefined,
    // Los otros puntos del tour se ven en la foto donde están; tocarlos lleva ahí.
    links: panos
      .filter((o) => o.id !== p.id)
      .map((o) => {
        const d = direccionHacia(p, [o.lng, o.lat], o.altura)
        return { nodeId: o.id, position: { yaw: d.yaw, pitch: d.pitch } }
      }),
    markers: marcadores(p, lotes, resaltado),
  }))
}

export default function Tour360({
  nombre, lotes, panoramas, puntoInicial, loteInicial, ajustar, rutaMapa, waNumber, esEjemplo,
}: Tour360Props) {
  const contenedor = useRef<HTMLDivElement>(null)
  const viewerRef = useRef<Viewer | null>(null)
  const markersRef = useRef<MarkersPlugin | null>(null)
  const tourRef = useRef<VirtualTourPlugin | null>(null)
  const [actual, setActual] = useState(puntoInicial ?? panoramas[0]?.id)
  const [sel, setSel] = useState<string | null>(loteInicial ?? null)
  const [ajustes, setAjustes] = useState<Record<string, Ajuste>>({})
  const [error, setError] = useState(false)

  const porId = useMemo(() => new Map(lotes.map((l) => [l.id, l])), [lotes])

  // Panoramas con los ajustes de ?ajustar=1 aplicados (sin ajustes, los del archivo).
  const panos = useMemo(
    () => panoramas.map((p) => ({ ...p, ...ajustes[p.id] })),
    [panoramas, ajustes],
  )

  useEffect(() => {
    if (!contenedor.current || panoramas.length === 0) return
    let cancelado = false
    ;(async () => {
      try {
        const [{ Viewer }, { MarkersPlugin }, { VirtualTourPlugin }] = await Promise.all([
          import('@photo-sphere-viewer/core'),
          import('@photo-sphere-viewer/markers-plugin'),
          import('@photo-sphere-viewer/virtual-tour-plugin'),
        ])
        if (cancelado || !contenedor.current) return
        const inicio = panoramas.find((p) => p.id === puntoInicial) ?? panoramas[0]
        const lote = loteInicial ? porId.get(loteInicial) : undefined
        const mirar = lote ? direccionHacia(inicio, lote.position) : null

        const viewer = new Viewer({
          container: contenedor.current,
          defaultYaw: mirar?.yaw ?? 0,
          defaultPitch: mirar ? Math.max(mirar.pitch, -1.2) : -0.35,
          defaultZoomLvl: mirar ? 40 : 10,
          navbar: ['zoom', 'move', 'caption', 'fullscreen'],
          loadingTxt: 'Cargando la foto 360…',
          lang: {
            zoom: 'Zoom', zoomOut: 'Alejar', zoomIn: 'Acercar', moveUp: 'Arriba', moveDown: 'Abajo',
            moveLeft: 'Izquierda', moveRight: 'Derecha', fullscreen: 'Pantalla completa',
            loadError: 'No se pudo cargar la foto 360',
          },
          plugins: [
            [MarkersPlugin, {}],
            [VirtualTourPlugin, {
              positionMode: 'manual',
              renderMode: '2d',
              nodes: nodos(panoramas, lotes, loteInicial),
              startNodeId: inicio.id,
              preload: false,
            }],
          ],
        })
        viewerRef.current = viewer
        const markers = viewer.getPlugin<MarkersPlugin>(MarkersPlugin)
        const tour = viewer.getPlugin<VirtualTourPlugin>(VirtualTourPlugin)
        markersRef.current = markers
        tourRef.current = tour
        markers.addEventListener('select-marker', ({ marker }) => {
          const id = (marker.data as { lote?: string } | undefined)?.lote
          if (id) setSel(id)
        })
        tour.addEventListener('node-changed', ({ node }) => setActual(node.id))
        viewer.addEventListener('panorama-error', () => setError(true))
      } catch {
        setError(true)
      }
    })()
    return () => {
      cancelado = true
      viewerRef.current?.destroy()
      viewerRef.current = markersRef.current = tourRef.current = null
    }
    // El visor se arma una sola vez; los cambios de ajuste se aplican abajo sin recrearlo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Modo ajuste: redibujar los lotes del panorama actual con el rumbo/altura de prueba.
  useEffect(() => {
    if (!ajustar || !markersRef.current || !actual) return
    const p = panos.find((x) => x.id === actual)
    if (p) markersRef.current.setMarkers(marcadores(p, lotes, sel ?? undefined))
  }, [ajustar, panos, actual, lotes, sel])

  const lote = sel ? porId.get(sel) : undefined
  const panoActual = panos.find((p) => p.id === actual)

  if (panoramas.length === 0) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-center text-white">
        <div>
          <p className="text-2xl font-bold">Tour 360 de {nombre}</p>
          <p className="mt-2 text-white/70">Pronto: estamos sacando las fotos del barrio.</p>
          <Link href={rutaMapa} className="mt-4 inline-block rounded-full bg-white px-5 py-2 font-semibold text-gray-900">
            Ver el mapa 3D
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="relative h-full w-full">
      <div ref={contenedor} className="h-full w-full" />

      <div className="pointer-events-none absolute left-4 top-4 rounded-lg bg-black/70 px-4 py-3 text-white">
        <p className="text-lg font-bold">{nombre} en 360°</p>
        <p className="text-xs text-white/70">Tocá un lote para ver su ficha</p>
        {esEjemplo && <p className="mt-1 text-xs font-semibold text-amber-300">Foto de ejemplo: todavía no es la del dron</p>}
        <ul className="mt-2 space-y-0.5 text-xs">
          {(['DISPONIBLE', 'RESERVADO', 'VENDIDO'] as LotStatus[]).map((s) => (
            <li key={s} className="flex items-center gap-2">
              <span className="inline-block h-3 w-3 rounded-sm" style={{ background: COLOR[s] }} />
              {STATUS_LABELS[s]}
            </li>
          ))}
        </ul>
      </div>

      <Link href={rutaMapa} className="absolute right-4 top-4 rounded-full bg-black/70 px-4 py-2 text-sm font-semibold text-white">
        Mapa 3D
      </Link>

      {error && (
        <p className="absolute inset-x-0 top-20 mx-auto w-fit rounded bg-red-700 px-4 py-2 text-sm text-white">
          No se pudo cargar la foto 360.
        </p>
      )}

      {lote && (
        <div className="absolute bottom-16 right-4 w-72 rounded-lg bg-black/85 p-4 text-white">
          <button className="float-right text-white/60" onClick={() => setSel(null)} aria-label="Cerrar">✕</button>
          <p className="text-base font-bold">{etiqueta(lote)}</p>
          <p className="text-sm">{lote.sqm} m² · {lote.dims} m aprox.</p>
          <p className="text-sm font-semibold" style={{ color: COLOR[lote.status] }}>{STATUS_LABELS[lote.status]}</p>
          {lote.status === 'DISPONIBLE' && lote.price && (
            <p className="mt-1 text-lg font-bold">USD {lote.price.toLocaleString('es-AR')}</p>
          )}
          <div className="mt-3 flex flex-col gap-2">
            {lote.status === 'DISPONIBLE' && (
              <a
                href={`https://wa.me/${waNumber.replace(/\D/g, '')}?text=${encodeURIComponent(
                  `Hola, me interesa el lote ${lote.etiqueta ?? lote.lot} de la manzana ${lote.block} de ${nombre}. Lo vi en el tour 360.`,
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded bg-green-600 py-2 text-center text-sm font-semibold"
              >
                Consultar por WhatsApp
              </a>
            )}
            <Link href={`${rutaMapa}?lote=${lote.id}`} className="rounded border border-white/30 py-2 text-center text-sm">
              Ver en el mapa 3D
            </Link>
          </div>
        </div>
      )}

      {ajustar && panoActual && (
        <div className="absolute bottom-16 left-4 w-80 rounded-lg bg-white p-4 text-sm text-gray-900 shadow-lg">
          <p className="font-bold">Ajustar foto «{panoActual.nombre}»</p>
          <p className="mb-2 text-xs text-gray-600">
            Mové los controles hasta que los lotes calcen con la foto y copiá los números en
            lib/tour360/index.ts.
          </p>
          <label className="block">
            Rumbo: <b>{panoActual.rumbo.toFixed(1)}°</b>
            <input
              type="range" min={-180} max={180} step={0.5} value={panoActual.rumbo} className="w-full"
              onChange={(e) => setAjustes((a) => ({ ...a, [panoActual.id]: { rumbo: Number(e.target.value), altura: panoActual.altura } }))}
            />
          </label>
          <label className="mt-2 block">
            Altura: <b>{panoActual.altura} m</b>
            <input
              type="range" min={2} max={150} step={1} value={panoActual.altura} className="w-full"
              onChange={(e) => setAjustes((a) => ({ ...a, [panoActual.id]: { rumbo: panoActual.rumbo, altura: Number(e.target.value) } }))}
            />
          </label>
        </div>
      )}
    </div>
  )
}
