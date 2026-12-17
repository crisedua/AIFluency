// Lee un currículum en el navegador y le quita datos de contacto antes de enviarlo.

export const MAX_CV = 20000
export const MIN_CV = 200
const MAX_BYTES = 8 * 1024 * 1024

async function textoDePdf(buffer) {
  const pdfjs = await import('pdfjs-dist')
  const { default: worker } = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  pdfjs.GlobalWorkerOptions.workerSrc = worker
  const pdf = await pdfjs.getDocument({ data: buffer }).promise
  const paginas = []
  for (let n = 1; n <= Math.min(pdf.numPages, 12); n++) {
    const pagina = await pdf.getPage(n)
    const contenido = await pagina.getTextContent()
    paginas.push(contenido.items.map((item) => item.str + (item.hasEOL ? '\n' : ' ')).join(''))
  }
  return paginas.join('\n\n')
}

async function textoDeWord(buffer) {
  const mammoth = await import('mammoth/mammoth.browser.js')
  const extraer = mammoth.extractRawText ?? mammoth.default.extractRawText
  return (await extraer({ arrayBuffer: buffer })).value
}

export async function leerArchivo(archivo) {
  if (archivo.size > MAX_BYTES) throw new Error('El archivo pesa más de 8 MB.')
  const nombre = archivo.name.toLowerCase()
  let texto
  if (nombre.endsWith('.pdf') || archivo.type === 'application/pdf') {
    texto = await textoDePdf(await archivo.arrayBuffer())
  } else if (nombre.endsWith('.docx')) {
    texto = await textoDeWord(await archivo.arrayBuffer())
  } else if (nombre.endsWith('.txt') || nombre.endsWith('.md') || archivo.type.startsWith('text/')) {
    texto = await archivo.text()
  } else {
    throw new Error('Formato no admitido. Usa PDF, Word (.docx) o texto.')
  }
  texto = texto.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim()
  if (texto.length < MIN_CV) {
    throw new Error(
      'No se pudo leer texto en el archivo (¿es un PDF escaneado?). Pega el texto de tu CV más abajo.',
    )
  }
  return texto
}

// Quita correo, teléfono, RUT y enlaces: no hacen falta para armar la ruta.
export function sinContacto(texto) {
  return texto
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[correo]')
    .replace(/\b\d{1,2}\.?\d{3}\.?\d{3}-[\dkK]\b/g, '[RUT]')
    .replace(/(https?:\/\/|www\.)\S+/gi, '[enlace]')
    .replace(/(?<![\w.])\+?\d[\d\s().-]{7,}\d(?![\w.])/g, (m) =>
      m.replace(/\D/g, '').length >= 9 ? '[teléfono]' : m,
    )
    .slice(0, MAX_CV)
}

// Texto breve del perfil para que el asistente elija ejemplos del trabajo de la persona.
export function perfilEnTexto(ruta) {
  if (!ruta?.perfil) return ''
  const p = ruta.perfil
  return [
    `Trabajo al que apunta: ${p.meta || 'no indicado'}`,
    `Rol: ${p.rol}`,
    `Sector: ${p.sector}`,
    `Experiencia: ${p.experiencia}`,
    `Estudios: ${p.estudios}`,
    `Tareas habituales: ${p.tareas.join('; ')}`,
    `Habilidades de IA de su plan: ${(p.habilidades ?? []).map((h) => `${h.nombre} (${h.nivel === 'base' ? 'tiene base' : 'por desarrollar'})`).join('; ') || 'sin diagnóstico'}`,
  ].join('\n')
}
