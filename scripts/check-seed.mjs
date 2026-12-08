import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const count=async()=>{const counts={};for(const name of ['content-pages','courses','intakes','media']){const r=await fetch(`http://localhost:3001/api/${name}?limit=1&depth=0`,{headers:{connection:'close'}});assert.equal(r.status,200);counts[name]=(await r.json()).totalDocs}return counts}

const before=await count();console.log('Before seed',before);execFileSync('pnpm',['--dir','apps-cms','seed'],{stdio:'pipe'});const after=await count();assert.deepEqual(after,before);console.log('PASS seed rerun preserves collection counts',after)
