export default defineEventHandler(async (event) => {
  const {user,headers}=await requirePayloadSession(event)
  const body=await readBody(event)
  if (!await guardForm(event,body,'change-password')) return {success:true}
  if (typeof body.currentPassword!=='string' || typeof body.password!=='string' || body.password.length<10 || body.password.length>1024) throw createError({statusCode:400,statusMessage:'Enter your current password and a new password of at least 10 characters.'})
  try {
    await $fetch<any>(`${payloadOrigin(event)}/api/users/login`,{method:'POST',headers:formHeaders(event),body:{email:user.email,password:body.currentPassword}})
    await $fetch<any>(`${payloadOrigin(event)}/api/users/${user.id}`,{method:'PATCH',headers:{...headers,...formHeaders(event)},body:{password:body.password}})
    const result:any=await $fetch<any>(`${payloadOrigin(event)}/api/users/login`,{method:'POST',headers:formHeaders(event),body:{email:user.email,password:body.password}})
    setSession(event,result.token)
    return {success:true}
  } catch {throw createError({statusCode:400,statusMessage:'Unable to change your password. Check your current password and try again.'})}
})
