import { createAuthClient } from '@neon/neon-js/auth'

// Inicio de sesión con Google (Neon Auth). Sin la dirección configurada, la app funciona sin cuentas.
const DIRECCION = import.meta.env.VITE_NEON_AUTH_URL

export const authClient = DIRECCION ? createAuthClient(DIRECCION) : null

export async function sesionActual() {
  if (!authClient) return null
  try {
    const { data } = await authClient.getSession()
    if (!data?.session || !data?.user) return null
    return { id: data.user.id, nombre: data.user.name || data.user.email, email: data.user.email }
  } catch {
    return null
  }
}

export async function credencial() {
  const { data } = await authClient.getSession()
  return data?.session?.token ?? null
}

export async function entrarConGoogle() {
  try {
    const { error } = await authClient.signIn.social({ provider: 'google', callbackURL: window.location.origin })
    if (error) throw error
  } catch {
    window.alert('No se pudo abrir el inicio de sesión con Google. Intenta de nuevo en un momento.')
  }
}

export const salir = () => authClient.signOut()

// Plan guardado en la cuenta: { ruta, guardado } o null.
export async function leerPlan() {
  const token = await credencial()
  if (!token) return undefined
  const r = await fetch('/api/plan', { headers: { authorization: `Bearer ${token}` } })
  if (!r.ok) return undefined
  return (await r.json()).plan
}

export async function guardarPlan(plan) {
  const token = await credencial()
  if (!token) return false
  const r = await fetch('/api/plan', {
    method: 'PUT',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify(plan),
  })
  return r.ok
}
