import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
let studentActive=true, resetUsed=false, logoutCalls=0, loginCalls=0
let child, mock, origin, mockOrigin
const requests=[]
const user={id:1,email:'student@example.invalid',role:'student',student:1}
const student=()=>({id:1,fullName:'Test Student',email:user.email,phone:'+254700000000',status:'active',access:{portalAccess:studentActive?'active':'suspended',canBookClasses:true,canDownloadCertificates:true}})
before(async()=>{
 mock=createServer(async(req,res)=>{
  let raw='';for await(const chunk of req)raw+=chunk
  const body=raw?JSON.parse(raw):{}
  requests.push({url:req.url,body,headers:req.headers})
  let result={docs:[]},status=200
  if(req.url==='/api/users/login') {loginCalls++; result=body.email==='staff@example.invalid'?{token:'staff-test-token',user:{id:2,email:body.email,role:'super-admin'}}:{token:'student-test-token',user}}
  else if(req.url.startsWith('/api/users/me'))result={user,exp:Math.floor(Date.now()/1000)+600}
  else if(req.url==='/api/users/refresh-token')result={refreshedToken:'renewed-student-test-token',user}
  else if(req.url.startsWith('/api/students/1'))result=student()
  else if(req.url==='/api/users/logout'){logoutCalls++;result={success:true}}
  else if(req.url==='/api/users/request-reset')result={message:'If exists'}
  else if(req.url==='/api/users/reset-password'){if(resetUsed){status=400;result={message:'expired'}}else{resetUsed=true;result={token:'reset-session-token',user}}}
  else if(req.url.startsWith('/api/students?'))result={docs:[student()]}
  else if(req.url.startsWith('/api/globals/site-settings'))result={brandName:'Kenvision',navigation:[],paymentInstructions:{mpesaNumber:'TO CONFIRM'}}
  else if(req.url==='/api/enquiries'){result={doc:{id:5}}}
  else if(req.url==='/api/applications/lookup')result={reference:'KV-TEST',status:'awaiting-payment',intake:{id:7}}
  else if(req.url==='/api/tumizi/status')result={applicationStatus:'awaiting-payment',payment:{status:'pending',method:'stk',amount:1000}}
  res.writeHead(status,{'content-type':'application/json'});res.end(JSON.stringify(result))
 });mock.listen(0,'127.0.0.1');await once(mock,'listening');mockOrigin=`http://127.0.0.1:${mock.address().port}`
 // Select an unused local port without touching the user's running dev servers.
 const probe=createServer();probe.listen(0,'127.0.0.1');await once(probe,'listening');const port=probe.address().port;await new Promise(r=>probe.close(r));origin=`http://127.0.0.1:${port}`
 child=spawn(process.execPath,['--import','./tests/server/mock-turnstile.mjs','.output/server/index.mjs'],{env:{...process.env,NODE_ENV:'production',HOST:'127.0.0.1',PORT:String(port),NUXT_PUBLIC_SITE_URL:origin,NUXT_PUBLIC_PAYLOAD_URL:mockOrigin,NUXT_PAYLOAD_INTERNAL_URL:mockOrigin,NUXT_CMS_FORM_SECRET:'integration-test-secret',NUXT_TURNSTILE_SECRET:'integration-secret'},stdio:'ignore'})
 for(let n=0;n<100;n++){try{await fetch(origin+'/api/cms/site-settings');return}catch{await new Promise(r=>setTimeout(r,50))}}
 throw new Error('Test server did not start; run pnpm build first.')
})
after(async()=>{child?.kill();await new Promise(r=>mock?.close(r))})
const post=(path,body,cookie)=>fetch(origin+path,{method:'POST',headers:{origin,'content-type':'application/json',...(cookie?{cookie}:{})},body:JSON.stringify({turnstileToken:'integration-valid-token',...body})})
let cookie=''
test('rejects foreign and absent origins before contacting Payload',async()=>{
 const before=loginCalls
 for(const headers of [{'content-type':'application/json'},{origin:'https://evil.invalid','content-type':'application/json'}]){
  const r=await fetch(origin+'/api/auth/login',{method:'POST',headers,body:JSON.stringify({email:user.email,password:'secret'})});assert.equal(r.status,403)
 }
 assert.equal(loginCalls,before)
})
test('honeypot drops a submission without storing or emailing',async()=>{
 const count=requests.filter(r=>r.url==='/api/enquiries').length
 const r=await post('/api/enquiries',{website:'bot',name:'Bot'});assert.equal(r.status,200)
 assert.equal(requests.filter(r=>r.url==='/api/enquiries').length,count)
})
test('rejects staff from site login',async()=>{
 const r=await post('/api/auth/login',{email:'staff@example.invalid',password:'Test-password-123'});assert.equal(r.status,403)
 assert.ok(!(r.headers.get('set-cookie')||'').includes('kv_session=staff'))
})
test('student login stores an HttpOnly host cookie and never returns JWT',async()=>{
 const r=await post('/api/auth/login',{email:user.email,password:'Test-password-123'});assert.equal(r.status,200)
 const body=await r.json();assert.equal(body.user.role,'student');assert.equal(body.token,undefined);assert.equal(body.user.token,undefined)
 const cookies=r.headers.getSetCookie();const session=cookies.find(c=>c.startsWith('kv_session='));assert.match(session,/Secure/i);assert.match(session,/HttpOnly/i);assert.match(session,/SameSite=Lax/i);assert.doesNotMatch(session,/Domain=/i);cookie=session.split(';')[0]
})
test('session refresh and portal IDs derive from server-side identity',async()=>{
 const r=await fetch(origin+'/api/portal/data?studentId=999',{headers:{cookie}});assert.equal(r.status,200)
 const result=await r.json();assert.equal(result.student.id,1)
 assert.ok(requests.some(r=>r.url==='/api/users/refresh-token'))
 assert.ok(requests.filter(r=>r.url.includes('/api/students?')).every(r=>!r.url.includes('999')))
})
test('anonymous private files are denied, and suspension clears next session',async()=>{
 assert.equal((await fetch(origin+'/api/portal/files/1')).status,401)
 studentActive=false
 const r=await fetch(origin+'/api/auth/me',{headers:{cookie}});assert.equal(r.status,401);assert.match(r.headers.get('set-cookie')||'',/kv_session=;/)
 studentActive=true
})
test('forgot response does not reveal whether an email exists',async()=>{
 const real=await post('/api/auth/forgot',{email:user.email});const unknown=await post('/api/auth/forgot',{email:'unknown@example.invalid'})
 assert.equal(real.status,200);assert.deepEqual(await real.json(),await unknown.json())
})
test('reset link succeeds once and rejects replay',async()=>{
 let r=await post('/api/auth/reset',{token:'test-once',password:'New-test-password-123'});assert.equal(r.status,200);assert.equal((await r.json()).token,undefined)
 r=await post('/api/auth/reset',{token:'test-once',password:'New-test-password-123'});assert.equal(r.status,400)
})
test('logout clears the cookie and invalidates Payload session',async()=>{
 const r=await post('/api/auth/logout',{},cookie);assert.equal(r.status,200);assert.match(r.headers.get('set-cookie')||'',/kv_session=;/);assert.equal(logoutCalls,1)
})
test('email and form proxy sends only trusted server header',async()=>{
 const r=await post('/api/enquiries',{name:'A Person',email:user.email,message:'A valid enquiry',type:'general'});assert.equal(r.status,200)
 const stored=requests.filter(r=>r.url==='/api/enquiries').at(-1);assert.equal(stored.headers['x-kenvision-form-secret'],'integration-test-secret')
 assert.equal(stored.body.website,undefined);assert.equal(stored.body.turnstileToken,undefined)
})
test('certificate verification rate limit is enforced',async()=>{
 for(let i=0;i<30;i++)assert.equal((await fetch(origin+'/api/certificates/verify?code=TEST')).status,200)
 const r=await fetch(origin+'/api/certificates/verify?code=TEST');assert.equal(r.status,429);assert.ok(r.headers.get('retry-after'))
})
test('invalid Turnstile token is rejected before persistence',async()=>{
 const count=requests.filter(r=>r.url==='/api/enquiries').length
 const r=await post('/api/enquiries',{turnstileToken:'invalid',name:'A Person',email:user.email,message:'No valid challenge'})
 assert.equal(r.status,400);assert.equal(requests.filter(r=>r.url==='/api/enquiries').length,count)
})
test('rate limits count each visitor separately',async()=>{
 const verify=(ip)=>fetch(origin+'/api/certificates/verify?code=TEST',{headers:{'x-real-ip':ip}})
 for(let i=0;i<30;i++)assert.equal((await verify('203.0.113.1')).status,200)
 assert.equal((await verify('203.0.113.1')).status,429)
 assert.equal((await verify('203.0.113.2')).status,200)
})
test('payment polling needs a ticket issued for that booking',async()=>{
 const poll=(body)=>post('/api/collections/poll',{turnstileToken:undefined,...body}), booking={reference:'KV-TEST',email:user.email}
 assert.equal((await poll(booking)).status,403)
 const {paymentTicket:ticket}=await(await post('/api/applications/lookup',booking)).json()
 const good=await poll({...booking,ticket});assert.equal(good.status,200);assert.equal((await good.json()).payment.status,'pending')
 assert.equal((await poll({...booking,reference:'KV-OTHER',ticket})).status,403)
 assert.equal((await poll({...booking,email:'other@example.invalid',ticket})).status,403)
 assert.equal((await poll({...booking,ticket:`${Date.now()+9e6}.${ticket.split('.')[1]}`})).status,403)
})
test('login IP rate limit blocks repeated attempts',async()=>{
 let limited=false
 for(let i=0;i<21;i++){const r=await post('/api/auth/login',{email:`rate${i}@example.invalid`,password:'Test-password-123'});if(r.status===429){limited=true;break}}
 assert.equal(limited,true)
})
test('sensitive APIs send private cache and security headers',async()=>{
 const r=await fetch(origin+'/api/auth/me')
 assert.match(r.headers.get('cache-control')||'',/no-store/)
 assert.equal(r.headers.get('x-frame-options'),'DENY')
 assert.equal(r.headers.get('x-content-type-options'),'nosniff')
 assert.match(r.headers.get('content-security-policy')||'',/frame-ancestors 'none'/)
})
