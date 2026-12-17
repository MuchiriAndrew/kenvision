export async function revalidatePublic({req}:any) {
 if(req.context?.skipRevalidation)return
 const url=process.env.NUXT_REVALIDATE_URL,secret=process.env.NUXT_REVALIDATE_SECRET
 if(!url||!secret)return
 try{const response=await fetch(url,{method:'POST',headers:{authorization:`Bearer ${secret}`,origin:process.env.SITE_URL||'http://localhost:3000'},signal:AbortSignal.timeout(3000)});if(!response.ok)throw new Error('Rejected')}catch{req.payload.logger.warn('Public cache refresh failed; five-minute TTL remains active')}
}
