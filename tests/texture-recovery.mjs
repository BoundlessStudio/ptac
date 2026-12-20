// Exercise the actual viewer with one interrupted model transfer and one
// interrupted image decode. The backup mechanism must preserve every map.
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {preview} from '../tools/server.mjs'
const fromFile=process.argv.includes('--offline')
const source=process.argv.find(a=>/^https:\/\//.test(a))
const origin=fromFile||source?null:await preview(resolve(process.env.TACTICS_SITE_DIR||'.work/kanto/candidate','dist'))
const base=source||(fromFile?pathToFileURL(resolve('index.html')).href:'http://127.0.0.1:'+origin.address().port+'/')
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1366,height:800}})
 const problems=[]
 page.on('pageerror',e=>problems.push(e.message))
 page.on('console',m=>{if(m.type()==='error')problems.push(m.text().slice(0,92))})
 await page.addInitScript(()=>{
  const urls=new Map(),original=URL.createObjectURL.bind(URL),get=window.fetch.bind(window)
  const audit=window.decodeChecks={blobFailures:0,decodeFailures:0,blobLoads:0,active:false}
  URL.createObjectURL=source=>{
   const url=original(source)
   if(source.type.startsWith('image/'))urls.set(url,source.size)
   return url
  }
  window.fetch=async(input,init)=>{
   const key=String(input?.url||input)
   if(urls.has(key)){
    audit.blobLoads++
    if(audit.active&&audit.blobFailures<4){
     audit.blobFailures++
     throw Error('Interrupted temporary texture URL')
    }
   }
   return get(input,init)
  }
  if(window.createImageBitmap){
   const decode=window.createImageBitmap.bind(window)
   window.createImageBitmap=async(image,...args)=>{
    if(audit.active===2&&image instanceof Blob&&image.type.startsWith('image/')&&audit.decodeFailures<1){
     audit.decodeFailures++
     throw Error('Interrupted image bitmap')
    }
    return decode(image,...args)
   }
  }
 })
 let tries=0
 if(!fromFile&&!source)await page.route('**/models/064.bin',r=>{
  if(!tries++)return r.fulfill({status:200,contentType:'application/octet-stream',body:Buffer.from([31,139,8,0,0,0,0,0])})
  return r.continue()
 })
 const cmd=k=>page.locator('[data-act="'+k+'"]').last().click()
 await page.goto(base+'#test')
 await cmd('firstGame');await cmd('storySkip')
 await page.locator('#trainerName').fill('River')
 await cmd('meetStarters');await cmd('partnerPick:1');await cmd('beginJourney')
 await cmd('enterBattle');await page.waitForSelector('.oak-coach')
 await cmd('menu');await cmd('dex')
 const view=async(id,active)=>{
  await page.evaluate(({id,active})=>{window.decodeChecks.active=active;game.entry(id)},{id,active})
  await page.waitForFunction(id=>game.previewId===id&&game.viewer?.actor,id,{timeout:11500})
  const check=await page.evaluate(()=>{
   const mats=[]
   game.viewer.actor.root.traverse(o=>{
    if(o.isMesh&&o.material.isMeshStandardMaterial)mats.push([o.material.name,o.material.map?.image?.width||0,o.material.map?.image?.height||0])
   })
   return {mats,...window.decodeChecks}
  })
  console.log(id,check.mats.length,'materials',check.mats.filter(x=>!x[1]||!x[2]).length,'unpainted',check.blobFailures,'blocked URL requests',check.decodeFailures,'blocked bitmaps')
  assert.ok(check.mats.length>=2)
  assert.deepEqual(check.mats.filter(x=>!x[1]||!x[2]),[],id+' has a missing body or eye texture')
  return check
 }
 await view(26,1)
 const result=await view(134,2)
 assert.equal(result.decodeFailures,1)
 await view(26,0)
 if(!fromFile&&!source){
  await view(64,0)
  assert.equal(tries,2)
 }
 assert.deepEqual(problems,[])
 console.log('Complete body and eye textures, fallback and cached second visit verified on',base)
}finally{await browser.close();origin?.close()}
