import { useRef, useState } from 'react'
import { ETAPAS, TIPOS, evaluar } from './caso.js'
import { MIN_CV, leerArchivo, sinContacto } from './cv.js'

// Rutas creadas con una versión anterior guardaban otros nombres.
const ANTERIOR = {
  delegacion: 'alcance', descripcion: 'encargo', discernimiento: 'control', diligencia: 'firma',
  automatizacion: 'puntual', aumento: 'conjunto', agencia: 'rutina',
}
const nombreDe = (lista, id) => lista.find((x) => x.id === (ANTERIOR[id] ?? id))?.nombre ?? ''
const CAMPOS = [
  { id: 'rol', nombre: 'Rol' },
  { id: 'sector', nombre: 'Sector' },
  { id: 'experiencia', nombre: 'Experiencia' },
  { id: 'estudios', nombre: 'Estudios' },
]

function Subir({ espacio, onListo, onEjemplo }) {
  const [texto, setTexto] = useState('')
  const [meta, setMeta] = useState('')
  const [archivo, setArchivo] = useState('')
  const [estado, setEstado] = useState('') // '', 'leyendo', 'analizando'
  const [error, setError] = useState('')
  const [encima, setEncima] = useState(false)
  const entrada = useRef(null)

  async function recibir(file) {
    if (!file) return
    setError('')
    setEstado('leyendo')
    try {
      setTexto(sinContacto(await leerArchivo(file)))
      setArchivo(file.name)
    } catch (e) {
      setError(e.message || 'No se pudo leer el archivo.')
    } finally {
      setEstado('')
    }
  }

  async function analizar() {
    setError('')
    setEstado('analizando')
    try {
      const respuesta = await fetch('/api/perfil', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-espacio': espacio },
        body: JSON.stringify({ cv: sinContacto(texto), meta: sinContacto(meta) }),
      })
      const cuerpo = await respuesta.json().catch(() => ({}))
      if (!respuesta.ok) throw new Error(cuerpo.error || 'El análisis no está disponible en este momento.')
      onListo(cuerpo)
    } catch (e) {
      setError(e instanceof TypeError ? 'Sin conexión con el servicio de análisis.' : e.message)
    } finally {
      setEstado('')
    }
  }

  const ocupado = estado !== ''
  return (
    <>
      <p className="sobretitulo">Diagnóstico</p>
      <h1>Descubre qué habilidades de IA necesitas para conseguir el trabajo que buscas.</h1>
      <p className="bajada">
        Dinos a qué trabajo apuntas y sube tu CV. Recibes las habilidades de IA que ese trabajo pide,
        cuáles ya tienes y cuáles te faltan, y un plan de práctica. Cada práctica deja una evidencia
        que puedes mostrar en una entrevista.
      </p>

      <section className="contexto">
        <div>
          <h2>Para quién es</h2>
          <p>
            Para quien busca trabajo o quiere cambiar de cargo y sabe que le van a preguntar cómo usa
            la IA. Decir «uso un chat» no alcanza: sirve poder mostrar qué hiciste con ella y cómo
            revisaste el resultado.
          </p>
        </div>
        <div>
          <h2>Qué te llevas</h2>
          <ul>
            <li><strong>Un diagnóstico:</strong> las 5 habilidades de IA que pide el trabajo que buscas, y cuáles te faltan.</li>
            <li><strong>Un plan:</strong> 5 prácticas cortas con tareas reales de ese trabajo.</li>
            <li><strong>Evidencia:</strong> una ficha por práctica, para tu CV o tu próxima entrevista.</li>
          </ul>
        </div>
      </section>

      <ol className="tres-pasos">
        <li><span>1</span><div><strong>Cuéntanos qué buscas</strong>El cargo y tu CV. 2 minutos.</div></li>
        <li><span>2</span><div><strong>Recibe tu diagnóstico</strong>Habilidades y plan. 1 minuto.</div></li>
        <li><span>3</span><div><strong>Practica y guarda evidencia</strong>Unos 20 minutos por práctica, a tu ritmo.</div></li>
      </ol>

      <h2 className="empieza">Empieza aquí</h2>

      <label className="campo">
        <span className="campo-etiqueta">1. ¿Qué trabajo buscas?</span>
        <span className="campo-ayuda">
          Escribe el cargo o pega un aviso de empleo que te interese. Si lo dejas en blanco, se usa tu
          cargo actual.
        </span>
        <textarea
          rows={3}
          value={meta}
          maxLength={4000}
          placeholder="Por ejemplo: Jefa de proyectos TI en una empresa de retail."
          onChange={(e) => setMeta(e.target.value)}
        />
      </label>

      <p className="campo-etiqueta">2. Tu currículum</p>

      <div
        className={`soltar ${encima ? 'encima' : ''}`}
        onDragOver={(e) => {
          e.preventDefault()
          setEncima(true)
        }}
        onDragLeave={() => setEncima(false)}
        onDrop={(e) => {
          e.preventDefault()
          setEncima(false)
          recibir(e.dataTransfer.files[0])
        }}
      >
        <input
          ref={entrada}
          type="file"
          hidden
          accept=".pdf,.docx,.txt,.md,application/pdf,text/plain"
          onChange={(e) => {
            recibir(e.target.files[0])
            e.target.value = ''
          }}
        />
        <button type="button" className="boton secundario" disabled={ocupado} onClick={() => entrada.current.click()}>
          {estado === 'leyendo' ? 'Leyendo…' : archivo ? 'Cambiar archivo' : 'Elegir archivo'}
        </button>
        <span>{archivo ? `Leído: ${archivo}` : 'o arrástralo aquí · PDF, Word (.docx) o texto'}</span>
      </div>

      <label className="campo">
        <span className="campo-etiqueta">{archivo ? 'Esto es lo que se enviará' : 'O pega aquí el texto de tu CV'}</span>
        <span className="campo-ayuda">
          Puedes editarlo antes de enviarlo. El correo, el teléfono, el RUT y los enlaces se quitan
          solos.
        </span>
        <textarea
          rows={archivo ? 10 : 5}
          value={texto}
          placeholder="Experiencia, estudios, cargos, logros…"
          onChange={(e) => setTexto(e.target.value)}
          onBlur={() => setTexto((t) => sinContacto(t))}
        />
      </label>

      {error && (
        <p className="aviso-error" role="alert">
          {error}
        </p>
      )}
      <div className="avance">
        <button type="button" className="boton" disabled={ocupado || texto.trim().length < MIN_CV} onClick={analizar}>
          {estado === 'analizando' ? 'Analizando… tarda cerca de un minuto' : 'Ver mis habilidades y mi plan'}
        </button>
      </div>
      <p className="nota-privacidad">
        El texto se envía a un modelo de IA para analizarlo y no se guarda. En este navegador queda
        solo el resumen y el plan, que puedes corregir o borrar cuando quieras.
      </p>
      <p className="nota-privacidad">
        ¿Quieres ver primero cómo es una práctica?{' '}
        <button type="button" className="quitar" onClick={onEjemplo}>
          Abre un ejemplo resuelto
        </button>
        .
      </p>
    </>
  )
}

