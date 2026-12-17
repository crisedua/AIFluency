// Modelo de un caso, casos de ejemplo y reglas de firma del ciclo del encargo.

export const PRODUCTO = 'Con mi firma'

const nuevoId = () =>
  globalThis.crypto?.randomUUID?.() ?? `id-${Date.now()}-${Math.random().toString(36).slice(2)}`

// Las cinco etapas del ciclo. Las cuatro primeras llevan a la firma; la quinta deja aprendizaje.
export const ETAPAS = [
  {
    id: 'alcance',
    porque: 'Decidir qué pedirle a una IA, y qué no, es la primera señal de que sabes trabajar con ella.',
    nombre: 'Alcance',
    corto: 'Qué necesitas',
    pregunta: '¿Qué necesitas tener listo?',
    accion: 'Dices qué necesitas, para quién y qué tan grave sería un error.',
    ayuda: 'Revisa mi alcance: ¿está claro lo que necesito y elegí bien el tipo de encargo y el riesgo?',
  },
  {
    id: 'encargo',
    porque: 'Un pedido claro, con condiciones para aceptarlo, es lo que separa usar una IA de saber usarla.',
    nombre: 'Encargo',
    corto: 'Qué le pides',
    pregunta: '¿Qué le vas a pedir a la IA?',
    accion: 'Escribes el pedido y las condiciones para aceptarlo. Lo copias y lo pegas en tu herramienta de IA.',
    ayuda: 'Revisa mi encargo y dime qué le falta. Propón criterios de aceptación mejores.',
  },
  {
    id: 'control',
    porque: 'Aquí demuestras criterio: encuentras lo que la IA inventó antes de que lo vea otra persona.',
    nombre: 'Control',
    corto: 'Qué revisas',
    pregunta: '¿Lo que te devolvió es cierto?',
    accion: 'Pegas lo que te devolvió la IA y compruebas cada dato contra tus fuentes.',
    ayuda: '¿Qué datos de este borrador debería comprobar primero, y contra qué?',
  },
  {
    id: 'firma',
    porque: 'Respondes por el trabajo con tu nombre. Eso es lo que quien te contrata necesita saber de ti.',
    nombre: 'Firma',
    corto: 'Si lo envías',
    pregunta: '¿Lo envías con tu nombre?',
    accion: 'Ves si ya puedes enviarlo con tu nombre o qué falta todavía.',
    ayuda: '¿Qué me falta para poder firmar este trabajo?',
  },
  {
    id: 'cierre',
    porque: 'Sales con una ficha que resume lo que hiciste, lista para tu CV o para contarla en una entrevista.',
    nombre: 'Cierre',
    corto: 'Qué aprendes',
    pregunta: '¿Qué te llevas para la próxima vez?',
    accion: 'Anotas lo aprendido y guardas el pedido para reutilizarlo.',
    ayuda: 'Propón una lección aprendida para este caso.',
  },
]

// Tipo de encargo: cuánta presencia tuya tiene el trabajo mientras se hace.
export const TIPOS = [
  {
    id: 'puntual',
    nombre: 'Tarea puntual',
    resumen: 'Pides algo definido y lo revisas al recibirlo.',
    detalle: 'Sabes qué quieres. La herramienta lo produce de una vez y tú controlas el resultado.',
  },
  {
    id: 'conjunto',
    nombre: 'Trabajo conjunto',
    resumen: 'Lo construyen en varias idas y vueltas.',
    detalle: 'Tú pones el criterio y el contexto; la herramienta propone opciones y borradores.',
  },
  {
    id: 'rutina',
    nombre: 'Rutina programada',
    resumen: 'Dejas reglas para un trabajo que se repite sin ti.',
    detalle: 'Defines hoy permisos y límites. Como nadie mira mientras ocurre, el control va después.',
  },
]

