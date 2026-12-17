/** Run only against staging. Idempotent by original path/source key; existing editorial edits are preserved. */
import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import {getPayload} from 'payload'
import config from './payload.config'
const argv=process.argv.slice(2),manifestPath=argv[0],assetRoot=argv[1]
if(!manifestPath||!assetRoot)throw Error('Usage: tsx src/import-wordpress.ts manifest.json assets-directory [--apply]')
if(process.env.STAGING!=='true'||!new URL(process.env.DATABASE_URL||'').pathname.endsWith('/kenvision_staging'))throw Error('WordPress imports require isolated kenvision_staging database and STAGING=true')
const manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8')),assets=JSON.parse(fs.readFileSync(path.join(assetRoot,'assets.json'),'utf8'))
if(!argv.includes('--apply')){console.log(JSON.stringify({dryRun:true,records:manifest.records.length,availableAssets:assets.filter((x:any)=>x.local).length,missingAssets:assets.filter((x:any)=>!x.local).length}));process.exit(0)}
const payload=await getPayload({config}),stats={assetsCreated:0,assetsSkipped:0,recordsCreated:0,recordsPreserved:0,errors:[] as any[]}
const files=new Map<string,number>(),cache=new Map<string,number>()
for(const a of assets){
 if(!a.local)continue
 try{
  const found=await payload.find({collection:'legacy-assets',where:{path:{equals:a.path}},limit:1,depth:0,overrideAccess:true})
  if(found.docs[0]){files.set(a.path,Number(found.docs[0].file));stats.assetsSkipped++;continue}
  let id=cache.get(a.sha256)
  if(!id){
   const bytes=fs.readFileSync(path.join(assetRoot,a.local));if(crypto.createHash('sha256').update(bytes).digest('hex')!==a.sha256)throw Error('Asset checksum differs')
   // SVGs are rasterized to avoid importing executable XML into the new public origin.
   let data=bytes,name=path.basename(a.path),mimetype=a.mime||''
   if(name.toLowerCase().endsWith('.svg')){const {default:sharp}=await import('sharp');data=await sharp(bytes).png().toBuffer();name=name.replace(/\.svg$/i,'.png');mimetype='image/png'}
   if(!mimetype){const ext=path.extname(name).toLowerCase();mimetype=({'.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.gif':'image/gif','.webp':'image/webp','.pdf':'application/pdf','.mp4':'video/mp4','.mp3':'audio/mpeg'} as any)[ext]||'application/octet-stream'}
   // Hash prefix avoids collisions between years/folders containing the same filename.
   const media=await payload.create({collection:'media',data:{alt:a.alt||name.replace(/[-_]/g,' '),sourceUrl:a.url,credit:'Kenvision Techniks — original website'},file:{data,mimetype,name:a.sha256.slice(0,12)+'-'+name,size:data.length},overrideAccess:true,context:{skipRevalidation:true}})
   id=Number(media.id);cache.set(a.sha256,id)
  }
  await payload.create({collection:'legacy-assets',data:{path:a.path,file:id,sourceId:a.sourceId||undefined,sourceUrl:a.url,sourceHash:a.sha256},overrideAccess:true,context:{skipRevalidation:true}});files.set(a.path,id);stats.assetsCreated++
 }catch(e){stats.errors.push({path:a.path,error:String(e)})}
 if((stats.assetsCreated+stats.assetsSkipped)%100===0)console.log(JSON.stringify({assetsProcessed:stats.assetsCreated+stats.assetsSkipped}))
}
for(const record of manifest.records){
 try{
  const existing=await payload.find({collection:'legacy-content',where:{or:[{sourceKey:{equals:record.sourceKey}},{path:{equals:record.path}}]},limit:1,depth:0,overrideAccess:true})
  if(existing.docs.length){stats.recordsPreserved++;continue}
  const {featuredPath,downloads,publishedAt,sourceModifiedAt,...rest}=record
  const validDate=(v:string)=>v&&!v.startsWith('0000')&&!isNaN(Date.parse(v))?new Date(v+'Z').toISOString():undefined
  const mapped=(downloads||[]).filter((x:any)=>files.has(x.path)).map((x:any)=>({label:x.label,file:files.get(x.path)}))
  const missing=(downloads||[]).filter((x:any)=>!files.has(x.path))
  await payload.create({collection:'legacy-content',data:{...rest,contentMode:'html',publishedAt:validDate(publishedAt),sourceModifiedAt:validDate(sourceModifiedAt),featuredImage:files.get(featuredPath),downloads:mapped,reviewNotes:[rest.reviewNotes,missing.length?'Missing source downloads: '+missing.map((x:any)=>x.path).join(', '):''].filter(Boolean).join('\n')},overrideAccess:true,context:{skipRevalidation:true}})
  stats.recordsCreated++
 }catch(e){stats.errors.push({path:record.path,error:String(e)})}
 if((stats.recordsCreated+stats.recordsPreserved)%250===0)console.log(JSON.stringify({recordsProcessed:stats.recordsCreated+stats.recordsPreserved}))
}
fs.writeFileSync(path.join(assetRoot,'import-report.json'),JSON.stringify(stats,null,2),{mode:0o600});console.log(JSON.stringify(stats));await payload.destroy();process.exit(stats.errors.length?1:0)
