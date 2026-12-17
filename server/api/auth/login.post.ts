export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  rateLimit(event, 'login-ip', 20, 60000)
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  rateLimit(event, 'login-email', 10, 3600000, email)
  if (!await guardForm(event, body, 'login-form')) return { success: true }
  if (!email || typeof body.password !== 'string' || body.password.length > 1024) throw createError({ statusCode: 400, statusMessage: 'Enter your email and password.' })
  try {
    const result: any = await $fetch<any>(`${payloadOrigin(event)}/api/users/login`, { method:'POST', headers:formHeaders(event), body: { email, password: body.password } })
    if (!result?.token || !result.user) throw new Error('Invalid login')
    const student = await validateStudent(event, result.user, result.token)
    setSession(event, result.token)
    return { user: { id:result.user.id, email:result.user.email, role:'student', name:student.fullName, student } }
  } catch (error:any) {
    clearPortalSession(event)
    if (error.statusCode === 403 && error.statusMessage?.startsWith('Staff')) throw error
    throw createError({ statusCode:401, statusMessage:'Email or password is incorrect.' })
  }
})