export default function Ruta({ ruta, casos, espacio, onGuardar, onPracticar, onAbrir, onBorrar, onEjemplo }) {
  if (!ruta) return <Subir espacio={espacio} onListo={onGuardar} onEjemplo={onEjemplo} />

  const { perfil, pasos } = ruta
  const cambiarPerfil = (campo, valor) => onGuardar({ perfil: { ...perfil, [campo]: valor }, ruta: pasos }, true)
  const avance = pasos.map((p) => {
    const caso = casos.find((c) => c.id === p.casoId)
    return { caso, listo: caso ? evaluar(caso).listo : false }
  })
  const listos = avance.filter((a) => a.listo).length
  const habilidades = (perfil.habilidades ?? []).map((h) => {
    const i = pasos.findIndex((p) => p.habilidad === h.nombre)
    return { ...h, paso: i, demostrada: i >= 0 && avance[i].listo }
  })
  const demostradas = habilidades.filter((h) => h.demostrada).length
  const siguiente = avance.findIndex((a) => !a.listo)

  return (
    <>
      <p className="sobretitulo">Mi plan</p>
      <h1>{perfil.meta ? `Tu plan para: ${perfil.meta}` : perfil.rol || 'Tu plan'}</h1>
      <p className="bajada">{perfil.resumen}</p>

      {siguiente >= 0 ? (
        <section className="siguiente">
          <div>
            <p className="sobretitulo">Tu siguiente paso</p>
            <h2>
              Práctica {siguiente + 1}: {pasos[siguiente].titulo}
            </h2>
            <p>
              {avance[siguiente].caso
                ? 'Ya la empezaste. Termínala para dar por demostrada la habilidad.'
                : 'Toma unos 20 minutos. El asistente te acompaña en cada paso y al final copias tu ficha de evidencia.'}
            </p>
          </div>
          <button
            type="button"
            className="boton"
            onClick={() => (avance[siguiente].caso ? onAbrir(avance[siguiente].caso.id) : onPracticar(siguiente))}
          >
            {avance[siguiente].caso ? 'Seguir la práctica' : 'Empezar la práctica'} →
          </button>
        </section>
      ) : (
        <section className="siguiente">
          <div>
            <p className="sobretitulo">Plan completo</p>
            <h2>Terminaste las {pasos.length} prácticas.</h2>
            <p>Abre cada una, ve al paso Cierre y copia su ficha: ese es el material para tu CV y tus entrevistas.</p>
          </div>
        </section>
      )}

      {habilidades.length > 0 ? (
        <section className="bloque">
          <h2>
            Habilidades de IA para ese trabajo · {demostradas} de {habilidades.length} demostradas
          </h2>
          <p className="campo-ayuda">
            Es una propuesta hecha a partir de tu CV y del trabajo que indicaste, no una medición del
            mercado. Una habilidad queda demostrada cuando terminas su práctica.
          </p>
          <ul className="habilidades">
            {habilidades.map((h) => (
              <li key={h.nombre} className={h.demostrada ? 'demostrada' : h.nivel}>
                <div className="habilidad-cabecera">
                  <h3>{h.nombre}</h3>
                  <span className="nivel">
                    {h.demostrada ? '✓ Demostrada' : h.nivel === 'base' ? 'Tienes base' : 'Por desarrollar'}
                  </span>
                </div>
                <p>{h.porque}</p>
                {h.evidencia && <p className="campo-ayuda">{h.evidencia}</p>}
                {h.paso >= 0 && !h.demostrada && (
                  <button
                    type="button"
                    className="quitar"
                    onClick={() => (avance[h.paso].caso ? onAbrir(avance[h.paso].caso.id) : onPracticar(h.paso))}
                  >
                    {avance[h.paso].caso ? 'Seguir la práctica' : 'Practicarla'} (paso {h.paso + 1})
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <p className="aviso">
          Este plan es de una versión anterior y no trae el diagnóstico de habilidades. Para verlo,
          borra tu perfil al final de la página y sube tu CV de nuevo.
        </p>
      )}

      <details className="opcional">
        <summary>Tu perfil (salió de tu CV)</summary>
        <section>
        <p className="campo-ayuda">Salió de tu CV. Corrige lo que no calce: la ruta y el asistente lo usan.</p>
        <div className="perfil-campos">
          {CAMPOS.map((c) => (
            <label key={c.id}>
              <span>{c.nombre}</span>
              <input type="text" value={perfil[c.id]} onChange={(e) => cambiarPerfil(c.id, e.target.value)} />
            </label>
          ))}
        </div>
        <div className="perfil-listas">
          <div>
            <h3>Lo que puedes encargar</h3>
            <ul>
              {perfil.tareas.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3>Lo que sigue siendo tuyo</h3>
            <ul>
              {perfil.fortalezas.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </div>
        </div>
        </section>
      </details>

      <section className="bloque">
        <h2>
          Tu plan de práctica · {listos} de {pasos.length} listos
        </h2>
        <ol className="ruta">
          {pasos.map((p, i) => {
            const { caso, listo } = avance[i]
            return (
              <li key={i} className={`ruta-paso ${listo ? 'listo' : ''}`}>
                <span className="ruta-numero" aria-hidden="true">
                  {listo ? '✓' : i + 1}
                </span>
                <div>
                  <p className="ruta-etiquetas">
                    {p.habilidad ? `Habilidad: ${p.habilidad}` : `Foco: ${nombreDe(ETAPAS, p.etapa ?? p.competencia)}`} · {nombreDe(TIPOS, p.modo)}
                    {caso && <strong> · {listo ? 'Listo para firmar' : 'En curso'}</strong>}
                  </p>
                  <h3>{p.titulo}</h3>
                  <p>{p.porque}</p>
                  <p className="ruta-caso">
                    <span>Caso de práctica</span> {p.caso.titulo}
                  </p>
                  {p.portafolio && (
                    <p className="ruta-caso">
                      <span>Evidencia que te deja</span> {p.portafolio}
                    </p>
                  )}
                  <button
                    type="button"
                    className={caso ? 'boton secundario' : 'boton'}
                    onClick={() => (caso ? onAbrir(caso.id) : onPracticar(i))}
                  >
                    {caso ? 'Abrir la práctica' : 'Empezar esta práctica'}
                  </button>
                </div>
              </li>
            )
          })}
        </ol>
      </section>

      <p className="nota-privacidad">
        Tu perfil se guarda solo en este navegador.{' '}
        <button type="button" className="quitar" onClick={onBorrar}>
          Borrar mi perfil y subir otro CV
        </button>
      </p>
    </>
  )
}
