import { useEffect, useState } from 'react'
import Logo from './Logo.jsx'
import Asistente from './Asistente.jsx'
import Guia from './Guia.jsx'
import Practica from './Practica.jsx'
import Ruta from './Ruta.jsx'
import { perfilEnTexto } from './cv.js'

const PRODUCTO = 'Ruta IA'
const CLAVE = 'con-mi-firma:v2'
const CLAVE_ANTERIOR = 'cuatro-d:v1'
const MOMENTOS = ['Entiende', 'Pide', 'Revisa', 'Tu evaluación']

function leer(clave) {
  try {
    return JSON.parse(localStorage.getItem(clave))
  } catch {
    return null
  }
}

function cargar() {
  const guardado = leer(CLAVE)
  if (guardado?.espacio) return guardado
  // Quien usó la versión anterior conserva su plan.
  const anterior = leer(CLAVE_ANTERIOR)
  return {
    espacio: anterior?.espacio ?? crypto.randomUUID(),
    ruta: anterior?.ruta ?? null,
    vista: 'plan',
    activa: 0,
  }
}

const SALUDOS = {
  sinPlan: {
    texto:
      'Hola, soy tu asistente. Aquí descubres qué habilidades de IA pide el trabajo que buscas y las practicas. ¿En qué te ayudo? Si no sabes por dónde partir, cuéntame en qué trabajas y qué cargo te gustaría conseguir.',
    opciones: [
      '¿Para qué me sirve esto y cómo lo uso?',
      'No sé a qué cargo apuntar. Ayúdame a decidir.',
      'No tengo un CV listo. ¿Qué pego?',
    ],
  },
  conPlan: {
    texto: 'Hola, soy tu asistente. Ya conozco tu perfil, el trabajo que buscas y tu plan. ¿En qué te ayudo?',
    opciones: [
      '¿Por cuál habilidad me conviene empezar?',
      'Explícame por qué necesito estas habilidades',
      '¿Cómo muestro estas habilidades en una entrevista?',
    ],
  },
  guia: {
    texto: 'Hola, soy tu asistente. ¿Qué quieres saber sobre cómo funciona esto?',
    opciones: ['¿Cómo es una práctica?', '¿Por qué la IA se equivoca a propósito?', '¿Esto me sirve si nunca he usado IA?'],
  },
  practica: [
    ['Explícame esta habilidad con un ejemplo de otro trabajo', '¿Por qué me la pedirían en una entrevista?', '¿Qué voy a hacer en esta práctica?'],
    ['Dame una pista para escribir mi pedido, sin escribirlo por mí', '¿Qué debería tener un buen pedido?', 'No entiendo la situación. Explícamela.'],
    ['¿Cómo reviso una respuesta de la IA?', '¿En qué tipo de datos conviene fijarse primero?', '¿Cuándo conviene no enviar algo?'],
    ['Explícame mi evaluación', '¿Cómo mejoro en el próximo intento?', '¿Cómo cuento esto en una entrevista?'],
  ],
}

