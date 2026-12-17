import type {H3Event} from 'h3'
export function legacyPath(input:string){
 let path:string
 try{path=decodeURIComponent(input)}catch{throw createError({statusCode:400,statusMessage:'Invalid URL path'})}
 if(!path.startsWith('/')||path.startsWith('//')||/[\\\x00-\x1f?#]/.test(path)||path.length>2048)throw createError({statusCode:400,statusMessage:'Invalid URL path'})
 path=path.replace(/\/+$/,'')||'/'
 return path==='/'||/\.[a-z0-9]{2,5}$/i.test(path)?path:path+'/'
}
export async function findLegacy(event:H3Event,field:'path'|'sourceId',value:string,preview=false){
 const params=new URLSearchParams({[`where[${field}][equals]`]:value,limit:'1',depth:'1'})
 if(!preview)params.set('where[published][equals]','true')
 return (await publicCms(event,`/api/legacy-content?${params}`,preview)).docs?.[0]||null
}