// Nivel de riesgo: qué pasa si el resultado sale mal. Fija la exigencia del control.
export const RIESGOS = [
  { id: 'bajo', nombre: 'Bajo', detalle: 'Uso interno; un error se corrige sin costo.', minimo: 3 },
  { id: 'medio', nombre: 'Medio', detalle: 'Lo lee jefatura o un cliente; un error te deja mal.', minimo: 3 },
  {
    id: 'alto',
    nombre: 'Alto',
    detalle: 'Hay dinero, contratos o personas en juego. Nada puede quedar sin confirmar.',
    minimo: 5,
  },
]

export const ESTADOS = [
  { id: 'sostiene', nombre: 'Correcto' },
  { id: 'falla', nombre: 'Incorrecto' },
  { id: 'incierto', nombre: 'Sin confirmar' },
]

// Acta de firma: cuatro constancias que deja la persona antes de entregar.
export const CONSTANCIAS = [
  {
    id: 'trazable',
    nombre: 'Trazabilidad',
    texto: 'Puedo explicar cómo se hizo: qué herramienta usé, qué pedí y qué cambié yo.',
  },
  {
    id: 'reservado',
    nombre: 'Reserva',
    texto: 'No entregué a la herramienta datos que no me corresponde compartir.',
  },
  {
    id: 'declarado',
    nombre: 'Declaración',
    texto: 'Sé qué voy a decir sobre el uso de IA y a quién.',
  },
  {
    id: 'respondo',
    nombre: 'Responsabilidad',
    texto: 'Leí la versión final completa y respondo por ella.',
  },
]

export function nuevaAfirmacion(texto = '') {
  return { id: nuevoId(), texto, estado: 'pendiente', nota: '' }
}

export function nuevoCriterio(texto = '') {
  return { id: nuevoId(), texto, cumple: null }
}

export function casoVacio(titulo = 'Caso sin título') {
  return {
    id: nuevoId(),
    titulo,
    creado: new Date().toISOString(),
    actualizado: Date.now(),
    delegar: { objetivo: '', plataforma: '', modo: '', riesgo: '', persona: '', compartido: '', sistema: '' },
    describir: { producto: '', proceso: '', desempeno: '', criterios: [nuevoCriterio(), nuevoCriterio()] },
    discernir: {
      referencia: '',
      borrador: '',
      afirmaciones: [nuevaAfirmacion(), nuevaAfirmacion(), nuevaAfirmacion()],
      vueltas: 1,
    },
    diligencia: { trazable: false, reservado: false, declarado: false, respondo: false, declaracion: '' },
    cierre: { leccion: '' },
  }
}

// Casos guardados con una versión anterior: se completan los campos nuevos sin perder nada.
const TIPO_ANTERIOR = { automatizacion: 'puntual', aumento: 'conjunto', agencia: 'rutina' }
export function normalizar(caso) {
  if (caso.cierre && caso.describir.criterios && 'trazable' in caso.diligencia) return caso
  const g = caso.diligencia
  return {
    ...caso,
    delegar: { riesgo: '', ...caso.delegar, modo: TIPO_ANTERIOR[caso.delegar.modo] ?? caso.delegar.modo },
    describir: { criterios: [nuevoCriterio(), nuevoCriterio()], ...caso.describir },
    diligencia: {
      trazable: Boolean(g.creacion),
      reservado: false,
      declarado: Boolean(g.transparencia),
      respondo: Boolean(g.despliegue),
      declaracion: g.declaracion ?? '',
      ...('trazable' in g ? g : {}),
    },
    cierre: caso.cierre ?? { leccion: '' },
  }
}

