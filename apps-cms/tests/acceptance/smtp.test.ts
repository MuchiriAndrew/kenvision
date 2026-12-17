import {test} from 'node:test'
import assert from 'node:assert/strict'
import {emailMode,smtpOptions} from '../../src/lib/email/config'
import {plainText,transactionalEmailAdapter} from '../../src/lib/email/adapter'
import {sendSafe} from '../../src/lib/email/send'

test('shared-hosting SMTP requires authenticated TLS with certificate validation',()=>{
 const env={SMTP_HOST:'smtp.example.invalid',SMTP_USER:'website@example.invalid',SMTP_PASSWORD:'test-only',EMAIL_FROM:'website@example.invalid'}
 const ssl=smtpOptions(env)
 assert.equal(ssl.port,465);assert.equal(ssl.secure,true);assert.equal(ssl.tls.rejectUnauthorized,true)
 const starttls=smtpOptions({...env,SMTP_PORT:'587'})
 assert.equal(starttls.secure,false);assert.equal(starttls.requireTLS,true)
 for(const changed of [{SMTP_PASSWORD:''},{SMTP_USER:''},{SMTP_HOST:''},{EMAIL_FROM:''},{SMTP_PORT:'25'},{SMTP_PORT:'invalid'}])assert.throws(()=>smtpOptions({...env,...changed}))
})
test('explicit SMTP never silently falls back to another transport',()=>{
 assert.equal(emailMode({SMTP_HOST:'smtp.example.invalid',RESEND_API_KEY:'test-only'}),'smtp')
 assert.equal(emailMode({EMAIL_TRANSPORT:'smtp'}),'smtp')
 assert.equal(emailMode({RESEND_API_KEY:'test-only'}),'resend')
 assert.equal(emailMode({}),'console')
 assert.throws(()=>emailMode({EMAIL_TRANSPORT:'unknown'}))
})
test('plain text preserves action links',()=>{
 assert.equal(plainText('<p>Reset <a href="https://example.invalid/reset?token=test">password</a></p>'),'Reset password: https://example.invalid/reset?token=test')
})
test('SMTP success is recorded as sent, previews as logged, rejection/failure as failed',async()=>{
 for(const [result,expected] of [[{accepted:['recipient@example.invalid'],rejected:[]},'sent'],[{logged:true},'logged'],[{accepted:[],rejected:['recipient@example.invalid']},'failed'],[new Error('test-only'),'failed']] as const){
  let saved:any
  const cms:any={sendEmail:async()=>{if(result instanceof Error)throw result;return result},findByID:async()=>({emailLog:[]}),update:async({data}:any)=>{saved=data},logger:{error:()=>{}}}
  const response=await sendSafe({payload:cms} as any,'recipient@example.invalid',{subject:'SMTP check',html:'Hello',text:'Hello'},{collection:'applications',id:1})
  assert.equal(saved.emailLog[0].status,expected);assert.equal(response.status,expected)
 }
})
test('disabled transport does not log password tokens or message content',async()=>{
 const original=process.env.EMAIL_TRANSPORT;process.env.EMAIL_TRANSPORT='console'
 try {
  const logs:any[]=[]
  const adapter=transactionalEmailAdapter({payload:{logger:{info:(message:any)=>logs.push(message)}} as any})
  await adapter.sendEmail({to:'recipient@example.invalid',subject:'Reset password',html:'Private test token SECRET_TOKEN'})
  assert.equal(JSON.stringify(logs).includes('SECRET_TOKEN'),false)
  assert.equal(JSON.stringify(logs).includes('recipient@example.invalid'),false)
 }finally{if(original===undefined)delete process.env.EMAIL_TRANSPORT;else process.env.EMAIL_TRANSPORT=original}
})

test('online booking email uses Tumizi payment page and full group total, not stale manual account details',async()=>{
 const {applicationReceived}=await import('../../src/lib/email/templates')
 const message=applicationReceived({applicantName:'Learner',reference:'KV-1',traineeCount:2},{name:'Course',fee:1000,currency:'KES'},{onlineCollectionsEnabled:true,paymentInstructions:{mpesaNumber:'OLD-NUMBER'}})
 assert.match(message.text,/2,000/)
 assert.match(message.text,/Paybill/)
 assert.equal(message.text.includes('OLD-NUMBER'),false)
 assert.match(message.text,/apply\/confirmation/)
})

test('an incomplete SMTP configuration fails delivery without preview or Resend fallback',async()=>{
 const saved={mode:process.env.EMAIL_TRANSPORT,password:process.env.SMTP_PASSWORD,resend:process.env.RESEND_API_KEY}
 process.env.EMAIL_TRANSPORT='smtp';process.env.SMTP_PASSWORD='';process.env.RESEND_API_KEY='test-only-never-send'
 try {
  const logs:any[]=[]
  const adapter=transactionalEmailAdapter({payload:{logger:{info:(entry:any)=>logs.push(entry)}} as any})
  await assert.rejects(()=>adapter.sendEmail({to:'recipient@example.invalid',subject:'Test',text:'Test'}),/Complete the SMTP/)
  assert.equal(logs.length,0)
 }finally{
  for(const [key,value] of Object.entries({EMAIL_TRANSPORT:saved.mode,SMTP_PASSWORD:saved.password,RESEND_API_KEY:saved.resend})){if(value===undefined)delete process.env[key];else process.env[key]=value}
 }
})
