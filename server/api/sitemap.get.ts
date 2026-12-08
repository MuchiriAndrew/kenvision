export default defineEventHandler(async(event):Promise<any>=>{
 const [pages,intakes]=await Promise.all([publicCms(event,'/api/content-pages?where[_status][equals]=published&limit=100&depth=0'),publicCms(event,'/api/intakes?where[published][equals]=true&limit=100&depth=0')])
 const staticPages=new Set(['home','about','contact','corporate','services','policies'])
 return [...pages.docs.filter((p:any)=>staticPages.has(p.slug)).map((p:any)=>({loc:p.slug==='home'?'/':`/${p.slug}`,lastmod:p.updatedAt})),{loc:'/schedule'},{loc:'/verify'},...intakes.docs.map((i:any)=>({loc:`/schedule/${i.slug||i.id}`,lastmod:i.updatedAt}))]
})
