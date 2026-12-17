import { useEffect, useRef, useState } from 'react'
import {
  CONSTANCIAS,
  ESTADOS,
  ETAPAS,
  PRODUCTO,
  RIESGOS,
  TIPOS,
  briefDe,
  casoEjemplo,
  casoEjemploAgencia,
  casoVacio,
  evaluar,
  fichaDe,
  normalizar,
  nuevaAfirmacion,
  nuevoCriterio,
} from './caso.js'
import Asistente from './Asistente.jsx'
import Guia from './Guia.jsx'
import { Armar } from './Inicio.jsx'
import Ruta from './Ruta.jsx'
import { perfilEnTexto } from './cv.js'
import { useSincro } from './sincro.js'

const CLAVE = 'cuatro-d:v1'
const EJEMPLO_AGENCIA = 'ejemplo:rutina'
const PLANTILLA = 'plantilla:'
const CASO_EN_ESPERA = casoVacio('Cargando…')

const PASOS = ETAPAS
const VISTA_ANTERIOR = { delegar: 'alcance', describir: 'encargo', discernir: 'control', diligencia: 'firma' }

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
    return {
      subidos: [],
      plantillas: [],
      ...guardado,
      // Quien ya usaba la herramienta ve una vez la pantalla de inicio nueva.
      vista: guardado.inicioVisto ? (VISTA_ANTERIOR[guardado.vista] ?? guardado.vista) : 'inicio',
      inicioVisto: true,
      espacio: guardado.espacio ?? crypto.randomUUID(),
    }
  }
  const ejemplo = casoEjemplo()
  return {
    casos: ajeno ? [] : [ejemplo, casoEjemploAgencia()],
    activoId: ejemplo.id,
    vista: 'inicio',
    inicioVisto: true,
    espacio: ajeno ?? crypto.randomUUID(),
    subidos: [],
    plantillas: [],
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

function Alcance({ caso, cambiar }) {
  const d = caso.delegar
  const set = (campo) => (valor) => cambiar('delegar', { [campo]: valor })
  return (
    <>
      <section className="bloque">
        <Campo
          etiqueta="1. ¿Qué necesitas tener listo, y para quién?"
          ayuda="Piensa en el resultado, no en la tarea."
          valor={d.objetivo}
          onCambio={set('objetivo')}
          ejemplo="Que el cliente entienda el cambio de alcance y lo apruebe esta semana."
        />
      </section>

      <section className="bloque">
        <p className="campo-etiqueta">2. ¿Cómo vas a trabajar con la IA?</p>
        <div className="modos" role="radiogroup" aria-label="Tipo de encargo">
          {TIPOS.map((m) => (
            <label key={m.id} className={`modo ${d.modo === m.id ? 'activo' : ''}`}>
              <input type="radio" name="tipo" checked={d.modo === m.id} onChange={() => set('modo')(m.id)} />
              <strong>{m.nombre}</strong>
              <span>{m.resumen}</span>
            </label>
          ))}
        </div>
      </section>

      <section className="bloque">
        <p className="campo-etiqueta">3. ¿Qué tan grave sería un error?</p>
        <p className="campo-ayuda">A más riesgo, más datos tendrás que comprobar antes de firmar.</p>
        <div className="modos" role="radiogroup" aria-label="Nivel de riesgo">
          {RIESGOS.map((r) => (
            <label key={r.id} className={`modo ${d.riesgo === r.id ? 'activo' : ''}`}>
              <input type="radio" name="riesgo" checked={d.riesgo === r.id} onChange={() => set('riesgo')(r.id)} />
              <strong>{r.nombre}</strong>
              <span>{r.detalle}</span>
            </label>
          ))}
        </div>
      </section>

      <details className="opcional">
        <summary>Opcional: la herramienta que usas y quién hace qué</summary>
        <Campo
          etiqueta="¿Con qué herramienta de IA, y qué sabes de ella?"
          ayuda="Qué información ve, en qué suele equivocarse, qué no deberías confiarle."
          valor={d.plataforma}
          onCambio={set('plataforma')}
          ejemplo="Redacta bien, pero no conoce nuestros datos ni puede verificar fechas."
        />
        <div className="tres-columnas">
          <Campo etiqueta="Tu parte" ayuda="Decidir, comprobar, firmar." valor={d.persona} onCambio={set('persona')} />
          <Campo etiqueta="A medias" ayuda="Lo que mejora con ida y vuelta." valor={d.compartido} onCambio={set('compartido')} />
          <Campo etiqueta="La herramienta" ayuda="Lo que puedes controlar después." valor={d.sistema} onCambio={set('sistema')} />
        </div>
      </details>
    </>
  )
}

function Encargo({ caso, cambiar }) {
  const d = caso.describir
  const set = (campo) => (valor) => cambiar('describir', { [campo]: valor })
  const setCriterios = (criterios) => cambiar('describir', { criterios })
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
            etiqueta="Entregable"
            ayuda="Qué debe salir, para quién, en qué formato y con qué extensión."
            valor={d.producto}
            onCambio={set('producto')}
            filas={4}
          />
          <Campo
            etiqueta="Insumos y método"
            ayuda="Qué material puede usar y en qué orden trabajar."
            valor={d.proceso}
            onCambio={set('proceso')}
            filas={4}
          />
          <Campo
            etiqueta="Límites"
            ayuda="Qué no debe hacer, qué tono usar y cuándo detenerse a preguntar."
            valor={d.desempeno}
            onCambio={set('desempeno')}
            filas={4}
          />
        </section>

        <section className="bloque">
          <h2>Criterios de aceptación</h2>
          <p className="campo-ayuda">
            Escríbelos antes de pedir. Son las condiciones que podrás comprobar con un sí o un no
            cuando vuelva el resultado.
          </p>
          <ul className="criterios">
            {d.criterios.map((c, i) => (
              <li key={c.id}>
                <input
                  type="text"
                  value={c.texto}
                  aria-label={`Criterio ${i + 1}`}
                  placeholder="Por ejemplo: cada cifra aparece en mis notas."
                  onChange={(e) =>
                    setCriterios(d.criterios.map((x) => (x.id === c.id ? { ...x, texto: e.target.value } : x)))
                  }
                />
                <button
                  type="button"
                  className="quitar"
                  aria-label={`Quitar criterio ${i + 1}`}
                  onClick={() => setCriterios(d.criterios.filter((x) => x.id !== c.id))}
                >
                  Quitar
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="boton secundario" onClick={() => setCriterios([...d.criterios, nuevoCriterio()])}>
            Agregar criterio
          </button>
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
          <textarea ref={areaRef} readOnly value={brief} rows={18} aria-label="Encargo armado" />
        ) : (
          <p className="vacio">Completa los campos y el encargo se arma aquí.</p>
        )}
        <p className="nota">
          Cópialo en la herramienta de IA que uses. Luego pega lo que te devuelva en la etapa Control.
          {caso.discernir.vueltas > 1 && ` Vas en la vuelta ${caso.discernir.vueltas} de este encargo.`}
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
                title="Ir a este dato"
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
              Marcar como dato a comprobar
            </button>
          )}
        </div>
      ) : (
        <p className="vacio">Aún no hay borrador. Pásate a «Editar» y pega lo que devolvió la IA.</p>
      )}
      <p className="nota">
        Selecciona una frase para convertirla en un dato a comprobar. Las marcadas toman el color de su
        veredicto.
      </p>
    </section>
  )
}

