export default defineEventHandler((event)=>{
 const secret=String(useRuntimeConfig(event).revalidateSecret||'')
 if(!secret||getHeader(event,'authorization')!==`Bearer ${secret}`)throw createError({statusCode:403})
 clearPublicCms()
 return {revalidated:true}
})
