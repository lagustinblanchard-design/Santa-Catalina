'use client'

// "Hablar con un agente": abre el chat de Pilu directo en el formulario de contacto (el CRM carga el
// lead y lo reparte). Donde Pilu está apagada (vista previa, sin NEXT_PUBLIC_PILU_API_URL) lleva a su
// WhatsApp, con un mensaje que nombra el loteo.
import { PILU_ENABLED, pedirAgente } from '@/lib/pilu'
import { EMPRESA } from '@/lib/empresa'

export default function BotonAgente({ proyecto, className }: { proyecto: string; className?: string }) {
  if (PILU_ENABLED) {
    return <button type="button" onClick={pedirAgente} className={className}>Hablar con un agente</button>
  }
  const texto = `Hola, quiero hablar con un asesor sobre el ${proyecto}.`
  return (
    <a
      href={`https://wa.me/${(EMPRESA.whatsapp ?? '').replace(/\D/g, '')}?text=${encodeURIComponent(texto)}`}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
    >
      Hablar con un agente
    </a>
  )
}
