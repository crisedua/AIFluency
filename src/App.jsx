import { useEffect, useRef, useState } from 'react'
import {
  CONTROLES,
  DIMENSIONES,
  ESTADOS,
  MIN_AFIRMACIONES,
  MODOS,
  briefDe,
  casoEjemplo,
  casoEjemploAgencia,
  casoVacio,
  evaluar,
  nuevaAfirmacion,
} from './caso.js'
import Asistente from './Asistente.jsx'
import Guia from './Guia.jsx'
import Ruta from './Ruta.jsx'
import { perfilEnTexto } from './cv.js'
import { useSincro } from './sincro.js'

const CLAVE = 'cuatro-d:v1'
const EJEMPLO_AGENCIA = 'ejemplo:agencia'
const CASO_EN_ESPERA = casoVacio('Cargando…')

const PASOS = [
  { id: 'delegar', nombre: 'Delegar', pregunta: '¿Conviene usar IA aquí, y para qué parte?' },
  { id: 'describir', nombre: 'Describir', pregunta: '¿Qué necesita saber el sistema para ser útil?' },
  { id: 'discernir', nombre: 'Discernir', pregunta: '¿Lo que volvió resiste una revisión?' },
  { id: 'diligencia', nombre: 'Diligencia', pregunta: '¿Respondes por esto con tu nombre?' },
]

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function cargar() {
  // Un enlace personal (#e=<uuid>) abre los mismos casos en otro dispositivo.
  const enlace = new URLSearchParams(window.location.hash.slice(1)).get('e')
  if (enlace) window.history.replaceState(null, '', window.location.pathname)
  const ajeno = enlace && UUID.test(enlace) ? enlace.toLowerCase() : null

  let guardado = null
  try {
    guardado = JSON.parse(localStorage.getItem(CLAVE))
  } catch {
    // Datos ilegibles: se parte de cero con el ejemplo.
  }
  if (guardado?.casos?.length && (!ajeno || ajeno === guardado.espacio)) {
    return { subidos: [], ...guardado, espacio: guardado.espacio ?? crypto.randomUUID() }
  }
  const ejemplo = casoEjemplo()
  return {
    casos: ajeno ? [] : [ejemplo, casoEjemploAgencia()],
    activoId: ejemplo.id,
    vista: 'discernir',
    espacio: ajeno ?? crypto.randomUUID(),
    subidos: [],
  }
}

const SINCRO = {
  cargando: 'Cargando…',
  guardando: 'Guardando…',
  guardado: 'Guardado',
  local: 'Sin conexión · guardado en este navegador',
}

function Campo({ etiqueta, ayuda, valor, onCambio, filas = 3, ejemplo }) {
  return (
    <label className="campo">
      <span className="campo-etiqueta">{etiqueta}</span>
      {ayuda && <span className="campo-ayuda">{ayuda}</span>}
      <textarea
        rows={filas}
        value={valor}
        placeholder={ejemplo}
        onChange={(e) => onCambio(e.target.value)}
      />
    </label>
  )
}

function Delegar({ caso, cambiar }) {
  const d = caso.delegar
  const set = (campo) => (valor) => cambiar('delegar', { [campo]: valor })
  return (
    <>
      <section className="bloque">
        <h2>Conciencia del problema</h2>
        <Campo
          etiqueta="¿Cuál es la meta?"
          ayuda="El resultado que importa, no la tarea. ¿Qué tiene que ser cierto cuando termines?"
          valor={d.objetivo}
          onCambio={set('objetivo')}
          ejemplo="Que el cliente entienda el cambio de alcance y lo apruebe esta semana."
        />
      </section>

      <section className="bloque">
        <h2>Conciencia de la plataforma</h2>
        <Campo
          etiqueta="¿Qué puede hacer este sistema, y qué no?"
          ayuda="Qué información ve, en qué suele equivocarse, qué no deberías confiarle."
          valor={d.plataforma}
          onCambio={set('plataforma')}
          ejemplo="Redacta bien, pero no conoce nuestros datos ni puede verificar fechas."
        />
      </section>

      <section className="bloque">
        <h2>Modo de trabajo</h2>
        <div className="modos" role="radiogroup" aria-label="Modo de trabajo">
          {MODOS.map((m) => (
            <label key={m.id} className={`modo ${d.modo === m.id ? 'activo' : ''}`}>
              <input
                type="radio"
                name="modo"
                checked={d.modo === m.id}
                onChange={() => set('modo')(m.id)}
              />
              <strong>{m.nombre}</strong>
              <span>{m.resumen}</span>
              <small>{m.detalle}</small>
            </label>
          ))}
        </div>
      </section>

      <section className="bloque">
        <h2>Reparto de tareas</h2>
        <div className="tres-columnas">
          <Campo
            etiqueta="Se queda contigo"
            ayuda="Decisiones, verificación, firma."
            valor={d.persona}
            onCambio={set('persona')}
          />
          <Campo
            etiqueta="Lo hacen juntos"
            ayuda="Lo que mejora con ida y vuelta."
            valor={d.compartido}
            onCambio={set('compartido')}
          />
          <Campo
            etiqueta="Lo toma el sistema"
            ayuda="Lo que puedes revisar después."
            valor={d.sistema}
            onCambio={set('sistema')}
          />
        </div>
      </section>
    </>
  )
}

