import 'dotenv/config'
import assert from 'node:assert/strict'
import {getPayload} from 'payload'
import config from '../../src/payload.config'
process.env.NUXT_REVALIDATE_URL='http://localhost:3000/api/revalidate'
process.env.NUXT_REVALIDATE_SECRET='local-qa-refresh'
const cms:any=await getPayload({config})
const origin='http://localhost:3000',slug='qa-content-'+Date.now()
let doc:any
try{
 doc=await cms.create({collection:'content-pages',draft:true,data:{slug,title:'QA draft',renderMode:'native',_status:'draft',sections:[{blockType:'hero',title:'QA unpublished heading',variant:'light'}]}})
 let response=await fetch(`${origin}/${slug}`);assert.equal(response.status,404)
 if(process.env.PAYLOAD_PREVIEW_SECRET){response=await fetch(`${origin}/${slug}?preview=${encodeURIComponent(process.env.PAYLOAD_PREVIEW_SECRET)}`);assert.equal(response.status,200);assert.match(await response.text(),/QA unpublished heading/);assert.match(response.headers.get('cache-control')||'',/no-store/)}
 await cms.update({collection:'content-pages',id:doc.id,draft:false,data:{_status:'published'}})
 response=await fetch(`${origin}/${slug}`);assert.equal(response.status,200);assert.match(await response.text(),/QA unpublished heading/)
 await cms.update({collection:'content-pages',id:doc.id,draft:false,data:{sections:[{blockType:'hero',title:'QA published update',variant:'light'}]}})
 response=await fetch(`${origin}/${slug}`);assert.match(await response.text(),/QA published update/)
 await cms.update({collection:'content-pages',id:doc.id,draft:false,data:{_status:'draft'}})
 assert.equal((await fetch(`${origin}/${slug}`)).status,404)
 assert.equal((await fetch(origin+'/api/revalidate',{method:'POST',headers:{origin}})).status,403)
 console.info('PASS draft isolation, configured preview, publish/update/unpublish hook invalidation, unauthorised cache purge rejection')
}finally{if(doc)await cms.delete({collection:'content-pages',id:doc.id});await cms.destroy()}

process.exit(0)
