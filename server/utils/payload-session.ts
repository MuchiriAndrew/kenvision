import type { H3Event } from 'h3'
export const payloadOrigin = (event: H3Event) => {
  const config = useRuntimeConfig(event)
  return String(config.payloadInternalUrl || config.public.payloadUrl).replace(/\/$/, '')
}
export const clearPortalSession = (event: H3Event) => {
  deleteCookie(event, 'kv_session', { path: '/' })
  deleteCookie(event, 'payload-token', { path: '/' })
}
export const setSession = (event: H3Event, token: string) => {
  setCookie(event, 'kv_session', token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 8 })
  deleteCookie(event, 'payload-token', { path: '/' })
}
export async function validateStudent(event: H3Event, user: any, token: string) {
  if (user?.role !== 'student') throw createError({ statusCode: 403, statusMessage: 'Staff should sign in through the CMS.' })
  const id = typeof user.student === 'object' ? user.student?.id : user.student
  const student: any = id ? await $fetch<any>(`${payloadOrigin(event)}/api/students/${encodeURIComponent(id)}?depth=1`, { headers: { authorization: `JWT ${token}` } }) : null
  if (!student?.access || student.access.portalAccess !== 'active' || ['suspended','inactive'].includes(student.status) || (student.access.accessExpiresAt && new Date(student.access.accessExpiresAt).getTime() <= Date.now())) throw createError({ statusCode: 403, statusMessage: 'Portal access is unavailable. Contact the training team.' })
  return student
}
/** Cached only within this request. Access is rechecked on every subsequent request. */
export const requirePayloadSession = async (event: H3Event): Promise<any> => {
  if (event.context.portalSession) return event.context.portalSession
  let token = getCookie(event, 'kv_session')
  if (!token) throw createError({ statusCode: 401, statusMessage: 'Sign in to continue.' })
  try {
    let headers = { authorization: `JWT ${token}` }
    const result: any = await $fetch<any>(`${payloadOrigin(event)}/api/users/me?depth=0`, { headers })
    const user = result?.user
    const student = await validateStudent(event, user, token)
    if (result.exp && Number(result.exp) * 1000 - Date.now() < 60 * 60 * 1000) {
      const refreshed: any = await $fetch<any>(`${payloadOrigin(event)}/api/users/refresh-token`, { method:'POST', headers: {...headers,...formHeaders(event)} })
      if (refreshed?.refreshedToken) { token = refreshed.refreshedToken; setSession(event, token!); headers = { authorization: `JWT ${token}` } }
    }
    return event.context.portalSession = { user, student, headers }
  } catch {
    clearPortalSession(event)
    throw createError({ statusCode: 401, statusMessage: 'Your session or portal access has expired. Please sign in again.' })
  }
}
