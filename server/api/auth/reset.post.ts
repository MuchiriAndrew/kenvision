export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  if (!await guardForm(event,body,'reset-ip')) return { success:true }
  if (typeof body?.token !== 'string' || !body.token || body.token.length > 512 || typeof body.password !== 'string' || body.password.length < 10 || body.password.length > 1024) throw createError({statusCode:400,statusMessage:'Enter a valid reset token and a password of at least 10 characters.'})
  try {
    const result:any = await $fetch<any>(`${payloadOrigin(event)}/api/users/reset-password`, {method:'POST',headers:formHeaders(event),body:{token:body.token,password:body.password}})
    if (!result?.token || !result?.user) throw new Error('Missing session')
    const student=await validateStudent(event,result.user,result.token)
    setSession(event,result.token)
    return {success:true,user:{id:result.user.id,email:result.user.email,role:'student',name:student.fullName,student}}
  } catch {clearPortalSession(event);throw createError({statusCode:400,statusMessage:'This password link is invalid or expired. Request a new link.'})}
})
