import {createRequire} from 'node:module'
import {readFile,writeFile} from 'node:fs/promises'
const require=createRequire(new URL('../apps-cms/package.json',import.meta.url))
const sharp=require('sharp'),svg=await readFile(new URL('../public/favicon.svg',import.meta.url))
const images=await Promise.all([16,32,48].map(size=>sharp(svg).resize(size,size).png().toBuffer()))
const header=Buffer.alloc(6+16*images.length);header.writeUInt16LE(1,2);header.writeUInt16LE(images.length,4)
let offset=header.length
for(let i=0;i<images.length;i++){const n=6+i*16,size=[16,32,48][i];header[n]=size;header[n+1]=size;header.writeUInt16LE(1,n+4);header.writeUInt16LE(32,n+6);header.writeUInt32LE(images[i].length,n+8);header.writeUInt32LE(offset,n+12);offset+=images[i].length}
await writeFile(new URL('../public/favicon.ico',import.meta.url),Buffer.concat([header,...images]))
await sharp(svg).resize(180,180).png().toFile(new URL('../public/apple-touch-icon.png',import.meta.url).pathname)
