// Preferí NEXT_PUBLIC_SITE_URL en Vercel (dominio custom estable) una vez confirmado.
// VERCEL_URL lo inyecta Vercel automáticamente en cada deploy (preview o producción) —
// sin eso, las URLs (Open Graph, sitemap, robots) salen relativas o apuntan a localhost.
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000')

// Un mismo proyecto atiende dos direcciones: la web de Desarrollos Payé (inicio, proyectos, nosotros,
// contacto y cada barrio nuevo) y la de Santa Catalina, que sigue en su subdominio. En HUB_HOST la
// raíz muestra /inicio (ver rewrites en next.config.ts).
export const HUB_HOST = 'payedesarrollos.com'
export const HUB_URL = `https://${HUB_HOST}`
export const SANTA_CATALINA_URL = `https://santacatalina.${HUB_HOST}`
