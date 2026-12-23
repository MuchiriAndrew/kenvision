import { createHmac, timingSafeEqual, randomUUID } from 'node:crypto'
import { APIError, type Endpoint, type PayloadRequest } from 'payload'
import { sql } from '@payloadcms/db-postgres'
import { idOf } from '../access/roles'
import { requireTrustedForm, validEmail } from './forms'
import { withContext } from './context'
import { placesTaken, takesApplications } from './intakes'
import { codeTaken, confirmOnline, paymentNews, submitPayment } from './payments'
import { emailSettings, sendSafe, staffEmails } from './email/send'
import { paymentNotice } from './email/templates'

const terminal = new Set(['failed', 'cancelled', 'expired'])
const enabled = () => Boolean(process.env.TUMIZI_API_KEY && process.env.TUMIZI_WEBHOOK_SECRET && process.env.TUMIZI_WALLET_ID)
async function api(path: string, body?: any, reference?: string) {
  if (!enabled()) throw new APIError('Online payments are unavailable. Contact the training team.', 503)
  const origin = process.env.TUMIZI_API_URL || 'https://api.tumizi.africa/api/partner/v1'
  if (origin !== 'https://api.tumizi.africa/api/partner/v1') throw new Error('Unexpected Tumizi production origin')
  const response = await fetch(`${origin}${path}`, {method:body ? 'POST' : 'GET', headers:{Authorization:`Bearer ${process.env.TUMIZI_API_KEY}`,Accept:'application/json',...(body ? {'Content-Type':'application/json','Idempotency-Key':reference!} : {})},body:body ? JSON.stringify(body) : undefined,signal:AbortSignal.timeout(20000)})
  if (!response.ok) throw new Error(`Tumizi request failed (${response.status})`)
  const result = await response.json()
  return result.data || result
}
export function verifyTumiziSignature(raw:string, timestamp:string, signature:string, secret:string, now=Date.now()) {
  const time=Date.parse(timestamp)
  if (!secret || !Number.isFinite(time) || Math.abs(now-time)>300000 || !/^[a-f0-9]{64}$/i.test(signature)) return false
  const supplied=Buffer.from(signature,'hex')
  const matches=(body:string)=>timingSafeEqual(createHmac('sha256',secret).update(`${timestamp}.${body}`).digest(),supplied)
  if(matches(raw))return true
  // Tumizi's deployed sender signs unescaped JSON, then Laravel/Guzzle sends
  // escaped JSON. Canonicalize that representation, without trusting its data.
  try {return matches(JSON.stringify(JSON.parse(raw)).replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029'))} catch{return false}
}
export function paymentMatches(attempt:any, payment:any, wallet:string) {
  return payment.external_reference===attempt.reference && String(payment.wallet_id)===wallet && payment.currency==='KES' && Number(payment.amount)===attempt.amount
}
function publicAttempt(attempt:any) {
  const p=attempt?.payment || {}
  return attempt ? {reference:attempt.reference,method:attempt.method,status:attempt.review ? 'review_required' : p.status || 'pending',amount:attempt.amount,currency:'KES',amountReceived:Number(p.amount_received||0),balanceDue:p.balance_due,paybill:p.collection_paybill,account:p.collection_reference,accountName:p.collection_account_name,expiresAt:p.payment_expires_at,receipt:p.mpesa_receipt_number,review:attempt.review || undefined} : null
}
async function locked(req:PayloadRequest,id:string, action:(doc:any,tx:PayloadRequest)=>Promise<any>) {
  const cms=req.payload as any
  const transactionID=await cms.db.beginTransaction()
  if(transactionID==null)throw new Error('Transactions required')
  const tx={...req,transactionID} as PayloadRequest
  try {
    const session=cms.db.sessions[transactionID]
    if(!session?.db)throw new Error('Row locking unavailable')
    await session.db.execute(sql`SELECT id FROM applications WHERE id = ${id} FOR UPDATE`)
    const doc=await cms.findByID({collection:'applications',id,depth:1,req:tx,overrideAccess:true})
    const result=await action(doc,tx)
    await cms.db.commitTransaction(transactionID)
    return result
  }catch(e){await cms.db.rollbackTransaction(transactionID);throw e}
}
async function booking(req:PayloadRequest,body:any) {
  requireTrustedForm(req)
  if (!enabled()) throw new APIError('Online payments are unavailable. Contact the training team.',503)
  if(!validEmail(body?.email)||typeof body?.reference!=='string'||body.reference.length>80)throw new APIError('Check your booking details.',400)
  const found=await req.payload.find({collection:'applications',where:{and:[{reference:{equals:body.reference}},{email:{equals:body.email.trim().toLowerCase()}}]},limit:1,depth:1,overrideAccess:true})
  if(!found.docs[0])throw new APIError('Application not found.',404)
  return found.docs[0] as any
}
async function reconcile(req:PayloadRequest,id:string, reference:string) {
  // Fetch an authoritative payment using this app's credential. Never trust a browser/webhook success flag.
  const payment=await api(`/me/customer-payments/${encodeURIComponent(reference)}`)
  let confirmed:any, notice:{doc:any;amount:number}|undefined, toCheck:any
  const state=await locked(req,id,async(doc,tx)=>{
    const attempts=structuredClone(doc.tumizi?.attempts || [])
    const attempt=attempts.find((a:any)=>a.reference===reference)
    if(!attempt || !paymentMatches(attempt,payment,String(process.env.TUMIZI_WALLET_ID)))throw new APIError('Payment does not match this booking.',409)
    const reviewedBefore=Boolean(attempt.review)
    attempt.payment=payment
    attempt.updatedAt=new Date().toISOString()
    const receipts=payment.receipts || []
    // Partial, overpaid, late, split and reversed receipts remain visible for staff review.
    if(payment.status==='succeeded') {
      const receipt=String(payment.mpesa_receipt_number || '')
      if(Number(payment.amount_received)!==attempt.amount || !receipt || !payment.transaction_id || receipts.length>1 || payment.review_reason) attempt.review='Payment needs staff reconciliation.'
      else if(doc.status!=='confirmed') confirmed={amount:attempt.amount,code:receipt.toUpperCase()}
    } else if(['review_required','reversed','refunded'].includes(payment.status)) attempt.review='Payment needs staff reconciliation.'
    // Staff hear about each payment once, however often its status is checked.
    if(confirmed || (attempt.review && !reviewedBefore)) notice={doc,amount:attempt.amount}
    // Money that arrived but does not add up waits in Payments for a person to check.
    if(attempt.review && !reviewedBefore && Number(payment.amount_received)>0 && doc.status!=='confirmed') {
      const code=payment.mpesa_receipt_number ? String(payment.mpesa_receipt_number).toUpperCase() : null
      if(!(await codeTaken(tx,code))) toCheck=await submitPayment(tx,{...doc,intake:idOf(doc.intake),student:idOf(doc.student)},{code,amount:Number(payment.amount_received),currency:'KES',notes:'Tumizi could not match this payment by itself. Check the amount and the receipts in Tumizi.'})
    }
    await (req.payload as any).update({collection:'applications',id,req:withContext(tx,{settling:true,history:false}),overrideAccess:true,data:{tumizi:{...doc.tumizi,attempts},...(Number(payment.amount_received)>0 && doc.status!=='confirmed' && !['cancelled','rejected'].includes(doc.status) ? {status:'payment-submitted',...(payment.mpesa_receipt_number ? {mpesaCode:payment.mpesa_receipt_number} : {})} : {})}})
    return {applicationStatus:doc.status,payment:publicAttempt(attempt)}
  })
  if(confirmed) {
    try {
      const result=await confirmOnline(req,id,confirmed)
      // Tumizi's notification and the customer's own status check can arrive together.
      if(result.repeat)notice=undefined
      if(!result.placed)throw new Error('The payment is recorded, and staff must give the place')
      state.applicationStatus='confirmed'
    }catch {
      confirmed=undefined
      await locked(req,id,async(doc,tx)=>{
        const attempts=structuredClone(doc.tumizi?.attempts||[])
        const a=attempts.find((a:any)=>a.reference===reference)
        if(a)a.review='Payment received. The training team must complete your booking.'
        await (req.payload as any).update({collection:'applications',id,req:tx,overrideAccess:true,data:{tumizi:{...doc.tumizi,attempts}}})
      })
      state.payment={...state.payment,status:'review_required',review:'Payment received. The training team must complete your booking.'}
    }
  }
  if(toCheck)await paymentNews(req,toCheck)
  if(notice) {
    const settings=await emailSettings(req)
    await sendSafe(req,staffEmails(settings),paymentNotice(notice.doc,Boolean(confirmed),notice.amount,settings),undefined,settings)
  }
  return state
}
const endpoint=(handler:(req:PayloadRequest,body:any)=>Promise<any>)=>async(req:PayloadRequest)=>{
  try{return Response.json(await handler(req,req.json ? await req.json() : {}))}
  catch(e:any){return Response.json({error:e instanceof APIError ? e.message : 'Unable to update your payment. Check its status before trying again.'},{status:e.status>=400 && e.status<500 || e.status===503 ? e.status : 502})}
}
export const tumiziEndpoints:Endpoint[]=[
  {path:'/tumizi/collect',method:'post',handler:endpoint(async(req,body)=>{
    const doc=await booking(req,body)
    if(!['stk','paybill'].includes(body.method))throw new APIError('Choose M-Pesa prompt or Paybill.',400)
    const phone=String(body.phone||doc.phone).replace(/[\s+()-]/g,'').replace(/^0/,'254')
    if(!/^254[17]\d{8}$/.test(phone))throw new APIError('Enter a valid Kenyan M-Pesa phone number.',400)
    const attempt=await locked(req,String(doc.id),async(current,tx)=>{
      if(!['new','reviewing','awaiting-payment','payment-submitted'].includes(current.status) || current.paymentStatus==='paid')throw new APIError('This booking cannot accept another payment.',409)
      const attempts=structuredClone(current.tumizi?.attempts||[])
      const last=attempts.at(-1)
      if(last && !terminal.has(last.payment?.status))return last
      if(current.status==='payment-submitted' && !last)throw new APIError('Your earlier payment is under review. Contact training before paying again.',409)
      if(!current.intake || !takesApplications(current.intake,await placesTaken(tx,current.intake.id),Number(current.traineeCount||1)))throw new APIError('Contact training before paying for this intake.',409)
      const amount=Number(current.intake?.fee)*Number(current.traineeCount||1)
      if(current.intake?.currency!=='KES' || !Number.isSafeInteger(amount)||amount<1||amount>250000)throw new APIError('Contact training to pay this booking. Online payments require a whole KES amount up to 250,000.',409)
      const next={reference:`kv-${current.id}-${randomUUID()}`,amount,method:body.method,phone,createdAt:new Date().toISOString()}
      attempts.push(next)
      await (req.payload as any).update({collection:'applications',id:doc.id,req:tx,overrideAccess:true,data:{tumizi:{attempts}}})
      return next
    })
    // The same external reference and idempotency key are reused after network ambiguity.
    if(!attempt.payment)await api('/me/customer-payments',{external_reference:attempt.reference,method:attempt.method,payer:{phone_number:attempt.phone,name:doc.applicantName,email:doc.email},amount:attempt.amount,currency:'KES',account_reference:`KV${doc.id}`.slice(0,12),description:`Kenvision ${doc.reference}`},attempt.reference)
    return reconcile(req,String(doc.id),attempt.reference)
  })},
  {path:'/tumizi/status',method:'post',handler:endpoint(async(req,body)=>{
    const doc=await booking(req,body)
    const last=doc.tumizi?.attempts?.at(-1)
    // Tumizi's notifications keep the booking current, so a waiting page only asks Tumizi itself every ten seconds.
    if(body.poll===true && last?.payment && Date.now()-Date.parse(last.updatedAt)<10000)return {applicationStatus:doc.status,payment:publicAttempt(last)}
    return last ? reconcile(req,String(doc.id),last.reference) : {applicationStatus:doc.status,payment:null}
  })},
  {path:'/tumizi/webhook',method:'post',handler:async(req)=>{
    const raw=req.text ? await req.text() : ''
    if(!verifyTumiziSignature(raw,req.headers.get('x-tumizi-timestamp')||'',req.headers.get('x-tumizi-signature')||'',process.env.TUMIZI_WEBHOOK_SECRET||''))return Response.json({error:'Invalid signature'},{status:401})
    try {
      const event=JSON.parse(raw)
      if(event.event!=='partner.customer_payment.updated')return Response.json({received:true})
      const reference=event.customer_payment?.external_reference
      const match=typeof reference==='string' && /^kv-(\d+)-[a-f0-9-]{36}$/.exec(reference)
      if(!match)return Response.json({error:'Unknown reference'},{status:409})
      await reconcile(req,match[1],reference)
      return Response.json({received:true})
    }catch{return Response.json({error:'Reconciliation pending; retry delivery.'},{status:503})}
  }}
]
