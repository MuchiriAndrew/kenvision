import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import {getPayload} from 'payload'
import config from './payload.config'
import {cleanLegacyHtml} from './lib/wordpress/html'
const file=process.argv[2]
if(process.env.STAGING!=='true'||new URL(process.env.DATABASE_URL||'').pathname!=='/kenvision_staging'||!file)throw Error('This incremental import is restricted to staging.')
const x=JSON.parse(fs.readFileSync(file,'utf8')),parts=new URL(x.link).pathname.split('/').filter(Boolean),slug=decodeURIComponent(parts.at(-1)||''),route='/'+parts.slice(0,-1).join('/')+'/'+slug+'/',payload=await getPayload({config}),sourceKey=`wp:post:${x.id}`
const current=await payload.find({collection:'legacy-content',where:{or:[{sourceKey:{equals:sourceKey}},{path:{equals:route}}]},limit:1,depth:0,overrideAccess:true})
if(current.docs.length){console.log(JSON.stringify({skipped:true,path:route,reason:'A CMS record already owns the source key or route.'}));await payload.destroy();process.exit(0)}
const title=(x.title?.rendered||'').replace(/<[^>]*>/g,'').trim();if(!title)throw Error('The live source post has no title')
const body=cleanLegacyHtml(x.content?.rendered||'');const record={title,path:route,published:true,template:'article',contentMode:'html',bodyHtml:body,excerpt:cleanLegacyHtml(x.excerpt?.rendered||''),publishedAt:new Date(x.date_gmt+'Z').toISOString(),sourceId:x.id,sourceKey,sourceUrl:x.link,sourceModifiedAt:new Date(x.modified_gmt+'Z').toISOString(),importHash:crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex'),seo:{title,description:''}}
const created=await payload.create({collection:'legacy-content',data:record as any,overrideAccess:true,context:{skipRevalidation:true}});console.log(JSON.stringify({created:true,id:created.id,path:route}));await payload.destroy()
