import assert from 'node:assert/strict'
import {getPayload} from 'payload'
import config from './payload.config'
const cms:any=await getPayload({config})
const base=process.env.CMS_URL!,site=process.env.SITE_URL!
const createdUsers:any[]=[],createdStudents:any[]=[]
const suffix=crypto.randomUUID(),password=crypto.randomUUID()+'aA1!'
async function account(role:string){
 let student:any
 if(role==='student'){student=await cms.create({collection:'students',data:{fullName:'Deployment QA',email:`qa-${suffix}-${createdStudents.length}@example.invalid`,access:{portalAccess:'active',courses:[]}}});createdStudents.push(student)}
 const user=await cms.create({collection:'users',data:{fullName:'Deployment QA',email:student?.email||`qa-${suffix}@example.invalid`,password,role,student:student?.id}});createdUsers.push(user)
 if(student)await cms.update({collection:'students',id:student.id,data:{user:user.id}})
 const response=await fetch(base+'/api/users/login',{method:'POST',headers:{'content-type':'application/json',origin:base},body:JSON.stringify({email:user.email,password})})
 assert.equal(response.status,200);assert.match(response.headers.get('set-cookie')||'',/Secure/i)
 const body:any=await response.json();assert.ok(body.token)
 const headers={authorization:`JWT ${body.token}`}
 const access=await fetch(base+'/api/access',{headers});assert.equal(access.status,200);const permissions:any=await access.json();assert.equal(permissions.canAccessAdmin===true,role!=='student')

 return {user,student,headers}
}
try{
 await account('super-admin')
 const a=await account('student'),b=await account('student')
 const own=await fetch(base+'/api/students?depth=0',{headers:a.headers});assert.equal(own.status,200);const data:any=await own.json();assert.equal(data.docs.length,1);assert.equal(data.docs[0].id,a.student.id)
 const other=await fetch(base+`/api/students/${b.student.id}?depth=0`,{headers:a.headers});assert.ok([403,404].includes(other.status))
 const anonymous=await fetch(site+'/api/portal/files/1');assert.equal(anonymous.status,401)
 const origin=await fetch(site+'/api/enquiries',{method:'POST',headers:{origin:'https://invalid.example','content-type':'application/json'},body:'{}'});assert.equal(origin.status,403)
 const unavailable=await fetch(site+'/api/auth/login',{method:'POST',headers:{origin:site,'content-type':'application/json'},body:JSON.stringify({email:a.user.email,password})});assert.equal(unavailable.status,503)
 console.info('PASS deployed staff sign-in, Secure cookie, student ownership/admin exclusion, anonymous private-file denial, CSRF rejection and missing-Turnstile fail-closed behavior. Temporary records removed in cleanup.')
}finally{
 for(const user of createdUsers.reverse())await cms.delete({collection:'users',id:user.id})
 for(const student of createdStudents.reverse())await cms.delete({collection:'students',id:student.id})
 await cms.destroy()
}
process.exit(0)
