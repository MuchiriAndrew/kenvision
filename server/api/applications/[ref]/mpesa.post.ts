export default defineEventHandler(async(event): Promise<any> =>{
 const body=await readBody(event)
 if(!await guardForm(event,body,'mpesa-submission'))return {success:true}
 const ref=getRouterParam(event,'ref')||''
 if(!ref||ref.length>80||typeof body?.email!=='string'||body.email.length>254||typeof body.mpesaCode!=='string'||!/^[A-Z0-9]{8,20}$/i.test(body.mpesaCode.trim()))throw createError({statusCode:400,statusMessage:'Enter a valid booking email and M-Pesa confirmation code.'})
 try{return await $fetch<any>(`${payloadOrigin(event)}/api/applications/${encodeURIComponent(ref)}/mpesa`,{method:'POST',headers:formHeaders(event),body:{email:body.email.trim().toLowerCase(),mpesaCode:body.mpesaCode.trim().toUpperCase()}})}catch{throw createError({statusCode:400,statusMessage:'Unable to submit this code. Check the reference and booking email, or contact the training team.'})}
})
