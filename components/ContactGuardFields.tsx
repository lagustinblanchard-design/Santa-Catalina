'use client'

/**
 * Piezas de cliente de los frenos contra bots del formulario de contacto
 * (ver lib/contact-guard.ts). Se usan desde cualquier formulario que mande a /api/contact:
 *
 *   const guard = useContactGuard()
 *   ...
 *   body: JSON.stringify({ ...form, ...guard.payload() })
 *   ...
 *   <ContactGuardFields guard={guard} />
 *   // si el envío falla: guard.reset()
 */

import { useCallback, useEffect, useRef, useState } from 'react'

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
const TURNSTILE_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

type Turnstile = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string
  reset: (id: string) => void
  remove: (id: string) => void
}
declare global {
  interface Window { turnstile?: Turnstile }
}

let scriptPromise: Promise<void> | null = null
function loadTurnstile(): Promise<void> {
  if (window.turnstile) return Promise.resolve()
  scriptPromise ??= new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = TURNSTILE_SRC
    s.async = true
    s.onload = () => resolve()
    s.onerror = () => { scriptPromise = null; reject(new Error('Turnstile no cargó')) }
    document.head.appendChild(s)
  })
  return scriptPromise
}

export type ContactGuard = ReturnType<typeof useContactGuard>

export function useContactGuard() {
  const shownAt = useRef(0)
  const [website, setWebsite] = useState('')
  const [captcha, setCaptcha] = useState('')
  const [resetKey, setResetKey] = useState(0)

  useEffect(() => { shownAt.current = Date.now() }, [])

  const payload = useCallback(
    () => ({
      website,
      elapsedMs: shownAt.current ? Date.now() - shownAt.current : undefined,
      ...(TURNSTILE_SITE_KEY ? { captcha } : {}),
    }),
    [website, captcha]
  )

  // El token del captcha sirve una sola vez: después de cada envío hay que pedir otro.
  const reset = useCallback(() => {
    setCaptcha('')
    setResetKey((k) => k + 1)
  }, [])

  return { website, setWebsite, captcha, setCaptcha, resetKey, payload, reset }
}

export default function ContactGuardFields({ guard }: { guard: ContactGuard }) {
  return (
    <>
      {/* Campo trampa: fuera de pantalla, fuera del orden de tabulación y sin autocompletar.
          Una persona no lo ve; un bot que llena todo, sí. */}
      <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
        <label>
          No completar este campo
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={guard.website}
            onChange={(e) => guard.setWebsite(e.target.value)}
          />
        </label>
      </div>
      {TURNSTILE_SITE_KEY && <TurnstileWidget key={guard.resetKey} onToken={guard.setCaptcha} />}
    </>
  )
}

function TurnstileWidget({ onToken }: { onToken: (t: string) => void }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let id: string | undefined
    let cancelled = false
    loadTurnstile()
      .then(() => {
        if (cancelled || !ref.current || !window.turnstile) return
        id = window.turnstile.render(ref.current, {
          sitekey: TURNSTILE_SITE_KEY,
          // Sólo aparece si Cloudflare necesita que la persona haga algo; casi siempre es invisible.
          appearance: 'interaction-only',
          language: 'es',
          callback: (t: string) => onToken(t),
          'expired-callback': () => onToken(''),
          'error-callback': () => onToken(''),
        })
      })
      .catch((err) => console.error(err))
    return () => {
      cancelled = true
      if (id && window.turnstile) window.turnstile.remove(id)
    }
  }, [onToken])

  return <div ref={ref} />
}
