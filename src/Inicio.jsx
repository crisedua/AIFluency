import { useState } from 'react'
import { ETAPAS } from './caso.js'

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
          <span className="chispa" aria-hidden="true">✦</span> ¿Qué trabajo quieres hacer con ayuda de una IA?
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

export default function Inicio({ espacio, perfil, casos, onArmado, onEjemplo, onVacio, onRuta, onAbrir }) {
  const propios = casos.filter((c) => !c.esEjemplo && !c.ejemplo)
  return (
    <>
      <p className="sobretitulo">Práctica guiada</p>
      <h1>Pídele trabajo a la IA y revísalo antes de enviarlo con tu nombre.</h1>
      <p className="entrada">
        Aquí practicas con un trabajo tuyo, paso a paso. La IA redacta; tú decides, compruebas y firmas.
      </p>

      <Armar espacio={espacio} perfil={perfil} onListo={onArmado} />

      <div className="opciones">
        <button type="button" className="opcion" onClick={onEjemplo}>
          <strong>Ver un ejemplo resuelto</strong>
          <span>Un informe semanal, de principio a fin. Toma 3 minutos.</span>
        </button>
        <button type="button" className="opcion" onClick={onRuta}>
          <strong>Subir mi CV</strong>
          <span>El asistente lo lee y te propone 5 prácticas de tu propio trabajo.</span>
        </button>
        <button type="button" className="opcion" onClick={onVacio}>
          <strong>Empezar en blanco</strong>
          <span>Llenas tú cada paso, sin borrador del asistente.</span>
        </button>
      </div>

      {propios.length > 0 && (
        <section className="bloque">
          <h2>Tus casos</h2>
          <ul className="mis-casos">
            {propios.map((c) => (
              <li key={c.id}>
                <button type="button" className="enlace" onClick={() => onAbrir(c.id)}>
                  {c.titulo || 'Caso sin título'}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="bloque">
        <h2>Cómo funciona</h2>
        <ol className="como">
          {ETAPAS.map((e, i) => (
            <li key={e.id}>
              <span className="paso-numero">{i + 1}</span>
              <span>
                <strong>{e.nombre}.</strong> {e.accion}
              </span>
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}
