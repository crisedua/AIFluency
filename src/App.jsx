import { useEffect, useRef, useState } from 'react'
import Logo from './Logo.jsx'
import { authClient, entrarConGoogle, guardarPlan, leerPlan, salir, sesionActual } from './auth.js'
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
  const [usuario, setUsuario] = useState(null)
  const sincronizado = useRef(false)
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

  // Sesión: al entrar con Google, el plan se guarda en la cuenta y vale el más reciente.
  useEffect(() => {
    let vigente = true
    sesionActual().then(async (u) => {
      if (!vigente || !u) return
      setUsuario(u)
      const remoto = await leerPlan()
      if (!vigente || remoto === undefined) return
      setEstado((e) => {
        // El plan de este navegador solo vale si es de esta cuenta o si aún no era de nadie.
        const propio = e.dueno === u.id
        const ajeno = Boolean(e.dueno) && !propio
        const local = ajeno ? null : e.ruta
        const fecha = e.guardado ?? 0
        if (remoto?.ruta && (!local || !propio || remoto.guardado > fecha)) {
          return { ...e, dueno: u.id, ruta: remoto.ruta, guardado: remoto.guardado, vista: 'plan' }
        }
        if (!local) return { ...e, dueno: u.id, ruta: null, vista: 'plan' }
        return { ...e, dueno: u.id, guardado: fecha || Date.now() }
      })
      sincronizado.current = true
    })
    return () => {
      vigente = false
    }
  }, [])

  useEffect(() => {
    if (!usuario || !sincronizado.current) return
    const espera = setTimeout(() => {
      guardarPlan({ ruta: estado.ruta, guardado: estado.guardado })
    }, 1200)
    return () => clearTimeout(espera)
  }, [usuario, estado.ruta, estado.guardado])

  async function cerrarSesion() {
    // Lo último queda en la cuenta y este navegador se limpia, por si lo usa otra persona.
    if (sincronizado.current) await guardarPlan({ ruta: estado.ruta, guardado: estado.guardado })
    sincronizado.current = false
    await salir()
    setUsuario(null)
    setEstado((e) => ({ ...e, dueno: null, ruta: null, guardado: 0, vista: 'plan' }))
  }

  const irA = (nueva, extra = {}) => {
    setEstado((e) => ({ ...e, ...extra, vista: nueva }))
    window.scrollTo({ top: 0 })
  }

  // Guarda el perfil y el plan que salieron del CV (o una corrección hecha a mano).
  function guardarRuta({ perfil, ruta: pasos }, correccion = false) {
    setEstado((e) => ({ ...e, ruta: { perfil, pasos }, guardado: Date.now() }))
    if (!correccion) window.scrollTo({ top: 0 })
  }

  function borrarRuta() {
    if (!window.confirm('¿Borrar tu plan y tus prácticas? No se puede deshacer.')) return
    setEstado((e) => ({ ...e, ruta: null, guardado: Date.now(), vista: 'plan' }))
  }

  const cambiarPractica = (cambios) =>
    setEstado((e) => ({
      ...e,
      guardado: Date.now(),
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
        {authClient && (
          <div className="cuenta">
            {usuario ? (
              <>
                <span className="cuenta-nombre" title={usuario.email}>
                  {usuario.nombre}
                </span>
                <button type="button" className="enlace" onClick={cerrarSesion}>
                  Salir
                </button>
              </>
            ) : (
              <button type="button" className="boton secundario google" onClick={entrarConGoogle}>
                <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true">
                  <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.100 3.600l6.800-6.800C35.800 2.400 30.300 0 24 0 14.600 0 6.500 5.400 2.600 13.200l7.900 6.100C12.400 13.600 17.700 9.500 24 9.500z" />
                  <path fill="#4285F4" d="M46.500 24.500c0-1.600-.1-3.100-.4-4.600H24v9.100h12.700c-.6 3-2.200 5.500-4.700 7.200l7.600 5.900c4.400-4.100 6.900-10.100 6.900-17.600z" />
                  <path fill="#FBBC05" d="M10.500 28.700c-.5-1.500-.8-3.100-.8-4.700s.3-3.200.8-4.700l-7.900-6.100C.9 16.400 0 20.100 0 24s.9 7.600 2.600 10.800l7.900-6.100z" />
                  <path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.600-5.900c-2.100 1.400-4.900 2.300-8.300 2.300-6.300 0-11.600-4.200-13.500-9.900l-7.900 6.100C6.500 42.600 14.600 48 24 48z" />
                </svg>
                Entrar con Google
              </button>
            )}
          </div>
        )}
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
              conCuenta={Boolean(usuario)}
            />
          )}
        </div>
      </main>

      <footer className="pie">
        <p>{PRODUCTO} · Habilidades de IA para el trabajo que buscas. Un método de Eduardo Escalante.</p>
        <details>
          <summary>Privacidad</summary>
          <p>
            Tu plan y tus prácticas se guardan en este navegador. Si entras con Google, también se
            guardan en tu cuenta para que los abras en otro dispositivo. El texto de tu CV, tus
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
