export default defineEventHandler(event=>{
 const path=getRequestURL(event).pathname
 if(path==='/admin'||path.startsWith('/admin/'))return sendRedirect(event,`${useRuntimeConfig(event).public.payloadUrl}${path}`,301)
})
