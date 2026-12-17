import type { CollectionConfig } from 'payload'
import { hasRole,isRole } from '../access/roles'
import { cleanLegacyHtml } from '../lib/wordpress/html'
import { convertLexicalToHTML } from '@payloadcms/richtext-lexical/html'
export const LegacyContent:CollectionConfig={
 slug:'legacy-content',labels:{singular:'Imported WordPress content',plural:'Imported WordPress content'},
 admin:{group:'Website',useAsTitle:'title',defaultColumns:['title','path','sourceType','published','updatedAt'],listSearchableFields:['title','path','sourceKey'],preview:({doc}:any)=>`${process.env.SITE_URL||'http://localhost:3000'}${doc.path||'/'}${doc.published?'':`?legacyPreview=${encodeURIComponent(process.env.PAYLOAD_PREVIEW_SECRET||'')}`}`},
 access:{read:({req})=>isRole(req.user,'admin','editor')||Boolean(process.env.PAYLOAD_PREVIEW_SECRET&&req.headers.get('x-kenvision-preview')===process.env.PAYLOAD_PREVIEW_SECRET)?true:{published:{equals:true}},create:hasRole('admin','editor'),update:hasRole('admin','editor'),delete:hasRole('admin')},
 hooks:{beforeValidate:[({data})=>{if(data?.path&&(!data.path.startsWith('/')||data.path.includes('?')||data.path.includes('#')))throw Error('Use a URL path beginning with /, without query strings.');return data}],beforeChange:[({data,originalDoc})=>{if(data.bodyHtml!=null)data.bodyHtml=cleanLegacyHtml(data.bodyHtml);const mode=data.contentMode||originalDoc?.contentMode;if(mode==='richText'&&(data.body||originalDoc?.body))data.bodyHtml=cleanLegacyHtml(convertLexicalToHTML({data:data.body||originalDoc.body}));return data}]},
 fields:[
 {name:'title',type:'text',required:true},{name:'path',type:'text',required:true,unique:true,index:true,admin:{description:'Exact original public URL path, including parent folders. Keep it to preserve shared links.'}},
 {name:'published',type:'checkbox',defaultValue:false,index:true},{name:'sourceType',type:'text',index:true},
 {name:'excerpt',type:'textarea'},{name:'featuredImage',type:'upload',relationTo:'media'},
 {name:'contentMode',type:'select',defaultValue:'html',options:[{label:'Preserve imported HTML (edit below)',value:'html'},{label:'Rich text editor (replaces imported HTML)',value:'richText'}]},
 {name:'bodyHtml',type:'code',admin:{language:'html',condition:(_,data)=>data.contentMode!=='richText',description:'Editable imported article, tables and media. Scripts and unsafe markup are removed on save.'}},
 {name:'body',type:'richText',admin:{condition:(_,data)=>data.contentMode==='richText'}},
 {name:'downloads',type:'array',fields:[{name:'label',type:'text',required:true},{name:'file',type:'upload',relationTo:'media',required:true}]},
 {name:'redirectTo',type:'text',validate:(value:unknown)=>!value||(typeof value==='string'&&value.startsWith('/')&&!value.startsWith('//')&&!/[\\\r\n]/.test(value))||'Use a same-site path beginning with a single /.',admin:{description:'Only for historical aliases. Leave empty for content pages.'}},
 {name:'publishedAt',type:'date'},{name:'sourceId',type:'number',index:true,admin:{readOnly:true}},{name:'sourceKey',type:'text',required:true,unique:true,index:true,admin:{readOnly:true}},
 {name:'sourceUrl',type:'text',admin:{readOnly:true}},{name:'sourceModifiedAt',type:'date',admin:{readOnly:true}},{name:'importHash',type:'text',admin:{readOnly:true}},
 {name:'reviewNotes',type:'textarea'},{name:'seo',type:'group',fields:[{name:'title',type:'text'},{name:'description',type:'textarea'}]},
 ]}
export const LegacyAssets:CollectionConfig={
 slug:'legacy-assets',labels:{singular:'Original WordPress file URL',plural:'Original WordPress file URLs'},admin:{group:'Website',useAsTitle:'path',defaultColumns:['path','file','updatedAt']},
 access:{read:()=>true,create:hasRole('admin','editor'),update:hasRole('admin','editor'),delete:hasRole('admin')},
 fields:[{name:'path',type:'text',required:true,unique:true,index:true},{name:'file',type:'upload',relationTo:'media',required:true},{name:'sourceId',type:'number'},{name:'sourceUrl',type:'text'},{name:'sourceHash',type:'text'}]
}
