import 'dotenv/config'
import assert from 'node:assert/strict'
import { getPayload, createLocalReq } from 'payload'
if(!process.env.TEST_DATABASE_URL?.includes('acceptance'))throw new Error('Use an empty disposable acceptance database via TEST_DATABASE_URL.')
process.env.DATABASE_URL=process.env.TEST_DATABASE_URL
process.env.RESEND_API_KEY=''
const {default:config}=await import('../../src/payload.config')
const {confirmPayment}=await import('../../src/lib/payments')
const {sendSafe}=await import('../../src/lib/email/send')
const {requireTrustedForm}=await import('../../src/lib/forms')
const templates=await import('../../src/lib/email/templates')
const cms:any=await getPayload({config})
if((await cms.count({collection:'users'})).totalDocs)throw new Error('Acceptance DB must be empty')
const delivered:any[]=[];cms.sendEmail=async(message:any)=>{delivered.push(message);return {logged:true}}
const admin=await cms.create({collection:'users',data:{fullName:'Test Administrator',email:'test-admin@example.invalid',password:'UniqueAdministrator123!',role:'super-admin'}})
const req:any=await createLocalReq({user:admin},cms)
await cms.updateGlobal({slug:'site-settings',data:{brandName:'Kenvision',contactEmail:'office@example.invalid',phone:'+254700000001',emailSettings:{staffNotificationEmails:[{email:'staff@example.invalid'}]},paymentInstructions:{mpesaNumber:'123456',mpesaType:'till',mpesaAccountName:'Kenvision'}}})
const enquiry=await cms.create({collection:'enquiries',data:{name:'<script>visitor</script>',email:'visitor@example.invalid',message:'A training enquiry',type:'general'},req})
assert.equal(delivered.length,2);assert.ok(delivered[0].html.includes('&lt;script&gt;'));assert.ok(delivered.every(m=>m.html&&m.text))
const media=await cms.create({collection:'media',data:{alt:'Acceptance image'},file:{name:'email-test.svg',mimetype:'image/svg+xml',size:90,data:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"></svg>')}})
const course=await cms.create({collection:'courses',data:{title:'C test course',slug:'c-test',category:'Automotive',summary:'Email acceptance',image:media.id},req})
const intake=await cms.create({collection:'intakes',data:{name:'C test intake',code:'EMAIL/01',startsAt:'2099-01-12',endsAt:'2099-01-16',registrationDeadline:'2099-01-05',seatLimit:5,courses:[course.id],fee:100,status:'open',published:true},req})
const app=await cms.create({collection:'applications',data:{applicantName:'Email Student',email:'student@example.invalid',phone:'+254700000000',intake:intake.id,agreedToPolicies:true,status:'awaiting-payment'},req})
assert.ok(delivered.at(-1).text.includes(app.reference));assert.ok(delivered.at(-1).text.includes('123456'))
const cfg=await config
const endpoint=(collection:string,path:string)=>(cfg.collections.find((c:any)=>c.slug===collection)!.endpoints as any[]).find((e:any)=>e.path===path) as any
const call=async(collection:string,path:string,body:any,routeParams:any={})=>{const local:any=await createLocalReq({user:admin},cms);local.json=async()=>body;local.routeParams=routeParams;return endpoint(collection,path).handler(local)}
let response=await call('applications','/lookup',{reference:app.reference,email:app.email});assert.equal(response.status,200);assert.equal((await response.json()).reference,app.reference)
response=await call('applications','/lookup',{reference:app.reference,email:'wrong@example.invalid'});assert.equal(response.status,404)
const before=delivered.length
response=await call('applications','/:reference/mpesa',{email:app.email,mpesaCode:'TESTMPESA1'},{reference:app.reference});assert.equal(response.status,200);assert.equal((await response.json()).status,'payment-submitted');assert.equal(delivered.length,before+1)
await call('applications','/:reference/mpesa',{email:app.email,mpesaCode:'TESTMPESA1'},{reference:app.reference});assert.equal(delivered.length,before+1)
await confirmPayment(req,String((await cms.find({collection:'payments',where:{application:{equals:app.id}}})).docs[0].id))
assert.ok(delivered.at(-1).text.includes('/set-password?token='));assert.ok(delivered.at(-1).subject.includes('Payment received'))
response=await call('users','/request-reset',{email:app.email});assert.equal(response.status,200);const generic=await response.json();assert.ok(delivered.at(-1).subject.includes('Reset'))
response=await call('users','/request-reset',{email:'unknown@example.invalid'});assert.deepEqual(await response.json(),generic)
const student=(await cms.find({collection:'students'})).docs[0]
const user=(await cms.find({collection:'users',where:{email:{equals:student.email}}})).docs[0]
const studentReq:any=await createLocalReq({user},cms)
const booking=await cms.create({collection:'applications',data:{applicantName:student.fullName,email:student.email,phone:student.phone,intake:intake.id,agreedToPolicies:true,status:'confirmed',paymentStatus:'paid',student:999999},req:studentReq,overrideAccess:false})
assert.equal(booking.status,'new');assert.equal(booking.paymentStatus,'pending');assert.equal(typeof booking.student==='object'?booking.student.id:booking.student,student.id)
studentReq.json=async()=>({fullName:'Updated student',phone:'+254711111111',access:{portalAccess:'suspended'},email:'stolen@example.invalid'})
response=await endpoint('students','/profile').handler(studentReq);assert.equal(response.status,200)
const changed=await cms.findByID({collection:'students',id:student.id});assert.equal(changed.fullName,'Updated student');assert.equal(changed.email,student.email);assert.equal(changed.access.portalAccess,'active')
response=await endpoint('applications','/mine').handler(studentReq);assert.equal((await response.json()).docs.length,2)
const resetToken=await cms.forgotPassword({collection:'users',data:{email:user.email},disableEmail:true})
await cms.resetPassword({collection:'users',data:{token:resetToken,password:'SecureStudent123!'},overrideAccess:true})
await assert.rejects(()=>cms.resetPassword({collection:'users',data:{token:resetToken,password:'SecureStudent123!'},overrideAccess:true}))
const expiredToken=await cms.forgotPassword({collection:'users',data:{email:user.email},disableEmail:true})
await cms.update({collection:'users',id:user.id,data:{resetPasswordExpiration:new Date(Date.now()-60000).toISOString()},overrideAccess:true})
await assert.rejects(()=>cms.resetPassword({collection:'users',data:{token:expiredToken,password:'SecureStudent123!'},overrideAccess:true}))
for(let i=0;i<5;i++)await assert.rejects(()=>cms.login({collection:'users',data:{email:user.email,password:'wrong-password'}}))
await assert.rejects(()=>cms.login({collection:'users',data:{email:user.email,password:'SecureStudent123!'}}))

const file=await cms.create({collection:'files',data:{title:'Test certificate'},file:{name:'email-cert.pdf',mimetype:'application/pdf',size:10,data:Buffer.from('test-pdf')}})
const certificate=await cms.create({collection:'certificates',data:{student:student.id,course:course.id,certificateFile:file.id},req})
await call('certificates','/:id/email',{}, {id:certificate.id});assert.ok(delivered.at(-1).subject.includes('certificate'))
await cms.create({collection:'announcements',data:{title:'New class update',message:'Bring your laptop.',audience:'all',published:true,notifyByEmail:true},req});assert.equal(delivered.at(-1).subject,'New class update')
cms.sendEmail=async()=>{throw new Error('Simulated transport failure')}
await sendSafe(req,app.email,templates.paymentRejected(app.reference,'Cannot match',{}),{collection:'applications',id:app.id})
assert.equal((await cms.findByID({collection:'applications',id:app.id})).emailLog.at(-1).status,'failed')
const anonymous:any=await createLocalReq({},cms);anonymous.payloadAPI='REST';assert.throws(()=>requireTrustedForm(anonymous),/through the Kenvision/)
const variants=[templates.enquiryReceived({name:'Visitor',message:'Hi'},{}),templates.newEnquiry({id:1,name:'Visitor',email:'v@example.invalid',message:'Hi'},{}),templates.applicationReceived({applicantName:'Name',reference:'REF'},{name:'Course'},{}),templates.paymentConfirmed({fullName:'Name'},'test-token',{},{}),templates.paymentRejected('REF','reason',{}),templates.mpesaSubmitted({reference:'REF'},{}),templates.passwordReset('test-token'),templates.certificateIssued({code:'REF'},{}),templates.announcementEmail({title:'Notice',message:'Update'},{})]
for(const email of variants){assert.ok(email.html.includes('<table'));assert.ok(email.text.length>20);assert.ok(email.subject)}
console.info('PASS C: all 9 email templates, enquiry/application hooks, lookup/email match, M-Pesa notification+idempotency, invite/reset, certificate+announcement, failed-delivery log, direct form guard')
await cms.destroy();process.exit(0)
