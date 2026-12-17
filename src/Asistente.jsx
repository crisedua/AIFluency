import { useEffect, useRef, useState } from 'react'

export default function Asistente({ saludo, contexto, espacio, perfil, abierto, setAbierto, pedido }) {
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
        body: JSON.stringify({ mensajes: historial, contexto, perfil }),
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
          Es una IA y puede equivocarse: comprueba lo que te diga. Tu pregunta y lo que tienes
          en pantalla se envían a un modelo de IA para responder.
        </p>
      </aside>
    </>
  )
}
