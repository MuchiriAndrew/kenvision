export default defineEventHandler(async(event)=>{
  const action=getRouterParam(event,'action')
  if(!['collect','status','poll'].includes(action||''))throw createError({statusCode:404})
  const body=await readBody(event), poll=action==='poll'
  if(poll) {
    if(!validPaymentTicket(event,body?.reference,body?.email,body?.ticket))throw createError({statusCode:403,statusMessage:'Check the payment status again.'})
    rateLimit(event,'tumizi-poll',40,60000,body.reference)
  }
  else if(!await guardForm(event,body,`tumizi-${action}`))throw createError({statusCode:400,statusMessage:'Unable to process this payment request.'})
  try {
    const result:any=await $fetch(`${payloadOrigin(event)}/api/tumizi/${poll?'status':action}`,{method:'POST',headers:formHeaders(event),body:{reference:body.reference,email:body.email,method:body.method,phone:body.phone,poll}})
    return poll?result:{...result,ticket:paymentTicket(event,body.reference,body.email)}
  }catch(error:any){
    throw createError({statusCode:[400,404,409,503].includes(error.statusCode)?error.statusCode:502,statusMessage:error.data?.error || 'Unable to update your payment. Check its status before trying again.'})
  }
})