function Describir({ caso, cambiar }) {
  const d = caso.describir
  const set = (campo) => (valor) => cambiar('describir', { [campo]: valor })
  const brief = briefDe(caso)
  const [copiado, setCopiado] = useState(false)
  const areaRef = useRef(null)

  async function copiar() {
    try {
      await navigator.clipboard.writeText(brief)
    } catch {
      areaRef.current?.select()
      document.execCommand('copy')
    }
    setCopiado(true)
    setTimeout(() => setCopiado(false), 2000)
  }

  return (
    <div className="dos-columnas">
      <div>
        <section className="bloque">
          <Campo
            etiqueta="Producto"
            ayuda="Qué debe salir, para quién y en qué formato."
            valor={d.producto}
            onCambio={set('producto')}
            filas={4}
          />
          <Campo
            etiqueta="Proceso"
            ayuda="Cómo debe abordar el trabajo: pasos, fuentes, orden."
            valor={d.proceso}
            onCambio={set('proceso')}
            filas={4}
          />
          <Campo
            etiqueta="Desempeño"
            ayuda="Cómo debe comportarse: tono, límites, cuándo detenerse o preguntar."
            valor={d.desempeno}
            onCambio={set('desempeno')}
            filas={4}
          />
        </section>
      </div>

      <aside className="brief">
        <div className="brief-cabecera">
          <h2>Tu encargo</h2>
          <button type="button" className="boton" onClick={copiar} disabled={!brief}>
            {copiado ? 'Copiado' : 'Copiar'}
          </button>
        </div>
        {brief ? (
          <textarea ref={areaRef} readOnly value={brief} rows={16} aria-label="Encargo armado" />
        ) : (
          <p className="vacio">Completa los tres campos y el encargo se arma aquí.</p>
        )}
        <p className="nota">
          Cópialo en el sistema de IA que uses. Luego pega lo que te devuelva en el paso Discernir.
          {caso.discernir.vueltas > 1 && ` Vas en la vuelta ${caso.discernir.vueltas} del ciclo.`}
        </p>
      </aside>
    </div>
  )
}

// Ubica cada afirmación dentro del borrador para poder resaltarla.
function tramosDe(borrador, afirmaciones) {
  const texto = borrador.toLowerCase()
  const rangos = []
  for (const a of afirmaciones) {
    const buscado = a.texto.trim().replace(/[.。]$/, '').toLowerCase()
    if (buscado.length < 4) continue
    const inicio = texto.indexOf(buscado)
    if (inicio >= 0) rangos.push({ inicio, fin: inicio + buscado.length, afirmacion: a })
  }
  rangos.sort((x, y) => x.inicio - y.inicio)
  const tramos = []
  let cursor = 0
  for (const r of rangos) {
    if (r.inicio < cursor) continue
    if (r.inicio > cursor) tramos.push({ texto: borrador.slice(cursor, r.inicio) })
    tramos.push({ texto: borrador.slice(r.inicio, r.fin), afirmacion: r.afirmacion })
    cursor = r.fin
  }
  if (cursor < borrador.length) tramos.push({ texto: borrador.slice(cursor) })
  return tramos
}

