import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {moveScene} from '../tools/move-scenes.mjs'
import {moves} from '../src/rules.js'

const url=key=>pathToFileURL(resolve('preview/'+key)).href
const dir='preview/kanto/'
const keys=['opening','tactics','finale']
const limits={opening:[80,130],tactics:[36,58],finale:[25,75]}
const legacy=/Tamsin|River Lesson|Legends of the Wild|Worldheart|Sunbrook|Saltglass|Ember Island|Lantern Fen|The Empty Throne|Redspire/i
const proc=(app,args)=>execFileSync(app,['-v','error',...args],{windowsHide:true,maxBuffer:12*1024*1024})
for(const key of keys){
 const file=dir+key+'.mp4'
 const data=JSON.parse(proc('ffprobe',['-show_streams','-show_format','-of','json',file]))
 const {streams:[v,a],format}=data
 assert.deepEqual([v.codec_name,v.width,v.height,v.r_frame_rate,v.pix_fmt,a.codec_name,a.channels],['h264',1600,900,'30/1','yuv420p','aac',2])
 assert.doesNotMatch(JSON.stringify(data),legacy)
 assert.equal(format.tags.album,'Pokémon Tactics 2.1 · The Kanto Journey')
 const duration=v.nb_frames/30
 assert.ok(duration>limits[key][0]&&duration<limits[key][1])
 assert.ok(Math.abs(a.duration-duration)<.055,key+' audio drift')
 const audio=proc('ffmpeg',['-xerror','-threads','1','-i',file,'-vn','-ar','8000','-ac','1','-f','s16le','-'])
 let silent=0,longest=0,loud=-100
 for(let i=0;i+16000<=audio.length;i+=16000){
  let sum=0
  for(let j=0;j<16000;j+=2)sum+=(audio.readInt16LE(i+j)/32768)**2
  const db=10*Math.log10(sum/8000)
  loud=Math.max(db,loud)
  silent=db< -60?silent+1:0;longest=Math.max(silent,longest)
 }
 assert.ok(loud>-36&&loud<-3&&longest<3,JSON.stringify({key,loud,longest}))
 if(process.argv.includes('--decode')){
  const out=proc('ffmpeg',['-xerror','-threads','2','-i',file,'-progress','pipe:1','-f','null','-']).toString()
  assert.equal([...out.matchAll(/^frame=(\d+)/gm)].at(-1)?.[1],v.nb_frames)
 }
 console.log(key,v.nb_frames,'video frames ·',a.duration,'s stereo · loudest second',loud.toFixed(1),'dBFS ·',longest,'s continuous silence')
}
const browser=await chromium.launch({channel:'chrome'})
const page=await browser.newPage({hasTouch:true,offline:true}),errors=[]
page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
page.on('pageerror',e=>errors.push(e.message))
page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,130))})
const sizes=[[1366,940],[390,844],[844,390],[320,568],[568,320],[768,1024]]
try{
 for(const key of ['index.html','history/index.html','history/kanto-moves/index.html','kanto/skills/index.html','kanto/index.html']){
  await page.goto(url(key))
  const links=await page.locator('a').evaluateAll(a=>a.map(x=>x.href))
  for(const link of links)assert.ok(link.startsWith('file:')&&existsSync(fileURLToPath(link)),link)
  if(!key.startsWith('history/'))assert.doesNotMatch(await page.locator('body').innerText(),legacy)
 }
 await page.evaluate(()=>document.fonts.ready)
 // A move can change slot when a new one joins the library. Avoid
 // showing the wrong footage alongside a cached older description.
 const fire=moveScene('Flamethrower'),image=page.locator('.gallery img')
 assert.equal(await image.nth(0).getAttribute('src'),'skills/moves/'+String(fire.n).padStart(3,'0')+'.jpg')
 assert.equal(await image.nth(0).getAttribute('alt'),fire.who+'’s Flamethrower at '+fire.b.name)
 assert.match(await image.nth(1).getAttribute('alt'),/Bulbasaur, Charmander, Pikachu and Squirtle/)
 assert.ok((await page.locator('.gallery').innerText()).includes(Object.keys(moves).length+' clips'))
 assert.doesNotMatch(await page.locator('body').innerText(),/Kanto 2\.0|\{\{.*\}\}/i)
 assert.equal(await page.locator('.gallery img').evaluateAll(async a=>{
  await Promise.all(a.map(i=>i.decode()));return a.length
 }),3)
 for(const [width,height] of sizes){
  await page.setViewportSize({width,height})
  await page.waitForTimeout(80)
  const ok=await page.evaluate(()=>{
   const html=document.documentElement
   return html.scrollWidth<=innerWidth&&document.querySelector('video').offsetHeight<=innerHeight&&
    [...document.querySelectorAll('button.row,.save,.gallery a')].every(e=>e.offsetHeight>=44&&e.scrollWidth<=e.clientWidth+1)
  })
  assert.ok(ok,'Layout '+width+' × '+height)
  for(const [j,name] of keys.entries()){
   const control=page.locator('.row').nth(j)
   if(width>=1000)await control.press('Enter')
   else await control.tap()
   await page.waitForFunction(name=>{
    const v=document.querySelector('#film')
    return v.readyState>2&&v.src.endsWith(name+'.mp4')&&v.currentTime>.08&&!v.paused
   },name)
   const poster=await page.locator('video').getAttribute('poster')
   assert.ok(poster.endsWith(name+'.webp'))
   assert.equal(await control.getAttribute('aria-pressed'),'true')
   assert.ok((await page.locator('.save').getAttribute('href')).endsWith(name+'.mp4'))
   await page.evaluate(()=>document.querySelector('video').pause())
  }
 }
 assert.deepEqual(errors,[])
 console.log('All recordings playable offline on',sizes.length,'layouts · directory, archive, art, keyboard, touch and local links')
} finally{await browser.close()}