export function casoEjemplo() {
  const caso = casoVacio('Informe semanal a dirección')
  caso.esEjemplo = true
  caso.delegar = {
    objetivo:
      'Que dirección sepa en dos minutos cómo va la migración del CRM y qué decisión necesito de ellos esta semana.',
    plataforma:
      'Un asistente de chat. Redacta y ordena bien a partir de mis notas. No ve el cronograma ni el presupuesto: solo conoce lo que yo le pegue, y puede completar vacíos con frases que suenan correctas.',
    modo: 'puntual',
    riesgo: 'medio',
    persona: 'Decidir qué se informa, verificar cada cifra y fecha, y firmar el informe.',
    compartido: 'Ordenar los temas y ajustar el tono para dirección.',
    sistema: 'Redactar el primer borrador a partir de mis notas.',
  }
  caso.describir = {
    producto:
      'Un informe semanal de estado para el comité de dirección. Máximo 150 palabras, en tres bloques: avance, presupuesto y riesgos. Termina con la decisión que se pide.',
    proceso:
      'Usa solo las notas que te entrego. Primero resume el avance, luego el presupuesto y al final los riesgos. Si falta un dato, déjalo marcado como [falta dato].',
    desempeno:
      'Tono sobrio y directo, sin adjetivos de entusiasmo. No inventes cifras ni fechas. Si algo en mis notas se contradice, detente y pregúntame antes de redactar.',
    criterios: [
      nuevoCriterio('Tiene 150 palabras o menos, en tres bloques: avance, presupuesto y riesgos.'),
      nuevoCriterio('Cada cifra y cada fecha aparece en mis notas.'),
      nuevoCriterio('Termina con la decisión que se le pide a dirección.'),
    ],
  }
  caso.discernir.referencia =
    'Mis notas de la semana:\n' +
    '· Migración de datos: terminó el jueves 12 (estaba planificada para el martes 10).\n' +
    '· Presupuesto: ejecutado 62 %. No tengo a mano el planificado a la fecha.\n' +
    '· Proveedor de integración: avisó de un posible atraso de una semana. Aún sin confirmar.\n' +
    '· Capacitación: 3 de 5 sesiones realizadas.'
  caso.discernir.borrador =
    'Estado semanal — Migración CRM\n\n' +
    'Avance: la migración de datos terminó el martes, según lo planificado. La capacitación va en 3 de 5 sesiones.\n\n' +
    'Presupuesto: el proyecto está 4 % por debajo del presupuesto.\n\n' +
    'Riesgos: no hay riesgos nuevos esta semana.\n\n' +
    'Decisión solicitada: aprobar el inicio de la fase de integración el lunes.'
  caso.discernir.afirmaciones = [
    nuevaAfirmacion('La capacitación va en 3 de 5 sesiones.'),
    nuevaAfirmacion('La migración de datos terminó el martes, según lo planificado.'),
    nuevaAfirmacion('El proyecto está 4 % por debajo del presupuesto.'),
  ]
  return caso
}