function Borrador({ caso, cambiar, onMarcar, onIrAfirmacion }) {
  const d = caso.discernir
  const [modo, setModo] = useState(d.borrador.trim() ? 'leer' : 'editar')
  const [seleccion, setSeleccion] = useState(null)
  const lecturaRef = useRef(null)
  const tramos = tramosDe(d.borrador, d.afirmaciones)

  function alSoltar() {
    const sel = window.getSelection()
    const texto = sel?.toString().replace(/\s+/g, ' ').trim() ?? ''
    const caja = lecturaRef.current
    if (!caja || texto.length < 4 || !caja.contains(sel.anchorNode) || !caja.contains(sel.focusNode)) {
      return setSeleccion(null)
    }
    const r = sel.getRangeAt(0).getBoundingClientRect()
    const c = caja.getBoundingClientRect()
    setSeleccion({ texto, x: r.left + r.width / 2 - c.left, y: r.top - c.top })
  }

  function marcar() {
    onMarcar(seleccion.texto)
    window.getSelection()?.removeAllRanges()
    setSeleccion(null)
  }

  return (
    <section className="bloque borrador">
      <div className="fila-titulo">
        <h2>Lo que devolvió la IA</h2>
        <div className="pestanas" role="tablist" aria-label="Vista del borrador">
          {[
            ['leer', 'Leer y marcar'],
            ['editar', 'Editar'],
          ].map(([id, nombre]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={modo === id}
              className={modo === id ? 'activo' : ''}
              onClick={() => {
                setModo(id)
                setSeleccion(null)
              }}
            >
              {nombre}
            </button>
          ))}
        </div>
      </div>
      {modo === 'editar' ? (
        <textarea
          rows={12}
          value={d.borrador}
          aria-label="Lo que devolvió la IA"
          placeholder="Pega aquí el resultado."
          onChange={(e) => cambiar('discernir', { borrador: e.target.value })}
        />
      ) : d.borrador.trim() ? (
        <div className="lectura" ref={lecturaRef} onMouseUp={alSoltar} onKeyUp={alSoltar}>
          {tramos.map((t, i) =>
            t.afirmacion ? (
              <mark
                key={i}
                className={t.afirmacion.estado}
                role="button"
                tabIndex={0}
                title="Ir a esta afirmación"
                onClick={() => onIrAfirmacion(t.afirmacion.id)}
                onKeyDown={(e) => e.key === 'Enter' && onIrAfirmacion(t.afirmacion.id)}
              >
                {t.texto}
              </mark>
            ) : (
              <span key={i}>{t.texto}</span>
            ),
          )}
          {seleccion && (
            <button
              type="button"
              className="flotante"
              style={{ left: seleccion.x, top: seleccion.y }}
              onMouseDown={(e) => e.preventDefault()}
              onClick={marcar}
            >
              Marcar como afirmación
            </button>
          )}
        </div>
      ) : (
        <p className="vacio">Aún no hay borrador. Pásate a «Editar» y pega lo que devolvió la IA.</p>
      )}
      <p className="nota">
        Selecciona una frase para convertirla en afirmación. Las marcadas toman el color de su
        veredicto.
      </p>
    </section>
  )
}

