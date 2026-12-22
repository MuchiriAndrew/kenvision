import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import {getPayload} from 'payload'
import config from './payload.config'
const root=process.argv[2]
if(process.env.STAGING!=='true'||!new URL(process.env.DATABASE_URL||'').pathname.endsWith('/kenvision_staging')||!root)throw Error('This attachment recovery is restricted to the isolated staging database.')
const records=JSON.parse(fs.readFileSync(path.join(root,'missing-attachments.json'),'utf8')),payload=await getPayload({config});let created=0,skipped=0,failed=[] as any[]
for(const item of records){try{
 const existing=await payload.find({collection:'legacy-assets',where:{path:{equals:item.path}},limit:1,depth:0,overrideAccess:true})
 if(existing.docs.length){skipped++;continue}
 if(!item.local)throw Error(item.error||'No downloaded public source asset')
 const bytes=fs.readFileSync(path.join(root,item.local));if(bytes.length!==item.bytes||crypto.createHash('sha256').update(bytes).digest('hex')!==item.sha256)throw Error('Downloaded file integrity check failed')
 let data=bytes,name=path.basename(item.path),mime=item.mime
 if(name.toLowerCase().endsWith('.svg')){const {default:sharp}=await import('sharp');data=await sharp(bytes).png().toBuffer();name=name.replace(/\.svg$/i,'.png');mime='image/png'}
 const media=await payload.create({collection:'media',data:{alt:item.alt||name,sourceUrl:item.url,credit:'Kenvision Techniks — original website'},file:{data,mimetype:mime,name:item.sha256.slice(0,12)+'-'+name,size:data.length},overrideAccess:true,context:{skipRevalidation:true}})
 await payload.create({collection:'legacy-assets',data:{path:item.path,file:media.id,sourceId:item.sourceId,sourceUrl:item.url,sourceHash:item.sha256},overrideAccess:true,context:{skipRevalidation:true}});created++
 }catch(e){failed.push({sourceId:item.sourceId,path:item.path,error:String(e)})}}
console.log(JSON.stringify({created,skipped,failed}));await payload.destroy();if(failed.length)process.exit(1)
