export default defineEventHandler(async(event): Promise<any> =>{
 rateLimit(event,'certificate-verify',30,60000)
 const code=getQuery(event).code
 if(typeof code!=='string'||!code.trim()||code.length>120)throw createError({statusCode:400,statusMessage:'Enter a certificate code.'})
 try{return await $fetch<any>(`${payloadOrigin(event)}/api/certificates/verify?code=${encodeURIComponent(code.trim())}`)}catch{throw createError({statusCode:404,statusMessage:'Certificate not found.'})}
})
