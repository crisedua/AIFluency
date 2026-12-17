import { useEffect, useRef, useState } from 'react'
import { ESTADOS, MODOS } from './caso.js'

const SUGERENCIAS = {
  delegar: ['¿Conviene delegar esta tarea?', '¿Qué modo de trabajo calza con mi caso?'],
  describir: ['¿Qué le falta a mi encargo?', '¿Cómo le digo cuándo detenerse o preguntar?'],
  discernir: ['¿Qué debería comprobar primero?', '¿Cómo resuelvo una afirmación incierta?'],
  diligencia: ['¿Qué debería declarar sobre el uso de IA?', '¿Qué significa hacerme cargo del resultado?'],
  guia: ['Explícame las cuatro D con un ejemplo', '¿En qué se diferencian los tres modos?'],
  ruta: ['¿Por dónde me conviene empezar?', '¿Qué tareas de mi trabajo no debería delegar?'],
}

// Resume el caso en texto para que el asistente responda con ejemplos concretos.
function contextoDe(caso, vista) {
  const { delegar: g, describir: b, discernir: d, diligencia: l } = caso
  const nombre = (lista, id) => lista.find((x) => x.id === id)?.nombre ?? 'sin definir'
  const afirmaciones = d.afirmaciones
    .filter((a) => a.texto.trim())
    .map((a) => `- "${a.texto}" → ${nombre(ESTADOS, a.estado) === 'sin definir' ? 'sin revisar' : nombre(ESTADOS, a.estado)}${a.nota ? ` (${a.nota})` : ''}`)
    .join('\n')
  return [
    `Título: ${caso.titulo}`,
    `Paso en pantalla: ${vista}`,
    `Meta: ${g.objetivo}`,
    `Sistema de IA: ${g.plataforma}`,
    `Modo: ${nombre(MODOS, g.modo)}`,
    `Se queda con la persona: ${g.persona}`,
    `Compartido: ${g.compartido}`,
    `Lo toma el sistema: ${g.sistema}`,
    `Encargo · producto: ${b.producto}`,
    `Encargo · proceso: ${b.proceso}`,
    `Encargo · desempeño: ${b.desempeno}`,
    `Lo que devolvió la IA:\n${d.borrador}`,
    `Material de referencia de la persona:\n${d.referencia}`,
    `Afirmaciones:\n${afirmaciones || '(ninguna)'}`,
    `Controles confirmados: ${['creacion', 'transparencia', 'despliegue'].filter((c) => l[c]).join(', ') || 'ninguno'}`,
  ].join('\n')
}

export default function Asistente({ caso, vista, espacio, perfil }) {
  const [abierto, setAbierto] = useState(false)
  const [mensajes, setMensajes] = useState([])
  const [texto, setTexto] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')
  const finRef = useRef(null)
  const entradaRef = useRef(null)

  useEffect(() => {
    finRef.current?.scrollIntoView({ block: 'end' })
  }, [mensajes, abierto])

  useEffect(() => {
    if (!abierto) return
    entradaRef.current?.focus()
    const alTeclear = (e) => e.key === 'Escape' && setAbierto(false)
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [abierto])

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
        <span aria-hidden="true">?</span> Preguntar
      </button>

      {abierto && <div className="asistente-velo" onClick={() => setAbierto(false)} />}
      <aside className={`asistente ${abierto ? 'abierto' : ''}`} aria-label="Asistente" aria-hidden={!abierto}>
        <header>
          <div>
            <h2>Asistente</h2>
            <p>Pregunta sobre las cuatro D o sobre este caso.</p>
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
