export default defineEventHandler(async(event)=>{
 const query=getQuery(event),config=useRuntimeConfig(event)
 const preview=Boolean(config.payloadPreviewSecret)&&query.preview===config.payloadPreviewSecret
 if(preview)setHeader(event,'Cache-Control','private, no-store')
 try{
  const id=typeof query.sourceId==='string'&&/^\d{1,10}$/.test(query.sourceId)?query.sourceId:null
  const doc=await findLegacy(event,id?'sourceId':'path',id||legacyPath(String(query.path||'/')),preview)
  if(!doc)return null
  // Only published editorial fields are sent to the frontend. Import review notes remain in the CMS.
  return {id:doc.id,title:doc.title,path:doc.path,published:doc.published,sourceType:doc.sourceType,excerpt:doc.excerpt,bodyHtml:doc.bodyHtml,featuredImage:doc.featuredImage,downloads:doc.downloads,redirectTo:doc.redirectTo,publishedAt:doc.publishedAt,updatedAt:doc.updatedAt,seo:doc.seo}
 }catch(e:any){if(e.statusCode===400)throw e;throw createError({statusCode:503,statusMessage:'Imported content is temporarily unavailable'})}
})
