import { useEffect, useRef, useState } from 'react'
import { casoEjemplo } from './caso.js'

// Sincroniza los casos con la API (/api/casos, respaldada por Neon).
// El navegador sigue siendo la copia de trabajo: si la red falla, nada se pierde.

async function api(espacio, metodo, ruta = '', cuerpo) {
  const respuesta = await fetch(`/api/casos${ruta}`, {
    method: metodo,
    headers: { 'x-espacio': espacio, ...(cuerpo && { 'content-type': 'application/json' }) },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  })
  if (!respuesta.ok) throw new Error(`API ${respuesta.status}`)
  return respuesta.json()
}

export function useSincro(estado, setEstado) {
  const [sincro, setSincro] = useState('cargando')
  const enviados = useRef(new Map())
  const [listo, setListo] = useState(false)
  const { espacio, casos } = estado

  // Al abrir: trae lo guardado y lo combina con lo local (gana lo más reciente).
  useEffect(() => {
    let vigente = true
    api(espacio, 'GET')
      .then(({ casos: remotos }) => {
        if (!vigente) return
        setEstado((e) => {
          const locales = new Map(e.casos.map((c) => [c.id, c]))
          const idsRemotos = new Set(remotos.map((c) => c.id))
          const subidos = new Set(e.subidos)
          const combinados = remotos.map((remoto) => {
            const local = locales.get(remoto.id)
            if (local && (local.actualizado ?? 0) > (remoto.actualizado ?? 0)) return local
            enviados.current.set(remoto.id, remoto.actualizado)
            return remoto
          })
          // Lo local que nunca se subió se conserva; lo que se borró en otro dispositivo, no.
          for (const local of e.casos) {
            if (!idsRemotos.has(local.id) && !subidos.has(local.id)) combinados.push(local)
          }
          const lista = combinados.length ? combinados : [casoEjemplo()]
          return {
            ...e,
            casos: lista,
            activoId: lista.some((c) => c.id === e.activoId) ? e.activoId : lista[0].id,
            subidos: [...idsRemotos],
          }
        })
        setListo(true)
        setSincro('guardado')
      })
      .catch(() => vigente && setSincro('local'))
    return () => {
      vigente = false
    }
  }, [espacio, setEstado])

  // Al editar: sube los casos que cambiaron, con una pausa para no enviar cada tecla.
  useEffect(() => {
    if (!listo) return
    const pendientes = casos.filter((c) => enviados.current.get(c.id) !== c.actualizado)
    if (pendientes.length === 0) return
    const espera = setTimeout(async () => {
      setSincro('guardando')
      try {
        for (const caso of pendientes) {
          await api(espacio, 'PUT', '', { caso })
          enviados.current.set(caso.id, caso.actualizado)
        }
        setEstado((e) => ({ ...e, subidos: [...new Set([...e.subidos, ...pendientes.map((c) => c.id)])] }))
        setSincro('guardado')
      } catch {
        setSincro('local')
      }
    }, 800)
    return () => clearTimeout(espera)
  }, [casos, espacio, listo, setEstado])

  function borrarRemoto(id) {
    enviados.current.delete(id)
    api(espacio, 'DELETE', `?id=${encodeURIComponent(id)}`).catch(() => setSincro('local'))
  }

  return { sincro, borrarRemoto }
}
