import { CONSTANCIAS, ETAPAS, PRODUCTO, RIESGOS, TIPOS } from './caso.js'

const DETALLE = {
  alcance: [
    ['Entregable', 'Qué necesitas tener listo y para quién. El resultado, no la tarea.'],
    ['Herramienta', 'Qué ve, en qué se equivoca y qué no le confiarías.'],
    ['Riesgo', 'Qué pasa si sale mal. De eso depende cuánto vas a comprobar.'],
    ['Quién hace qué', 'Tu parte, lo que hacen a medias y lo que toma la herramienta.'],
  ],
  encargo: [
    ['Entregable', 'Formato, extensión y destinatario.'],
    ['Insumos y método', 'Qué material puede usar y en qué orden.'],
    ['Límites', 'Qué no debe hacer y cuándo detenerse a preguntar.'],
    ['Criterios de aceptación', 'Condiciones que podrás responder con sí o no. Se escriben antes de pedir.'],
  ],
  control: [
    ['Datos', 'Cada cifra, fecha, nombre o hecho se compara con tus fuentes: correcto, incorrecto o sin confirmar.'],
    ['Criterios', 'Cada criterio de aceptación se marca como cumple o no cumple.'],
    ['Ajuste', 'Si algo falla, corriges el borrador o ajustas el encargo y pides de nuevo.'],
  ],
  firma: CONSTANCIAS.map((c) => [c.nombre, c.texto]),
  cierre: [
    ['Lección aprendida', 'Qué cambiarías en el encargo la próxima vez.'],
    ['Plantilla', 'El encargo queda guardado para el trabajo que se repite.'],
    ['Ficha', 'Un resumen del caso para tu portafolio o tu jefatura.'],
  ],
}

export default function Guia({ onVolver }) {
  return (
    <article className="guia">
      <p className="sobretitulo">Guía</p>
      <h1>El ciclo del encargo, en simple</h1>
      <p className="entrada">
        Trabajar bien con IA se parece a encargar un trabajo a un proveedor: defines qué necesitas,
        lo pides con claridad, controlas lo que recibes y firmas solo lo que comprobaste. No hacen
        falta instrucciones ingeniosas. Hace falta el oficio que ya tienes: saber qué es un buen
        entregable en tu trabajo.
      </p>

      <h2>Cinco etapas</h2>
      <div className="guia-grilla">
        {ETAPAS.map((e, i) => (
          <section key={e.id} className="tarjeta">
            <p className="numero">{i + 1}</p>
            <h3>{e.nombre}</h3>
            <p>{e.pregunta}</p>
            <dl>
              {DETALLE[e.id].map(([nombre, texto]) => (
                <div key={nombre}>
                  <dt>{nombre}</dt>
                  <dd>{texto}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>

      <h2>Tres tipos de encargo</h2>
      <p>Lo que cambia entre ellos es cuánto estás presente mientras el trabajo se hace.</p>
      <div className="guia-grilla tres">
        {TIPOS.map((m) => (
          <section key={m.id} className="tarjeta">
            <h3>{m.nombre}</h3>
            <p>
              <strong>{m.resumen}</strong> {m.detalle}
            </p>
          </section>
        ))}
      </div>
      <p>
        En una rutina programada la herramienta actúa cuando no estás mirando. Por eso el encargo
        dice qué puede tocar, cuándo debe detenerse y cómo te avisa. El caso de ejemplo «Resumen de
        inscripciones cada lunes» muestra una.
      </p>

      <h2>El riesgo fija la exigencia</h2>
      <div className="guia-grilla tres">
        {RIESGOS.map((r) => (
          <section key={r.id} className="tarjeta">
            <h3>Riesgo {r.nombre.toLowerCase()}</h3>
            <p>
              {r.detalle} <strong>Mínimo {r.minimo} datos comprobados.</strong>
            </p>
          </section>
        ))}
      </div>

      <h2>Las reglas de la firma</h2>
      <ol className="ciclo">
        <li>Un dato incorrecto bloquea la firma hasta que lo corrijas.</li>
        <li>Un criterio de aceptación que no se cumple también la bloquea.</li>
        <li>Un dato sin confirmar no es un fracaso: es una tarea tuya. Lo resuelves o lo declaras. Con riesgo alto, tienes que resolverlo.</li>
        <li>La herramienta no decide por ti. Te muestra qué falta; enviar sigue siendo tu decisión.</li>
      </ol>

      <h2>Cómo usar esta herramienta</h2>
      <p>
        Si quieres empezar por tu propio trabajo, abre «Mi ruta», sube tu currículum y recibe cinco
        casos de práctica a tu medida. Trabaja un caso real a la vez: avanza por las etapas de
        arriba, copia el encargo en la herramienta de IA que uses, pega aquí lo que te devuelva y
        contrólalo. El botón «Preguntar» abre un asistente de IA para resolver dudas; como todo lo
        que dice una IA, compruébalo. Tus casos se guardan en este navegador y en la nube, sin
        cuenta; no pegues información confidencial.
      </p>

      <aside className="credito">
        <h2>Sobre el método</h2>
        <p>
          El ciclo del encargo es un método de Eduardo Escalante. Se apoya en prácticas habituales
          de la gestión de proyectos: definición de alcance, criterios de aceptación, control de
          calidad, acta de entrega y lecciones aprendidas. {PRODUCTO} es la herramienta para
          practicarlo.
        </p>
      </aside>

      <button type="button" className="boton" onClick={onVolver}>
        Volver al caso
      </button>
    </article>
  )
}
