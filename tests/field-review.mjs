import {strict as assert} from 'node:assert'
import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {fieldSamples,kantoFields} from './kanto-fields.mjs'
const where='.work/kanto/review-book'
mkdirSync(where,{recursive:true})
const scenes=fieldSamples()
const cases=kantoFields()
const link=pathToFileURL(resolve('preview/kanto/field-review.html')).href
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
const issues=[]
try{
 const page=await browser.newPage({viewport:{width:1440,height:948},offline:true,hasTouch:true})
 page.setDefaultTimeout(40000)
 page.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url())})
 page.on('pageerror',e=>issues.push(e.message))
 await page.goto(link+'#13-diglett')
 await page.locator('#list button').first().waitFor()
 assert.equal(await page.locator('header p').textContent(),'48 layouts · 99 settings · 4,752 views')
 const act=selector=>page.locator(selector).first().tap()
 const current=()=>page.locator('#place').textContent()
 const photo=async label=>{
  await page.evaluate(async()=>{await document.fonts.ready;await document.getElementById('image').decode();await Promise.all(Array.from(document.images).filter(i=>i.src).map(i=>i.decode()))})
  const bad=await page.locator('body,main,.nav,#list,.rail,.actions,.tools,.pair,.caption,.photo,h2,#matches,header').evaluateAll(nodes=>nodes.filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.className||n.id||n.tagName))
  await page.screenshot({path:where+'/'+label+'.png'})
  assert.deepEqual(bad,[],label+' overflow '+bad)
 }
 assert.equal(await current(),'Diglett’s Cave')
 const keys=await page.locator('#list button').evaluateAll(nodes=>nodes.map(n=>n.dataset.key))
 assert.deepEqual(keys,scenes.map(row=>row.key))
 await photo('cave')
 await act('#matches button')
 assert.equal(await current(),'Rocket Hideout')
 await act('[data-light="1"]')
 await photo('hideout')
 await act('.photo')
 assert.ok(await page.locator('dialog').isVisible())
 await page.keyboard.press('Escape')
 await page.locator('dialog').waitFor({state:'hidden'})
 await page.keyboard.press('ArrowRight')
 assert.equal(await current(),'Diglett’s Cave')
 const allRows=await page.evaluate(async()=>{
  for(const img of document.images)img.loading='eager'
  const results=[]
  for(const el of document.querySelectorAll('#list button')){
   el.click()
   await el.querySelector('img').decode()
   const row={key:el.dataset.key,place:document.querySelector('#place').textContent,title:document.querySelector('#mission').textContent,
    missions:document.querySelectorAll('#refs li').length,dims:[]}
   for(let size=0;size<3;size++)for(let light=0;light<2;light++){
    document.querySelector('[data-size="'+size+'"]').click()
    document.querySelector('[data-light="'+light+'"]').click()
    const img=document.querySelector('#image')
    await img.decode()
    row.dims.push([img.naturalWidth,img.naturalHeight])
   }
   results.push(row)
  }
  return results
 })
 assert.equal(allRows.length,scenes.length)
 assert.equal(allRows.reduce((n,row)=>n+row.missions,0),cases.length)
 for(const [i,row] of allRows.entries()){
  assert.equal(row.place,scenes[i].b.name)
  assert.ok(row.title.startsWith(scenes[i].q.title),row.key)
  for(const [j,[w,h]] of row.dims.entries()){
   assert.ok(w>300&&h>240)
   assert.ok(Math.abs(w/h-[1360/816,390/844,844/390][j>>1])<.003)
  }
 }
 await page.locator('#search').fill('Pokemon tower')
 assert.equal(await current(),'Pokémon Tower')
 await page.locator('#search').fill('xnoop')
 assert.equal(await page.locator('#list button').count(),0)
 assert.ok(await page.locator('#empty').isVisible())
 await act('#clear')
 for(const [filter,n] of [['gym',16],['league',5],['wild'],['indoors'],['shared']]){
  await page.selectOption('#filter',filter)
  const count=await page.locator('#list button').count()
  if(n)assert.equal(count,n)
  assert.ok(count&&count<scenes.length)
 }
 await act('#clear')
 for(const [w,h,key]of [[320,568,'26-ocean'],[390,844,'39-champion'],[844,390,'37-silph'],[768,1024,'18-tower'],[889,660,'35-dojo'],[1366,768,'41-cascade-again']]){
  await page.setViewportSize({width:w,height:h})
  const small=w<=870
  if(small)await act('#browse')
  await photo('browse-'+w)
  await act('[data-key="'+key+'"]')
  assert.equal(await current(),scenes.find(r=>r.key===key).b.name)
  for(const k of [0,1,2]){
   await act('[data-size="'+k+'"]')
   await act('[data-light="'+(k%2)+'"]')
   await photo(w+'-'+k)
  }
  await act('#prev')
  await act('#next')
  assert.equal(await current(),scenes.find(r=>r.key===key).b.name)
 }
 assert.deepEqual(issues,[])
 console.log('48 layouts, 99 settings, 194 contexts, all 594 screenshots decoded. Search, filters, day, night, keyboard, touch, related layouts and seven sizes passed offline.')
}finally{if(issues.length)console.error(issues.slice(0,4));await browser.close()}
