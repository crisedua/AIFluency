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

function Subir({ espacio, onListo }) {
  const [texto, setTexto] = useState('')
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
        body: JSON.stringify({ cv: sinContacto(texto) }),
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
      <p className="sobretitulo">Mi ruta</p>
      <h1>Una ruta de práctica hecha con tu propio trabajo.</h1>
      <p className="bajada">
        Sube tu currículum. La herramienta lo lee, resume tu perfil y te propone cinco casos de
        práctica tomados de lo que haces, ordenados de menor a mayor dificultad. Cada caso deja algo
        que puedes mostrar.
      </p>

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
          {estado === 'analizando' ? 'Analizando… puede tardar un par de minutos' : 'Analizar y crear mi ruta'}
        </button>
      </div>
      <p className="nota-privacidad">
        El texto se envía a un modelo de IA para analizarlo y no se guarda. En este navegador queda
        solo el resumen y la ruta, que puedes corregir o borrar cuando quieras.
      </p>
    </>
  )
}

export default function Ruta({ ruta, casos, espacio, onGuardar, onPracticar, onAbrir, onBorrar }) {
  if (!ruta) return <Subir espacio={espacio} onListo={onGuardar} />

  const { perfil, pasos } = ruta
  const cambiarPerfil = (campo, valor) => onGuardar({ perfil: { ...perfil, [campo]: valor }, ruta: pasos }, true)
  const avance = pasos.map((p) => {
    const caso = casos.find((c) => c.id === p.casoId)
    return { caso, listo: caso ? evaluar(caso).listo : false }
  })
  const listos = avance.filter((a) => a.listo).length

  return (
    <>
      <p className="sobretitulo">Mi ruta</p>
      <h1>{perfil.rol || 'Tu perfil'}</h1>
      <p className="bajada">{perfil.resumen}</p>

      <section className="bloque">
        <h2>Tu perfil</h2>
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

      <section className="bloque">
        <h2>
          Tu ruta · {listos} de {pasos.length} listos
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
                    Foco: {nombreDe(ETAPAS, p.etapa ?? p.competencia)} · {nombreDe(TIPOS, p.modo)}
                    {caso && <strong> · {listo ? 'Listo para firmar' : 'En curso'}</strong>}
                  </p>
                  <h3>{p.titulo}</h3>
                  <p>{p.porque}</p>
                  <p className="ruta-caso">
                    <span>Caso de práctica</span> {p.caso.titulo}
                  </p>
                  {p.portafolio && (
                    <p className="ruta-caso">
                      <span>Para tu portafolio</span> {p.portafolio}
                    </p>
                  )}
                  <button
                    type="button"
                    className={caso ? 'boton secundario' : 'boton'}
                    onClick={() => (caso ? onAbrir(caso.id) : onPracticar(i))}
                  >
                    {caso ? 'Abrir el caso' : 'Practicar este paso'}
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
