# PROMPT · Pilu como chat en la web de Santa Catalina

> **Cómo usarlo:** abrí Claude Code en `C:\Users\agusj\santa-catalina` y pedí "Leé PROMPT-PILU-WEB.md y arrancá".
> Redactado el 2026-11-08 a partir de la sesión donde se definió Pilu.

## Qué es Pilu

Pilu es el asistente de atención al cliente de **RE/MAX Payé** y a la vez la **mascota de Desarrollos Payé** (un yaguareté).
RE/MAX Payé comercializa los lotes de Santa Catalina; Desarrollos Payé ejecuta la obra. Pilu ya está definido para el
WhatsApp de campañas, dentro del CRM. Ahora se quiere sumar en esta web como chat.

**La definición completa está en `C:\Users\agusj\NEGOCIO\inmobiliaria\web\PROMPT-LEADS-WHATSAPP.md`, sección 21**
(identidad, fuentes de precios, escalación, resumen al agente y el playbook de objeciones aprobado). Leela antes de nada.
No copies esas reglas acá: una sola fuente, así web y WhatsApp dicen lo mismo.

Lo esencial:
- Trata de **usted**, pero cálida y amigable (es una mascota). 2-3 líneas por mensaje, una pregunta por vez. Algún emoji
  al presentarse y en los cierres. Dice que es asistente virtual y ofrece hablar con una persona.
- **Nunca inventa una cifra.** Precios de lotes solo desde la planilla "LISTA DE PRECIOS SANTA CATALINA"
  (`1lrYoNO8dchS6SQ4R4N9kkdAYD3kcVaF8ocsoUvEYHCY`): da el precio **de lista** y aclara "abonando al contado tiene un 5% de
  descuento", sin calcular el monto. Planes, entregas, cuotas, disponibilidad y gastos tal como figuran.
- Escala a una persona con: humano, persona real, reclamo, abogado, estafa, cancelar, reservar, seña, quiero comprar;
  y con cualquier objeción fuera del playbook.
- Puede proponer franjas de visita: lunes a viernes 8:30-12:30 y 16:30-20 (hora AR), ~30 min; la concreta un asesor.

## Arquitectura recomendada (confirmar con el usuario antes de codear)

**El cerebro de Pilu vive en un solo lugar: el backend del CRM** (`inmobiliaria/web/backend`, `api.payedesarrollos.com`).
Esta web solo pone el chat (un widget) y le habla a un endpoint público del CRM, por ejemplo `POST /pilu/chat`.
Motivos: la clave de Anthropic, la lectura de la planilla de precios y el alta del lead ya están (o van a estar) en el CRM;
y así Pilu responde igual en la web y en WhatsApp. Cuando el visitante deja nombre y teléfono, el CRM crea el lead con
`ingresar_lead(fuente="web")` y entra al reparto entre agentes (la F2 del embudo ya está construida).

Lo que hay que resolver en esa sesión:
1. Endpoint público en el CRM: rate limit por IP, tope de mensajes por conversación, sin datos sensibles, CORS solo para
   esta web. Nada de cobranzas (ver sección 2 del PROMPT del CRM).
2. Widget en esta web: botón flotante con Pilu, que no tape el mapa 3D ni el CTA; mobile primero.
3. Cuándo pedir los datos de contacto y el consentimiento para que un asesor le escriba por WhatsApp.
4. Los gráficos de Pilu: el diseño final de la mascota está en `C:\Users\agusj\NEGOCIO\.tmp` (ver la memoria
   "Mascota yaguareté").

## Reglas de este repo

- Leé `CLAUDE.md` / `AGENTS.md` de este repo.
- **Deploy solo con OK.** Producción sale de `vercel --prod` local; el `proxy.ts` commiteado tiene "en construcción" ON:
  nunca publicar el commit limpio sin quitarlo.
- Cambios del CRM van en `inmobiliaria/web` (otro repo), en la rama de leads, sin deploy sin OK.

## Pendientes que vienen de la otra sesión

- Decidir el número de WhatsApp de campañas (número nuevo directo en Meta vs. 360dialog con el número de la oficina):
  **en pausa**, lo decide Hernán.
- Publicar la F2 del embudo (rama `leads-whatsapp` @ 94d43de, 173 tests verdes): esperando OK.
- Darle acceso de lectura a la cuenta de servicio del CRM sobre la planilla de precios.
- Que Hernán apruebe los textos de Pilu.
