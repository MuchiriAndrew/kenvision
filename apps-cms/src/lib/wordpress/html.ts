import sanitizeHtml from 'sanitize-html'
/** Imported/editor-authored HTML is content, never executable WordPress/plugin code. */
export function cleanLegacyHtml(value: unknown): string {
 return sanitizeHtml(typeof value==='string'?value:'',{
  allowedTags:[...sanitizeHtml.defaults.allowedTags,'img','figure','figcaption','video','audio','source','iframe','details','summary'],
  allowedAttributes:{...sanitizeHtml.defaults.allowedAttributes,'*':['id','class'],div:['tabindex','role','aria-label'],a:['href','title','target','rel'],img:['src','alt','width','height','loading','srcset','sizes'],iframe:['src','title','width','height','allow','allowfullscreen','loading'],video:['src','controls','poster','preload','width','height'],audio:['src','controls','preload'],source:['src','type'],td:['colspan','rowspan','data-label'],th:['colspan','rowspan','scope'],ol:['start']},
  allowedSchemes:['https','http','mailto','tel'],allowedIframeHostnames:['www.youtube.com','www.youtube-nocookie.com','youtube.com','player.vimeo.com'],allowIframeRelativeUrls:false,
  transformTags:{a:(tag,attrs)=>({tagName:'a',attribs:{...attrs,...(attrs.target==='_blank'?{rel:'noopener noreferrer'}:{})}}),img:(tag,attrs)=>({tagName:'img',attribs:{...attrs,alt:attrs.alt||'',loading:'lazy'}})},
 })
}
