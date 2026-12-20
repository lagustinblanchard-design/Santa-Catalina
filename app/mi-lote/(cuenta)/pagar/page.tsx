import { SITE } from '@/lib/data'
import { usd } from '@/lib/mi-lote'
import { loteElegido, type Busqueda } from '../datos'

export default async function Pagar(props: Busqueda) {
  const { lote } = await loteElegido(props)
  if (!lote) return null
  const wa = SITE.WA_NUMBER.replace(/\D/g, '')
  const texto = encodeURIComponent(`Hola, quiero pagar la cuota de la manzana ${lote.mz}, lote ${lote.lote}. ¿Me pasan los datos?`)
  return (
    <div className="space-y-4">
      <section className="space-y-3 rounded-xl bg-white p-5">
        <h1 className="text-lg font-semibold">Cómo pagar</h1>
        {lote.proxima_cuota ? (
          <p>
            Tu próxima cuota es la {lote.proxima_cuota.nro}, de <strong>{usd(lote.proxima_cuota.monto_usd)}</strong>.
          </p>
        ) : (
          <p>No tenés cuotas pendientes en este lote.</p>
        )}
        <p className="text-sm">Pedile a administración los datos para pagar y mandá el comprobante por el mismo chat.</p>
        <a
          href={`https://wa.me/${wa}?text=${texto}`}
          className="block rounded-lg bg-paye-red px-4 py-3 text-center font-semibold text-white"
          rel="noopener noreferrer"
          target="_blank"
        >
          Pedir los datos por WhatsApp
        </a>
      </section>
      <section className="rounded-xl border-2 border-paye-red bg-white p-5 text-sm">
        <p className="font-semibold">Cuidado con los pedidos de pago falsos</p>
        <p className="mt-1">
          Desarrollos Payé nunca cambia la cuenta para pagar por un mensaje. Si alguien te pide que pagues a otra cuenta,
          no pagues y confirmalo antes con administración, al número de esta página.
        </p>
      </section>
    </div>
  )
}
