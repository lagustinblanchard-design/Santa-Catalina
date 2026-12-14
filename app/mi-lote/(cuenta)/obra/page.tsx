import { SERVICES } from '@/lib/data'

const ESTADO: Record<string, string> = { ejecutado: 'Terminado', en_obra: 'En obra' }

export default function Obra() {
  return (
    <div className="space-y-3">
      <h1 className="text-lg font-semibold">Cómo va la obra en Santa Catalina</h1>
      <ul className="divide-y divide-paye-bone overflow-hidden rounded-xl bg-white">
        {SERVICES.map((s) => (
          <li key={s.label} className="flex items-start justify-between gap-3 px-4 py-3 text-sm">
            <div>
              <p className="font-medium">{s.label}</p>
              {s.detail && <p className="text-paye-gray-mid">{s.detail}</p>}
            </div>
            <span className={s.status === 'ejecutado' ? 'text-[#3A6B45]' : 'text-paye-brown'}>
              {s.status ? ESTADO[s.status] || s.status : 'A confirmar'}
            </span>
          </li>
        ))}
      </ul>
      <a href="/" className="text-sm underline">Ver el proyecto en el sitio</a>
    </div>
  )
}
