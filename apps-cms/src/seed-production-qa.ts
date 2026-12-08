/** Explicitly authorised production QA fixtures; never run as part of deployment. */
import {getPayload} from 'payload'
import config from './payload.config'
import {readFile,writeFile} from 'node:fs/promises'
if(process.env.ALLOW_PRODUCTION_QA!=='kenvision-client-acceptance')throw Error('Explicit production QA acknowledgement required')
const manifestPath=process.env.QA_MANIFEST_PATH
if(!manifestPath)throw Error('Private manifest path required')
const cms:any=await getPayload({config})
let manifest:any
try{manifest=JSON.parse(await readFile(manifestPath,'utf8'))}catch(e:any){if(e.code!=='ENOENT')throw e;manifest={batch:'KV-QA-20261207',createdAt:new Date().toISOString(),records:[],credentials:[],checks:[]}}
const save=()=>writeFile(manifestPath,JSON.stringify(manifest,null,2),{mode:0o600})
const day=(n:number)=>new Date(Date.now()+n*86400000).toISOString()
async function add(collection:string,key:string,value:any,data:any,file?:any){
 const old=(await cms.find({collection,where:{[key]:{equals:value}},depth:0,limit:1,overrideAccess:true})).docs[0]
 if(old){if(!manifest.records.some((r:any)=>r.collection===collection&&r.id===old.id))throw Error('Fixture collision: '+collection+' '+value);return old}
 const doc=await cms.create({collection,data:{...data,[key]:value},...(file?{file}:{}),overrideAccess:true,context:{skipEmail:true}})
 manifest.records.push({collection,id:doc.id,key,value,filename:doc.filename});await save();return doc
}
function pdf(lines:string[]){
 const esc=(s:string)=>s.replace(/[\\()]/g,'\\$&')
 const stream='BT /F1 20 Tf 60 740 Td '+lines.map((l,i)=>(i?'0 -42 Td ':'')+'('+esc(l)+') Tj').join('\n')+' ET'
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',`<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`]
 let out='%PDF-1.4\n',offsets=[0];for(const [i,o]of objects.entries()){offsets.push(Buffer.byteLength(out));out+=`${i+1} 0 obj\n${o}\nendobj\n`}const start=Buffer.byteLength(out);out+=`xref\n0 6\n0000000000 65535 f \n`+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`;return Buffer.from(out)
}
async function file(title:string,lines:string[]){const data=pdf(lines);return add('files','title',title,{},{name:title.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.pdf',mimetype:'application/pdf',size:data.length,data})}
async function account(label:string,role:string,student?:any){
 const email=`qa-${label}@kenvision.example.invalid`
 let credential=manifest.credentials.find((c:any)=>c.email===email)
 if(!credential){credential={label,role,email,password:crypto.randomUUID()+'aA9!'};manifest.credentials.push(credential);await save()}
 const user=await add('users','email',email,{fullName:'[QA TEST] '+label,role,password:credential.password,student:student?.id})
 credential.id=user.id;await save();return user
}
try{
 await save()
 const image=(await cms.find({collection:'media',where:{filename:{equals:'make-v4-disc-security.jpg'}},limit:1,depth:0})).docs[0]
 if(!image)throw Error('Original course image missing')
 const courseA=await add('courses','slug','qa-security-20261207',{title:'[QA TEST - NOT FOR SALE] CCTV lab',category:'Security Systems',summary:'Synthetic acceptance-test course. No real training or payment. Remove before launch.',image:image.id,fee:100,duration:'2 days',active:true,featuredOnHome:false})
 const courseB=await add('courses','slug','qa-automotive-20261207',{title:'[QA TEST - NOT FOR SALE] Automotive lab',category:'Automotive',summary:'Synthetic course for isolation and booking tests. Remove before launch.',image:image.id,fee:100,active:true,featuredOnHome:false})
 const intake=await add('intakes','slug','qa-open-20261207',{name:'[QA TEST - NOT FOR SALE] Open CCTV intake',code:'KV-QA-OPEN-20261207',courses:[courseA.id],category:'Security Systems',startsAt:day(30),endsAt:day(32),registrationDeadline:day(25),venue:'QA virtual venue - do not travel',hours:'09:00-16:00 EAT (test only)',fee:100,currency:'KES',seatLimit:20,status:'open',published:true,overview:'TEST DATA ONLY. Do not pay. Client acceptance testing.',dailyPlan:[{day:'Day 1',topic:'QA setup and resources'},{day:'Day 2',topic:'QA practical and completion'}]})
 const otherIntake=await add('intakes','slug','qa-other-20261207',{name:'[QA TEST - NOT FOR SALE] Automotive intake',code:'KV-QA-OTHER-20261207',courses:[courseB.id],category:'Automotive',startsAt:day(35),endsAt:day(37),registrationDeadline:day(28),venue:'QA virtual venue - do not travel',fee:100,currency:'KES',seatLimit:20,status:'open',published:true})
 const completedIntake=await add('intakes','slug','qa-completed-20261207',{name:'[QA TEST] Completed CCTV intake',code:'KV-QA-COMPLETE-20261207',courses:[courseA.id],category:'Security Systems',startsAt:day(-10),endsAt:day(-8),venue:'QA virtual venue - test only',fee:100,currency:'KES',seatLimit:20,status:'closed',published:false})
 const students:any={}
 for(const label of ['active-a','active-b','suspended','expired','no-entitlements']){
 const course=label==='active-b'?courseB:courseA
 const s=await add('students','email',`qa-${label}@kenvision.example.invalid`,{fullName:'[QA TEST] '+label,studentNumber:'KV-QA-'+label.toUpperCase(),phone:'+254000000000',country:'Kenya',notes:'Synthetic test identity. No real person. Batch KV-QA-20261207.',status:label==='suspended'?'suspended':'active',access:{portalAccess:label==='suspended'?'suspended':'active',...(label==='expired'?{accessExpiresAt:day(-1)}:{}),courses:label==='no-entitlements'?[]:[course.id],canBookClasses:true,canDownloadCertificates:true}})
 const u=await account(label,'student',s)
 if(!s.user)await cms.update({collection:'students',id:s.id,data:{user:u.id},context:{skipEmail:true}})
 students[label]=s
 }
 for(const role of ['super-admin','registrar','finance','editor'])await account(role,role)
 for(const label of ['active-a','active-b']){
 const s=students[label],i=label==='active-a'?intake:otherIntake
 await add('enrollments','joiningInstructions','[QA TEST] '+label,{student:s.id,intake:label==='active-a'?completedIntake.id:i.id,status:label==='active-a'?'completed':'confirmed',source:'staff',trainer:'QA Test Trainer',whatToBring:'No real attendance. Test only.',attendance:label==='active-a'?100:0})
 await add('payments','reference','KV-QA-PAY-'+label,{student:s.id,intake:i.id,amount:100,currency:'KES',method:'Cash',status:'confirmed',paidAt:day(-1),notes:'SYNTHETIC TEST ENTRY - no money received. Exclude from financial reporting.'})
 }
 for(const [label,course]of [['active-a',courseA],['active-b',courseB]] as any){const f=await file('[QA TEST] '+label+' resource',['QA TRAINING RESOURCE','TEST ONLY - NOT OFFICIAL MATERIAL',label,'Batch KV-QA-20261207']);await add('course-resources','title','[QA TEST] '+label+' resource',{course:course.id,file:f.id,published:true,resourceType:'document',description:'Synthetic private resource for entitlement testing.'})}
 for(const [code,label,status]of [['KV-QA-20261207-VALID','active-a','valid'],['KV-QA-20261207-REVOKED','active-a','revoked'],['KV-QA-20261207-OTHER','active-b','valid']]){
 const f=await file('[QA TEST] '+code,['SAMPLE CERTIFICATE - TEST ONLY','NOT A REAL QUALIFICATION','Student: '+label,'Course: QA laboratory','Code: '+code,'Status: '+status,'Verify: kenvision.mkbuilds.live/verify','Batch KV-QA-20261207'])
 await add('certificates','code',code,{student:students[label].id,course:label==='active-b'?courseB.id:courseA.id,status,certificateFile:f.id})
 }
 for(const label of ['pending','payment-review']){
 const app=await add('applications','email',`qa-${label}@kenvision.example.invalid`,{applicantName:'[QA TEST] '+label,phone:'+254000000000',intake:intake.id,agreedToPolicies:true,traineeCount:1})
 if(label==='payment-review'&&app.status==='awaiting-payment')await cms.update({collection:'applications',id:app.id,data:{status:'payment-submitted',mpesaCode:'QATEST1207X',notes:'SYNTHETIC TEST CODE. No M-Pesa transaction. Confirm only as a labelled test.'},context:{skipEmail:true}})
 }
 await add('announcements','title','[QA TEST] CCTV acceptance announcement',{audience:'course',course:courseA.id,message:'Synthetic notice visible to CCTV test students only. No actual class changes.',published:true,notifyByEmail:false})
 // Verify real public CMS authentication without bypassing the website's missing Turnstile.
 for(const cred of manifest.credentials){const r=await fetch(process.env.CMS_URL+'/api/users/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:cred.email,password:cred.password})});if(r.status!==200)throw Error('Login check failed: '+cred.label);const d:any=await r.json();const headers={authorization:'JWT '+d.token};const access:any=await(await fetch(process.env.CMS_URL+'/api/access',{headers})).json();if(Boolean(access.canAccessAdmin)!==(cred.role!=='student'))throw Error('Admin boundary failed: '+cred.label);manifest.checks.push({label:cred.label,login:200,canAccessAdmin:access.canAccessAdmin,at:new Date().toISOString()});await save()}
 console.info(JSON.stringify({batch:manifest.batch,records:manifest.records.length,accounts:manifest.credentials.length,loginChecks:'passed',manifestPath}))
}finally{await cms.destroy()}
process.exit(0)