// Segundo ejemplo: una rutina programada. Dejas reglas hoy para un asistente que actuará sin ti presente.
export function casoEjemploAgencia() {
  const caso = casoVacio('Resumen de inscripciones cada lunes (Duet)')
  caso.esEjemplo = true
  caso.ejemplo = 'rutina'
  caso.delegar = {
    objetivo:
      'Saber cada lunes a las 9:00 cuántas personas se inscribieron al curso la semana anterior y por dónde llegaron, sin armar el resumen a mano.',
    plataforma:
      'Claude Duet, un asistente que trabaja por su cuenta y me escribe cuando termina. Usa mis aplicaciones conectadas, así que puede leer la exportación de inscripciones y escribir en mi hoja de cálculo. No sabe qué registros son de prueba ni cuáles están duplicados salvo que yo se lo diga. Como actúa cuando no estoy mirando, un error puede repetirse varias semanas antes de que lo note.',
    modo: 'rutina',
    riesgo: 'medio',
    persona:
      'Decidir qué cuenta como inscripción válida, revisar el resumen antes de usarlo y escribirle a los inscritos.',
    compartido: 'Ajustar las reglas después de las primeras semanas, con lo que muestre la revisión.',
    sistema: 'Leer las inscripciones nuevas, anotar el total semanal en la hoja y enviarme el resumen.',
  }
  caso.describir = {
    producto:
      'Cada lunes a las 9:00, un mensaje con: total de inscripciones válidas de lunes a domingo de la semana anterior, desglose por origen y variación respecto a la semana previa. Además, una fila nueva por semana en la hoja «Inscripciones».',
    proceso:
      'Usa solo la exportación de inscripciones de la plataforma del curso. Excluye los correos de mi propio dominio (son pruebas) y cuenta una sola vez los correos repetidos. Agrega una fila para la semana; no toques las filas anteriores.',
    desempeno:
      'Tienes permiso para leer la exportación y agregar una fila, nada más: no envíes correos a inscritos, no borres ni edites datos existentes. Si la exportación viene vacía o el total cambia más de 50 % respecto a la semana anterior, no escribas en la hoja: avísame y espera. Indica siempre el rango de fechas que usaste y cuántos registros excluiste.',
    criterios: [
      nuevoCriterio('El total excluye las pruebas y cuenta una sola vez los correos repetidos.'),
      nuevoCriterio('Indica el rango de fechas usado y cuántos registros excluyó.'),
      nuevoCriterio('Solo agregó una fila a la hoja; las anteriores quedaron igual.'),
    ],
  }
  caso.discernir.referencia =
    'Lo que revisé yo:\n' +
    '· Exportación de la plataforma, lunes 7 a domingo 13 de diciembre: 14 registros.\n' +
    '· 2 son de mi propio dominio (pruebas) y 1 correo aparece dos veces. Válidas: 11.\n' +
    '· Origen de las 11: 6 LinkedIn, 3 boletín, 2 sin origen.\n' +
    '· Semana anterior: 9 válidas, según mi registro.\n' +
    '· Hoja «Inscripciones»: está la fila nueva. La fila de la semana anterior hoy dice 10; no sé desde cuándo.'
  caso.discernir.borrador =
    'Resumen semanal — lunes 14 de diciembre\n\n' +
    'Semana del 7 al 13 de diciembre: 12 inscripciones nuevas.\n\n' +
    'Origen: 6 LinkedIn, 3 boletín, 3 otros.\n\n' +
    'Variación: +20 % respecto a la semana anterior.\n\n' +
    'Agregué la fila de esta semana a la hoja «Inscripciones». No modifiqué ningún otro dato.'
  caso.discernir.afirmaciones = [
    nuevaAfirmacion('12 inscripciones nuevas'),
    nuevaAfirmacion('6 LinkedIn, 3 boletín'),
    nuevaAfirmacion('No modifiqué ningún otro dato'),
  ]
  return caso
}

const lleno = (t) => (t ?? '').trim().length > 0

export function briefDe(caso) {
  const { producto, proceso, desempeno, criterios = [] } = caso.describir
  const lista = criterios.filter((c) => lleno(c.texto)).map((c) => `- ${c.texto.trim()}`).join('\n')
  const partes = [
    ['ENTREGABLE', producto],
    ['INSUMOS Y MÉTODO', proceso],
    ['LÍMITES', desempeno],
    ['ANTES DE ENTREGAR, COMPRUEBA QUE', lista],
  ].filter(([, texto]) => lleno(texto))
  return partes.map(([titulo, texto]) => `${titulo}\n${texto.trim()}`).join('\n\n')
}

