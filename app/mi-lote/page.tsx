import { redirect } from 'next/navigation'
import { tokenActual } from '@/lib/mi-lote'
import { FormIngreso } from './ui'

export default async function Ingreso({ searchParams }: { searchParams: Promise<{ vencida?: string }> }) {
  if (await tokenActual()) redirect('/mi-lote/inicio')
  const { vencida } = await searchParams
  return (
    <div className="mx-auto max-w-sm space-y-6 pt-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">Entrá a ver tu lote</h1>
        <p className="text-sm text-paye-gray-mid">
          Cuánto pagaste, cuánto te falta, tus cuotas y tus recibos. Te mandamos un código para entrar, sin contraseñas.
        </p>
      </div>
      {vencida && <p className="rounded-lg bg-white p-3 text-sm">Tu sesión terminó. Pedí un código nuevo para volver a entrar.</p>}
      <FormIngreso />
      <p className="text-xs text-paye-gray-mid">
        ¿Compraste un lote y no podés entrar? Pedile acceso a tu agente o a administración: lo habilitan con tu DNI y tu WhatsApp.
      </p>
    </div>
  )
}
