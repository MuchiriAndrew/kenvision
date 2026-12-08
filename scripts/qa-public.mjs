import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
const require=createRequire(new URL('../apps-cms/package.json',import.meta.url))
const {chromium}=require('@playwright/test')
const browser=await chromium.launch({headless:true,channel:'chrome'})
const origin=process.env.QA_ORIGIN||'http://localhost:3000'
const routes=['/','/schedule','/schedule/awepr-01','/about','/corporate','/services','/contact','/policies','/apply/awepr-01','/login','/verify']
const report=[]
try {
 for(const width of [320,375,414,768,1024,1440]){
  const page=await browser.newPage({viewport:{width,height:950}}),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  for(const path of routes){console.log('Checking',width,path);const response=await page.goto(origin+path,{waitUntil:'networkidle'});assert.equal(response.status(),200,path);assert.ok(await page.locator('h1').count(),path)
   await page.locator('img').evaluateAll(async images=>{for(const img of images){img.loading='eager';try{await img.decode()}catch{}}});
   const state=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,broken:[...document.images].filter(i=>!i.complete||!i.naturalWidth).map(i=>i.src),wrongImages:[...document.images].filter(i=>!i.alt||!i.width||!i.height||!i.src.includes('localhost:3001')).map(i=>i.outerHTML)}))
   assert.equal(state.overflow,false,`${width} ${path} horizontal overflow`);assert.deepEqual(state.broken,[],`${width} ${path} broken images`);assert.deepEqual(state.wrongImages,[],`${width} ${path} image attributes/origin`);report.push({width,path,status:response.status()})
  }
  assert.deepEqual(errors,[],`Browser errors at ${width}`);await page.close()
 }
 const page=await browser.newPage();await page.goto(origin+'/schedule',{waitUntil:'networkidle'});await page.getByLabel('Discipline',{exact:true}).selectOption('Automotive');await page.waitForURL('**/schedule?category=Automotive');await page.reload({waitUntil:'networkidle'});assert.equal(await page.getByLabel('Discipline',{exact:true}).inputValue(),'Automotive')
 assert.equal((await page.goto(origin+'/does-not-exist')).status(),404)
 const admin=await fetch(origin+'/admin',{redirect:'manual'});assert.equal(admin.status,301)
 await mkdir('docs/qa',{recursive:true});await writeFile('docs/qa/public-routes.json',JSON.stringify(report,null,2)+'\n');console.log(`PASS ${report.length} route/viewport combinations, image attributes/origin, browser errors, filter reload, 404, admin redirect`)
}finally{await browser.close()}
