/** Sesión vencida o cortada desde el CRM: borra la cookie y vuelve al ingreso. */
import { cookies } from 'next/headers'
import { COOKIE_SESION } from '@/lib/mi-lote'

export async function GET(request: Request) {
  ;(await cookies()).delete({ name: COOKIE_SESION, path: '/mi-lote' })
  return Response.redirect(new URL('/mi-lote?vencida=1', request.url), 303)
}
