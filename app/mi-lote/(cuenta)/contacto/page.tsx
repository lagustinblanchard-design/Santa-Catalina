import { SITE } from '@/lib/data'
import { loteElegido, type Busqueda } from '../datos'
import { FormConsulta } from '../../ui'

export default async function Contacto(props: Busqueda) {
  const { lote } = await loteElegido(props)
  if (!lote) return null
  const oficina = SITE.WA_NUMBER.replace(/\D/g, '')
  const agente = lote.agente?.whatsapp?.replace(/\D/g, '')
  return (
    <div className="space-y-4">
      <section className="space-y-2 rounded-xl bg-white p-5 text-sm">
        <h1 className="text-lg font-semibold">Contacto</h1>
        {lote.agente && agente && (
          <a className="block underline" href={`https://wa.me/${agente}`} target="_blank" rel="noopener noreferrer">
            WhatsApp de tu agente, {lote.agente.nombre}
          </a>
        )}
        <a className="block underline" href={`https://wa.me/${oficina}`} target="_blank" rel="noopener noreferrer">
          WhatsApp de la oficina
        </a>
        <a className="block underline" href={`mailto:${SITE.CONTACT_EMAIL}`}>{SITE.CONTACT_EMAIL}</a>
      </section>
      <section className="space-y-3 rounded-xl bg-white p-5">
        <h2 className="font-semibold">¿Algo no coincide?</h2>
        <p className="text-sm text-paye-gray-mid">Le llega directo a administración con tu lote ya identificado.</p>
        <FormConsulta loteId={lote.id} />
      </section>
    </div>
  )
}
