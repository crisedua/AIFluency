import { neon } from '@neondatabase/serverless'
import { createRemoteJWKSet, jwtVerify } from 'jose'

// Plan y prácticas de quien entró con Google. Cada persona solo lee y escribe lo suyo.
const BASE = process.env.NEON_AUTH_BASE_URL || process.env.VITE_NEON_AUTH_URL
const ORIGEN = BASE ? new URL(BASE).origin : null
const LLAVES = BASE ? createRemoteJWKSet(new URL(`${BASE}/.well-known/jwks.json`)) : null
const MAX = 400_000 // caracteres del plan guardado

async function usuarioDe(req) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  if (!token || !LLAVES) return null
  try {
    const { payload } = await jwtVerify(token, LLAVES, { algorithms: ['EdDSA'], issuer: ORIGEN, audience: ORIGEN })
    return typeof payload.sub === 'string' ? payload.sub : null
  } catch {
    return null
  }
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'PUT') {
    return res.status(405).json({ error: 'Método no permitido.' })
  }
  const usuario = await usuarioDe(req)
  if (!usuario) return res.status(401).json({ error: 'Inicia sesión para guardar tu plan.' })

  try {
    const sql = neon(process.env.DATABASE_URL)
    if (req.method === 'GET') {
      const filas = await sql`select datos from planes where usuario = ${usuario}`
      return res.status(200).json({ plan: filas[0]?.datos ?? null })
    }
    const { ruta, guardado } = req.body ?? {}
    if (!ruta) {
      await sql`delete from planes where usuario = ${usuario}`
      return res.status(200).json({ ok: true })
    }
    const datos = JSON.stringify({ ruta, guardado: Number(guardado) || Date.now() })
    if (typeof ruta !== 'object' || !Array.isArray(ruta.pasos) || datos.length > MAX) {
      return res.status(400).json({ error: 'El plan no tiene el formato esperado.' })
    }
    await sql`
      insert into planes (usuario, datos) values (${usuario}, ${datos}::jsonb)
      on conflict (usuario) do update set datos = excluded.datos, actualizado = now()`
    return res.status(200).json({ ok: true })
  } catch (error) {
    console.error(error)
    return res.status(500).json({ error: 'No se pudo guardar el plan.' })
  }
}
