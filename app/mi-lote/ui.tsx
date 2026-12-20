'use client'
/** Formularios del portal (necesitan estado de envío). Todo lo demás es del servidor. */
import { useActionState } from 'react'
import { consultar, entrar, pedirCodigo, type Estado } from './actions'

const input =
  'w-full rounded-lg border border-paye-gray-light bg-white px-4 py-3 text-lg outline-none focus:border-paye-red'
const boton =
  'w-full rounded-lg bg-paye-red px-4 py-3 font-semibold text-white transition-opacity disabled:opacity-60'

function Error({ e }: { e?: string }) {
  return e ? <p role="alert" className="text-sm text-paye-red">{e}</p> : null
}

export function FormIngreso() {
  const [st, accion, enviando] = useActionState<Estado, FormData>(pedirCodigo, {})
  return (
    <form action={accion} className="space-y-4" autoComplete="off">
      <label className="block space-y-2">
        <span className="text-sm font-medium">Tu DNI o CUIT</span>
        <input name="documento" inputMode="numeric" required maxLength={13} className={input} placeholder="Sin puntos ni guiones" />
      </label>
      <fieldset className="space-y-2 text-sm">
        <legend className="mb-1 font-medium">¿Dónde te mandamos el código?</legend>
        <label className="flex items-center gap-2"><input type="radio" name="canal" value="whatsapp" defaultChecked /> WhatsApp</label>
        <label className="flex items-center gap-2"><input type="radio" name="canal" value="email" /> Correo electrónico</label>
      </fieldset>
      <Error e={st.error} />
      <button disabled={enviando} className={boton}>{enviando ? 'Enviando…' : 'Recibir código'}</button>
    </form>
  )
}

export function FormCodigo() {
  const [st, accion, enviando] = useActionState<Estado, FormData>(entrar, {})
  return (
    <form action={accion} className="space-y-4" autoComplete="off">
      <label className="block space-y-2">
        <span className="text-sm font-medium">Código de 6 números</span>
        <input name="codigo" inputMode="numeric" autoComplete="one-time-code" required maxLength={6} className={`${input} tracking-[0.5em]`} />
      </label>
      <Error e={st.error} />
      <button disabled={enviando} className={boton}>{enviando ? 'Verificando…' : 'Entrar'}</button>
    </form>
  )
}

export function FormConsulta({ loteId }: { loteId: number }) {
  const [st, accion, enviando] = useActionState<Estado, FormData>(consultar, {})
  if (st.ok) return <p className="rounded-lg bg-white p-4 text-sm">Listo, le llegó a administración. Te contestan por WhatsApp o correo.</p>
  return (
    <form action={accion} className="space-y-3">
      <input type="hidden" name="lote" value={loteId} />
      <select name="motivo" className={input} defaultValue="pago_no_figura">
        <option value="pago_no_figura">Hice un pago y no figura</option>
        <option value="monto">Un monto no coincide</option>
        <option value="datos">Mis datos están mal</option>
        <option value="otro">Otra consulta</option>
      </select>
      <textarea name="mensaje" required rows={4} maxLength={1500} className={input} placeholder="Contanos qué pasó (fecha y monto si es un pago)" />
      <Error e={st.error} />
      <button disabled={enviando} className={boton}>{enviando ? 'Enviando…' : 'Enviar a administración'}</button>
    </form>
  )
}
