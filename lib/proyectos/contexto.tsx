'use client'

// Proyecto activo para los componentes de cliente (mapas 2D/3D). Las páginas de un loteo
// envuelven su contenido en <ProyectoProvider slug="…">; sin provider, el valor es Santa
// Catalina, así las páginas actuales siguen igual sin tocarlas.
//
// Se pasa el slug (un string) y no el objeto: así el provider se puede usar desde un
// componente de servidor sin serializar la geometría entera en cada página.
import { createContext, useContext } from 'react'
import { getProyecto, SANTA_CATALINA, type Proyecto } from '.'

const ProyectoContext = createContext<Proyecto>(SANTA_CATALINA)

export function ProyectoProvider({ slug, children }: { slug: string; children: React.ReactNode }) {
  const proyecto = getProyecto(slug)
  if (!proyecto) throw new Error(`Proyecto desconocido: ${slug}`)
  return <ProyectoContext.Provider value={proyecto}>{children}</ProyectoContext.Provider>
}

export function useProyecto(): Proyecto {
  return useContext(ProyectoContext)
}
