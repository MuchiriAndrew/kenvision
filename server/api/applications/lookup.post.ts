export default defineEventHandler(async(event)=>{
  const body=await readBody(event)
  if (!await guardForm(event,body,'application-lookup')) return {success:true}
  if (typeof body?.reference!=='string'||body.reference.length>80||typeof body.email!=='string'||body.email.length>254)throw createError({statusCode:400,statusMessage:'Enter the application reference and booking email.'})
  try {const result:any=await $fetch<any>(`${payloadOrigin(event)}/api/applications/lookup`,{method:'POST',headers:formHeaders(event),body:{reference:body.reference.trim(),email:body.email.trim().toLowerCase()}}); return {...result, application:result, paymentTicket:paymentTicket(event,result.reference,body.email)}} catch {throw createError({statusCode:404,statusMessage:'No application matches that reference and email.'})}
})
