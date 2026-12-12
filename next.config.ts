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
      "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://maps.googleapis.com https://unpkg.com https://www.googletagmanager.com https://connect.facebook.net",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      // *.cesium.com / assets.ion.cesium.com: terreno fotorrealista (malla de dron vía Cesium ion).
      // Dormido hasta que haya un asset real — ver NEXT_PUBLIC_CESIUM_ION_* en .env.example.
      // files.bpcontent.cloud / cdn.botpress.cloud: avatares y media del widget de chat (app/v2).
      "img-src 'self' data: blob: https://*.googleapis.com https://*.gstatic.com https://*.google.com https://*.arcgisonline.com https://*.cesium.com https://assets.ion.cesium.com https://files.bpcontent.cloud https://cdn.botpress.cloud https://www.facebook.com",
      // Botpress Cloud (webchat en /v2): API + eventos en tiempo real del chat.
      // Lista fundada en el código fuente (defaultBaseApiUrl en @botpress/chat), no en doc oficial de CSP de Botpress —
      // confirmar contra la consola del navegador (Refused to connect/load) y ajustar si aparecen más orígenes.
      "connect-src 'self' https://*.googleapis.com https://docs.google.com https://*.arcgisonline.com https://*.cesium.com https://assets.ion.cesium.com https://api.cesium.com https://unpkg.com https://chat.botpress.cloud https://webchat.botpress.cloud https://api.botpress.cloud https://files.bpcontent.cloud wss://*.botpress.cloud https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://www.facebook.com https://connect.facebook.net" + (piluOrigin ? ` ${piluOrigin}` : ''),
      // blob:: @loaders.gl crea los web workers de decodificación (Tile3DLayer/CesiumIonLoader)
      // desde blob URLs. Sin esto caen a default-src 'self' y quedan bloqueados en silencio.
      "worker-src 'self' blob:",
      // www.facebook.com: el píxel de Meta manda por POST, dentro de un iframe oculto, los
      // eventos que no entran en una URL (el clic automático en el botón de un formulario
      // incluye los campos del formulario). Con frame-src 'none' esos eventos se perdían
      // (verificado 2026-11-08 en "Enviar consulta"). Solo ese origen; nada más puede enmarcarse.
      "frame-src https://www.facebook.com",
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
  async redirects() {
    return [
      // /v4 fue la home en preview/rediseño; ahora ES la home (ver app/page.tsx). Source
      // exacto (no '/v4/:path*'): /v4/calibrar sigue siendo una ruta propia, la herramienta
      // de calibración del handoff foto→3D, y no debe redirigir.
      { source: '/v4', destination: '/', permanent: true },
    ]
  },
};

export default nextConfig;