function Control({ caso, cambiar, evaluacion, irA }) {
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
    irA('encargo')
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
          <h2>Datos a comprobar</h2>
          <p className="contador">
            {evaluacion.revisadas} de {evaluacion.minimo} comprobados como mínimo
          </p>
        </div>
        <p className="campo-ayuda">
          Saca del borrador cada cifra, fecha, nombre o hecho que alguien podría tomar por cierto.
          Compruébalo contra tus fuentes y márcalo.
        </p>
        <ul className="afirmaciones">
          {d.afirmaciones.map((a, i) => (
            <li key={a.id} id={`afirmacion-${a.id}`} className={`afirmacion ${a.estado}`}>
              <input
                type="text"
                className="afirmacion-texto"
                value={a.texto}
                aria-label={`Dato ${i + 1}`}
                placeholder="Escribe un dato del borrador"
                onChange={(e) => editar(a.id, { texto: e.target.value })}
              />
              <div className="estados" role="radiogroup" aria-label={`Resultado del dato ${i + 1}`}>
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
                  aria-label={`Evidencia del dato ${i + 1}`}
                  placeholder="¿Cómo lo comprobaste?"
                  onChange={(e) => editar(a.id, { nota: e.target.value })}
                />
              )}
              <button
                type="button"
                className="quitar"
                aria-label={`Quitar dato ${i + 1}`}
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
          Agregar dato
        </button>
      </section>

      <section className="bloque">
        <h2>Criterios de aceptación</h2>
        {evaluacion.criterios.length === 0 ? (
          <p className="campo-ayuda">
            No escribiste criterios.{' '}
            <button type="button" className="quitar" onClick={() => irA('encargo')}>
              Agrégalos en el Encargo
            </button>{' '}
            para poder aceptar el resultado.
          </p>
        ) : (
          <ul className="afirmaciones">
            {evaluacion.criterios.map((c, i) => (
              <li key={c.id} className={`afirmacion criterio ${c.cumple === true ? 'sostiene' : c.cumple === false ? 'falla' : ''}`}>
                <span className="afirmacion-texto">{c.texto}</span>
                <div className="estados" role="radiogroup" aria-label={`Criterio ${i + 1}`}>
                  {[
                    [true, 'Cumple', 'sostiene'],
                    [false, 'No cumple', 'falla'],
                  ].map(([valor, nombre, clase]) => (
                    <button
                      key={nombre}
                      type="button"
                      role="radio"
                      aria-checked={c.cumple === valor}
                      className={`estado ${clase} ${c.cumple === valor ? 'activo' : ''}`}
                      onClick={() =>
                        cambiar('describir', {
                          criterios: caso.describir.criterios.map((x) =>
                            x.id === c.id ? { ...x, cumple: x.cumple === valor ? null : valor } : x,
                          ),
                        })
                      }
                    >
                      {nombre}
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={`veredicto ${evaluacion.pasos.control ? 'bien' : ''}`}>
        {evaluacion.pasos.control ? (
          <p>
            <strong>Control completo.</strong>{' '}
            {evaluacion.inciertas > 0
              ? evaluacion.inciertas === 1
                ? 'Queda 1 dato sin confirmar: decide si lo resuelves o lo declaras antes de firmar.'
                : `Quedan ${evaluacion.inciertas} datos sin confirmar: decide si los resuelves o los declaras antes de firmar.`
              : 'Puedes pasar a la Firma.'}
          </p>
        ) : (
          <ul>
            {evaluacion.control.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        )}
        <button type="button" className="boton secundario" onClick={refinar}>
          Ajustar el encargo (vuelta {d.vueltas + 1})
        </button>
      </section>
    </>
  )
}

function Firma({ caso, cambiar, evaluacion }) {
  const d = caso.diligencia
  return (
    <>
      <section className={`banner ${evaluacion.listo ? 'bien' : 'mal'}`} role="status" aria-live="polite">
        <span className="sello" aria-hidden="true">
          {evaluacion.listo ? 'Revisado' : 'En revisión'}
        </span>
        <h2>{evaluacion.listo ? 'Puedes enviarlo con tu nombre.' : 'No lo envíes.'}</h2>
        {evaluacion.listo ? (
          <p>
            Comprobaste {evaluacion.revisadas} datos, ninguno es incorrecto, se cumplen los{' '}
            {evaluacion.criterios.length} criterios de aceptación y dejaste las cuatro constancias.
            {evaluacion.inciertas > 0 && ` Sin confirmar: ${evaluacion.inciertas}. Asegúrate de haberlo declarado.`}{' '}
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
        <h2>Acta de firma</h2>
        <ul className="controles">
          {CONSTANCIAS.map((c) => (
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

function Cierre({ caso, cambiarCaso, plantillas, onGuardarPlantilla, onQuitarPlantilla }) {
  const [copiada, setCopiada] = useState(false)
  const ficha = fichaDe(caso)
  const guardada = plantillas.some((p) => p.casoId === caso.id)

  async function copiar() {
    try {
      await navigator.clipboard.writeText(ficha)
      setCopiada(true)
      setTimeout(() => setCopiada(false), 2000)
    } catch {
      window.prompt('Copia la ficha:', ficha)
    }
  }

  return (
    <>
      <section className="bloque">
        <h2>Lección aprendida</h2>
        <Campo
          etiqueta="¿Qué cambiarías en el encargo la próxima vez?"
          ayuda="Una o dos líneas. Lo que falló, lo que faltó pedir o lo que conviene comprobar primero."
          valor={caso.cierre.leccion}
          onCambio={(leccion) => cambiarCaso(() => ({ cierre: { leccion } }))}
          ejemplo="Pedir que marque [falta dato] en vez de completar cifras; partir comprobando las fechas."
        />
      </section>

      <section className="bloque">
        <h2>Plantilla</h2>
        <p className="campo-ayuda">
          Si este trabajo se repite, guarda el encargo como plantilla. La encontrarás en el selector
          de casos, arriba.
        </p>
        <button type="button" className="boton secundario" onClick={onGuardarPlantilla}>
          {guardada ? 'Actualizar la plantilla' : 'Guardar encargo como plantilla'}
        </button>
        {plantillas.length > 0 && (
          <ul className="plantillas">
            {plantillas.map((p) => (
              <li key={p.id}>
                {p.titulo}{' '}
                <button type="button" className="quitar" onClick={() => onQuitarPlantilla(p.id)}>
                  Quitar
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="bloque">
        <div className="fila-titulo">
          <h2>Ficha para tu portafolio</h2>
          <button type="button" className="boton secundario" onClick={copiar}>
            {copiada ? 'Copiada' : 'Copiar ficha'}
          </button>
        </div>
        <p className="campo-ayuda">
          Resume qué pediste, qué controlaste y qué aprendiste. Sirve para mostrar cómo trabajas con
          IA sin exponer el contenido.
        </p>
        <pre className="ficha">{ficha}</pre>
      </section>
    </>
  )
}

export default function App() {
  const [estado, setEstado] = useState(cargar)
  const { sincro, borrarRemoto } = useSincro(estado, setEstado)
  const [enlaceCopiado, setEnlaceCopiado] = useState(false)
  const [asistenteAbierto, setAsistenteAbierto] = useState(false)
  const [pedido, setPedido] = useState({ texto: '', n: 0 })
  const caso = normalizar(
    estado.casos.find((c) => c.id === estado.activoId) ?? estado.casos[0] ?? CASO_EN_ESPERA,
  )
  const evaluacion = evaluar(caso)
  const listos = PASOS.filter((p) => evaluacion.pasos[p.id]).length
  const enGuia = estado.vista === 'guia'
  const enRuta = estado.vista === 'ruta' || estado.vista === 'inicio'
  const fueraDeCaso = enGuia || enRuta
  const esEjemplo = Boolean(caso.esEjemplo || caso.ejemplo)
  const pasoDelPlan = estado.ruta?.pasos?.findIndex((p) => p.casoId === caso.id) ?? -1
  const tienePropios = estado.casos.some((c) => !c.esEjemplo && !c.ejemplo)
  const sinEmpezar = !caso.delegar.objetivo.trim() && !caso.describir.producto.trim()
  const indice = Math.max(0, PASOS.findIndex((p) => p.id === estado.vista))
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
        c.id === caso.id ? { ...normalizar(c), ...cambios(normalizar(c)), actualizado: Date.now() } : c,
      ),
    }))

  const cambiar = (seccion, cambios) =>
    cambiarCaso((c) => ({ [seccion]: { ...c[seccion], ...cambios } }))

  function crearCaso() {
    const nuevo = casoVacio()
    setEstado((e) => ({ ...e, casos: [...e.casos, nuevo], activoId: nuevo.id, vista: 'alcance' }))
  }

  // El asistente propuso un caso a partir de una frase: se crea (o se rellena el caso vacío).
  function casoArmado(b, enEste = false) {
    const base = enEste ? caso : casoVacio(b.titulo)
    const nuevo = {
      ...base,
      titulo: b.titulo,
      armado: true,
      actualizado: Date.now(),
      delegar: { ...base.delegar, objetivo: b.objetivo, modo: b.modo, riesgo: b.riesgo, persona: b.persona, compartido: b.compartido, sistema: b.sistema },
      describir: {
        ...base.describir,
        producto: b.producto,
        proceso: b.proceso,
        desempeno: b.desempeno,
        criterios: b.criterios.length ? b.criterios.map((c) => nuevoCriterio(c)) : base.describir.criterios,
      },
    }
    setEstado((e) => ({
      ...e,
      casos: enEste ? e.casos.map((c) => (c.id === nuevo.id ? nuevo : c)) : [...e.casos, nuevo],
      activoId: nuevo.id,
      vista: 'alcance',
    }))
    window.scrollTo({ top: 0 })
  }

  function verEjemplo() {
    const existente = estado.casos.find((c) => c.esEjemplo)
    const ejemplo = existente ?? casoEjemplo()
    setEstado((e) => ({
      ...e,
      casos: existente ? e.casos : [...e.casos, ejemplo],
      activoId: ejemplo.id,
      vista: 'alcance',
    }))
    window.scrollTo({ top: 0 })
  }

  function pedirAyuda(texto) {
    setAsistenteAbierto(true)
    setPedido((p) => ({ texto, n: p.n + 1 }))
  }

  function guardarPlantilla() {
    const plantilla = {
      id: crypto.randomUUID(),
      casoId: caso.id,
      titulo: caso.titulo || 'Encargo sin título',
      delegar: caso.delegar,
      describir: { ...caso.describir, criterios: caso.describir.criterios.map((c) => ({ ...c, cumple: null })) },
    }
    setEstado((e) => ({ ...e, plantillas: [...(e.plantillas ?? []).filter((p) => p.casoId !== caso.id), plantilla] }))
  }

  function usarPlantilla(id) {
    const p = (estado.plantillas ?? []).find((x) => x.id === id)
    if (!p) return
    const nuevo = casoVacio(p.titulo)
    nuevo.delegar = { ...nuevo.delegar, ...p.delegar }
    nuevo.describir = { ...p.describir, criterios: p.describir.criterios.map((c) => nuevoCriterio(c.texto)) }
    setEstado((e) => ({ ...e, casos: [...e.casos, nuevo], activoId: nuevo.id, vista: 'alcance' }))
    window.scrollTo({ top: 0 })
  }

  function cargarEjemploAgencia() {
    const ejemplo = casoEjemploAgencia()
    setEstado((e) => ({ ...e, casos: [...e.casos, ejemplo], activoId: ejemplo.id, vista: 'alcance' }))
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
        vista: resto.length ? 'alcance' : 'control',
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
    nuevo.describir = {
      ...nuevo.describir,
      producto: p.caso.producto,
      criterios: p.caso.comprobar.length ? p.caso.comprobar.map((c) => nuevoCriterio(c)) : nuevo.describir.criterios,
    }
    setEstado((e) => ({
      ...e,
      casos: [...e.casos, nuevo],
      activoId: nuevo.id,
      vista: 'alcance',
      ruta: { ...e.ruta, pasos: e.ruta.pasos.map((x, j) => (j === i ? { ...x, casoId: nuevo.id } : x)) },
    }))
    window.scrollTo({ top: 0 })
  }

  function abrirCaso(id) {
    setEstado((e) => ({ ...e, activoId: id, vista: 'alcance' }))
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
        <button type="button" className="marca" onClick={() => irA('inicio')}>
          {PRODUCTO}
        </button>
        <div className="casos" hidden={fueraDeCaso && !tienePropios}>
          <label>
            <span className="solo-lector">Caso</span>
            <select
              value={caso.id}
              onChange={(e) => {
                if (e.target.value === EJEMPLO_AGENCIA) return cargarEjemploAgencia()
                if (e.target.value.startsWith(PLANTILLA)) return usarPlantilla(e.target.value.slice(PLANTILLA.length))
                setEstado((s) => ({
                  ...s,
                  activoId: e.target.value,
                  vista: ['guia', 'ruta', 'inicio'].includes(s.vista) ? 'alcance' : s.vista,
                }))
              }}
            >
              {estado.casos.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.titulo || 'Caso sin título'}
                </option>
              ))}
              {(estado.plantillas ?? []).length > 0 && (
                <optgroup label="Nuevo caso desde plantilla">
                  {estado.plantillas.map((p) => (
                    <option key={p.id} value={PLANTILLA + p.id}>
                      {p.titulo}
                    </option>
                  ))}
                </optgroup>
              )}
              {!estado.casos.some((c) => c.ejemplo === 'rutina' || c.ejemplo === 'agencia') && (
                <optgroup label="Ejemplos">
                  <option value={EJEMPLO_AGENCIA}>Cargar ejemplo de rutina programada (Duet)</option>
                </optgroup>
              )}
            </select>
          </label>
          <button type="button" className="boton secundario" onClick={crearCaso}>
            Nuevo caso
          </button>
        </div>
        <div className="vistas">
          {fueraDeCaso && tienePropios && (
            <button type="button" className="enlace" onClick={() => irA('alcance')}>
              Volver al caso
            </button>
          )}
          <button type="button" className={`enlace ${enRuta ? 'activo' : ''}`} onClick={() => irA('ruta')}>
            Mi plan
          </button>
          <button type="button" className={`enlace ${enGuia ? 'activo' : ''}`} onClick={() => irA('guia')}>
            Guía
          </button>
        </div>
      </header>

      {!fueraDeCaso && (
        <nav aria-label="Etapas del caso">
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
                  <span className="paso-nombre">
                    {p.nombre}
                    <small>{p.corto}</small>
                  </span>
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
            <Guia onVolver={() => irA('alcance')} />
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
              onEjemplo={verEjemplo}
            />
          </div>
        ) : (
          <div className="hoja" key={caso.id + paso.id}>
            {pasoDelPlan >= 0 && (
              <p className="de-plan">
                <span>
                  <strong>Práctica {pasoDelPlan + 1} de tu plan.</strong>{' '}
                  {estado.ruta.pasos[pasoDelPlan].habilidad && `Habilidad: ${estado.ruta.pasos[pasoDelPlan].habilidad}. `}
                  {estado.ruta.pasos[pasoDelPlan].portafolio && `Al terminar tendrás: ${estado.ruta.pasos[pasoDelPlan].portafolio}`}
                </span>
                <button type="button" className="quitar" onClick={() => irA('ruta')}>
                  Volver a mi plan
                </button>
              </p>
            )}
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
              Etapa {indice + 1} de {PASOS.length} · {paso.nombre}
            </p>
            <h1>{paso.pregunta}</h1>
            <div className="que-haces">
              <p>
                {paso.accion} <em>{paso.porque}</em>
              </p>
              <button type="button" className="boton secundario ayuda-ia" onClick={() => pedirAyuda(paso.ayuda)}>
                <span aria-hidden="true">✦</span> Pedir ayuda al asistente
              </button>
            </div>

            {esEjemplo && (
              <p className="aviso">
                <strong>Este es un ejemplo ya resuelto.</strong> Así se ve una práctica: avanza con
                «Siguiente» y mira cómo se pide, se revisa y se firma un informe hecho con IA.{' '}
                <button type="button" className="quitar" onClick={() => irA('ruta')}>
                  Ver qué habilidades necesito yo
                </button>
              </p>
            )}
            {caso.armado && paso.id === 'alcance' && (
              <p className="aviso">
                <strong>El asistente armó este borrador.</strong> Léelo y corrige lo que no calce con tu
                trabajo: tú decides. El pedido completo está en el paso 2.
              </p>
            )}
            {sinEmpezar && !esEjemplo && paso.id === 'alcance' && (
              <Armar
                compacto
                espacio={estado.espacio}
                perfil={perfilEnTexto(estado.ruta)}
                onListo={(b) => casoArmado(b, true)}
              />
            )}

            {paso.id === 'alcance' && <Alcance {...propsPaso} />}
            {paso.id === 'encargo' && <Encargo {...propsPaso} />}
            {paso.id === 'control' && <Control {...propsPaso} />}
            {paso.id === 'firma' && <Firma {...propsPaso} />}
            {paso.id === 'cierre' && (
              <Cierre
                caso={caso}
                cambiarCaso={cambiarCaso}
                plantillas={estado.plantillas ?? []}
                onGuardarPlantilla={guardarPlantilla}
                onQuitarPlantilla={(id) =>
                  setEstado((e) => ({ ...e, plantillas: e.plantillas.filter((p) => p.id !== id) }))
                }
              />
            )}

            <div className="avance">
              {indice > 0 && (
                <button type="button" className="boton secundario" onClick={() => irA(PASOS[indice - 1].id)}>
                  ← {PASOS[indice - 1].nombre}
                </button>
              )}
              {indice < PASOS.length - 1 && (
                <button type="button" className="boton" onClick={() => irA(PASOS[indice + 1].id)}>
                  Siguiente: {PASOS[indice + 1].nombre} →
                </button>
              )}
            </div>
          </div>
        )}
      </main>

      <footer className="pie">
        <p>
          {PRODUCTO} · Habilidades de IA para el trabajo que buscas. Método del ciclo del encargo, de
          Eduardo Escalante.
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
        key={caso.id + (fueraDeCaso ? ':plan' : ':caso')}
        caso={caso}
        vista={estado.vista}
        espacio={estado.espacio}
        perfil={perfilEnTexto(estado.ruta)}
        abierto={asistenteAbierto}
        setAbierto={setAsistenteAbierto}
        pedido={pedido}
      />
    </div>
  )
}
