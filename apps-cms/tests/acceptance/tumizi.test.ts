import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHmac} from 'node:crypto'
import {verifyTumiziSignature,paymentMatches,tumiziEndpoints} from '../../src/lib/tumizi'
const now=Date.now(), timestamp=new Date(now).toISOString(), secret='test-signing-secret'
const raw='{"event":"partner.customer_payment.updated"}'
const signature=createHmac('sha256',secret).update(`${timestamp}.${raw}`).digest('hex')
test('webhook signatures reject tampering, missing secrets, stale and future deliveries',()=>{
  assert.equal(verifyTumiziSignature(raw,timestamp,signature,secret,now),true)
  assert.equal(verifyTumiziSignature(raw.replace('updated','forged'),timestamp,signature,secret,now),false)
  assert.equal(verifyTumiziSignature(raw,timestamp,signature,'',now),false)
  assert.equal(verifyTumiziSignature(raw,timestamp,signature,secret,now+300001),false)
  assert.equal(verifyTumiziSignature(raw,timestamp,signature,secret,now-300001),false)
  assert.equal(verifyTumiziSignature(raw,'bad',signature,secret,now),false)
  assert.equal(verifyTumiziSignature(raw,timestamp,'not-hex',secret,now),false)
})
test('deployed Tumizi sender escapes JSON after signing; canonical verification preserves authenticity',()=>{
  const canonical=JSON.stringify({message:'Payment / reçu',amount:1000})
  const wire=canonical.replace('/',String.raw`\/`).replace('ç',String.raw`\u00e7`)
  const signed=createHmac('sha256',secret).update(`${timestamp}.${canonical}`).digest('hex')
  assert.notEqual(wire,canonical)
  assert.equal(verifyTumiziSignature(wire,timestamp,signed,secret,now),true)
  assert.equal(verifyTumiziSignature(wire.replace('1000','1001'),timestamp,signed,secret,now),false)
})
test('money is matched by reference, exact gross amount, currency and wallet',()=>{
  const expected={reference:'kv-1-example',amount:1000}
  const payment={external_reference:expected.reference,amount:1000,currency:'KES',wallet_id:113}
  assert.equal(paymentMatches(expected,payment,'113'),true)
  for(const change of [{amount:999},{amount:1001},{currency:'USD'},{wallet_id:114},{external_reference:'other'}])assert.equal(paymentMatches(expected,{...payment,...change},'113'),false)
})
test('collection intent persists before sending, uses server fee, and repeated requests do not send duplicate STKs',async()=>{
  process.env.TUMIZI_API_KEY='test-key';process.env.TUMIZI_WEBHOOK_SECRET='test-secret';process.env.TUMIZI_WALLET_ID='113';process.env.CMS_FORM_SECRET='test-form'
  const doc:any={id:1,reference:'KV-BOOKING',email:'payer@example.test',phone:'0712345678',applicantName:'Test',status:'awaiting-payment',traineeCount:2,intake:{fee:500,currency:'KES',published:true,status:'open',startsAt:'2099-01-01'}}
  const saved:any[]=[];const requests:any[]=[]
  const cms:any={find:async()=>({docs:[doc]}),findByID:async()=>structuredClone(doc),update:async({data}:any)=>{Object.assign(doc,data);saved.push(data)},db:{beginTransaction:async()=> 'tx',commitTransaction:async()=>{},rollbackTransaction:async()=>{},sessions:{tx:{db:{execute:async()=>{}}}}}}
  const original=globalThis.fetch
  globalThis.fetch=async(url:any,options:any)=>{
    requests.push({url,options})
    if(options.method==='POST'){
      assert.equal(saved.length>0,true)
      const body=JSON.parse(options.body)
      assert.equal(body.amount,1000)
      assert.equal(options.headers['Idempotency-Key'],doc.tumizi.attempts[0].reference)
      return Response.json({data:{}})
    }
    return Response.json({data:{external_reference:doc.tumizi.attempts[0].reference,amount:1000,currency:'KES',wallet_id:113,status:'pending'}})
  }
  try{
    const collect=tumiziEndpoints.find(e=>e.path==='/tumizi/collect')!.handler
    const req:any={headers:new Headers({'x-kenvision-form-secret':'test-form'}),payload:cms,json:async()=>({reference:doc.reference,email:doc.email,method:'stk',phone:doc.phone,amount:1})}
    assert.equal((await collect(req)).status,200)
    assert.equal((await collect(req)).status,200)
    assert.equal(requests.filter(r=>r.options.method==='POST').length,1)
    assert.equal(doc.tumizi.attempts.length,1)
    // A validly signed delivery is reconciled by a fresh authenticated API read.
    doc.status='confirmed'
    const delivery=JSON.stringify({event:'partner.customer_payment.updated',customer_payment:{external_reference:doc.tumizi.attempts[0].reference,status:'succeeded'}})
    const ts=new Date().toISOString()
    const sig=createHmac('sha256',process.env.TUMIZI_WEBHOOK_SECRET!).update(`${ts}.${delivery}`).digest('hex')
    const webhookHandler=tumiziEndpoints.find(e=>e.path==='/tumizi/webhook')!.handler
    const signedReq:any={...req,headers:new Headers({'x-tumizi-timestamp':ts,'x-tumizi-signature':sig}),text:async()=>delivery}
    assert.equal((await webhookHandler(signedReq)).status,200)
    assert.equal((await webhookHandler(signedReq)).status,200)
    assert.equal(doc.tumizi.attempts[0].payment.status,'pending') // forged body success never grants access
    assert.equal(requests.filter(r=>r.options.method==='POST').length,1)
    doc.status='awaiting-payment'
    doc.intake.currency='USD';doc.tumizi=undefined
    assert.equal((await collect(req)).status,409)
    req.headers=new Headers()
    assert.equal((await collect(req)).status,403)
    const webhook=tumiziEndpoints.find(e=>e.path==='/tumizi/webhook')!.handler
    assert.equal((await webhook({headers:new Headers(),text:async()=>raw} as any)).status,401)
  }finally{globalThis.fetch=original}
})

