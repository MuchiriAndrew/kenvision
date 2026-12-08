export default defineEventHandler(async(event)=>{
 const session=await requirePayloadSession(event)
 if(session.student.access.canBookClasses===false)throw createError({statusCode:403,statusMessage:'Booking is unavailable for this account. Contact the training team.'})
 const body=await readBody(event)
 if(!await guardForm(event,body,'portal-booking'))return {success:true}
 return submitApplication(event,body,session)
})
