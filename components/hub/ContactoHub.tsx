'use client'

// Formulario de contacto de Payé Desarrollos. Usa la misma ruta que el de Santa Catalina
// (/api/contact), marcando el sitio para que el mail diga de dónde vino. La ruta manda el mail y
// carga el lead en el CRM, que lo reparte entre los agentes.
//
// Con `lista` (el nombre del loteo) es la lista de espera: solo nombre y teléfono, para enterarse primero.
import { useState } from 'react'
import { PROYECTOS } from '@/lib/proyectos'
import ContactGuardFields, { useContactGuard } from '@/components/ContactGuardFields'
import { trackMeta } from '@/components/MetaPixel'
import { getStoredRef } from '@/lib/agents'
import { INTERES_TIERRA } from '@/lib/contact-interes'
import { LIMITS } from '@/lib/contact-limits'
import { getUtm } from '@/lib/pilu'

const OTROS = [INTERES_TIERRA, 'Otra consulta']

export default function ContactoHub({ lista }: { lista?: string }) {
  const [form, setForm] = useState({ name: '', phone: '', interest: lista ?? '', message: '' })
  const [estado, setEstado] = useState<'listo' | 'enviando' | 'enviado' | 'error'>('listo')
  const [aviso, setAviso] = useState<string | null>(null)
  // Frenos contra bots compartidos con el formulario de Santa Catalina (lib/contact-guard.ts).
  const guard = useContactGuard()

  const cambiar = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm({ ...form, [e.target.name]: e.target.value })

  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    setEstado('enviando')
    setAviso(null)
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // ref, utm y página: el CRM los guarda en el lead para saber de qué agente o campaña vino.
        body: JSON.stringify({
          ...form,
          sitio: 'paye-desarrollos',
          ref: getStoredRef(),
          utm: getUtm(),
          page: window.location.pathname,
          ...guard.payload(),
        }),
      })
      const data = await res.json().catch(() => null)
      // 429 (muchas seguidas) y 400 (un campo mal) traen un mensaje pensado para el visitante.
      if ((res.status === 429 || res.status === 400) && data?.error) setAviso(data.error)
      if (!res.ok || !data?.ok) throw new Error()
      // Quien propone una tierra no es un interesado en comprar: no cuenta para las campañas.
      if (form.interest !== INTERES_TIERRA) trackMeta('Lead', { content_name: form.interest || 'Contacto web' })
      setEstado('enviado')
    } catch {
      setEstado('error')
    } finally {
      guard.reset()
    }
  }

  if (estado === 'enviado') {
    return (
      <div role="status" className="rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-paye-gray-light/70">
        <p className="text-xl font-bold text-paye-graphite">¡{lista ? 'Listo' : 'Gracias'}, {form.name.trim().split(' ')[0]}!</p>
        <p className="mt-2 text-paye-gray-mid">
          {lista
            ? `Ya estás en la lista de ${lista}. Un asesor te va a contactar para contarte las novedades antes que a nadie.`
            : 'Recibimos tu consulta. Te vamos a escribir a la brevedad.'}
        </p>
      </div>
    )
  }

  const campo = 'mt-1 w-full rounded-lg border border-paye-gray-light bg-white px-3 py-2.5 text-paye-graphite outline-none focus:border-paye-red'
  return (
    <form onSubmit={enviar} className="relative space-y-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-paye-gray-light/70 sm:p-8">
      <ContactGuardFields guard={guard} />
      <label className="block text-sm font-semibold text-paye-graphite">
        Nombre y apellido
        <input name="name" required value={form.name} onChange={cambiar} autoComplete="name" maxLength={LIMITS.name} className={campo} />
      </label>
      <label className="block text-sm font-semibold text-paye-graphite">
        Teléfono / WhatsApp
        <input name="phone" required type="tel" value={form.phone} onChange={cambiar} autoComplete="tel" maxLength={LIMITS.phone} className={campo} />
      </label>
      {!lista && (
        <>
          <label className="block text-sm font-semibold text-paye-graphite">
            ¿Sobre qué querés consultar?
            <select name="interest" value={form.interest} onChange={cambiar} className={campo}>
              <option value="">Elegí una opción</option>
              {PROYECTOS.map((p) => <option key={p.slug} value={p.nombre}>{p.nombre}</option>)}
              {OTROS.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold text-paye-graphite">
            Mensaje (opcional)
            <textarea name="message" rows={4} value={form.message} onChange={cambiar} maxLength={LIMITS.message} className={campo} />
          </label>
        </>
      )}
      {estado === 'error' && <p role="alert" className="text-sm text-paye-red">{aviso ?? 'No se pudo enviar. Probá de nuevo en un rato.'}</p>}
      <button type="submit" disabled={estado === 'enviando'} className="w-full rounded-lg bg-paye-red px-5 py-3 font-bold text-white transition hover:brightness-110 disabled:opacity-60">
        {estado === 'enviando' ? 'Enviando…' : lista ? 'Anotarme' : 'Enviar consulta'}
      </button>
      {lista && <p className="text-xs text-paye-gray-mid">Usamos tus datos solo para contactarte por nuestros loteos.</p>}
    </form>
  )
}
