/**
 * Rutas privadas del sitio (hoy: el portal de compradores /mi-lote). Ahí NO se carga ningún
 * rastreador (píxel de Meta, Google Analytics, ref de agentes): el portal muestra DNI, pagos y
 * saldos, y el píxel de Meta manda a Facebook el contenido de los botones y formularios que se
 * tocan. Los links hacia estas rutas van como <a> común (recarga completa), así un píxel que ya
 * estaba cargado en otra página del sitio no sigue vivo adentro del portal.
 */
export function esRutaPrivada(pathname: string | null | undefined): boolean {
  return !!pathname && (pathname === '/mi-lote' || pathname.startsWith('/mi-lote/'))
}