function Discernir({ caso, cambiar, evaluacion, irA }) {
  const d = caso.discernir
  const setAfirmaciones = (afirmaciones) => cambiar('discernir', { afirmaciones })
  const editar = (id, cambios) =>
    setAfirmaciones(d.afirmaciones.map((a) => (a.id === id ? { ...a, ...cambios } : a)))

  function marcar(texto) {
    const libre = d.afirmaciones.find((a) => !a.texto.trim())
    if (libre) editar(libre.id, { texto })
    else setAfirmaciones([...d.afirmaciones, nuevaAfirmacion(texto)])
  }

  function irAfirmacion(id) {
    const nodo = document.getElementById(`afirmacion-${id}`)
    nodo?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    nodo?.classList.remove('destello')
    requestAnimationFrame(() => nodo?.classList.add('destello'))
  }

  function refinar() {
    cambiar('discernir', { vueltas: d.vueltas + 1 })
    irA('describir')
  }

  return (
    <>
      <div className="dos-columnas">
        <Borrador caso={caso} cambiar={cambiar} onMarcar={marcar} onIrAfirmacion={irAfirmacion} />
        <section className="bloque">
          <Campo
            etiqueta="Contra qué lo compruebas"
            ayuda="Tus notas, datos o fuentes. Lo que sabes que es cierto."
            valor={d.referencia}
            onCambio={(referencia) => cambiar('discernir', { referencia })}
            filas={12}
          />
        </section>
      </div>

      <section className="bloque">
        <div className="fila-titulo">
          <h2>Afirmaciones</h2>
          <p className="contador">
            {evaluacion.revisadas} de {MIN_AFIRMACIONES} revisadas como mínimo
          </p>
        </div>
        <p className="campo-ayuda">
          Saca del borrador cada dato que alguien podría tomar por cierto. Compruébalo y márcalo.
        </p>
        <ul className="afirmaciones">
          {d.afirmaciones.map((a, i) => (
            <li key={a.id} id={`afirmacion-${a.id}`} className={`afirmacion ${a.estado}`}>
              <input
                type="text"
                className="afirmacion-texto"
                value={a.texto}
                aria-label={`Afirmación ${i + 1}`}
                placeholder="Escribe una afirmación del borrador"
                onChange={(e) => editar(a.id, { texto: e.target.value })}
              />
              <div className="estados" role="radiogroup" aria-label={`Veredicto de la afirmación ${i + 1}`}>
                {ESTADOS.map((e) => (
                  <button
                    key={e.id}
                    type="button"
                    role="radio"
                    aria-checked={a.estado === e.id}
                    className={`estado ${e.id} ${a.estado === e.id ? 'activo' : ''}`}
                    onClick={() => editar(a.id, { estado: a.estado === e.id ? 'pendiente' : e.id })}
                  >
                    {e.nombre}
                  </button>
                ))}
              </div>
              {(a.estado !== 'pendiente' || a.nota) && (
                <input
                  type="text"
                  className="afirmacion-nota"
                  value={a.nota}
                  aria-label={`Evidencia de la afirmación ${i + 1}`}
                  placeholder="¿Cómo lo comprobaste?"
                  onChange={(e) => editar(a.id, { nota: e.target.value })}
                />
              )}
              <button
                type="button"
                className="quitar"
                aria-label={`Quitar afirmación ${i + 1}`}
                onClick={() => setAfirmaciones(d.afirmaciones.filter((x) => x.id !== a.id))}
              >
                Quitar
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="boton secundario"
          onClick={() => setAfirmaciones([...d.afirmaciones, nuevaAfirmacion()])}
        >
          Agregar afirmación
        </button>
      </section>

      <section className="bloque">
        <h2>Puntajes</h2>
        <div className="puntajes">
          {DIMENSIONES.map((dim) => (
            <fieldset key={dim.id} className="puntaje">
              <legend>{dim.nombre}</legend>
              <p>{dim.pregunta}</p>
              <div className="escala">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={d.puntajes[dim.id] === n}
                    aria-label={`${dim.nombre}: ${n} de 5`}
                    className={d.puntajes[dim.id] === n ? 'activo' : ''}
                    onClick={() =>
                      cambiar('discernir', { puntajes: { ...d.puntajes, [dim.id]: n } })
                    }
                  >
                    {n}
                  </button>
                ))}
              </div>
              <small>1 = no sirve · 5 = listo para usar</small>
            </fieldset>
          ))}
        </div>
      </section>

      <section className={`veredicto ${evaluacion.pasos.discernir ? 'bien' : ''}`}>
        {evaluacion.fallidas > 0 ? (
          <p>
            <strong>Una afirmación que falla bloquea la firma.</strong> Corrige el borrador y vuelve
            a marcarla, o refina el encargo y pide de nuevo.
          </p>
        ) : evaluacion.pasos.discernir ? (
          <p>
            <strong>Revisión completa.</strong>{' '}
            {evaluacion.inciertas > 0
              ? evaluacion.inciertas === 1
                ? 'Queda 1 afirmación incierta: decide si la resuelves o la declaras antes de firmar.'
                : `Quedan ${evaluacion.inciertas} afirmaciones inciertas: decide si las resuelves o las declaras antes de firmar.`
              : 'Puedes pasar a Diligencia.'}
          </p>
        ) : (
          <p>
            Para avanzar necesitas al menos {MIN_AFIRMACIONES} afirmaciones revisadas y los tres
            puntajes.
          </p>
        )}
        <button type="button" className="boton secundario" onClick={refinar}>
          Refinar el encargo (vuelta {d.vueltas + 1})
        </button>
      </section>
    </>
  )
}

