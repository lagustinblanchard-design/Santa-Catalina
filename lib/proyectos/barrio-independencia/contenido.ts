// Textos y datos de venta de Barrio Independencia (página /barrio-independencia).
//
// Lugares cercanos: OpenStreetMap (Overpass, dic. 2026), distancia en línea recta desde el
// centro del loteo, redondeada a 50 m. Tiempos en auto: OSRM, los mismos de
// components/hub/cercanias.json. Antes de publicar, confirmar en el lugar que sigan abiertos.

export const SERVICIOS_BI = ['Agua corriente', 'Cloaca', 'Luz eléctrica', 'Ripio', 'Cordón cuneta']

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
