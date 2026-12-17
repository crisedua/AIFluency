import { useEffect, useRef, useState } from 'react'
import { CONSTANCIAS, ESTADOS, ETAPAS, RIESGOS, TIPOS } from './caso.js'

const SUGERENCIAS = {
  alcance: ['Revisa lo que llevo en este paso', '¿Conviene pedirle esta tarea a una IA?', '¿Qué nivel de riesgo tiene mi caso?'],
  encargo: ['Revisa mi pedido y dime qué le falta', 'Propón criterios de aceptación para mi caso', '¿Qué herramienta de IA me conviene usar para esto?'],
  control: ['¿Qué datos debería comprobar primero?', '¿Qué hago con un dato sin confirmar?', 'No tengo una respuesta de la IA todavía. ¿Qué hago?'],
  firma: ['¿Qué me falta para poder firmar?', '¿Qué debería declarar sobre el uso de IA?', '¿Cómo explico esto si me lo preguntan en una entrevista?'],
  cierre: ['Propón una lección aprendida para este caso', '¿Cómo pongo esta práctica en mi CV?', '¿Cómo la cuento en una entrevista?'],
  guia: ['Explícame el método con un ejemplo', '¿En qué se diferencian los tres tipos de encargo?'],
  sinPlan: ['¿Para qué me sirve esto y cómo lo uso?', 'No sé a qué cargo apuntar. Ayúdame a decidir.', '¿Qué habilidades de IA suelen pedir en un cargo como el mío?'],
  conPlan: ['¿Por cuál práctica me conviene empezar?', 'Explícame mis habilidades por desarrollar', '¿Cómo muestro estas habilidades en una entrevista?'],
}

// Saludo según dónde está la persona: el asistente parte ofreciendo ayuda, no esperando.
function saludoDe(vista, caso, perfil) {
  const etapa = ETAPAS.find((e) => e.id === vista)
  if (etapa) {
    return {
      texto: `Hola, soy tu asistente. Estás en el paso «${etapa.nombre}» de «${caso.titulo || 'tu caso'}» y puedo ver lo que llevas escrito. ¿En qué te ayudo?`,
      opciones: SUGERENCIAS[vista],
    }
  }
  if (vista === 'guia') {
    return { texto: 'Hola, soy tu asistente. ¿Qué parte del método quieres que te explique?', opciones: SUGERENCIAS.guia }
  }
  return perfil
    ? {
        texto: 'Hola, soy tu asistente. Ya conozco tu perfil, el trabajo que buscas y tu plan. ¿En qué te ayudo?',
        opciones: SUGERENCIAS.conPlan,
      }
    : {
        texto:
          'Hola, soy tu asistente. Te ayudo a descubrir qué habilidades de IA necesitas para el trabajo que buscas y a practicarlas. ¿En qué te ayudo? Si no sabes por dónde partir, cuéntame en qué trabajas y qué cargo te gustaría conseguir.',
        opciones: SUGERENCIAS.sinPlan,
      }
}

// Resume el caso en texto para que el asistente responda con ejemplos concretos.
function contextoDe(caso, vista) {
  const { delegar: g, describir: b, discernir: d, diligencia: l } = caso
  const nombre = (lista, id) => lista.find((x) => x.id === id)?.nombre ?? 'sin definir'
  const afirmaciones = d.afirmaciones
    .filter((a) => a.texto.trim())
    .map((a) => `- "${a.texto}" → ${nombre(ESTADOS, a.estado) === 'sin definir' ? 'sin revisar' : nombre(ESTADOS, a.estado)}${a.nota ? ` (${a.nota})` : ''}`)
    .join('\n')
  const criterios = b.criterios
    .filter((c) => c.texto.trim())
    .map((c) => `- ${c.texto} → ${c.cumple === true ? 'cumple' : c.cumple === false ? 'no cumple' : 'sin evaluar'}`)
    .join('\n')
  return [
    `Título: ${caso.titulo}`,
    `Etapa en pantalla: ${vista}`,
    `Entregable que necesita: ${g.objetivo}`,
    `Herramienta de IA: ${g.plataforma}`,
    `Tipo de encargo: ${nombre(TIPOS, g.modo)}`,
    `Riesgo: ${nombre(RIESGOS, g.riesgo)}`,
    `Parte de la persona: ${g.persona}`,
    `A medias: ${g.compartido}`,
    `Parte de la herramienta: ${g.sistema}`,
    `Encargo · entregable: ${b.producto}`,
    `Encargo · insumos y método: ${b.proceso}`,
    `Encargo · límites: ${b.desempeno}`,
    `Criterios de aceptación:\n${criterios || '(ninguno)'}`,
    `Lo que devolvió la IA:\n${d.borrador}`,
    `Fuentes de la persona:\n${d.referencia}`,
    `Datos a comprobar:\n${afirmaciones || '(ninguno)'}`,
    `Constancias dejadas: ${CONSTANCIAS.filter((c) => l[c.id]).map((c) => c.nombre).join(', ') || 'ninguna'}`,
    `Lección aprendida: ${caso.cierre.leccion}`,
  ].join('\n')
}