test('verified admission creates one payment/enrolment/account and duplicate confirmation is a no-op',async()=>{
  const {confirmApplication}=await import('../../src/lib/admissions')
  const application:any={id:9,reference:'KV-9',status:'awaiting-payment',applicantName:'Learner',email:'learner@example.test',phone:'0712345678',traineeCount:1,intake:{id:7,courses:[],seatLimit:10,currency:'KES'}}
  const created:any[]=[];let commits=0,rollbacks=0
  const cms:any={
    db:{beginTransaction:async()=> 'tx',commitTransaction:async()=>{commits++},rollbackTransaction:async()=>{rollbacks++},sessions:{tx:{db:{execute:async()=>{}}}}},
    findByID:async()=>application,
    count:async()=>({totalDocs:0}),find:async()=>({docs:[]}),
    create:async({collection,data}:any)=>{const doc={id:created.length+20,...data};created.push({collection,doc});return doc},
    update:async({collection,id,data}:any)=>{if(collection==='applications'){Object.assign(application,data);return application}return {id,...data}},
    forgotPassword:async()=> 'test-invitation-token',findGlobal:async()=>({emailSettings:{}}),sendEmail:async()=>({messageId:'test-only'}),logger:{error:()=>{},warn:()=>{},info:()=>{}}
  }
  const req:any={payload:cms,headers:new Headers()}
  const body={amount:1000,currency:'KES',mpesaCode:'TESTRECEIPT123'}
  await assert.rejects(()=>confirmApplication(req,'9',body),/Not authorised/)
  await confirmApplication(req,'9',body,{verifiedTumizi:true})
  assert.equal(application.status,'confirmed')
  for(const collection of ['payments','enrollments','users','students'])assert.equal(created.filter(r=>r.collection===collection).length,1)
  assert.equal(created.find(r=>r.collection==='payments').doc.amount,1000)
  assert.match(created.find(r=>r.collection==='payments').doc.notes,/Tumizi/)
  await confirmApplication(req,'9',body,{verifiedTumizi:true})
  assert.equal(created.filter(r=>r.collection==='payments').length,1)
  assert.equal(created.filter(r=>r.collection==='enrollments').length,1)
  assert.equal(commits,2);assert.equal(rollbacks,0)
})
