export default defineEventHandler(async(event)=>{
  const action=getRouterParam(event,'action')
  if(!['collect','status'].includes(action||''))throw createError({statusCode:404})
  const body=await readBody(event)
  if(!await guardForm(event,body,`tumizi-${action}`))throw createError({statusCode:400,statusMessage:'Unable to process this payment request.'})
  try {
    return await $fetch(`${payloadOrigin(event)}/api/tumizi/${action}`,{method:'POST',headers:formHeaders(event),body:{reference:body.reference,email:body.email,method:body.method,phone:body.phone}})
  }catch(error:any){
    throw createError({statusCode:[400,404,409,503].includes(error.statusCode)?error.statusCode:502,statusMessage:error.data?.error || 'Unable to update your payment. Check its status before trying again.'})
  }
})
