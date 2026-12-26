// Textos y datos de venta de Barrio Independencia (página /barrio-independencia).
//
// Lugares cercanos: OpenStreetMap (Overpass, dic. 2026), distancia en línea recta desde el
// centro del loteo, redondeada a 50 m. Tiempos en auto: OSRM, los mismos de
// components/hub/cercanias.json. Antes de publicar, confirmar en el lugar que sigan abiertos.

export const SERVICIOS_BI = ['Agua corriente', 'Cloaca', 'Luz eléctrica', 'Ripio', 'Cordón cuneta']

// Qué pasa después de anotarse y preguntas frecuentes: sólo lo que la página ya dice o hace. Lo que
// falta confirmar (plazos de obra, financiación, crédito, escritura, fecha de venta) no va acá.
export const DESPUES_DE_ANOTARTE = [
  { titulo: 'Dejás tus datos', texto: 'Solo tu nombre y tu WhatsApp. Quedás en la lista de Barrio Independencia.' },
  { titulo: 'Te contacta un asesor', texto: 'Te cuenta las novedades del barrio antes que a nadie.' },
  { titulo: 'Recibís los precios', texto: 'Antes del lanzamiento te pasamos los precios y los planes de cuotas.' },
]

export const preguntas = (lotes: number, min: { terminal?: number; centro?: number }) => [
  { q: '¿Dónde queda?', a: `En Corrientes Capital, a 300 m de Av. Alta Gracia y a 350 m de Av. Paysandú. En auto, la terminal está a ${min.terminal} min y el centro a ${min.centro} min, sin tránsito.` },
  { q: '¿Cuántos lotes son?', a: `Son ${lotes} lotes en dos manzanas. En el plano podés ver cada uno, con sus medidas y su estado.` },
  { q: '¿Ya se puede comprar?', a: 'Todavía no está a la venta. Si te anotás, te avisamos antes del lanzamiento.' },
  { q: '¿Cuánto cuestan los lotes?', a: 'Los precios y los planes de cuotas se los pasamos a los anotados antes del lanzamiento.' },
  { q: '¿Anotarme reserva un lote?', a: 'No. Es la lista para enterarte primero: no reserva ningún lote.' },
  { q: '¿Para qué usan mis datos?', a: 'Solo para contactarte por nuestros loteos.' },
]

export const CERCA_A_PIE: { grupo: string; lugares: { nombre: string; m: number }[] }[] = [
  {
    grupo: 'Salud',
    lugares: [
      { nombre: 'Centro de salud S.A.P.S. "Dr. Miguel Rossi Candia"', m: 400 },
      { nombre: 'Farmacia Paysandú', m: 450 },
      { nombre: 'S.A.P.S. "Río Paraná"', m: 900 },
    ],
  },
  {
    grupo: 'Educación',
    lugares: [
      { nombre: 'Colegio Secundario "Olga Cossettini"', m: 400 },
      { nombre: 'Escuela N.º 375 "Santa Catalina de Siena"', m: 750 },
      { nombre: 'Jardín de Infantes N.º 40', m: 750 },
    ],
  },
  {
    grupo: 'Compras',
    lugares: [
      { nombre: 'Carnicería, ferretería y panadería', m: 300 },
      { nombre: 'Supermercados sobre Av. Paysandú', m: 450 },
      { nombre: 'Estación de servicio Axion', m: 900 },
    ],
  },
  {
    grupo: 'Plazas y deporte',
    lugares: [
      { nombre: 'Plaza Ramona Galarza', m: 150 },
      { nombre: 'Complejo Alta Gracia (canchas de fútbol 5)', m: 350 },
      { nombre: 'Plaza Olga Cossettini', m: 400 },
    ],
  },
  {
    grupo: 'Accesos',
    lugares: [
      { nombre: 'Av. Alta Gracia', m: 300 },
      { nombre: 'Av. Paysandú', m: 350 },
      { nombre: 'Comisaría 15.ª', m: 900 },
    ],
  },
]
