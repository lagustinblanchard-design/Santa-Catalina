import type { NextConfig } from "next";

// Origen del CRM donde vive el cerebro de Pilu (ver components/pilu/PiluChat.tsx y
// docs/PILU-CONTRATO.md). Sin NEXT_PUBLIC_PILU_API_URL queda vacío y la CSP no cambia.
// Va en connect-src porque el chat usa fetch() directo desde el navegador: si falta acá
// el navegador bloquea el pedido en silencio (mismo problema que tuvo el píxel de Meta).
const piluOrigin = (() => {
  try {
    return process.env.NEXT_PUBLIC_PILU_API_URL ? new URL(process.env.NEXT_PUBLIC_PILU_API_URL).origin : ''
  } catch {
    return ''
  }
})()

const securityHeaders = [
  { key: 'X-Frame-Options',        value: 'SAMEORIGIN' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy',        value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy',     value: 'camera=(), microphone=(), geolocation=()' },
  // HSTS: el navegador recuerda por 2 años que este sitio va sólo por https. Sin
  // includeSubDomains a propósito: otros subdominios de payedesarrollos.com (CRM, API)
  // viven en otros servidores y no se deben atar desde acá.
  { key: 'Strict-Transport-Security', value: 'max-age=63072000' },
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      // 'wasm-unsafe-eval': @loaders.gl/draco instancia WebAssembly para decodificar mallas
      // Draco (los 3D Tiles de Cesium ion vienen comprimidos así). unpkg.com: fallback de CDN
      // de @loaders.gl para los workers cuando no hay build local de los mismos.
      // connect.facebook.net + www.facebook.com (img/connect): píxel de Meta (components/MetaPixel.tsx),
      // también dormido hasta que el usuario acepta cookies.
      // googletagmanager.com: Google Analytics 4 — dormido hasta que exista
      // NEXT_PUBLIC_GA_ID (ver components/Analytics.tsx), pero el script-src es
      // estático (no puede depender de env vars), así que va siempre.
      "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://maps.googleapis.com https://unpkg.com https://www.googletagmanager.com https://connect.facebook.net https://challenges.cloudflare.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      // *.cesium.com / assets.ion.cesium.com: terreno fotorrealista (malla de dron vía Cesium ion).
      // Dormido hasta que haya un asset real — ver NEXT_PUBLIC_CESIUM_ION_* en .env.example.
      "img-src 'self' data: blob: https://*.googleapis.com https://*.gstatic.com https://*.google.com https://*.arcgisonline.com https://*.cesium.com https://assets.ion.cesium.com https://www.facebook.com",
      // challenges.cloudflare.com: captcha invisible del formulario (Turnstile, components/ContactGuardFields.tsx),
      // dormido hasta que existan sus claves. Va también en script-src y frame-src.
      "connect-src 'self' https://*.googleapis.com https://docs.google.com https://*.arcgisonline.com https://*.cesium.com https://assets.ion.cesium.com https://api.cesium.com https://unpkg.com https://challenges.cloudflare.com https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://www.facebook.com https://connect.facebook.net" + (piluOrigin ? ` ${piluOrigin}` : ''),
      // blob:: @loaders.gl crea los web workers de decodificación (Tile3DLayer/CesiumIonLoader)
      // desde blob URLs. Sin esto caen a default-src 'self' y quedan bloqueados en silencio.
      "worker-src 'self' blob:",
      // www.facebook.com: el píxel de Meta manda por POST, dentro de un iframe oculto, los
      // eventos que no entran en una URL (el clic automático en el botón de un formulario
      // incluye los campos del formulario). Con frame-src 'none' esos eventos se perdían
      // (verificado 2026-11-08 en "Enviar consulta"). challenges.cloudflare.com: el captcha del formulario.
      // Nada más puede enmarcarse.
      "frame-src https://www.facebook.com https://challenges.cloudflare.com",
      // Nadie puede cambiar a dónde apuntan los links relativos ni mandar formularios a otro sitio
      // (www.facebook.com: el píxel de Meta manda su POST a través de un formulario oculto, ver frame-src).
      "base-uri 'self'",
      "form-action 'self' https://www.facebook.com",
      "object-src 'none'",
    ].join('; '),
  },
]

const nextConfig: NextConfig = {
  // Raíz fija en este proyecto: sin esto el servidor de desarrollo llegó a buscar módulos en
  // C:\Users\agusj y se quedó sin memoria (dic. 2026).
  turbopack: { root: import.meta.dirname },
  async headers() {
    return [{ source: '/(.*)', headers: securityHeaders }]
  },
  async rewrites() {
    // payedesarrollos.com: la raíz es el inicio de la desarrolladora. En santacatalina.payedesarrollos.com
    // (y en las vistas previas) la raíz sigue siendo Santa Catalina. Host fijo: igual a HUB_HOST en lib/site-url.ts.
    return {
      beforeFiles: [{ source: '/', has: [{ type: 'host', value: 'payedesarrollos.com' }], destination: '/inicio' }],
      afterFiles: [],
      fallback: [],
    }
  },
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.payedesarrollos.com' }],
        destination: 'https://payedesarrollos.com/:path*',
        permanent: true,
      },
      // /v4 fue la home en preview/rediseño; ahora ES la home (ver app/page.tsx).
      { source: '/v4', destination: '/', permanent: true },
      // Rutas de prueba borradas en dic. 2026 (diseños viejos, calibrador y vista previa del
      // mapa): un link viejo cae en la home en vez de en un error.
      { source: '/v2', destination: '/', permanent: true },
      { source: '/v3', destination: '/', permanent: true },
      { source: '/v4/:path+', destination: '/', permanent: true },
      { source: '/mapa-preview', destination: '/', permanent: true },
    ]
  },
};

export default nextConfig;
