export default defineEventHandler(event=>{
 setHeader(event,'Content-Type','text/plain; charset=utf-8')
 if(useRuntimeConfig(event).public.staging)return 'User-agent: *\nDisallow: /\n'
 return `User-agent: *\nDisallow: /portal\nDisallow: /apply\nDisallow: /api\nDisallow: /admin\nDisallow: /login\nDisallow: /set-password\nSitemap: ${useRuntimeConfig(event).public.siteUrl}/sitemap.xml\n`
})
