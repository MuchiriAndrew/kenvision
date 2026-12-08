import type { H3Event } from 'h3'
export async function submitApplication(event:H3Event,body:any, session?:any) {
  const applicantName = session?.student.fullName || (typeof body?.applicantName==='string'?body.applicantName.trim():'')
  const email = session?.user.email || (typeof body?.email==='string'?body.email.trim().toLowerCase():'')
  const phone = session?.student.phone || (typeof body?.phone==='string'?body.phone.trim():'')
  const intake = typeof body?.intake==='number' || typeof body?.intake==='string' ? String(body.intake) : ''
  const traineeCount = session ? 1 : Number(body?.traineeCount || 1)
  if (!applicantName || applicantName.length>160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length>254 || !phone || phone.length>40 || !/^\d+$/.test(intake) || !Number.isInteger(traineeCount) || traineeCount<1 || traineeCount>100 || (!session && body.agreedToPolicies!==true)) throw createError({statusCode:400,statusMessage:'Complete the required application details and accept the booking policies.'})
  let selected:any
  try {selected=await $fetch<any>(`${payloadOrigin(event)}/api/intakes/${encodeURIComponent(intake)}?depth=0`)} catch {throw createError({statusCode:404,statusMessage:'Intake not found.'})}
  if (!selected?.published || !['open','filling'].includes(selected.status) || new Date(selected.startsAt).getTime()<=Date.now() || (selected.registrationDeadline && new Date(selected.registrationDeadline).getTime()<Date.now()) || (selected.seatLimit && (Number(selected.seatsTaken||0)+traineeCount>Number(selected.seatLimit)))) throw createError({statusCode:409,statusMessage:'This intake is no longer accepting applications.'})
  try {
    const result:any=await $fetch<any>(`${payloadOrigin(event)}/api/applications`,{method:'POST',headers:{...formHeaders(event),...(session?.headers||{})},body:{applicantName,email,phone,intake:selected.id,traineeCount,agreedToPolicies:true,country:typeof body.country==='string'?body.country.slice(0,100):session?.student.country,organization:typeof body.organization==='string'?body.organization.slice(0,200):session?.student.organization,referralSource:typeof body.referralSource==='string'?body.referralSource.slice(0,120):'',paymentMethod:'M-Pesa',status:'awaiting-payment'}})
    const doc=result.doc||result
    return {success:true,id:doc.id,reference:doc.reference,status:doc.status,application:{reference:doc.reference,status:doc.status,intake:selected},paymentInstructions:await publicPaymentInstructions(event)}
  } catch {throw createError({statusCode:502,statusMessage:'Your application could not be saved. Please try again.'})}
}
export async function publicPaymentInstructions(event:H3Event) {
  try {const settings:any=await $fetch<any>(`${payloadOrigin(event)}/api/globals/site-settings?depth=0`);return settings.paymentInstructions||{}}catch{return {}}
}