export default function App() {
  const [estado, setEstado] = useState(cargar)
  const [asistenteAbierto, setAsistenteAbierto] = useState(false)
  const [pedido, setPedido] = useState({ texto: '', n: 0 })
  const { ruta, vista } = estado
  const paso = vista === 'practica' ? ruta?.pasos?.[estado.activa] : null
  const enPractica = Boolean(paso)
  const enGuia = vista === 'guia'

  useEffect(() => {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(estado))
    } catch {
      // Sin almacenamiento disponible: la sesión sigue funcionando en memoria.
    }
  }, [estado])

  const irA = (nueva, extra = {}) => {
    setEstado((e) => ({ ...e, ...extra, vista: nueva }))
    window.scrollTo({ top: 0 })
  }

  // Guarda el perfil y el plan que salieron del CV (o una corrección hecha a mano).
  function guardarRuta({ perfil, ruta: pasos }, correccion = false) {
    setEstado((e) => ({ ...e, ruta: { perfil, pasos } }))
    if (!correccion) window.scrollTo({ top: 0 })
  }

  function borrarRuta() {
    if (!window.confirm('¿Borrar tu plan y tus prácticas? No se puede deshacer.')) return
    setEstado((e) => ({ ...e, ruta: null, vista: 'plan' }))
  }

  const cambiarPractica = (cambios) =>
    setEstado((e) => ({
      ...e,
      ruta: {
        ...e.ruta,
        pasos: e.ruta.pasos.map((p, i) => (i === e.activa ? { ...p, practica: { ...p.practica, ...cambios } } : p)),
      },
    }))

  function pedirAyuda(texto) {
    setAsistenteAbierto(true)
    setPedido((p) => ({ texto, n: p.n + 1 }))
  }

  const momento = paso?.practica?.momento ?? 0
  const leccion = paso?.practica?.leccion
  const saludo = enPractica
    ? {
        texto: `Hola, soy tu asistente. Estás practicando «${paso.habilidad || paso.titulo}», en el momento «${MOMENTOS[momento]}». Te doy pistas y explicaciones, pero el ejercicio lo haces tú. ¿En qué te ayudo?`,
        opciones: SALUDOS.practica[momento],
      }
    : enGuia
      ? SALUDOS.guia
      : ruta
        ? SALUDOS.conPlan
        : SALUDOS.sinPlan
  const contexto = enPractica
    ? [
        `Práctica en curso. Habilidad: ${paso.habilidad || paso.titulo}`,
        `Momento: ${MOMENTOS[momento]}`,
        leccion && `Situación: ${leccion.escenario}`,
        leccion && `Material de la persona:\n${leccion.material}`,
        leccion && `Tarea: ${leccion.tarea}`,
        paso.practica?.pedido && `Pedido que lleva escrito:\n${paso.practica.pedido}`,
        momento === 3 && paso.practica?.evaluacion && `Evaluación recibida: ${JSON.stringify(paso.practica.evaluacion)}`,
      ]
        .filter(Boolean)
        .join('\n\n')
    : ''
  const siguiente = enPractica ? ruta.pasos.findIndex((p, i) => i !== estado.activa && !p.practica?.logrado) : -1

  return (
    <div className="pagina">
      <header className="cabecera">
        <button type="button" className="marca" onClick={() => irA('plan')}>
          <Logo />
          <span>
            Ruta <em>IA</em>
          </span>
        </button>
        <div className="vistas">
          <button type="button" className={`enlace ${!enGuia ? 'activo' : ''}`} onClick={() => irA('plan')}>
            {ruta ? 'Mi plan' : 'Inicio'}
          </button>
          <button type="button" className={`enlace ${enGuia ? 'activo' : ''}`} onClick={() => irA('guia')}>
            Cómo funciona
          </button>
        </div>
      </header>

      <main>
        <div className="hoja" key={enPractica ? `practica-${estado.activa}` : vista}>
          {enGuia ? (
            <Guia onVolver={() => irA('plan')} />
          ) : enPractica ? (
            <Practica
              numero={estado.activa + 1}
              total={ruta.pasos.length}
              paso={paso}
              perfil={ruta.perfil}
              espacio={estado.espacio}
              onCambiar={cambiarPractica}
              onPlan={() => irA('plan')}
              onSiguiente={siguiente >= 0 ? () => irA('practica', { activa: siguiente }) : null}
              onAyuda={pedirAyuda}
            />
          ) : (
            <Ruta
              ruta={ruta}
              espacio={estado.espacio}
              onGuardar={guardarRuta}
              onPracticar={(i) => irA('practica', { activa: i })}
              onBorrar={borrarRuta}
            />
          )}
        </div>
      </main>

      <footer className="pie">
        <p>{PRODUCTO} · Habilidades de IA para el trabajo que buscas. Un método de Eduardo Escalante.</p>
        <details>
          <summary>Privacidad</summary>
          <p>
            Tu plan y tus prácticas se guardan solo en este navegador, sin cuenta. El texto de tu CV, tus
            pedidos y tus preguntas se envían a un modelo de IA para responder y no se guardan en
            nuestros servidores. No pegues datos confidenciales.
          </p>
        </details>
      </footer>
      <Asistente
        key={enPractica ? `practica-${estado.activa}` : enGuia ? 'guia' : 'plan'}
        saludo={saludo}
        contexto={contexto}
        espacio={estado.espacio}
        perfil={perfilEnTexto(ruta)}
        abierto={asistenteAbierto}
        setAbierto={setAsistenteAbierto}
        pedido={pedido}
      />
    </div>
  )
}
