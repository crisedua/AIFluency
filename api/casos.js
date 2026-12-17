import { neon } from '@neondatabase/serverless'

// Cada navegador tiene un "espacio": un UUID aleatorio que hace de llave.
// No hay cuentas; quien tiene el UUID ve y edita esos casos.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const MAX_BYTES = 200_000
const MAX_CASOS = 200

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  const espacio = req.headers['x-espacio']
  if (typeof espacio !== 'string' || !UUID.test(espacio)) {
    return res.status(400).json({ error: 'Falta un espacio válido.' })
  }
  if (!process.env.DATABASE_URL) {
    return res.status(503).json({ error: 'Base de datos no configurada.' })
  }
  const sql = neon(process.env.DATABASE_URL)

  try {
    if (req.method === 'GET') {
      const filas = await sql`
        select datos from casos where espacio = ${espacio} order by datos->>'creado'`
      return res.status(200).json({ casos: filas.map((f) => f.datos) })
    }

    if (req.method === 'PUT') {
      const caso = req.body?.caso
      const id = caso?.id
      if (typeof id !== 'string' || id.length === 0 || id.length > 80) {
        return res.status(400).json({ error: 'Caso sin identificador.' })
      }
      const texto = JSON.stringify(caso)
      if (texto.length > MAX_BYTES) {
        return res.status(413).json({ error: 'El caso es demasiado grande.' })
      }
      const [{ n }] = await sql`
        select count(*)::int as n from casos where espacio = ${espacio} and id <> ${id}`
      if (n >= MAX_CASOS) {
        return res.status(409).json({ error: 'Límite de casos alcanzado.' })
      }
      await sql`
        insert into casos (espacio, id, datos) values (${espacio}, ${id}, ${texto}::jsonb)
        on conflict (espacio, id) do update set datos = excluded.datos, actualizado = now()`
      return res.status(200).json({ ok: true })
    }

    if (req.method === 'DELETE') {
      const id = req.query?.id
      if (typeof id !== 'string' || id.length === 0) {
        return res.status(400).json({ error: 'Falta el identificador.' })
      }
      await sql`delete from casos where espacio = ${espacio} and id = ${id}`
      return res.status(200).json({ ok: true })
    }

    res.setHeader('Allow', 'GET, PUT, DELETE')
    return res.status(405).json({ error: 'Método no permitido.' })
  } catch (error) {
    console.error(error)
    return res.status(500).json({ error: 'No se pudo acceder a la base de datos.' })
  }
}