function Diligencia({ caso, cambiar, evaluacion }) {
  const d = caso.diligencia
  return (
    <>
      <section
        className={`banner ${evaluacion.listo ? 'bien' : 'mal'}`}
        role="status"
        aria-live="polite"
      >
        <span className="sello" aria-hidden="true">
          {evaluacion.listo ? 'Revisado' : 'En revisión'}
        </span>
        <h2>{evaluacion.listo ? 'Puedes enviarlo con tu nombre.' : 'No lo envíes.'}</h2>
        {evaluacion.listo ? (
          <p>
            Revisaste {evaluacion.revisadas} afirmaciones, ninguna falla, y confirmaste los tres
            controles.
            {evaluacion.inciertas > 0 &&
              ` Inciertas: ${evaluacion.inciertas}. Asegúrate de haberlas declarado.`}{' '}
            La decisión de enviar sigue siendo tuya.
          </p>
        ) : (
          <ul>
            {evaluacion.bloqueos.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        )}
      </section>

      <section className="bloque">
        <h2>Tres controles</h2>
        <ul className="controles">
          {CONTROLES.map((c) => (
            <li key={c.id}>
              <label className="interruptor">
                <input
                  type="checkbox"
                  role="switch"
                  checked={d[c.id]}
                  onChange={(e) => cambiar('diligencia', { [c.id]: e.target.checked })}
                />
                <span className="pista" aria-hidden="true" />
                <span>
                  <strong>{c.nombre}</strong>
                  <span className="campo-ayuda">{c.texto}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
        <Campo
          etiqueta="Qué vas a declarar"
          ayuda="Una línea sobre el uso de IA, para quien recibe el trabajo."
          valor={d.declaracion}
          onCambio={(declaracion) => cambiar('diligencia', { declaracion })}
          filas={2}
          ejemplo="Borrador redactado con apoyo de IA; cifras y fechas verificadas por mí."
        />
      </section>
    </>
  )
}

export default function App() {
  const [estado, setEstado] = useState(cargar)
  const { sincro, borrarRemoto } = useSincro(estado, setEstado)
  const [enlaceCopiado, setEnlaceCopiado] = useState(false)
  const caso =
    estado.casos.find((c) => c.id === estado.activoId) ?? estado.casos[0] ?? CASO_EN_ESPERA
  const evaluacion = evaluar(caso)
  const listos = PASOS.filter((p) => evaluacion.pasos[p.id]).length
  const enGuia = estado.vista === 'guia'
  const enRuta = estado.vista === 'ruta'
  const fueraDeCaso = enGuia || enRuta
  const indice = PASOS.findIndex((p) => p.id === estado.vista)
  const paso = PASOS[indice]

  useEffect(() => {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(estado))
    } catch {
      // Sin almacenamiento disponible: la sesión sigue funcionando en memoria.
    }
  }, [estado])

  const irA = (vista) => {
    setEstado((e) => ({ ...e, vista }))
    window.scrollTo({ top: 0 })
  }

  const cambiarCaso = (cambios) =>
    setEstado((e) => ({
      ...e,
      casos: e.casos.map((c) =>
        c.id === caso.id ? { ...c, ...cambios(c), actualizado: Date.now() } : c,
      ),
    }))

  const cambiar = (seccion, cambios) =>
    cambiarCaso((c) => ({ [seccion]: { ...c[seccion], ...cambios } }))

  function crearCaso() {
    const nuevo = casoVacio()
    setEstado((e) => ({ ...e, casos: [...e.casos, nuevo], activoId: nuevo.id, vista: 'delegar' }))
  }

  function cargarEjemploAgencia() {
    const ejemplo = casoEjemploAgencia()
    setEstado((e) => ({ ...e, casos: [...e.casos, ejemplo], activoId: ejemplo.id, vista: 'delegar' }))
    window.scrollTo({ top: 0 })
  }

  function borrarCaso() {
    if (!window.confirm(`¿Borrar el caso «${caso.titulo}»? No se puede deshacer.`)) return
    borrarRemoto(caso.id)
    setEstado((e) => {
      const resto = e.casos.filter((c) => c.id !== caso.id)
      const casos = resto.length ? resto : [casoEjemplo()]
      return {
        ...e,
        casos,
        activoId: casos[0].id,
        vista: resto.length ? 'delegar' : 'discernir',
        subidos: e.subidos.filter((id) => id !== caso.id),
      }
    })
  }

  // Guarda el perfil y la ruta que salieron del CV (o una corrección hecha a mano).
  function guardarRuta({ perfil, ruta }, correccion = false) {
    setEstado((e) => ({
      ...e,
      ruta: { perfil, pasos: correccion ? ruta : ruta.map((p) => ({ ...p, casoId: null })) },
    }))
    if (!correccion) window.scrollTo({ top: 0 })
  }

  // Crea un caso a partir de un paso de la ruta, con lo que ya se sabe.
  function practicar(i) {
    const p = estado.ruta.pasos[i]
    const nuevo = casoVacio(p.caso.titulo)
    nuevo.delegar = { ...nuevo.delegar, objetivo: p.caso.objetivo, modo: p.modo, persona: p.caso.persona, sistema: p.caso.sistema }
    nuevo.describir = { ...nuevo.describir, producto: p.caso.producto }
    nuevo.comprobar = p.caso.comprobar
    setEstado((e) => ({
      ...e,
      casos: [...e.casos, nuevo],
      activoId: nuevo.id,
      vista: 'delegar',
      ruta: { ...e.ruta, pasos: e.ruta.pasos.map((x, j) => (j === i ? { ...x, casoId: nuevo.id } : x)) },
    }))
    window.scrollTo({ top: 0 })
  }

  function abrirCaso(id) {
    setEstado((e) => ({ ...e, activoId: id, vista: 'delegar' }))
    window.scrollTo({ top: 0 })
  }

  function borrarRuta() {
    if (!window.confirm('¿Borrar tu perfil y tu ruta? Los casos que ya creaste se conservan.')) return
    setEstado((e) => ({ ...e, ruta: null }))
  }

  async function copiarEnlace() {
    const enlace = `${window.location.origin}/#e=${estado.espacio}`
    try {
      await navigator.clipboard.writeText(enlace)
      setEnlaceCopiado(true)
      setTimeout(() => setEnlaceCopiado(false), 2000)
    } catch {
      window.prompt('Copia tu enlace personal:', enlace)
    }
  }

  const propsPaso = { caso, cambiar, evaluacion, irA }

  return (
    <div className="pagina">
      <header className="cabecera">
        <button type="button" className="marca" onClick={() => irA('delegar')}>
          Cuatro D
        </button>
        <div className="casos">
          <label>
            <span className="solo-lector">Caso</span>
            <select
              value={caso.id}
              onChange={(e) => {
                if (e.target.value === EJEMPLO_AGENCIA) return cargarEjemploAgencia()
                setEstado((s) => ({
                  ...s,
                  activoId: e.target.value,
                  vista: s.vista === 'guia' || s.vista === 'ruta' ? 'delegar' : s.vista,
                }))
              }}
            >
              {estado.casos.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.titulo || 'Caso sin título'}
                </option>
              ))}
              {!estado.casos.some((c) => c.ejemplo === 'agencia') && (
                <optgroup label="Ejemplos">
                  <option value={EJEMPLO_AGENCIA}>Cargar ejemplo de Agencia (Duet)</option>
                </optgroup>
              )}
            </select>
          </label>
          <button type="button" className="boton secundario" onClick={crearCaso}>
            Nuevo caso
          </button>
        </div>
        <div className="vistas">
          {fueraDeCaso && (
            <button type="button" className="enlace" onClick={() => irA('delegar')}>
              Volver al caso
            </button>
          )}
          <button type="button" className={`enlace ${enRuta ? 'activo' : ''}`} onClick={() => irA('ruta')}>
            Mi ruta
          </button>
          <button type="button" className={`enlace ${enGuia ? 'activo' : ''}`} onClick={() => irA('guia')}>
            Guía
          </button>
        </div>
      </header>

      {!fueraDeCaso && (
        <nav aria-label="Pasos del caso">
          <ol className="pasos">
            {PASOS.map((p, i) => (
              <li key={p.id}>
                <button
                  type="button"
                  className={`paso ${p.id === estado.vista ? 'actual' : ''}`}
                  aria-current={p.id === estado.vista ? 'step' : undefined}
                  onClick={() => irA(p.id)}
                >
                  <span className="paso-numero">{i + 1}</span>
                  <span className="paso-nombre">{p.nombre}</span>
                  {evaluacion.pasos[p.id] && (
                    <span className="paso-estado listo">
                      <span aria-hidden="true">✓</span>
                      <span className="solo-lector">Listo</span>
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ol>
          <div className="progreso" aria-hidden="true">
            <span style={{ width: `${(listos / PASOS.length) * 100}%` }} />
          </div>
        </nav>
      )}

      <main>
        {enGuia ? (
          <div className="hoja" key="guia">
            <Guia onVolver={() => irA('delegar')} />
          </div>
        ) : enRuta ? (
          <div className="hoja" key="ruta">
            <Ruta
              ruta={estado.ruta}
              casos={estado.casos}
              espacio={estado.espacio}
              onGuardar={guardarRuta}
              onPracticar={practicar}
              onAbrir={abrirCaso}
              onBorrar={borrarRuta}
            />
          </div>
        ) : (
          <div className="hoja" key={caso.id + paso.id}>
            <div className="titulo-caso">
              <input
                type="text"
                value={caso.titulo}
                aria-label="Título del caso"
                placeholder="Título del caso"
                onChange={(e) => cambiarCaso(() => ({ titulo: e.target.value }))}
              />
            </div>
            <p className="sobretitulo">
              Paso {indice + 1} de 4 · {paso.nombre}
            </p>
            <h1>{paso.pregunta}</h1>

            {paso.id === 'discernir' && caso.comprobar?.length > 0 && (
              <aside className="comprobar">
                <strong>De tu ruta: qué comprobar en este caso</strong>
                <ul>
                  {caso.comprobar.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </aside>
            )}
            {paso.id === 'delegar' && <Delegar {...propsPaso} />}
            {paso.id === 'describir' && <Describir {...propsPaso} />}
            {paso.id === 'discernir' && <Discernir {...propsPaso} />}
            {paso.id === 'diligencia' && <Diligencia {...propsPaso} />}

            <div className="avance">
              {indice > 0 && (
                <button type="button" className="boton secundario" onClick={() => irA(PASOS[indice - 1].id)}>
                  ← {PASOS[indice - 1].nombre}
                </button>
              )}
              {indice < PASOS.length - 1 && (
                <button type="button" className="boton" onClick={() => irA(PASOS[indice + 1].id)}>
                  {PASOS[indice + 1].nombre} →
                </button>
              )}
            </div>
          </div>
        )}
      </main>

      <footer className="pie">
        <p>
          Basado en el <em>AI Fluency Framework</em> de Rick Dakan, Joseph Feller y Anthropic (CC
          BY-NC-SA 4.0). Herramienta de práctica independiente; no es el curso oficial.
        </p>
        <details>
          <summary>
            <span className={`sincro ${sincro === 'local' ? 'error' : ''}`} role="status">
              {SINCRO[sincro]}
            </span>
            {' · '}Guardado y privacidad
          </summary>
          <p>
            Tus casos se guardan en este navegador y en la nube, sin cuenta. Para abrirlos en otro
            dispositivo,{' '}
            <button type="button" className="quitar" onClick={copiarEnlace}>
              {enlaceCopiado ? 'enlace copiado' : 'copia tu enlace personal'}
            </button>
            . Quien tenga ese enlace puede verlos. Si usas el asistente, tu pregunta y el caso
            abierto se envían a un modelo de IA; lo mismo el texto de tu CV si creas tu ruta, que no se
            guarda. No pegues datos confidenciales.
          </p>
          {!fueraDeCaso && (
            <p>
              <button type="button" className="quitar" onClick={borrarCaso}>
                Borrar este caso
              </button>
            </p>
          )}
        </details>
      </footer>
      <Asistente
        key={caso.id}
        caso={caso}
        vista={estado.vista}
        espacio={estado.espacio}
        perfil={perfilEnTexto(estado.ruta)}
      />
    </div>
  )
}
