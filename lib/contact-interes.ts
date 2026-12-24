// Valores del campo "interés" que el formulario (components/hub/ContactoHub.tsx) y la ruta que lo
// recibe (app/api/contact/route.ts) tienen que entender igual.
export const INTERES_INDEPENDENCIA = 'Barrio Independencia'
export const INTERES_TIERRA = 'Tengo una tierra para proponer'

/** Barrio Independencia todavía no salió a la venta: quien lo elige se anota en la lista de espera. */
export const esListaIndependencia = (interes: string) => interes === INTERES_INDEPENDENCIA
