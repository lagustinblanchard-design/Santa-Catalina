import { SANTA_CATALINA_URL } from './site-url'

// Datos institucionales de Payé Desarrollos para el hub (payedesarrollos.com: inicio,
// proyectos, nosotros, contacto). Sólo datos: lo pueden importar componentes de cliente.
//
// null = dato que falta confirmar. Mientras el hub sea vista previa, las páginas lo muestran
// como "a confirmar" en lugar de inventarlo.
export const EMPRESA = {
  nombre: 'Payé Desarrollos',
  /** Texto del logo (junto al ícono): así, en mayúsculas y sin tilde. */
  marca: 'DESARROLLOS PAYE',
  ciudad: 'Corrientes Capital',
  fundacion: 2023,
  fundador: 'Hernán Esteban Rossano',
  email: 'administracion@payedesarrollos.com' as string | null,
  /** El mismo número atiende llamadas y WhatsApp. */
  telefono: '379 461-9726' as string | null,
  /** Número para wa.me, con código de país. */
  whatsapp: '+5493794619726' as string | null,
  direccion: 'Av. 3 de Abril 991, Corrientes' as string | null,
  horario: 'De 8:30 a 12:30 y de 16:30 a 20 h' as string | null,
  instagram: 'desarrollospaye_' as string | null,
}

export const NAV = [
  { href: '/proyectos', label: 'Proyectos' },
  { href: '/nosotros', label: 'Nosotros' },
  { href: '/contacto', label: 'Contacto' },
]

// A dónde lleva cada loteo y cómo se presenta. Santa Catalina sigue en su propia dirección
// (santacatalina.payedesarrollos.com); los barrios nuevos van adentro de payedesarrollos.com.
export const DESTINO: Record<string, { href: string; estado: string }> = {
  'santa-catalina': { href: SANTA_CATALINA_URL, estado: 'En venta' },
  'barrio-independencia': { href: '/barrio-independencia', estado: 'Próximamente' },
}

export type Conteo = { disponibles: number; reservados: number; vendidos: number }

// Cómo trabaja la desarrolladora: lo usan el inicio y Nosotros.
export const PASOS = [
  { titulo: 'La tierra y el proyecto', texto: 'Elegimos tierras en las zonas donde crece la ciudad y diseñamos el barrio: manzanas, calles y espacios verdes.' },
  { titulo: 'Aprobación municipal', texto: 'Gestionamos la aprobación del loteo ante la Municipalidad de Corrientes antes de salir a la venta.' },
  { titulo: 'Obras de infraestructura', texto: 'Ejecutamos agua, cloaca, cordón cuneta, ripio y tendido eléctrico, y publicamos el avance de obra.' },
  { titulo: 'Tu lote en cuotas', texto: 'Vendemos con financiación directa, en pesos o en dólares, sin pasar por un banco.' },
]
