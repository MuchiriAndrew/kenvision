export default defineEventHandler((event)=>{
 const url=getRequestURL(event)
 const page=url.pathname.replace('/kenvision-make/','')
 if(!url.pathname.startsWith('/kenvision-make/'))return
 const map:Record<string,string>={'index.html':'/','Schedule.html':'/schedule','About.html':'/about','Services.html':'/services','Corporate.html':'/corporate','Contact.html':'/contact','Policies.html':'/policies','Intake.html':'/schedule','Login.html':'/login','Portal-Dashboard.html':'/portal','Portal-Classes.html':'/portal/classes','Portal-Book.html':'/portal/book','Portal-Book-Expired.html':'/portal/book','Portal-Payments.html':'/portal/payments','Portal-Resources.html':'/portal/resources','Portal-Certificates.html':'/portal/certificates','Verify.html':'/verify','Confirmation.html':'/apply/confirmation'}
 if(/^Admin-/.test(page))return sendRedirect(event,`${useRuntimeConfig(event).public.payloadUrl}/admin`,302)
 let target=map[page]
 if(page==='Apply.html'||page==='Payment.html')target=url.searchParams.get('intake')?`/apply/${encodeURIComponent(url.searchParams.get('intake')!)}`:'/schedule'
 if(target)return sendRedirect(event,target+url.search,302)
})
