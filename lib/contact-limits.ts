// Largos máximos del formulario de contacto. Aparte de lib/contact-guard.ts para que el
// formulario (código de navegador) los use sin arrastrar la lógica del servidor.
export const LIMITS = { name: 100, phone: 30, interest: 120, message: 2000 } as const
