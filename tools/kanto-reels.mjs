// Current Kanto playthroughs. Capture the real DOM, WebGL field and audio bus.
// No fixture is exported to the game or to the public site.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import seed from '../tests/seeded.cjs'
import {restoreSave,validSave} from '../src/saves.js'

const movie=process.argv[2]||'opening',proof=process.argv.includes('--proof')
const dir='.work/kanto/reels/'+movie+(proof?'-proof':'')
const dest='preview/kanto/'+movie
const fps=30,rate=44100,capacity=168
const titles={opening:'Pallet Town to Route 1',tactics:'Tactics on the field',finale:'The Championship'}
assert.ok(titles[movie])
mkdirSync(dir,{recursive:true})
mkdirSync('preview/kanto',{recursive:true})
const championship=()=>JSON.parse(readFileSync('tests/fixtures/kanto-championship.json','utf8'))
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
const page=await browser.newPage({viewport:{width:1600,height:900},offline:true})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('External request '+r.url())})
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,150))})
const file=i=>dir+'/'+String(i).padStart(5,'0')+'.jpg'
let n=0,last,render,zero,markers=[],previous=''
const mark=t=>{
 markers.push({title:t,n})
 console.log((n/fps).toFixed(2),t)
}
const status=()=>page.evaluate(()=>frameStatus())
const check=()=>assert.deepEqual(errors,[])
const tick=async(record=true)=>{
 const step=Math.floor(1000*(n+1)/fps)-Math.floor(1000*n/fps)
 await page.clock.runFor(step)
 last=await status()
 check()
 const key=[last.page,last.lesson,last.mode,last.cue,last.track,last.actor,last.end,last.left].join(' ')
 if(record){
  const changed=key!==previous
  if(changed)mark(key)
  if(!proof||n%30===0||changed)await page.screenshot({type:'jpeg',quality:95,path:file(n),timeout:45000})
  previous=key
  n++
 }
 if(n>=fps*(capacity-1))throw Error('Capture ran long')
}
const hold=async frames=>{for(let i=0;i<frames;i++)await tick()}
async function until(predicate,frames=210,record=true){
 for(let i=0;!predicate(last);i++){
  if(i>frames)throw Error('Timed out at '+n+' '+JSON.stringify(last))
  await tick(record)
 }
}
async function click(name){
 const ok=await page.evaluate(k=>{
  const visible=[...document.querySelectorAll('[data-act]')].filter(e=>e.dataset.act===k&&!e.disabled&&e.offsetWidth)
  if(!visible.length)return false
  visible.at(-1).click()
  return true
 },name)
 assert.ok(ok,'Missing '+name+' '+JSON.stringify(last))
 await tick()
}
async function start(){
 await seed(483)(page)
 const stamp=Date.parse('2026-12-14T13:20:00Z')
 await page.clock.install({time:new Date(stamp)})
 await page.clock.pauseAt(new Date(stamp+20000))
 await page.addInitScript(({fps,rate,capacity,movie})=>{
  // The same graph as interactive playback, advancing at the frame clock.
  const audio=new OfflineAudioContext(2,rate*capacity,rate)
  let begin=performance.now()
  window.startTake=()=>{begin=performance.now()}
  const ctx=new Proxy(audio,{get(target,key){
   if(key==='state')return 'running'
   if(key==='currentTime')return (performance.now()-begin)/1000
   const prop=target[key]
   return typeof prop==='function'?prop.bind(target):prop
  }})
  window.AudioContext=class{constructor(){return ctx}}
  window.renderAudio=()=>audio.startRendering()
  localStorage.setItem('pwt-options',JSON.stringify({quality:'High',speed:movie==='finale'?1.6:1,music:.53,effects:.48,cries:.42,ui:.31,grid:true,askNext:false}))
  const ages=new WeakMap()
  window.frameStatus=()=>{
   if(!window.game)return {}
   const t=performance.now()
   for(const a of document.getAnimations()){
    if(!ages.has(a)){
     const {currentTime,playState}=a
     ages.set(a,{t,paused:playState==='paused',start:currentTime||0});a.pause()
    }
    const state=ages.get(a)
    a.currentTime=state.paused?state.start:t-state.t
   }
   const b=game.b,hint=document.querySelector('.oak-coach')
   return {ready:game.ready,loading:!!game.entering||!document.querySelector('#boot.gone'),page:game.page,
    mode:game.mode,actor:b?.cur,lesson:b?.tutorial,playing:!!(b&&game.player?.()),auto:game.auto,acting:game.acting,
    cue:hint?.dataset.cue,cell:hint?.dataset.cell,oak:!!hint,end:b?.end,left:b?.units.filter(u=>u.side&&u.hp).length,
    track:game.audio.player?.current?.song.id,zero:game.audio.player?.zero,story:game.storyIndex,
    buttons:[...document.querySelectorAll((game.page?'#modal':'#hud')+' [data-act]:not(:disabled)')].filter(b=>b.offsetWidth).map(b=>b.dataset.act)}
  }
 },{fps,rate,capacity,movie})
 await page.goto(pathToFileURL(resolve('index.html')).href+'#test',{waitUntil:'domcontentloaded'})
 last=await status()
 await until(s=>s.page==='title'&&!s.loading,500,false)
 await page.evaluate(()=>document.fonts.ready)
 await page.addStyleTag({content:'*{cursor:none!important}'})
 for(let i=0;i<18;i++)await tick(false)
 await page.evaluate(()=>startTake())
}
async function load(snapshot){
 const save=restoreSave(snapshot)
 assert.ok(validSave(save))
 await page.evaluate(s=>{game.enterGame(s,1)},save)
 await tick(false)
 await until(s=>!s.loading&&!s.acting&&(s.page||s.playing),480,false)
 for(let i=0;i<24;i++)await tick(false)
}
async function opening(){
 await click('titleSound')
 await until(s=>s.track==='route209')
 zero=last.zero
 await hold(89)
 await click('firstGame')
 for(let i=0;i<3;i++){
  await until(s=>s.page==='prologue'&&s.story===i,330)
  mark('Oak '+i)
  await hold(148)
  if(i<2)await click('storyPage:'+(i+1))
 }
 await click('storySkip')
 await until(s=>s.page==='name')
 await hold(30)
 await page.evaluate(()=>{const f=document.querySelector('#trainerName');f.focus();f.value=''})
 for(const letter of 'Rowan'){
  await page.keyboard.type(letter)
  await hold(5)
 }
 assert.equal(await page.locator('#trainerName').inputValue(),'Rowan')
 await hold(24)
 await click('meetStarters')
 await hold(53)
 for(const id of [1,4,7,25])assert.ok(await page.locator('.partner-choice[data-act="partnerPick:'+id+'"]').isVisible(),'All four starter choices must be visible')
 await click('partnerPick:25')
 await hold(42)
 await click('partnerPick:4')
 await hold(37)
 await click('partnerPick:7')
 await hold(55)
 await click('beginJourney')
 await until(s=>s.page==='scene')
 await hold(134)
 await click('nextLine')
 await hold(146)
 await click('enterBattle')
 for(let i=0;i<45;i++){
  await until(s=>!s.loading&&!s.acting&&(s.page||s.playing&&s.oak),600)
  const {page:view,lesson,mode,buttons,cue,cell}=last
  assert.equal(last.track,'route209');assert.equal(last.zero,zero)
  if(view==='result'&&lesson==='catch'){
   assert.deepEqual(await page.evaluate(()=>game.c.caught),[7,16])
   await hold(140)
   return
  }
  await hold(view?105:mode==='aim'?51:39)
  let button=cue||(cell&&mode==='move'?'oakWalk:'+cell:'')
  if(view==='scene'||view==='result')button=buttons.at(-1)
  if(view==='lessonStart')button=buttons.find(s=>s.startsWith('oakBegin:'))
  await click(button)
 }
 throw Error('Never caught Pidgey')
}
async function tactics(){
 const {browserState}=await import('../tests/browser-state.mjs')
 const c=browserState()
 const b=restoreSave(c)
 assert.ok(validSave(b))
 // Load the same suspended request used by the UI suite in a disposable profile.
 // Enter the five-move Route 1 practice through the in-game menu.
 await page.evaluate(s=>{game.enterGame(s,1)},b)
 await tick(false)
 await until(s=>!s.loading&&!s.acting&&s.playing,240,false)
 await page.evaluate(()=>{game.dispatch('riverLesson')})
 await tick(false)
 await until(s=>!s.acting&&s.buttons.includes('lessonAim'),330,false)
 for(let i=0;i<24;i++)await tick(false)
 await page.evaluate(()=>{startTake();game.settings.sound=true;game.audio.unlock()})
 for(let i=0;i<5;i++){
  assert.equal(await page.evaluate(()=>game.b.lesson),i)
  mark(['Surf','Thunder Shock','Ferry','Vine Wall','Flamethrower'][i])
  await hold(i===0?124:106)
  await click('lessonAim')
  assert.equal(last.mode,'aim')
  await hold(i<2?113:82)
  await click('confirm')
  await until(s=>!s.acting&&(s.buttons.includes('lessonAim')||s.page==='lessonComplete'))
 }
 assert.equal(last.page,'lessonComplete')
 await hold(117)
 console.log('Completed practice',last.track)
}
async function finale(){
 // Earned through the normal controls in a Squirtle campaign. Play from the
 // first command of the Championship, never from a synthetic victory.
 const opening=championship()
 assert.ok(opening.ctx.league===4&&!opening.ctx.rematch&&!opening.b.end)
 assert.equal(opening.c.trainer.first,7)
 assert.equal(opening.c.trainer.name,'Rowan')
 assert.equal(opening.c.badges.length,8)
 await load(opening)
 await page.evaluate(()=>{startTake();game.settings.sound=true;game.audio.unlock()})
 await until(s=>s.track==='showdown')
 await hold(64)
 await click('auto')
 await until(s=>s.left<=3,3000)
 assert.equal(last.track,'showdown')
 await until(s=>s.track==='encore',2200)
 await until(s=>s.track==='victory',2700)
 assert.equal(last.end,'win')
 assert.equal(await page.evaluate(()=>game.c.ending),'Research')
 await hold(159)
 await click('review')
 await until(s=>s.page==='ending')
 assert.match(await page.locator('.k-victory').innerText(),/Kanto Champion/)
 assert.equal(await page.locator('.k-last-team .face').count(),6)
 assert.equal(await page.evaluate(()=>game.c.hall.name),'Rowan')
 await hold(235)
 console.log('Champion',last.page,last.buttons)
}
async function finish(){
 const duration=n/fps
 writeFileSync(dir+'/index.json',JSON.stringify({n,fps,markers},null,2))
 if(proof)return
 const pcm=await page.evaluate(async({n,fps,rate})=>{
  const rendered=await renderAudio()
  const stereo=[rendered.getChannelData(0),rendered.getChannelData(1)]
  const clipped=new Int16Array(Math.round(n*rate/fps)*2)
  for(let i=0;i<clipped.length;i++)clipped[i]=Math.round(Math.min(1,Math.max(-1,stereo[i%2][i>>1]))*32766)
  const bytes=new Uint8Array(clipped.buffer),parts=[]
  for(let i=0;i<bytes.length;i+=8192)parts.push(String.fromCharCode(...bytes.subarray(i,i+8192)))
  return btoa(parts.join(''))
 },{n,fps,rate})
 writeFileSync(dir+'/mix.pcm',Buffer.from(pcm,'base64'))
 // Read only the selected frame range, including when a take is shortened.
 const frames=String(n)
 const output=spawnSync('ffmpeg',['-v','error','-y','-f','image2','-framerate',String(fps),'-i',dir+'/%05d.jpg',
  '-f','s16le','-ar',String(rate),'-ac','2','-i',dir+'/mix.pcm','-t',duration.toFixed(6),
  '-vf','fade=t=in:d=0.22,fade=t=out:d=0.65:st='+(duration-.65).toFixed(3),'-c:v','libx264','-preset','fast','-crf','17','-threads','4','-pix_fmt','yuv420p',
  '-af','volume=6dB,alimiter=limit=.82:attack=4:release=90:level=false:latency=1,afade=t=in:d=0.18,afade=t=out:d=1.2:st='+(duration-1.2).toFixed(3),
  '-c:a','aac','-b:a','224k','-metadata','title='+titles[movie],'-metadata','album=Pokémon Tactics 2.1 · The Kanto Journey','-movflags','+faststart',dest+'.mp4'],{stdio:'inherit',windowsHide:true})
 assert.equal(output.status,0)
 console.log('Recorded',frames,'frames ·',duration.toFixed(2),'s')
}
try{
 await start()
 if(movie==='opening')await opening()
 else if(movie==='finale')await finale()
 else await tactics()
 check()
 await finish()
} catch(e){
 console.error(last,(await page.locator('body').innerText()).slice(0,520))
 await page.screenshot({path:dir+'/failure.jpg'})
 throw e
} finally{await browser.close()}
