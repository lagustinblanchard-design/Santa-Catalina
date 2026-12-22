// Largos máximos del formulario de contacto. Aparte de lib/contact-guard.ts para que el
// formulario (código de navegador) los use sin arrastrar la lógica del servidor.
export const LIMITS = { name: 100, phone: 30, interest: 120, message: 2000 } as const

// Mismo criterio que el CRM: de 8 a 15 dígitos. Con menos (un número local sin característica)
// el CRM rechaza la consulta y nadie puede devolver el llamado.
export const TELEFONO_MSG = 'Revisá el teléfono: ponelo con la característica, por ejemplo 379 4000000.'
export function telefonoValido(phone: string): boolean {
  const digitos = phone.replace(/\D/g, '').length
  return /^[+\d\s()\-.]+$/.test(phone) && digitos >= 8 && digitos <= 15
}
