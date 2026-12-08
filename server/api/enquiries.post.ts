export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  if (!await guardForm(event, body)) return { success: true }
  const name = typeof body?.name === 'string' ? body.name.trim() : ''
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  const message = typeof body?.message === 'string' ? body.message.trim() : ''
  if (!name || name.length > 160 || !email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message || message.length > 8000) throw createError({ statusCode:400,statusMessage:'Enter your name, a valid email address and a message.' })
  const type = ['general','corporate-training','site-survey'].includes(body.type) ? body.type : 'general'
  try {
    await $fetch<any>(`${payloadOrigin(event)}/api/enquiries`, { method:'POST',headers:formHeaders(event),body:{name,email,message,type,phone:typeof body.phone==='string'?body.phone.slice(0,40):'',topic:typeof body.topic==='string'?body.topic.slice(0,160):'',organization:typeof body.organization==='string'?body.organization.slice(0,200):'',traineeCount:Number.isInteger(Number(body.traineeCount))&&Number(body.traineeCount)>0?Number(body.traineeCount):undefined,siteLocation:typeof body.siteLocation==='string'?body.siteLocation.slice(0,300):'',servicesWanted:Array.isArray(body.servicesWanted)?body.servicesWanted.slice(0,20).filter((value:any)=>typeof value==='string'):[]}})
    return {success:true,message:'Thank you. Your message has been sent to Kenvision.'}
  } catch {throw createError({statusCode:502,statusMessage:'Your message could not be sent. Please try again.'})}
})
