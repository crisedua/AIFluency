import Anthropic from '@anthropic-ai/sdk'
import { neon } from '@neondatabase/serverless'

// Lo que comparten el asistente y el análisis de CV: modelos, acceso y límite de uso.
// (El guion bajo evita que Vercel publique este archivo como función.)

// Se prueban en orden: si la cuenta no tiene acceso a uno (403), se pasa al siguiente.
// Sin crédito en AI Gateway, la cuenta solo puede usar el último, que es gratuito.
export const MODELOS = [
  'anthropic/claude-opus-5.5',
  'anthropic/claude-sonnet-5.5',
  'anthropic/claude-haiku-5.5',
  'nvidia/nemotron-3.5-lightning-free',
]
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const MAX_POR_ESPACIO = 30 // consultas por día y por navegador
const MAX_GLOBAL = 600 // consultas por día en total

export const recortar = (texto, max) => (typeof texto === 'string' ? texto.slice(0, max) : '')

// Llama a Claude con el SDK de Anthropic a través de Vercel AI Gateway
// (se autentica con el token OIDC del proyecto; no hay llave que guardar).
export function clienteDe(req) {
  const apiKey =
    process.env.AI_GATEWAY_API_KEY || req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN
  if (!apiKey || !process.env.DATABASE_URL) return null
  return new Anthropic({ apiKey, baseURL: 'https://ai-gateway.vercel.sh' })
}

// Límite de uso: el servicio es público y cada consulta cuesta dinero.
// Devuelve null si se puede seguir, o { status, error } si no.
export async function limiteDe(espacio, peso = 1) {
  try {
    const sql = neon(process.env.DATABASE_URL)
    const [{ total }] = await sql`
      select coalesce(sum(n), 0)::int as total from consultas where dia = current_date`
    if (total >= MAX_GLOBAL) {
      return { status: 429, error: 'El asistente alcanzó su límite de hoy. Vuelve mañana.' }
    }
    const [{ n }] = await sql`
      insert into consultas (espacio, n) values (${espacio}, ${peso})
      on conflict (espacio, dia) do update set n = consultas.n + ${peso}
      returning n`
    if (n > MAX_POR_ESPACIO) {
      return { status: 429, error: 'Llegaste al límite de consultas de hoy. Vuelve mañana.' }
    }
    return null
  } catch (error) {
    console.error(error)
    return { status: 500, error: 'No se pudo comprobar el límite de uso.' }
  }
}

// Ejecuta `llamar(modelo, opciones)` con el primer modelo al que la cuenta tenga acceso.
// `puedeSeguir` permite cortar los reintentos (p. ej. si ya se empezó a responder).
export async function conModelo(llamar, puedeSeguir = () => true) {
  for (const [i, model] of MODELOS.entries()) {
    try {
      const opciones = model.startsWith('anthropic/') ? { output_config: { effort: 'low' } } : {}
      const resultado = await llamar(model, opciones)
      console.log(`Respondió ${model}.`)
      return resultado
    } catch (error) {
      const sinAcceso = error instanceof Anthropic.PermissionDeniedError && puedeSeguir()
      if (!sinAcceso || i === MODELOS.length - 1) throw error
      console.warn(`Sin acceso a ${model}; se prueba el siguiente.`)
    }
  }
}

export function errorDe(error) {
  if (error instanceof Anthropic.RateLimitError) {
    return { status: 429, error: 'El asistente está ocupado. Intenta en un minuto.' }
  }
  if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
    return { status: 503, error: 'El asistente no tiene acceso al modelo.' }
  }
  if (error instanceof Anthropic.APIError) {
    return { status: 502, error: 'El modelo no respondió. Vuelve a intentarlo.' }
  }
  return { status: 500, error: 'No se pudo responder.' }
}
