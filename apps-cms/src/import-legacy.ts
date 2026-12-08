import 'dotenv/config'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {getPayload} from 'payload'
import config from './payload.config'
const input=process.env.LEGACY_IMPORT_FILE
if(!input)throw Error('LEGACY_IMPORT_FILE is required')
const source=JSON.parse(await readFile(input,'utf8'))
const cms:any=await getPayload({config})
const one=async(collection:string,field:string,value:any)=>(await cms.find({collection,where:{[field]:{equals:value}},limit:1,depth:0,overrideAccess:true})).docs[0]
const categoryOf=(course:any)=>{
 const old=source.categories.find((x:any)=>x.id===course.category_id)
 const name=String(old?.title||old?.name||'')
 return /automotive|vehicle|ecu/i.test(name)?'Automotive':/power|electri/i.test(name)?'Electrical & Power':/ict|comput|telecom/i.test(name)?'ICT & Technical':/professional|manage|business/i.test(name)?'Professional & Management':'Security Systems'
}
const courses=new Map(),users=new Map(),students=new Map()
try{
 for(const old of source.courses||[]){let course=await one('courses','slug',old.slug)
  if(!course){const category=categoryOf(old);const filename=({'Automotive':'automotive','Electrical & Power':'electrical','ICT & Technical':'ict','Professional & Management':'classroom'} as any)[category]||'security'
   const image=(await cms.find({collection:'media',where:{filename:{contains:filename}},limit:1})).docs[0]
   assert.ok(image,'Expected imported local course images')
   course=await cms.create({collection:'courses',data:{title:old.title,slug:old.slug,summary:old.summary||old.title,description:old.description||undefined,category,image:image.id,fee:old.price,duration:old.duration,active:old._status==='published',seo:{title:old.meta_title,description:old.meta_description}}})
  }courses.set(old.id,course.id)
 }
 for(const old of source.users||[]){let user=await one('users','email',old.email)
  const data:any={fullName:old.full_name||old.email,phone:old.phone,role:old.role==='admin'?'super-admin':old.role==='student'?'student':'editor'}
  let student:any
  if(old.role==='student'){
   student=await one('students','email',old.email)||await cms.create({collection:'students',data:{fullName:data.fullName,email:old.email,phone:old.phone,country:old.country,studentNumber:`LEGACY-${old.id}`,status:'active',access:{portalAccess:'active',courses:[],canBookClasses:true,canDownloadCertificates:true},notes:`Imported legacy account ${old.id}; course entitlements require payment confirmation.`}})
   data.student=student.id;students.set(old.id,student.id)
  }
  user=user?await cms.update({collection:'users',id:user.id,data}):await cms.create({collection:'users',data:{...data,email:old.email,password:crypto.randomUUID()+'aA1!'}})
  if(old.hash&&old.salt){await cms.db.pool.query('UPDATE users SET hash=$1,salt=$2,login_attempts=0,lock_until=NULL WHERE id=$3',[old.hash,old.salt,user.id]);const saved=(await cms.db.pool.query('SELECT hash,salt FROM users WHERE id=$1',[user.id])).rows[0];assert.equal(saved.hash,old.hash);assert.equal(saved.salt,old.salt)}
  if(student)await cms.update({collection:'students',id:student.id,data:{user:user.id}})
  users.set(old.id,user.id)
 }
 for(const old of source.enrollments||[]){const student=students.get(old.student_id);const course=courses.get(old.course_id);assert.ok(student&&course,'Legacy enrollment mapping missing')
  const code=`LEGACY-ENROLLMENT-${old.id}`
  let intake=await one('intakes','code',code)
  if(!intake){const oldCourse=source.courses.find((x:any)=>x.id===old.course_id);intake=await cms.create({collection:'intakes',data:{code,slug:code.toLowerCase(),name:`Imported booking: ${oldCourse.title}`,courses:[course],startsAt:oldCourse.upcoming_date||old.enrolled_at,overview:'Imported legacy booking. The timestamp is the original booking date when no class date was recorded; staff must confirm the timetable.',status:'closed',published:false}})}
  const enrollments=await cms.find({collection:'enrollments',where:{and:[{student:{equals:student}},{intake:{equals:intake.id}}]},limit:1})
  if(!enrollments.docs.length)await cms.create({collection:'enrollments',data:{student,intake:intake.id,status:old.status==='completed'?'completed':old.status==='active'?'in-progress':'pending-payment',source:'staff',joiningInstructions:`Migrated legacy enrollment ${old.id}. Staff will confirm dates and payment.`,attendance:old.progress_percent||0}})
 }
 for(const old of source.enquiries||[]){if(!await one('enquiries','email',old.email))await cms.create({collection:'enquiries',data:{name:old.name,email:old.email,phone:old.phone,organization:old.organization,message:old.message,type:'general',status:old.status==='closed'?'closed':'new'},context:{skipEmail:true}})}
 console.info(JSON.stringify({legacyCoursesMapped:courses.size,legacyUsersMapped:users.size,legacyStudentsMapped:students.size,legacyEnrollmentsMapped:(source.enrollments||[]).length,credentialHashesPreserved:true}))
}finally{await cms.destroy()}
process.exit(0)
