import { MODOS } from './caso.js'

const COMPETENCIAS = [
  {
    n: 1,
    nombre: 'Delegación',
    idea: 'Fijar la meta y decidir si conviene usar IA, cuándo y cómo.',
    partes: [
      ['Conciencia del problema', '¿Cuál es la meta? ¿Qué tiene que ser cierto al terminar?'],
      ['Conciencia de la plataforma', '¿Qué puede hacer este sistema y qué no? ¿Qué información ve?'],
      ['Reparto de tareas', 'Qué se queda contigo, qué hacen juntos y qué toma el sistema.'],
    ],
  },
  {
    n: 2,
    nombre: 'Descripción',
    idea: 'Dar al sistema un encargo con el que pueda actuar de forma útil.',
    partes: [
      ['Producto', 'Qué debe salir, para quién y en qué formato.'],
      ['Proceso', 'Cómo debe abordar el trabajo: pasos, fuentes, orden.'],
      ['Desempeño', 'Cómo debe comportarse: tono, límites, cuándo detenerse o preguntar.'],
    ],
  },
  {
    n: 3,
    nombre: 'Discernimiento',
    idea: 'Juzgar lo que vuelve. Es el espejo de la descripción.',
    partes: [
      ['Producto', '¿El resultado se puede usar? ¿Lo que afirma es correcto?'],
      ['Proceso', '¿El camino fue razonable o hubo saltos y supuestos?'],
      ['Desempeño', '¿Se comportó como le pediste?'],
    ],
  },
  {
    n: 4,
    nombre: 'Diligencia',
    idea: 'Hacerte cargo del resultado.',
    partes: [
      ['Creación', 'Saber cómo se hizo y con qué sistema.'],
      ['Transparencia', 'Decidir qué declaras sobre el uso de IA y a quién.'],
      ['Despliegue', 'Verificar la versión final: ¿pondrías tu nombre en ella?'],
    ],
  },
]

export default function Guia({ onVolver }) {
  return (
    <article className="guia">
      <p className="sobretitulo">Guía</p>
      <h1>Las cuatro D, en simple</h1>
      <p className="entrada">
        La fluidez con IA es trabajar con estos sistemas de forma efectiva, eficiente, ética y
        segura. No se trata de escribir instrucciones ingeniosas: se trata de criterio. Tú decides
        qué se encarga, compruebas lo que vuelve y respondes por lo que sale con tu nombre.
      </p>

      <h2>Cuatro competencias</h2>
      <div className="guia-grilla">
        {COMPETENCIAS.map((c) => (
          <section key={c.n} className="tarjeta">
            <p className="numero">{c.n}</p>
            <h3>{c.nombre}</h3>
            <p>{c.idea}</p>
            <dl>
              {c.partes.map(([termino, definicion]) => (
                <div key={termino}>
                  <dt>{termino}</dt>
                  <dd>{definicion}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>

      <h2>Tres modos de trabajo</h2>
      <p>
        Antes de empezar, conviene saber en cuál estás. Cambia lo que tienes que describir y cuánto
        tienes que revisar.
      </p>
      <div className="guia-grilla tres">
        {MODOS.map((m) => (
          <section key={m.id} className="tarjeta">
            <h3>{m.nombre}</h3>
            <p>
              <strong>{m.resumen}</strong> {m.detalle}
            </p>
          </section>
        ))}
      </div>

      <p>
        En Agencia el sistema actúa cuando no estás mirando, así que el encargo tiene que decir qué
        puede tocar, cuándo debe detenerse y cómo te avisa. El caso de ejemplo «Resumen de
        inscripciones cada lunes» muestra ese modo con un asistente que trabaja por su cuenta.
      </p>

      <h2>El ciclo descripción–discernimiento</h2>
      <p>
        Casi nunca sale bien a la primera, y eso es normal. El trabajo es un ciclo corto que se
        repite:
      </p>
      <ol className="ciclo">
        <li>
          <strong>Describe.</strong> Entrega el encargo.
        </li>
        <li>
          <strong>Comprueba.</strong> Marca cada afirmación: se sostiene, falla o es incierta.
        </li>
        <li>
          <strong>Refina.</strong> Ajusta el encargo con lo que aprendiste y vuelve a pedir.
        </li>
      </ol>
      <p>
        Una afirmación incierta no es un fracaso: es una tarea pendiente para ti. Una afirmación que
        falla significa que el resultado todavía no se puede enviar.
      </p>

      <h2>Cómo usar esta herramienta</h2>
      <p>
        Si quieres empezar por tu propio trabajo, abre «Mi ruta», sube tu currículum y recibe cinco
        casos de práctica a tu medida. Trabaja un caso real a la vez. Avanza por los cuatro pasos de arriba, copia el encargo en el
        sistema de IA que uses, pega aquí lo que te devuelva y revísalo. El botón «Preguntar»
        abre un asistente de IA para resolver dudas; como todo lo que dice una IA, compruébalo. Tus casos se guardan en este navegador y en la nube, sin cuenta, para que
        puedas retomarlos; no pegues información confidencial.
      </p>

      <aside className="credito">
        <h2>Créditos y licencia</h2>
        <p>
          Basado en el <em>AI Fluency Framework</em> de Rick Dakan, Joseph Feller y Anthropic,
          publicado bajo licencia{' '}
          <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.es" target="_blank" rel="noreferrer">
            CC BY-NC-SA 4.0
          </a>
          . Los textos de esta guía son una adaptación al español y se comparten bajo la misma
          licencia.
        </p>
        <p>
          Cuatro D es una herramienta de práctica independiente. No es el curso oficial ni está
          afiliada a sus autores. El curso original está en{' '}
          <a href="https://www.anthropic.com/ai-fluency" target="_blank" rel="noreferrer">
            anthropic.com/ai-fluency
          </a>
          .
        </p>
      </aside>

      <button type="button" className="boton" onClick={onVolver}>
        Volver al caso
      </button>
    </article>
  )
}
