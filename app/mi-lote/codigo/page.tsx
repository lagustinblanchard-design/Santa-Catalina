import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { COOKIE_DOC } from '@/lib/mi-lote'
import { FormCodigo } from '../ui'

export default async function Codigo() {
  if (!(await cookies()).get(COOKIE_DOC)) redirect('/mi-lote')
  return (
    <div className="mx-auto max-w-sm space-y-6 pt-6">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">Revisá tu WhatsApp o tu correo</h1>
        <p className="text-sm text-paye-gray-mid">
          Si tu DNI está habilitado, te llega un código de 6 números. Vale por 10 minutos.
        </p>
      </div>
      <FormCodigo />
      <a href="/mi-lote" className="block text-center text-sm underline">No me llegó, pedir otro</a>
    </div>
  )
}
