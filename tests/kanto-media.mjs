// Exercise the local, offline review pages exactly as a player receives them.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {ids,species} from '../src/roster.js'
import {moves,moveTiming,moveInfo} from '../src/rules.js'
import {moveNote} from '../src/move-guide.js'
import {battlefields} from '../src/boards.js'
import {assertKanto} from './kanto-text.mjs'

const root='preview/kanto/'
const read=s=>readFileSync(root+s,'utf8')
const dir=s=>pathToFileURL(resolve(root+s)).href
const args=process.argv.slice(2)
const proof=args.includes('--proof')
const legacy=/The River Lesson|Sunbrook|Saltglass|Ember Island|Legends of the Wild|Tamsin|Worldheart|Lantern Fen|Redspire|The Hollow Crown|The Empty Throne|The Keeper Wakes/i
// The first visible cards may all be current while a later tab or a
// secondary mission hidden in the gallery data still uses an old title.
if(!proof&&!args.includes('--terrain')&&!args.includes('--library')){
 for(const name of ['../index.html','index.html','model-review.html','terrain-review.html','field-review.html','skills/index.html']){
  let content=read(name).replace(/[A-Za-z0-9+/]{150,}/g,'')
  // A texture fix in the model notes describes the anatomical iris.
  if(name==='model-review.html')content=content.replaceAll('The iris now appears once in each eye.','')
  assertKanto(content,name)
 }
}
const browser=await chromium.launch({channel:'chrome'})
const errors=[]
const dimensions=[[1440,888],[390,844],[844,390],[320,640],[768,1024],[1024,768]]
async function open(file){
 const page=await browser.newPage({offline:true,hasTouch:true})
 page.on('pageerror',e=>errors.push(String(e)))
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,190))})
 await page.goto(dir(file))
 await page.evaluate(()=>document.fonts.ready)
 assert.doesNotMatch(await page.locator('body').innerText(),legacy)
 return page
}
const fits=async(page,width,height)=>{
 await page.setViewportSize({width,height})
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),page.url()+' '+width)
}
const images=(page,q)=>page.locator(q).evaluateAll(async imgs=>{
 const ready=await Promise.all(imgs.map(async i=>{i.loading='eager';await i.decode();return i.naturalWidth>0&&i.naturalHeight>0}))
 return ready.filter(Boolean).length
})
async function terrain(){
 const p=await open('terrain-review.html')
 let views=0
 const tabs=p.locator('#views button')
 assert.equal(await tabs.count(),7)
 for(let i=0;i<7;i++){
  await tabs.nth(i).click()
  const n=await images(p,'.card img')
  if(i!==4)assert.equal(n,battlefields.length)
  const names=await p.locator('.card .name').allTextContents()
  assert.ok(names.every(s=>battlefields.some(b=>b.name===s)))
  views+=n
 }
 assert.equal(views,320)
 for(const [w,h] of dimensions){
  await fits(p,w,h)
  await p.locator('#find').fill('Cerulean Cave')
  const one=p.locator('.card')
  assert.equal(await one.count(),1)
  await one.tap()
  assert.equal(await p.locator('dialog #heading').innerText(),'Cerulean Cave')
  assert.equal(await images(p,'#large'),1)
  await p.keyboard.press('Escape')
  await p.locator('#find').fill('')
 }
 await p.close()
 console.log('Terrain gallery ·',views,'decoded images ·',battlefields.length,'fields and',dimensions.length,'screens')
}
async function library(){
 const file=proof?'skills/proof.html':'skills/index.html'
 const p=await open(file)
 const count=await p.locator('.move').count()
 assert.ok(proof?count>0:count===192&&count===Object.keys(moves).length)
 const movelist=Object.values(moves).slice(0,count)
 assert.equal(await images(p,'#grid img'),count)
 const records=await p.evaluate(()=>all.map(({haystack,...r})=>r))
 const files=[]
 let frames=0
 for(const [i,r] of records.entries()){
  const m=movelist[i]
  assert.deepEqual([r.name,r.kind,r.when,r.power,r.range,r.cost,r.shape],[m.name,m.category,moveTiming(m),m.p,m.r,m.c,m.shape])
  assert.equal(species[r.id].name,r.who)
  assert.ok(species[r.id].learn.includes(r.name))
  assert.equal(r.unlock,species[r.id].levels[species[r.id].learn.indexOf(r.name)])
  assert.equal(r.level,Math.max(50,r.unlock))
  assert.equal(r.note,moveNote(m,r.level))
  assert.equal(r.detail,moveInfo(m))
  assert.equal(r.type,m.type)
  assert.deepEqual(r.learners,ids.filter(id=>species[id].learn.includes(r.name)))
  assert.ok(!['Wisp','Call wisp','Colony'].includes(r.name))
  assert.ok(battlefields.some(b=>b.name===r.field))
  assert.doesNotMatch(r.field+' '+r.note,legacy)
  files.push("file 'file:"+resolve(root+'skills/moves/'+r.num+'.mp4').replaceAll('\\','/')+"'")
  frames+=r.frames
 }
 for(const [w,h] of dimensions){
  await fits(p,w,h)
  await p.locator('#query').fill('THUNDERBOLT')
  await p.getByRole('button',{name:/^Play Thunderbolt · Pikachu · /}).tap()
  await p.waitForFunction(()=>document.querySelector('video').currentTime>0)
  assert.match(await p.locator('#save').getAttribute('download'),/Pikachu - Thunderbolt/)
  assert.equal(await p.locator('#energy').innerText(),'1 EP')
  assert.equal(await p.locator('#unlock').innerText(),'Starting move · Demo Lv. 50')
  await p.locator('#reset').tap()
  assert.equal(await p.locator('.move').count(),count)
  await p.locator('#when').selectOption('Instant')
  await p.locator('#kind').selectOption('Special')
  await p.locator('#type').selectOption('Water')
  assert.equal(await p.locator('.move').count(),movelist.filter(m=>moveTiming(m)==='Instant'&&m.category==='Special'&&m.type==='Water').length)
  await p.locator('#next').focus()
  const last=await p.locator('#playing').innerText()
  await p.keyboard.press('Enter')
  assert.notEqual(await p.locator('#playing').innerText(),last)
  await p.locator('#previous').tap()
  assert.equal(await p.locator('#playing').innerText(),last)
  await p.locator('#query').fill('zzzzzzz')
  assert.ok(await p.locator('#none').isVisible())
  await p.locator('#reset').tap()
 }
 const names=ids.map(id=>species[id].name)
 const lists=await p.evaluate(names=>names.map(name=>{
  const box=document.getElementById('query')
  box.value=name;box.dispatchEvent(new Event('input',{bubbles:true}))
  return Array.from(document.querySelectorAll('.move .name'),b=>b.textContent)
 }),names)
 for(const [i,id] of ids.entries())assert.deepEqual(lists[i].sort(),movelist.filter(m=>species[id].learn.includes(m.name)).map(m=>m.name).sort(),species[id].name)
 if(!proof){
  const late=records.find(r=>r.unlock>50)
  await p.goto(dir(file)+'#'+late.num)
  await p.waitForFunction(name=>document.querySelector('#playing').textContent===name,late.name)
  assert.equal(await p.locator('#unlock').innerText(),'Learns at Lv. '+late.unlock+' · Demo Lv. '+late.level)
  await p.goto(dir(file)+'#'+records.find(r=>r.name==='Solar Beam').num)
  await p.waitForFunction(()=>document.querySelector('#playing').textContent==='Solar Beam')
  assert.match(await p.locator('#note').innerText(),/Sunlight/)
 }
 await p.close()
 console.log('Move library ·',count,'moves ·',lists.length,'species ·',dimensions.length,'screens')
 if(args.includes('--decode')){
  const decode=spawnSync('ffmpeg',['-v','error','-xerror','-progress','pipe:1','-protocol_whitelist','file,pipe,fd','-f','concat','-safe','0','-threads','2','-i','pipe:0','-an','-fps_mode','passthrough','-f','null','-'],{windowsHide:true,input:files.join('\n')+'\n',encoding:'utf8'})
  assert.equal(decode.status,0,decode.stderr?.slice(-800))
  const n=Number([...decode.stdout.matchAll(/^frame=(\d+)/gm)].at(-1)?.[1])
  assert.equal(n,frames)
  console.log(n,'frames decoded ·',files.length,'H.264 clips')
 }
}
try{
 if(!args.includes('--library'))await terrain()
 if(!args.includes('--terrain'))await library()
 assert.deepEqual(errors,[])
}finally{await browser.close()}
