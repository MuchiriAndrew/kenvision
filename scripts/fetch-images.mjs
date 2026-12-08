import {readFile,mkdir,writeFile,access} from 'node:fs/promises'
import {createRequire} from 'node:module'
const require=createRequire(new URL('../apps-cms/package.json',import.meta.url)),sharp=require('sharp')
const root=new URL('../apps-cms/seed/images/',import.meta.url)
await mkdir(root,{recursive:true})
const manifest=JSON.parse(await readFile(new URL('../apps-cms/seed/images.json',import.meta.url),'utf8'))
for(const asset of manifest){const target=new URL(asset.file,root);try{await access(target);continue}catch{}
 const response=await fetch(asset.downloadUrl);if(!response.ok)throw Error(`${asset.slot}: ${response.status}`)
 const buffer=Buffer.from(await response.arrayBuffer())
 await sharp(buffer).resize({width:2000,withoutEnlargement:true}).jpeg({quality:82}).toFile(target.pathname)
 console.log(`Downloaded ${asset.slot}`)
}
