import { useEffect, useRef, useState } from 'react'

const MOMENTOS = ['Entiende', 'Pide', 'Revisa', 'Tu evaluación']
const DECISIONES = [
  ['si', 'Sí, tal cual'],
  ['corregir', 'Solo después de corregirla'],
  ['no', 'No: pediría de nuevo'],
]
const NIVELES = {
  logrado: ['Habilidad lograda', 'Ya puedes contarla en una entrevista.'],
  'en-camino': ['Vas en camino', 'Te falta poco. Mira qué mejorar e inténtalo de nuevo.'],
  'por-reforzar': ['Por reforzar', 'Es normal la primera vez. Lee el ejemplo de abajo y vuelve a intentarlo.'],
}

async function llamar(espacio, cuerpo) {
  let respuesta
  try {
    respuesta = await fetch('/api/practica', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-espacio': espacio },
      body: JSON.stringify(cuerpo),
    })
  } catch {
    throw new Error('Sin conexión. Revisa tu internet y vuelve a intentarlo.')
  }
  const datos = await respuesta.json().catch(() => ({}))
  if (!respuesta.ok) throw new Error(datos.error || 'El servicio no está disponible en este momento.')
  return datos
}

function Copiar({ texto, etiqueta = 'Copiar' }) {
  const [hecho, setHecho] = useState(false)
  return (
    <button
      type="button"
      className="boton secundario"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(texto)
          setHecho(true)
          setTimeout(() => setHecho(false), 2000)
        } catch {
          window.prompt('Copia el texto:', texto)
        }
      }}
    >
      {hecho ? 'Copiado' : etiqueta}
    </button>
  )
}

