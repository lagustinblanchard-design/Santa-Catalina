'use client'

import { useEffect, useRef, useState } from 'react'

// Video corto "Qué es Santa Catalina" (≈40 s, sin sonido, con textos quemados).
// Corre en loop mientras está a la vista, en escritorio y en celular.
// Reemplaza en la home a la secuencia de scroll de 7 pantallas (TimelineStage),
// que se sentía poco fluida. Primer corte armado con material que ya está en
// public/ (vuelos de dron de la galería, foto del 29/07 e ilustraciones de
// timeline/) con scripts/video/corte.py. La toma del "antes" es una ilustración
// y lo dice en el video; el cierre usa el render con su rótulo de no contractual.
//
// Carga perezosa: el <video> no baja nada (preload="none") hasta que la sección
// está cerca de la pantalla; recién ahí elige la fuente (vertical en celular,
// horizontal en escritorio) y arranca sola, muda y en loop. Al salir de pantalla
// se pausa y al volver sigue. Con reduced-motion o conexión lenta queda el
// poster y el usuario la reproduce con los controles (también en loop).
type NetworkInformation = { saveData?: boolean; effectiveType?: string }

export default function VideoQueEs() {
  const sectionRef = useRef<HTMLElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    setIsMobile(window.matchMedia('(max-width: 767px)').matches)
  }, [])

  useEffect(() => {
    const section = sectionRef.current
    const video = videoRef.current
    if (!section || !video) return
    // React no siempre deja muted como atributo; Safari en iPhone lo exige
    // para dejar que el video arranque solo, así que lo fijamos acá.
    video.muted = true
    video.defaultMuted = true
    const nav = navigator as Navigator & { connection?: NetworkInformation }
    const conn = nav.connection
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const slow = conn?.saveData === true || conn?.effectiveType === 'slow-2g' || conn?.effectiveType === '2g'

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (!reduce && !slow) video.play().catch(() => {})
        } else {
          video.pause()
        }
      },
      { threshold: 0.4 },
    )
    io.observe(section)
    return () => io.disconnect()
  }, [isMobile])

  const src = isMobile ? '/video/que-es-santa-catalina-mobile.mp4' : '/video/que-es-santa-catalina.mp4'
  const poster = isMobile ? '/video/que-es-santa-catalina-mobile-poster.jpg' : '/video/que-es-santa-catalina-poster.jpg'

  function skipToLotes() {
    document.getElementById('proyecto')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section ref={sectionRef} id="que-es" className="py-16 sm:py-24" style={{ background: '#2E2A26' }}>
      <div className="mx-auto max-w-6xl px-6">
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.3em]" style={{ color: 'rgba(242,236,224,0.6)' }}>
          En 40 segundos
        </p>
        <h2 className="mb-8 text-3xl font-black text-white sm:text-5xl" style={{ letterSpacing: '-0.02em' }}>
          ¿Qué es Santa Catalina?
        </h2>
        <div
          className="mx-auto overflow-hidden rounded-2xl bg-black"
          style={isMobile ? { aspectRatio: '9/16', maxWidth: 420 } : { aspectRatio: '16/9' }}
        >
          <video
            key={src}
            ref={videoRef}
            className="h-full w-full object-cover"
            src={src}
            poster={poster}
            preload="none"
            muted
            loop
            playsInline
            controls
            aria-label="Video de 40 segundos, en loop y sin sonido, que explica qué es el loteo Santa Catalina: el campo antes, la obra de redes y calles con vuelos reales de dron, cómo quedó en octubre, los servicios y su avance, y el parque proyectado."
          />
        </div>
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={skipToLotes}
            className="rounded-full border px-5 py-2.5 text-xs font-bold uppercase tracking-wider transition-colors hover:bg-white/10"
            style={{ borderColor: 'rgba(242,236,224,0.35)', color: '#F2ECE0' }}
          >
            Seguir al proyecto ↓
          </button>
        </div>
      </div>
    </section>
  )
}
