import { useState } from 'react'

const IDEAS = [
  'El informe semanal de avance de mi proyecto para la gerencia',
  'Un correo a un cliente explicando un atraso en la entrega',
  'El acta de una reunión a partir de mis apuntes',
]

// Una frase basta: el asistente propone el caso y la persona lo corrige.
export function Armar({ espacio, perfil, onListo, compacto = false }) {
  const [texto, setTexto] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')

  async function armar() {
    setError('')
    setOcupado(true)
    try {
      const respuesta = await fetch('/api/armar', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-espacio': espacio },
        body: JSON.stringify({ descripcion: texto, perfil }),
      })
      const cuerpo = await respuesta.json().catch(() => ({}))
      if (!respuesta.ok) throw new Error(cuerpo.error || 'El asistente no está disponible en este momento.')
      onListo(cuerpo)
    } catch (e) {
      setError(e instanceof TypeError ? 'Sin conexión con el asistente.' : e.message)
    } finally {
      setOcupado(false)
    }
  }

  return (
    <div className={`armar ${compacto ? 'compacto' : ''}`}>
      <label>
        <span className="armar-titulo">
          <span className="chispa" aria-hidden="true">✦</span> ¿Qué tarea quieres practicar?
        </span>
        <span className="campo-ayuda">
          Escríbelo en una frase. El asistente arma el caso y tú lo corriges.
        </span>
        <textarea
          rows={compacto ? 2 : 3}
          value={texto}
          maxLength={1500}
          placeholder="Por ejemplo: el informe semanal de avance de mi proyecto para la gerencia."
          onChange={(e) => setTexto(e.target.value)}
        />
      </label>
      {!compacto && (
        <div className="ideas">
          {IDEAS.map((idea) => (
            <button key={idea} type="button" className="sugerencia" onClick={() => setTexto(idea)}>
              {idea}
            </button>
          ))}
        </div>
      )}
      <div className="armar-pie">
        <button type="button" className="boton" disabled={ocupado || texto.trim().length < 15} onClick={armar}>
          {ocupado ? 'Armando tu caso…' : 'Armar mi caso con el asistente'}
        </button>
        {error && <p className="asistente-error" role="alert">{error}</p>}
      </div>
    </div>
  )
}
