const publicCollections=new Set(['content-pages','courses','intakes','clients','testimonials','team-members'])
export default defineEventHandler(async(event):Promise<any>=>{
 const collection=getRouterParam(event,'collection')||''
 if(!publicCollections.has(collection))throw createError({statusCode:404,statusMessage:'Collection not found'})
 const query=getQuery(event),config=useRuntimeConfig(event),params=new URLSearchParams({depth:'2',limit:String(Math.min(Math.max(Number(query.limit)||100,1),100))})
 for(const key of ['slug','id','category','status'])if(typeof query[key]==='string'&&query[key])params.set(`where[${key}][equals]`,String(query[key]))
 if(collection==='courses')params.set('where[active][equals]','true')
 // Archived records keep their data but are off the website.
 if(['courses','intakes','content-pages'].includes(collection))params.set('where[archivedAt][exists]','false')
 if(['intakes','clients','testimonials','team-members'].includes(collection))params.set('where[published][equals]','true')
 if(collection==='intakes'){
  params.set('sort','startsAt')
  // Filter before pagination; share a time boundary with the five-minute CMS cache.
  if(String(query.upcoming)==='true')params.set('where[startsAt][greater_than]',new Date(Math.floor(Date.now()/300000)*300000).toISOString())
 }
 const preview=collection==='content-pages'&&Boolean(config.payloadPreviewSecret)&&query.preview===config.payloadPreviewSecret
 if(preview){params.set('draft','true');setHeader(event,'Cache-Control','private, no-store')}else if(collection==='content-pages')params.set('where[_status][equals]','published')
 try{return await publicCms(event,`/api/${collection}?${params}`,preview)}catch{throw createError({statusCode:502,statusMessage:'Content service is unavailable'})}
})
