export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  rateLimit(event, 'forgot-email', 3, 3600000, email)
  const message = 'If that email has an account, a password reset link is on its way.'
  if (!await guardForm(event, body, 'forgot-ip')) return { message }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return { message }
  try { await $fetch<any>(`${payloadOrigin(event)}/api/users/request-reset`, { method:'POST', headers:formHeaders(event), body:{email} }) } catch {}
  return { message }
})
