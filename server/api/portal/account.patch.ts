export default defineEventHandler(async(event)=>{
 const session=await requirePayloadSession(event)
 const body=await readBody(event)
 if(!await guardForm(event,body,'portal-profile'))return {success:true}
 const fullName=typeof body?.fullName==='string'?body.fullName.trim():''
 const phone=typeof body?.phone==='string'?body.phone.trim():''
 if(!fullName||fullName.length>160||phone.length>40)throw createError({statusCode:400,statusMessage:'Enter your name and a valid phone number.'})
 try{return await $fetch<any>(`${payloadOrigin(event)}/api/students/profile`,{method:'POST',headers:{...session.headers,...formHeaders(event)},body:{fullName,phone}})}catch{throw createError({statusCode:400,statusMessage:'Your profile could not be updated.'})}
})
