import { useEffect, useRef, useState } from 'react'
import { CONSTANCIAS, ESTADOS, RIESGOS, TIPOS } from './caso.js'

const SUGERENCIAS = {
  alcance: ['¿Conviene encargar esta tarea a una IA?', '¿Qué nivel de riesgo tiene mi caso?'],
  encargo: ['¿Qué le falta a mi encargo?', '¿Cómo escribo un buen criterio de aceptación?'],
  control: ['¿Qué debería comprobar primero?', '¿Qué hago con un dato sin confirmar?'],
  firma: ['¿Qué debería declarar sobre el uso de IA?', '¿Qué significa responder por el resultado?'],
  cierre: ['¿Qué lección me deja este caso?', '¿Cómo convierto este encargo en plantilla?'],
  inicio: ['¿Para qué sirve esta herramienta?', '¿Qué trabajo me conviene practicar primero?'],
  guia: ['Explícame el ciclo del encargo con un ejemplo', '¿En qué se diferencian los tres tipos de encargo?'],
  ruta: ['¿Por dónde me conviene empezar?', '¿Qué tareas de mi trabajo no debería encargar?'],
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
        body: JSON.stringify({ mensajes: historial, contexto: contextoDe(caso, vista), perfil }),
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
            <p>Conoce el caso que tienes abierto. Pídele que lo revise o pregúntale lo que quieras.</p>
          </div>
          <button type="button" className="quitar" onClick={() => setAbierto(false)}>
            Cerrar
          </button>
        </header>

        <div className="asistente-hilo" aria-live="polite">
          {mensajes.length === 0 && (
            <div className="asistente-inicio">
              <p>Prueba con una de estas:</p>
              {(SUGERENCIAS[vista] ?? SUGERENCIAS.guia).map((s) => (
                <button key={s} type="button" className="sugerencia" onClick={() => preguntar(s)}>
                  {s}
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
            placeholder="Escribe tu pregunta"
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