export default function Asistente({ caso, vista, espacio, perfil, abierto, setAbierto, pedido }) {
  const [mensajes, setMensajes] = useState([])
  const [texto, setTexto] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')
  const finRef = useRef(null)
  const entradaRef = useRef(null)
  const atendido = useRef(pedido.n)
  const saludo = saludoDe(vista, caso, perfil)

  useEffect(() => {
    finRef.current?.scrollIntoView({ block: 'end' })
  }, [mensajes, abierto])

  useEffect(() => {
    if (!abierto) return
    entradaRef.current?.focus()
    const alTeclear = (e) => e.key === 'Escape' && setAbierto(false)
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [abierto, setAbierto])

  // Una pregunta pedida desde la pantalla («Pedir ayuda con este paso») se envía sola.
  useEffect(() => {
    if (pedido.n === atendido.current) return
    atendido.current = pedido.n
    preguntar(pedido.texto)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pedido])

  async function preguntar(pregunta) {
    const contenido = pregunta.trim()
    if (!contenido || ocupado) return
    const historial = [...mensajes, { role: 'user', content: contenido }]
    setMensajes([...historial, { role: 'assistant', content: '' }])
    setTexto('')
    setError('')
    setOcupado(true)
    try {
      const respuesta = await fetch('/api/asistente', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-espacio': espacio },
        body: JSON.stringify({ mensajes: historial, contexto: ETAPAS.some((e) => e.id === vista) ? contextoDe(caso, vista) : '', perfil }),
      })
      if (!respuesta.ok) {
        const cuerpo = await respuesta.json().catch(() => ({}))
        throw new Error(cuerpo.error || 'El asistente no está disponible en este momento.')
      }
      const lector = respuesta.body.getReader()
      const decodificador = new TextDecoder()
      let acumulado = ''
      for (;;) {
        const { done, value } = await lector.read()
        if (done) break
        acumulado += decodificador.decode(value, { stream: true })
        const parcial = acumulado
        setMensajes([...historial, { role: 'assistant', content: parcial }])
      }
      if (!acumulado.trim()) throw new Error('No llegó respuesta. Vuelve a intentarlo.')
    } catch (e) {
      setMensajes(historial.slice(0, -1))
      setTexto(contenido)
      setError(e instanceof TypeError ? 'Sin conexión con el asistente.' : e.message)
    } finally {
      setOcupado(false)
    }
  }

  return (
    <>
      <button
        type="button"
        className={`asistente-boton ${abierto ? 'oculto' : ''}`}
        onClick={() => setAbierto(true)}
        aria-expanded={abierto}
      >
        <span aria-hidden="true">✦</span> Asistente IA
      </button>

      {abierto && <div className="asistente-velo" onClick={() => setAbierto(false)} />}
      <aside className={`asistente ${abierto ? 'abierto' : ''}`} aria-label="Asistente" aria-hidden={!abierto}>
        <header>
          <div>
            <h2>Asistente IA</h2>
            <p>Pregúntale lo que quieras, con tus palabras.</p>
          </div>
          <button type="button" className="quitar" onClick={() => setAbierto(false)}>
            Cerrar
          </button>
        </header>

        <div className="asistente-hilo" aria-live="polite">
          <p className="burbuja assistant">{saludo.texto}</p>
          {mensajes.length === 0 && (
            <div className="asistente-inicio">
              {saludo.opciones.map((o) => (
                <button key={o} type="button" className="sugerencia" onClick={() => preguntar(o)}>
                  {o}
                </button>
              ))}
            </div>
          )}
          {mensajes.map((m, i) => (
            <p key={i} className={`burbuja ${m.role}`}>
              {m.content || <span className="pensando">Pensando…</span>}
            </p>
          ))}
          {error && <p className="asistente-error">{error}</p>}
          <div ref={finRef} />
        </div>

        <form
          className="asistente-entrada"
          onSubmit={(e) => {
            e.preventDefault()
            preguntar(texto)
          }}
        >
          <textarea
            ref={entradaRef}
            rows={2}
            value={texto}
            maxLength={2000}
            placeholder="Escribe aquí tu pregunta o lo que necesitas"
            aria-label="Tu pregunta"
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                preguntar(texto)
              }
            }}
          />
          <button type="submit" className="boton" disabled={ocupado || !texto.trim()}>
            {ocupado ? '…' : 'Enviar'}
          </button>
        </form>
        <p className="asistente-nota">
          Es una IA y puede equivocarse: comprueba lo que te diga. Tu pregunta y el caso abierto se
          envían a un modelo de IA para responder.
        </p>
      </aside>
    </>
  )
}
