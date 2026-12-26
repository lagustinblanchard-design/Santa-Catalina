'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { COOKIE_CONSENT_KEY, COOKIE_CONSENT_EVENT } from '@/lib/consent'

export default function CookieBanner() {
  const [visible, setVisible] = useState(false)
  const aviso = useRef<HTMLDivElement>(null)

  useEffect(() => {
    try {
      if (!localStorage.getItem(COOKIE_CONSENT_KEY)) setVisible(true)
    } catch {
      // localStorage no disponible (modo privado, etc.) — no mostramos el banner
    }
  }, [])

  // Alto del aviso en --alto-cookies, para que lo que va fijo abajo (BotonAnotate) quede encima y
  // no tapado.
  useEffect(() => {
    const el = aviso.current
    if (!visible || !el) return
    const raiz = document.documentElement
    const ro = new ResizeObserver(() => raiz.style.setProperty('--alto-cookies', `${el.offsetHeight}px`))
    ro.observe(el)
    return () => { ro.disconnect(); raiz.style.removeProperty('--alto-cookies') }
  }, [visible])

  function accept() {
    try {
      localStorage.setItem(COOKIE_CONSENT_KEY, 'accepted')
    } catch {
      // ignorar — el banner se vuelve a mostrar en la próxima visita, no es crítico
    }
    // Habilita Analytics (components/Analytics.tsx) en esta misma carga, sin
    // esperar a un refresh — Analytics escucha este evento además de leer
    // localStorage en su propio mount.
    window.dispatchEvent(new Event(COOKIE_CONSENT_EVENT))
    setVisible(false)
  }

  if (!visible) return null

  return (
    <div
      ref={aviso}
      className="fixed inset-x-0 bottom-0 z-50 px-4 py-4 sm:px-6 print:hidden"
      style={{ background: '#2E2A26' }}
      role="region"
      aria-label="Aviso de cookies"
    >
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 sm:flex-row sm:justify-between">
        <p className="text-sm" style={{ color: '#D8D2C7' }}>
          Usamos cookies propias y, si aceptás, cookies de medición y publicidad de Meta (Facebook e Instagram). Más información en nuestra{' '}
          <Link href="/privacidad" className="underline" style={{ color: '#fff' }}>
            Política de privacidad
          </Link>.
        </p>
        <button
          onClick={accept}
          className="shrink-0 rounded-full px-6 py-2 text-sm font-bold text-white transition-opacity hover:opacity-90"
          style={{ backgroundColor: '#AA1120' }}
        >
          Aceptar
        </button>
      </div>
    </div>
  )
}
