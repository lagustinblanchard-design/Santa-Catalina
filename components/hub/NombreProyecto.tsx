// Nombre del loteo con su marca comercial al lado ("Santa Catalina Distrito Payé"). Si la marca
// es el mismo nombre (Barrio Independencia), va una sola vez. En pantallas angostas la marca
// baja entera al renglón siguiente, sin partirse.
import type { Proyecto } from '@/lib/proyectos/tipos'

export default function NombreProyecto({ proyecto: { nombre, marca } }: { proyecto: Pick<Proyecto, 'nombre' | 'marca'> }) {
  return <>{nombre}{marca !== nombre && <> <span className="whitespace-nowrap">{marca}</span></>}</>
}
