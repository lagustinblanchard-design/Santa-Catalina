'use client'

// Botón "Anotate" fijo abajo, sólo en celular. Se esconde mientras el formulario (#contacto) está a la
// vista. Con el aviso de cookies abierto queda justo encima (--alto-cookies, components/CookieBanner.tsx).
import { useEffect, useState } from 'react'

export default function BotonAnotate() {
  const [enFormulario, setEnFormulario] = useState(false)

  useEffect(() => {
    const el = document.getElementById('contacto')
    if (!el) return
    const io = new IntersectionObserver(([e]) => setEnFormulario(e.isIntersecting), { rootMargin: '0px 0px -25% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <>
      {/* Lugar para que la barra no tape el final del pie. */}
      <div aria-hidden className="h-[76px] bg-paye-graphite sm:hidden" />
      <div
        className={`fixed inset-x-0 z-40 border-t border-paye-gray-light/70 bg-paye-bone/95 px-4 py-3 backdrop-blur transition-opacity sm:hidden print:hidden ${enFormulario ? 'pointer-events-none invisible opacity-0' : ''}`}
        style={{ bottom: 'var(--alto-cookies, 0px)' }}
      >
        <a href="#contacto" className="block rounded-lg bg-paye-red px-6 py-3 text-center font-bold text-white">
          Anotate y enterate primero
        </a>
      </div>
    </>
  )
}