export default function Practica({ numero, total, paso, perfil, espacio, onCambiar, onPlan, onSiguiente, onAyuda }) {
  const p = paso.practica ?? {}
  const momento = p.momento ?? 0
  const l = p.leccion
  const [ocupado, setOcupado] = useState('')
  const [error, setError] = useState('')
  const pedida = useRef(false)
  const habilidad = paso.habilidad || paso.titulo
  const detalle = (perfil.habilidades ?? []).find((h) => h.nombre === paso.habilidad)

  async function hacer(nombre, tarea) {
    setError('')
    setOcupado(nombre)
    try {
      await tarea()
      window.scrollTo({ top: 0 })
    } catch (e) {
      setError(e.message)
    } finally {
      setOcupado('')
    }
  }

  const cargarLeccion = () =>
    hacer('leccion', async () => {
      const leccion = await llamar(espacio, {
        accion: 'leccion',
        habilidad,
        porque: detalle?.porque ?? paso.porque,
        meta: perfil.meta,
        rol: perfil.rol,
        sector: perfil.sector,
        titulo: paso.titulo,
        entregable: paso.caso?.producto,
      })
      onCambiar({ leccion, momento: 0 })
    })

  // La práctica se prepara sola la primera vez que se abre.
  useEffect(() => {
    if (l || pedida.current) return
    pedida.current = true
    cargarLeccion()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const enviar = () =>
    hacer('ejecutar', async () => {
      const r = await llamar(espacio, { accion: 'ejecutar', escenario: l.escenario, material: l.material, pedido: p.pedido })
      onCambiar({ ...r, hallazgos: '', decision: '', evaluacion: null, momento: 2 })
    })

  const evaluar = () =>
    hacer('evaluar', async () => {
      const evaluacion = await llamar(espacio, {
        accion: 'evaluar',
        habilidad,
        escenario: l.escenario,
        material: l.material,
        tarea: l.tarea,
        criterios: l.criterios,
        pedido: p.pedido,
        respuesta: p.respuesta,
        errores: p.errores,
        hallazgos: p.hallazgos,
        decision: p.decision,
      })
      onCambiar({ evaluacion, momento: 3, logrado: p.logrado || evaluacion.nivel === 'logrado' })
    })

  const ev = p.evaluacion

  return (
    <>
      <p className="migas">
        <button type="button" className="quitar" onClick={onPlan}>
          ← Mi plan
        </button>
        <span>
          Práctica {numero} de {total} · unos 15 minutos
        </span>
      </p>
      <p className="sobretitulo">Habilidad</p>
      <h1>{habilidad}</h1>

      <ol className="momentos" aria-label="Momentos de la práctica">
        {MOMENTOS.map((m, i) => (
          <li key={m} className={i === momento ? 'actual' : i < momento ? 'hecho' : ''} aria-current={i === momento ? 'step' : undefined}>
            <span>{i < momento ? '✓' : i + 1}</span> {m}
          </li>
        ))}
      </ol>

      {error && (
        <p className="aviso-error" role="alert">
          {error}
        </p>
      )}

      {!l ? (
        <section className="bloque espera">
          {ocupado ? (
            <p>Preparando una práctica con una situación de tu trabajo… tarda unos segundos.</p>
          ) : (
            <button type="button" className="boton" onClick={cargarLeccion}>
              Preparar la práctica
            </button>
          )}
        </section>
      ) : momento === 0 ? (
        <>
          <div className="ancho">
          <section className="bloque">
            <h2>Qué vas a aprender</h2>
            <p className="grande">{l.explicacion}</p>
            <div className="bien-mal">
              <p className="bien">
                <strong>Bien hecho</strong> {l.bien}
              </p>
              <p className="mal">
                <strong>Error común</strong> {l.mal}
              </p>
            </div>
          </section>
          <section className="bloque">
            <h2>Qué vas a hacer</h2>
            <ol className="lista-pasos">
              <li>
                <strong>Pide.</strong> Te damos una situación de tu trabajo y tú le escribes el pedido a una
                IA, aquí mismo.
              </li>
              <li>
                <strong>Revisa.</strong> La IA responde y tú buscas qué está mal. Como cualquier IA, se
                equivoca; en esta práctica lo hace a propósito.
              </li>
              <li>
                <strong>Recibe tu evaluación.</strong> Ves qué hiciste bien, qué mejorar y cómo contar esta
                habilidad en una entrevista.
              </li>
            </ol>
          </section>
          </div>
          <div className="avance">
            <button type="button" className="boton" onClick={() => onCambiar({ momento: 1 })}>
              Empezar →
            </button>
          </div>
        </>
      ) : momento === 1 ? (
        <>
          <div className="ancho">
          <div>
          <section className="bloque">
            <h2>La situación</h2>
            <p className="grande">{l.escenario}</p>
          </section>
          <section className="bloque">
            <h2>Tu material</h2>
            <p className="campo-ayuda">Es lo único que sabes. La IA solo verá esto y tu pedido.</p>
            <pre className="material">{l.material}</pre>
          </section>
          </div>
          <section className="bloque tarea">
            <label className="campo">
              <span className="campo-etiqueta">Tu tarea: {l.tarea}</span>
              <span className="campo-ayuda">
                Escríbelo como se lo escribirías a un chat de IA. No hay respuesta única: después verás qué
                tan completo quedó.
              </span>
              <textarea
                rows={8}
                value={p.pedido ?? ''}
                maxLength={3000}
                placeholder="Escribe aquí tu pedido a la IA…"
                onChange={(e) => onCambiar({ pedido: e.target.value })}
              />
            </label>
            <details className="pistas">
              <summary>Necesito una pista</summary>
              <ul>
                {l.pistas.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
              <button type="button" className="quitar" onClick={() => onAyuda('Dame una pista para escribir mi pedido, sin escribirlo por mí.')}>
                Preguntarle al asistente
              </button>
            </details>
          </section>
          </div>
          <div className="avance">
            <button type="button" className="boton secundario" onClick={() => onCambiar({ momento: 0 })}>
              ← Volver
            </button>
            <button type="button" className="boton" disabled={ocupado || (p.pedido ?? '').trim().length < 20} onClick={enviar}>
              {ocupado ? 'La IA está respondiendo…' : 'Enviar a la IA →'}
            </button>
          </div>
        </>
      ) : momento === 2 ? (
        <>
          <p className="aviso">
            <strong>Ahora revisa.</strong> Compara la respuesta con tu material, línea por línea. Hay al menos
            un error.
          </p>
          <div className="dos-columnas">
            <section className="bloque">
              <h2>Lo que respondió la IA</h2>
              <div className="respuesta-ia">{p.respuesta}</div>
            </section>
            <section className="bloque">
              <h2>Tu material</h2>
              <pre className="material">{l.material}</pre>
            </section>
          </div>
          <section className="bloque tarea">
            <label className="campo">
              <span className="campo-etiqueta">1. ¿Qué errores o problemas encontraste?</span>
              <span className="campo-ayuda">Di cuál es el dato y por qué está mal. Si no encontraste ninguno, dilo.</span>
              <textarea
                rows={4}
                value={p.hallazgos ?? ''}
                maxLength={2000}
                placeholder="Por ejemplo: dice 12 de marzo, pero en mis notas la fecha es 21 de marzo."
                onChange={(e) => onCambiar({ hallazgos: e.target.value })}
              />
            </label>
            <p className="campo-etiqueta">2. ¿La enviarías con tu nombre?</p>
            <div className="modos" role="radiogroup" aria-label="¿La enviarías con tu nombre?">
              {DECISIONES.map(([id, nombre]) => (
                <label key={id} className={`modo ${p.decision === id ? 'activo' : ''}`}>
                  <input type="radio" name="decision" checked={p.decision === id} onChange={() => onCambiar({ decision: id })} />
                  <strong>{nombre}</strong>
                </label>
              ))}
            </div>
          </section>
          <div className="avance">
            <button type="button" className="boton secundario" onClick={() => onCambiar({ momento: 1 })}>
              ← Cambiar mi pedido
            </button>
            <button type="button" className="boton" disabled={ocupado || !p.decision} onClick={evaluar}>
              {ocupado ? 'Evaluando…' : 'Ver mi evaluación →'}
            </button>
          </div>
        </>
      ) : ev ? (
        <>
          <section className={`banner ${ev.nivel === 'logrado' ? 'bien' : 'mal'} nivel-${ev.nivel}`}>
            <h2>{NIVELES[ev.nivel][0]}</h2>
            <p>{ev.resumen}</p>
            <p>{NIVELES[ev.nivel][1]}</p>
          </section>

          <div className="ancho">
          <section className="bloque">
            <h2>
              Tu pedido · {ev.criterios.filter((c) => c.logrado).length} de {ev.criterios.length}
            </h2>
            <ul className="evaluacion">
              {ev.criterios.map((c) => (
                <li key={c.criterio} className={c.logrado ? 'si' : 'no'}>
                  <span aria-hidden="true">{c.logrado ? '✓' : '✗'}</span>
                  <div>
                    <strong>{c.criterio}</strong>
                    <p>{c.comentario}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="bloque">
            <h2>
              Tu revisión · encontraste {ev.errores.filter((e) => e.encontrado).length} de {ev.errores.length} errores
            </h2>
            <ul className="evaluacion">
              {ev.errores.map((e) => (
                <li key={e.texto} className={e.encontrado ? 'si' : 'no'}>
                  <span aria-hidden="true">{e.encontrado ? '✓' : '✗'}</span>
                  <div>
                    <strong>«{e.texto}»</strong>
                    <p>{e.explicacion}</p>
                  </div>
                </li>
              ))}
            </ul>
            <p>{ev.decision}</p>
          </section>
          </div>

          <div className="ancho">
          {ev.mejora && (
            <section className="bloque">
              <div className="fila-titulo">
                <h2>Así quedaría un pedido más completo</h2>
                <Copiar texto={ev.mejora} />
              </div>
              <p className="campo-ayuda">Compáralo con el tuyo. Puedes usarlo como base en tu trabajo real.</p>
              <pre className="material">{ev.mejora}</pre>
            </section>
          )}

          {ev.nivel === 'logrado' && ev.entrevista && (
            <section className="bloque evidencia">
              <div className="fila-titulo">
                <h2>Para tu entrevista</h2>
                <Copiar texto={ev.entrevista} />
              </div>
              <p className="grande">{ev.entrevista}</p>
              <p className="campo-ayuda">Ajústala con tus palabras. Di siempre que fue un ejercicio de práctica.</p>
            </section>
          )}
          </div>

          <div className="avance">
            <button
              type="button"
              className="boton secundario"
              onClick={() => onCambiar({ momento: 1, respuesta: '', errores: [], hallazgos: '', decision: '', evaluacion: null })}
            >
              Intentar de nuevo
            </button>
            {onSiguiente ? (
              <button type="button" className="boton" onClick={onSiguiente}>
                Siguiente práctica →
              </button>
            ) : (
              <button type="button" className="boton" onClick={onPlan}>
                Volver a mi plan
              </button>
            )}
          </div>
        </>
      ) : null}
    </>
  )
}
