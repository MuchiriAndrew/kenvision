import 'dotenv/config'
import {readFile,writeFile} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {getPayload} from 'payload'
import config from './payload.config'
const root=process.env.MAKE_ASSET_DIR||path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../seed/make-assets')
const base='https://www.figma.com/make/MjP5EKkNvtpRrMzjFl7jil'
const descriptions:Record<string,string>={
 'logo.png':'KenVision — Train. Equip. Perfect.', 'logo-white.png':'KenVision — Train. Equip. Perfect. (white logo)',
 'hero-poster.jpg':'CCTV training scene from the supplied Make prototype', 'hero-cctv.mp4':'CCTV training background video from the supplied Make prototype',
 'about-workshop.jpg':'Technical training workshop scene from the supplied Make prototype', 'disc-security.jpg':'CCTV and security system equipment from the supplied Make prototype',
 'hdr-intake-ecu.jpg':'Automotive ECU programming equipment from the supplied Make prototype', 'hdr-schedule.jpg':'Technical workshop equipment from the supplied Make prototype',
 'svc-control-room.jpg':'Security control room illustration from the supplied Make prototype', 'svc-electric-fence.jpg':'Electric perimeter fencing illustration from the supplied Make prototype',
 'svc-hero-cctv-exterior.jpg':'Exterior CCTV installation illustration from the supplied Make prototype', 'svc-intruder-alarm.jpg':'Intruder alarm system illustration from the supplied Make prototype'
}
const cms:any=await getPayload({config})
try{
 const pages=(await cms.find({collection:'content-pages',limit:100,depth:0,overrideAccess:true})).docs
 const courses=(await cms.find({collection:'courses',limit:100,depth:0,overrideAccess:true})).docs
 const settings=await cms.findGlobal({slug:'site-settings',depth:0,overrideAccess:true})
 if(process.env.MAKE_ASSET_SNAPSHOT)await writeFile(process.env.MAKE_ASSET_SNAPSHOT,JSON.stringify({pages,courses,settings},null,2),{mode:0o600})
 const assets:Record<string,any>={}
 for(const [filename,alt] of Object.entries(descriptions)){
  const sourceUrl=base+'#asset='+filename
  let doc=(await cms.find({collection:'media',where:{sourceUrl:{equals:sourceUrl}},limit:1,depth:0})).docs[0]
  if(!doc){const data=await readFile(path.join(root,filename));doc=await cms.create({collection:'media',data:{alt,sourceUrl,credit:'Supplied Kenvision Make export. Source README describes service photos as generated.',focalX:50,focalY:50},file:{name:'make-v4-'+filename,data,size:data.length,mimetype:filename.endsWith('.png')?'image/png':filename.endsWith('.mp4')?'video/mp4':'image/jpeg'}})}
  assets[filename]=doc.id
 }
 const courseImage=(title:string,category:string)=>/ecu|automotive|car |engine/i.test(title+' '+category)?assets['hdr-intake-ecu.jpg']:/cctv|control room/i.test(title)?assets['disc-security.jpg']:/intrud|burglar/i.test(title)?assets['svc-intruder-alarm.jpg']:/fenc/i.test(title)?assets['svc-electric-fence.jpg']:assets['hdr-schedule.jpg']
 for(const course of courses)await cms.update({collection:'courses',id:course.id,data:{image:courseImage(course.title,course.category)},context:{skipEmail:true}})
 const heroImages:Record<string,string>={home:'hero-poster.jpg',about:'about-workshop.jpg',corporate:'hdr-schedule.jpg',services:'svc-hero-cctv-exterior.jpg',contact:'about-workshop.jpg',policies:'hdr-schedule.jpg'}
 let updated=0
 for(const page of pages){if(!heroImages[page.slug])continue
  const sections=structuredClone(page.sections||[])
  for(const block of sections){
   if(block.blockType==='hero')block.image=assets[heroImages[page.slug]]
   if(['split','imageText'].includes(block.blockType))block.image=assets[page.slug==='home'?'svc-control-room.jpg':'about-workshop.jpg']
   if(block.blockType==='disciplines')for(const item of block.items||[])item.image=courseImage(item.title,item.title)
   if(block.blockType==='cardGrid')for(const item of block.cards||[]){
    if(page.slug==='services')item.image=/cctv|control room/i.test(item.title)?assets['svc-control-room.jpg']:/intrusion|perimeter/i.test(item.title)?assets['svc-intruder-alarm.jpg']:null
    else item.image=assets['about-workshop.jpg']
   }
   if(page.slug==='services'&&block.blockType==='cardGrid'){
    for(const [title,file] of [['Electric fencing','svc-electric-fence.jpg'],['Generators, synchronisation & UPS','']])if(!block.cards.some((x:any)=>x.title===title))block.cards.push({title,image:file?assets[file]:null,url:'#site-survey'})
   }
  }
  await cms.update({collection:'content-pages',id:page.id,draft:page._status==='draft',data:{sections,seo:{...page.seo,image:assets['hero-poster.jpg']},...(page.hero?.image?{hero:{...page.hero,image:assets[heroImages[page.slug]]}}:{})},context:{skipEmail:true}});updated++
 }
 await cms.updateGlobal({slug:'site-settings',data:{logo:assets['logo.png'],logoLight:assets['logo-white.png'],defaultSeo:{...settings.defaultSeo,shareImage:assets['hero-poster.jpg']}}})
 console.info(JSON.stringify({originalAssets:Object.keys(assets).length,pagesUpdated:updated,coursesUpdated:courses.length,accountsAndAdmissionsUntouched:true}))
}finally{await cms.destroy()}
process.exit(0)
