import type { Metadata } from 'next'
import { HUB_URL } from './site-url'

/** Metadata de las páginas de payedesarrollos.com: dirección canónica y vista previa al compartir.
 *  Siguen sin indexarse en buscadores hasta el lanzamiento del barrio. */
export function hubMetadata({ titulo, descripcion, ruta, imagen = '/inicio/vista-escritorio.jpg' }: {
  titulo: string; descripcion: string; ruta: string; imagen?: string
}): Metadata {
  const url = `${HUB_URL}${ruta}`
  return {
    title: titulo,
    description: descripcion,
    alternates: { canonical: url },
    openGraph: { title: titulo, description: descripcion, url, siteName: 'Desarrollos Payé', type: 'website', locale: 'es_AR', images: [`${HUB_URL}${imagen}`] },
    twitter: { card: 'summary_large_image', title: titulo, description: descripcion, images: [`${HUB_URL}${imagen}`] },
    robots: { index: false, follow: false },
  }
}
