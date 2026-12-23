export default defineEventHandler(async(event):Promise<any>=>{
 if(useRuntimeConfig(event).public.staging)return []
 const [pages,intakes,first]=await Promise.all([publicCms(event,'/api/content-pages?where[_status][equals]=published&where[archivedAt][exists]=false&limit=100&depth=0'),publicCms(event,'/api/intakes?where[published][equals]=true&where[archivedAt][exists]=false&limit=100&depth=0'),publicCms(event,'/api/legacy-content?where[published][equals]=true&where[redirectTo][exists]=false&limit=1000&depth=0&select[path]=true&select[updatedAt]=true')])
 const imported=[...first.docs]
 for(let page=2;page<=first.totalPages;page++)imported.push(...(await publicCms(event,`/api/legacy-content?where[published][equals]=true&where[redirectTo][exists]=false&limit=1000&depth=0&select[path]=true&select[updatedAt]=true&page=${page}`)).docs)
 const staticPages=new Set(['home','about','contact','corporate','services','policies']),results=[...pages.docs.filter((p:any)=>staticPages.has(p.slug)).map((p:any)=>({loc:p.slug==='home'?'/':`/${p.slug}`,lastmod:p.updatedAt})),{loc:'/schedule'},{loc:'/verify'},{loc:'/library'},...intakes.docs.map((i:any)=>({loc:`/schedule/${i.slug||i.id}`,lastmod:i.updatedAt})),...imported.filter((p:any)=>!/^\/(?:login|portal|apply|payment|confirmation|contact|about|services|corporate|policies|schedule)(?:\/|$)/.test(p.path)).map((p:any)=>({loc:p.path,lastmod:p.updatedAt}))]
 return [...new Map(results.map(x=>[x.loc.replace(/\/$/,'')||'/',x])).values()]
})