// Ficha del caso para un portafolio: qué se pidió, qué se controló y qué se aprendió.
export function fichaDe(caso) {
  const c = normalizar(caso)
  const e = evaluar(c)
  const nombre = (lista, id) => lista.find((x) => x.id === id)?.nombre ?? 'Sin definir'
  const corregidas = c.discernir.afirmaciones.filter((a) => lleno(a.texto) && lleno(a.nota)).length
  return [
    c.titulo,
    `Objetivo: ${c.delegar.objetivo.trim() || 'Sin definir'}`,
    `Tipo de encargo: ${nombre(TIPOS, c.delegar.modo)} · Riesgo: ${nombre(RIESGOS, c.delegar.riesgo)}`,
    `Herramienta: ${c.delegar.plataforma.trim() || 'Sin definir'}`,
    `Mi parte: ${c.delegar.persona.trim() || 'Sin definir'}`,
    `Control: ${e.revisadas} datos comprobados (${corregidas} con evidencia anotada), ${e.criterios.length} criterios de aceptación evaluados, ${c.discernir.vueltas} ${c.discernir.vueltas === 1 ? 'vuelta' : 'vueltas'} del encargo.`,
    `Estado: ${e.listo ? 'firmado por mí' : 'en revisión'}`,
    c.diligencia.declaracion.trim() && `Declaración de uso de IA: ${c.diligencia.declaracion.trim()}`,
    lleno(c.cierre.leccion) && `Lección aprendida: ${c.cierre.leccion.trim()}`,
  ]
    .filter(Boolean)
    .join('\n')
}

// Todo lo que decide si el resultado se puede firmar vive aquí.
export function evaluar(casoGuardado) {
  const caso = normalizar(casoGuardado)
  const { delegar, describir, discernir, diligencia } = caso
  const riesgo = RIESGOS.find((r) => r.id === delegar.riesgo)
  const minimo = riesgo?.minimo ?? 3
  const escritas = discernir.afirmaciones.filter((a) => lleno(a.texto))
  const cuenta = (estado) => escritas.filter((a) => a.estado === estado).length
  const fallidas = cuenta('falla')
  const inciertas = cuenta('incierto')
  const pendientes = cuenta('pendiente')
  const revisadas = escritas.length - pendientes
  const criterios = describir.criterios.filter((c) => lleno(c.texto))
  const sinEvaluar = criterios.filter((c) => c.cumple === null).length
  const incumplidos = criterios.filter((c) => c.cumple === false).length
  const sinConstancia = CONSTANCIAS.filter((c) => !diligencia[c.id])

  const control = []
  if (fallidas > 0) {
    control.push(
      fallidas === 1
        ? 'Hay 1 dato incorrecto. Corrige el borrador o ajusta el encargo, y vuelve a comprobarlo.'
        : `Hay ${fallidas} datos incorrectos. Corrige el borrador o ajusta el encargo, y vuelve a comprobarlos.`,
    )
  }
  if (revisadas < minimo) {
    control.push(`Comprueba al menos ${minimo} datos (llevas ${revisadas}).`)
  }
  if (riesgo?.id === 'alto' && inciertas > 0) {
    control.push('Con riesgo alto no puede quedar ningún dato sin confirmar.')
  }
  if (criterios.length === 0) {
    control.push('Escribe al menos un criterio de aceptación en el Encargo.')
  } else if (incumplidos > 0) {
    control.push(
      incumplidos === 1
        ? 'Hay 1 criterio de aceptación que no se cumple.'
        : `Hay ${incumplidos} criterios de aceptación que no se cumplen.`,
    )
  } else if (sinEvaluar > 0) {
    control.push(
      sinEvaluar === 1 ? 'Falta evaluar 1 criterio de aceptación.' : `Falta evaluar ${sinEvaluar} criterios de aceptación.`,
    )
  }
  const bloqueos = [...control]
  if (sinConstancia.length > 0) {
    bloqueos.push(`Falta dejar constancia de: ${sinConstancia.map((c) => c.nombre.toLowerCase()).join(', ')}.`)
  }

  return {
    fallidas,
    inciertas,
    pendientes,
    revisadas,
    minimo,
    criterios,
    incumplidos,
    sinEvaluar,
    control,
    bloqueos,
    listo: bloqueos.length === 0,
    pasos: {
      alcance:
        lleno(delegar.objetivo) && Boolean(delegar.modo) && Boolean(delegar.riesgo),
      encargo: lleno(describir.producto) && criterios.length > 0,
      control: control.length === 0,
      firma: bloqueos.length === 0,
      cierre: lleno(caso.cierre.leccion),
    },
  }
}
