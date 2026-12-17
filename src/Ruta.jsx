import { useRef, useState } from 'react'
import { MIN_CV, leerArchivo, sinContacto } from './cv.js'

const CAMPOS = [
  { id: 'meta', nombre: 'Trabajo que buscas' },
  { id: 'rol', nombre: 'Rol' },
  { id: 'sector', nombre: 'Sector' },
  { id: 'experiencia', nombre: 'Experiencia' },
  { id: 'estudios', nombre: 'Estudios' },
]

function Subir({ espacio, onListo }) {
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
    <div className="ancho inicio">
      <div>
      <p className="sobretitulo">Diagnóstico</p>
      <h1>Descubre qué habilidades de IA necesitas para conseguir el trabajo que buscas.</h1>
      <p className="bajada">
        Dinos a qué trabajo apuntas y sube tu CV. Recibes las habilidades de IA que ese trabajo pide,
        cuáles ya tienes y cuáles te faltan. Después las practicas aquí mismo, una por una, con una IA
        y con evaluación.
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
            <li><strong>Práctica real:</strong> 5 ejercicios de 15 minutos en los que le pides un trabajo a una IA, aquí mismo, y revisas lo que responde.</li>
            <li><strong>Evaluación:</strong> qué hiciste bien, qué mejorar y cómo contar cada habilidad en una entrevista.</li>
          </ul>
        </div>
      </section>

      <ol className="tres-pasos">
        <li><span>1</span><div><strong>Cuéntanos qué buscas</strong>El cargo y tu CV. 2 minutos.</div></li>
        <li><span>2</span><div><strong>Recibe tu diagnóstico</strong>Habilidades y plan. 1 minuto.</div></li>
        <li><span>3</span><div><strong>Practica y recibe evaluación</strong>15 minutos por habilidad, a tu ritmo.</div></li>
      </ol>

      </div>
      <div className="panel">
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
      </div>
    </div>
  )
}

const ESTADO = {
  logrado: 'Lograda',
  curso: 'En curso',
  base: 'Tienes base',
  desarrollar: 'Por desarrollar',
}

export default function Ruta({ ruta, espacio, onGuardar, onPracticar, onBorrar, conCuenta }) {
  if (!ruta) return <Subir espacio={espacio} onListo={onGuardar} />

  const { perfil, pasos } = ruta
  const cambiarPerfil = (campo, valor) => onGuardar({ perfil: { ...perfil, [campo]: valor }, ruta: pasos }, true)
  const filas = pasos.map((p) => {
    const h = (perfil.habilidades ?? []).find((x) => x.nombre === p.habilidad)
    const estado = p.practica?.logrado ? 'logrado' : p.practica?.leccion ? 'curso' : (h?.nivel ?? 'desarrollar')
    return { nombre: p.habilidad || p.titulo, porque: h?.porque || p.porque, estado, practica: p.titulo }
  })
  const logradas = filas.filter((f) => f.estado === 'logrado').length
  const siguiente = filas.findIndex((f) => f.estado !== 'logrado')

  return (
    <>
      <p className="sobretitulo">Mi plan</p>
      <h1>{perfil.meta ? `Tu plan para: ${perfil.meta}` : 'Tu plan'}</h1>
      <p className="bajada">{perfil.resumen}</p>

      {siguiente >= 0 ? (
        <section className="siguiente">
          <div>
            <p className="sobretitulo">Qué hacer ahora</p>
            <h2>
              {filas[siguiente].estado === 'curso' ? 'Continúa' : 'Practica'}: {filas[siguiente].nombre}
            </h2>
            <p>
              15 minutos. Le pides un trabajo a una IA aquí mismo, revisas lo que responde y recibes tu
              evaluación.
            </p>
          </div>
          <button type="button" className="boton" onClick={() => onPracticar(siguiente)}>
            {filas[siguiente].estado === 'curso' ? 'Continuar' : 'Empezar'} →
          </button>
        </section>
      ) : (
        <section className="siguiente">
          <div>
            <p className="sobretitulo">Plan completo</p>
            <h2>Lograste las {filas.length} habilidades.</h2>
            <p>
              Abre cada práctica para copiar la frase de entrevista y el pedido modelo. Úsalos en tu CV
              y en tu trabajo.
            </p>
          </div>
        </section>
      )}

      <section className="bloque">
        <h2>
          Tus habilidades de IA · {logradas} de {filas.length} logradas
        </h2>
        <p className="campo-ayuda">
          Es una propuesta hecha a partir de tu CV y del trabajo que indicaste, no una medición del
          mercado. Una habilidad queda lograda cuando su práctica sale bien.
        </p>
        <ol className="habilidades">
          {filas.map((f, i) => (
            <li key={i} className={f.estado}>
              <div className="habilidad-cabecera">
                <h3>
                  {i + 1}. {f.nombre}
                </h3>
                <span className="nivel">
                  {f.estado === 'logrado' ? '✓ ' : ''}
                  {ESTADO[f.estado]}
                </span>
              </div>
              <p>{f.porque}</p>
              <p className="campo-ayuda">Práctica: {f.practica}</p>
              <button
                type="button"
                className={i === siguiente ? 'boton' : 'boton secundario'}
                onClick={() => onPracticar(i)}
              >
                {f.estado === 'logrado' ? 'Ver o repetir' : f.estado === 'curso' ? 'Continuar' : 'Practicar'}
              </button>
            </li>
          ))}
        </ol>
      </section>

      <details className="opcional">
        <summary>Tu perfil (salió de tu CV)</summary>
        <p className="campo-ayuda">Corrige lo que no calce: el asistente y las prácticas lo usan.</p>
        <div className="perfil-campos">
          {CAMPOS.map((c) => (
            <label key={c.id}>
              <span>{c.nombre}</span>
              <input type="text" value={perfil[c.id] ?? ''} onChange={(e) => cambiarPerfil(c.id, e.target.value)} />
            </label>
          ))}
        </div>
      </details>

      <p className="nota-privacidad">
        {conCuenta
          ? 'Tu plan se guarda en tu cuenta de Google y en este navegador.'
          : 'Tu plan se guarda solo en este navegador. Entra con Google (arriba) para abrirlo en otro dispositivo.'}{' '}
        <button type="button" className="quitar" onClick={onBorrar}>
          Borrar mi plan y empezar de nuevo
        </button>
      </p>
    </>
  )
}
