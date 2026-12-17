import {getPayload} from 'payload'
import config from './payload.config'
import {readFile,writeFile} from 'node:fs/promises'
if(process.env.CMS_URL!=='https://cms.kenvisiontechniks.com')throw Error('Cleanup is restricted to the client deployment')
const m=JSON.parse(await readFile('/migration/qa-manifest.json','utf8'))
if(m.batch!=='KV-QA-20261207')throw Error('Unexpected fixture manifest')
const cms:any=await getPayload({config})
const collections=['announcements','applications','payments','enrollments','certificates','course-resources','files','users','students','intakes','courses']
const result:any={batch:m.batch,deleted:[],counts:{}}
try{
 for(const collection of collections){for(const r of m.records.filter((r:any)=>r.collection===collection)){
  const doc=await cms.findByID({collection,id:r.id,depth:0,disableErrors:true,overrideAccess:true})
  if(!doc)continue
  if(doc[r.key]!==r.value)throw Error('ID ownership mismatch '+collection+' '+r.id)
  await cms.delete({collection,id:r.id,overrideAccess:true,context:{skipEmail:true}})
  result.deleted.push({collection,id:r.id})
 }}
 for(const collection of ['users','students','enrollments','courses','intakes','certificates','media'])result.counts[collection]=(await cms.count({collection,overrideAccess:true})).totalDocs
 await writeFile('/migration/client-cleanup-result.json',JSON.stringify(result,null,2),{mode:0o600});console.log(JSON.stringify({deleted:result.deleted.length,counts:result.counts}))
}finally{await cms.destroy()}
process.exit(0)
