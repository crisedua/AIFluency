import Anthropic from '@anthropic-ai/sdk'
import OpenAI from 'openai'
import { neon } from '@neondatabase/serverless'

// Lo que comparten el asistente y el análisis de CV: proveedores de IA y límite de uso.
// (El guion bajo evita que Vercel publique este archivo como función.)

// Respaldo por Vercel AI Gateway. Se prueban en orden: si la cuenta no tiene acceso a uno
// (403), se pasa al siguiente. Sin crédito, la cuenta solo puede usar el último, que es gratuito.
const MODELOS = [
  'anthropic/claude-opus-5.5',
  'anthropic/claude-sonnet-5.5',
  'anthropic/claude-haiku-5.5',
  'nvidia/nemotron-3.5-lightning-free',
]
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const MAX_POR_ESPACIO = 60 // consultas por día y por navegador
const MAX_GLOBAL = 1200 // consultas por día en total

export const recortar = (texto, max) => (typeof texto === 'string' ? texto.slice(0, max) : '')

// Cliente de Vercel AI Gateway (se autentica con el token OIDC del proyecto).
function clienteDe(req) {
  const apiKey =
    process.env.AI_GATEWAY_API_KEY || req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN
  if (!apiKey) return null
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

// Modelos de OpenAI, en orden de preferencia. Se usan si hay OPENAI_API_KEY.
const MODELOS_OPENAI = (process.env.OPENAI_MODEL ? [process.env.OPENAI_MODEL] : []).concat([
  'gpt-5.6-terra',
  'gpt-5.4-mini',
  'gpt-5-mini',
])

export function hayProveedor(req) {
  return Boolean(process.env.DATABASE_URL) && Boolean(process.env.OPENAI_API_KEY || clienteDe(req))
}

async function conOpenAI({ sistema, mensajes, max, json, onTexto, puedeSeguir }) {
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  for (const [i, model] of MODELOS_OPENAI.entries()) {
    try {
      const stream = await client.chat.completions.create({
        model,
        stream: true,
        max_completion_tokens: max,
        reasoning_effort: 'low',
        ...(json ? { response_format: { type: 'json_object' } } : {}),
        messages: [{ role: 'system', content: sistema.join('\n\n') }, ...mensajes],
      })
      let texto = ''
      let corte = 'fin'
      for await (const parte of stream) {
        const opcion = parte.choices?.[0]
        const trozo = opcion?.delta?.content
        if (trozo) {
          texto += trozo
          onTexto?.(trozo)
        }
        if (opcion?.finish_reason === 'length') corte = 'largo'
        if (opcion?.finish_reason === 'content_filter') corte = 'rechazo'
      }
      console.log(`Respondió ${model}.`)
      return { texto, corte }
    } catch (error) {
      // Modelo no disponible para esta cuenta o parámetro no admitido: se prueba el siguiente.
      const otroModelo = [400, 403, 404].includes(error?.status) && puedeSeguir()
      if (!otroModelo || i === MODELOS_OPENAI.length - 1) throw error
      console.warn(`OpenAI no aceptó ${model} (${error.status}); se prueba el siguiente.`)
    }
  }
}

async function conGateway(req, { sistema, mensajes, max, onTexto, puedeSeguir }) {
  const client = clienteDe(req)
  if (!client) throw new Error('Sin proveedor de IA configurado.')
  for (const [i, model] of MODELOS.entries()) {
    try {
      const propio = model.startsWith('anthropic/')
      const stream = client.messages.stream({
        model,
        // Los modelos que razonan gastan parte del límite antes de escribir.
        max_tokens: propio ? max : max * 3,
        ...(propio ? { output_config: { effort: 'low' } } : {}),
        system: sistema.map((text) => ({ type: 'text', text })),
        messages: mensajes,
      })
      if (onTexto) stream.on('text', onTexto)
      const final = await stream.finalMessage()
      console.log(`Respondió ${model}.`)
      const texto = final.content
        .filter((b) => b.type === 'text')
        .map((b) => b.text)
        .join('')
      const corte = final.stop_reason === 'refusal' ? 'rechazo' : final.stop_reason === 'max_tokens' ? 'largo' : 'fin'
      return { texto, corte }
    } catch (error) {
      const sinAcceso = error instanceof Anthropic.PermissionDeniedError && puedeSeguir()
      if (!sinAcceso || i === MODELOS.length - 1) throw error
      console.warn(`Sin acceso a ${model}; se prueba el siguiente.`)
    }
  }
}

// Pide una respuesta al primer proveedor disponible: OpenAI si hay llave, y si falla
// antes de empezar a responder, los modelos de Vercel AI Gateway.
// Devuelve { texto, corte } con corte = 'fin' | 'largo' | 'rechazo'.
export async function generar(req, opciones) {
  const pedido = { puedeSeguir: () => true, ...opciones }
  if (process.env.OPENAI_API_KEY) {
    try {
      return await conOpenAI(pedido)
    } catch (error) {
      if (!pedido.puedeSeguir() || !clienteDe(req)) throw error
      console.error('OpenAI falló; se usa AI Gateway.', error?.status, error?.message)
    }
  }
  return conGateway(req, pedido)
}

export function errorDe(error) {
  const status = error?.status
  if (status === 429) return { status: 429, error: 'El asistente está ocupado. Intenta en un minuto.' }
  if (status === 401 || status === 403) return { status: 503, error: 'El asistente no tiene acceso al modelo.' }
  if (status) return { status: 502, error: 'El modelo no respondió. Vuelve a intentarlo.' }
  return { status: 500, error: 'No se pudo responder.' }
}
