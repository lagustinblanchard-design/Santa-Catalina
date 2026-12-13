// Tour 360 de un loteo: fotos esféricas (equirectangulares 2:1) sacadas con el dron o con
// una cámara 360, cada una con la posición desde donde se sacó. Con esa posición, la
// altura y el rumbo, los lotes del plano se dibujan encima de la foto (ver proyeccion.ts),
// así que no hay que marcar nada a mano en cada imagen.

export type Panorama360 = {
  /** Identificador corto y estable: va en la URL (?punto=centro). */
  id: string
  /** Cómo se muestra el punto ('Centro del loteo', 'Entrada'). */
  nombre: string
  /** Ruta de la foto dentro de /public (ej. '/tour-360/santa-catalina/centro.jpg'). */
  foto: string
  /** Desde dónde se sacó: GPS del dron (EXIF de la foto) o de la cámara 360. */
  lat: number
  lng: number
  /** Metros sobre el suelo del loteo (en el dron, la "altura relativa" del vuelo). */
  altura: number
  /**
   * Hacia dónde mira el centro de la foto, en grados desde el norte (0 = norte, 90 = este).
   * Si los lotes no calzan con la foto, se ajusta este número con /tour-360?ajustar=1.
   */
  rumbo: number
  /** Fecha de la toma (AAAA-MM-DD): se muestra como "foto de …" y sirve de avance de obra. */
  fecha: string
  /** Inclinación del horizonte, si la foto quedó torcida (grados). Casi siempre 0. */
  inclinacion?: number
}
