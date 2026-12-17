export default defineEventHandler(async(event)=>{
 const q=getQuery(event),params=new URLSearchParams({limit:'24',depth:'1',page:String(Math.min(1000,Math.max(1,Number(q.page)||1))),sort:'-publishedAt','where[published][equals]':'true','where[redirectTo][exists]':'false'})
 if(typeof q.search==='string'&&q.search.trim())params.set('where[title][like]',q.search.trim().slice(0,150))
 params.set('where[sourceType][in]',q.type==='post'?'post':q.type==='course'?'al_product,product,lp_course':q.type==='event'?'tribe_events,event,mep_events':q.type==='download'?'wpdmpro':'post,page,al_product,product,lp_course,tribe_events,event,mep_events,wpdmpro')
 try{const result=await publicCms(event,`/api/legacy-content?${params}`);return {...result,docs:result.docs.map((x:any)=>({title:x.title,path:x.path,excerpt:x.excerpt,featuredImage:x.featuredImage,sourceType:x.sourceType,publishedAt:x.publishedAt}))}}catch{throw createError({statusCode:503,statusMessage:'Content library is temporarily unavailable'})}
})
