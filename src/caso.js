// Modelo de un caso, caso de ejemplo y reglas de firma.

const nuevoId = () =>
  globalThis.crypto?.randomUUID?.() ?? `id-${Date.now()}-${Math.random().toString(36).slice(2)}`

export const MODOS = [
  {
    id: 'automatizacion',
    nombre: 'Automatización',
    resumen: 'La IA ejecuta una tarea definida.',
    detalle: 'Tú sabes exactamente qué quieres; el sistema lo produce y tú lo revisas.',
  },
  {
    id: 'aumento',
    nombre: 'Aumento',
    resumen: 'Persona e IA piensan juntas.',
    detalle: 'Van y vienen: tú aportas criterio y contexto, el sistema aporta opciones y borradores.',
  },
  {
    id: 'agencia',
    nombre: 'Agencia',
    resumen: 'Configuras la IA para que actúe después.',
    detalle: 'Defines reglas y límites hoy para un trabajo que el sistema hará sin ti presente.',
  },
]

export const ESTADOS = [
  { id: 'sostiene', nombre: 'Se sostiene' },
  { id: 'falla', nombre: 'Falla' },
  { id: 'incierto', nombre: 'Incierto' },
]

export const DIMENSIONES = [
  { id: 'producto', nombre: 'Producto', pregunta: '¿El resultado se puede usar tal como está?' },
  { id: 'proceso', nombre: 'Proceso', pregunta: '¿El camino que siguió fue razonable?' },
  { id: 'desempeno', nombre: 'Desempeño', pregunta: '¿Se comportó como le pediste?' },
]

export const CONTROLES = [
  {
    id: 'creacion',
    nombre: 'Creación',
    texto: 'Sé cómo se hizo: qué sistema usé, qué le pedí y qué partes cambié yo.',
  },
  {
    id: 'transparencia',
    nombre: 'Transparencia',
    texto: 'Tengo claro qué voy a declarar sobre el uso de IA y a quién.',
  },
  {
    id: 'despliegue',
    nombre: 'Despliegue',
    texto: 'Revisé la versión final y pondría mi nombre en ella.',
  },
]

export const MIN_AFIRMACIONES = 3

export function nuevaAfirmacion(texto = '') {
  return { id: nuevoId(), texto, estado: 'pendiente', nota: '' }
}

export function casoVacio(titulo = 'Caso sin título') {
  return {
    id: nuevoId(),
    titulo,
    creado: new Date().toISOString(),
    actualizado: Date.now(),
    delegar: { objetivo: '', plataforma: '', modo: '', persona: '', compartido: '', sistema: '' },
    describir: { producto: '', proceso: '', desempeno: '' },
    discernir: {
      referencia: '',
      borrador: '',
      afirmaciones: [nuevaAfirmacion(), nuevaAfirmacion(), nuevaAfirmacion()],
      puntajes: { producto: 0, proceso: 0, desempeno: 0 },
      vueltas: 1,
    },
    diligencia: { creacion: false, transparencia: false, despliegue: false, declaracion: '' },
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
    modo: 'automatizacion',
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

// Segundo ejemplo: modo Agencia. Configuras hoy un asistente que actuará sin ti presente.
export function casoEjemploAgencia() {
  const caso = casoVacio('Resumen de inscripciones cada lunes (Duet)')
  caso.esEjemplo = true
  caso.ejemplo = 'agencia'
  caso.delegar = {
    objetivo:
      'Saber cada lunes a las 9:00 cuántas personas se inscribieron al curso la semana anterior y por dónde llegaron, sin armar el resumen a mano.',
    plataforma:
      'Claude Duet, un asistente que trabaja por su cuenta y me escribe cuando termina. Usa mis aplicaciones conectadas, así que puede leer la exportación de inscripciones y escribir en mi hoja de cálculo. No sabe qué registros son de prueba ni cuáles están duplicados salvo que yo se lo diga. Como actúa cuando no estoy mirando, un error puede repetirse varias semanas antes de que lo note.',
    modo: 'agencia',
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

const lleno = (t) => t.trim().length > 0

export function briefDe(caso) {
  const { producto, proceso, desempeno } = caso.describir
  const partes = [
    ['QUÉ NECESITO (producto)', producto],
    ['CÓMO ABORDARLO (proceso)', proceso],
    ['CÓMO COMPORTARTE (desempeño)', desempeno],
  ].filter(([, texto]) => lleno(texto))
  return partes.map(([titulo, texto]) => `${titulo}\n${texto.trim()}`).join('\n\n')
}

// Todo lo que decide si el resultado se puede firmar vive aquí.
export function evaluar(caso) {
  const { delegar, describir, discernir, diligencia } = caso
  const escritas = discernir.afirmaciones.filter((a) => lleno(a.texto))
  const cuenta = (estado) => escritas.filter((a) => a.estado === estado).length
  const fallidas = cuenta('falla')
  const inciertas = cuenta('incierto')
  const pendientes = cuenta('pendiente')
  const revisadas = escritas.length - pendientes
  const sinPuntaje = DIMENSIONES.filter((d) => !discernir.puntajes[d.id])
  const sinControl = CONTROLES.filter((c) => !diligencia[c.id])

  const bloqueos = []
  if (fallidas > 0) {
    bloqueos.push(
      fallidas === 1
        ? 'Hay 1 afirmación que falla. Corrige el borrador o refina el encargo, y vuelve a revisarla.'
        : `Hay ${fallidas} afirmaciones que fallan. Corrige el borrador o refina el encargo, y vuelve a revisarlas.`,
    )
  }
  if (revisadas < MIN_AFIRMACIONES) {
    bloqueos.push(
      `Revisa al menos ${MIN_AFIRMACIONES} afirmaciones (llevas ${revisadas}).`,
    )
  }
  if (sinPuntaje.length > 0) {
    bloqueos.push(`Falta puntuar: ${sinPuntaje.map((d) => d.nombre).join(', ')}.`)
  }
  if (sinControl.length > 0) {
    bloqueos.push(`Falta confirmar: ${sinControl.map((c) => c.nombre).join(', ')}.`)
  }

  const discernirListo =
    fallidas === 0 && revisadas >= MIN_AFIRMACIONES && sinPuntaje.length === 0

  return {
    fallidas,
    inciertas,
    pendientes,
    revisadas,
    bloqueos,
    listo: bloqueos.length === 0,
    pasos: {
      delegar: lleno(delegar.objetivo) && lleno(delegar.plataforma) && Boolean(delegar.modo) && lleno(delegar.persona),
      describir: [describir.producto, describir.proceso, describir.desempeno].every(lleno),
      discernir: discernirListo,
      diligencia: bloqueos.length === 0,
    },
  }
}
