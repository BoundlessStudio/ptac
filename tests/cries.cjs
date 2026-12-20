// Real Web Audio buffers, independent sound settings and field timing.
const fs=require('node:fs')
require('./launch.cjs')(async({page,cmd,wait,snap,assert,ready})=>{
 const {lineup}=await import('./pokeball-fixture.mjs')
 fs.mkdirSync('.work/calls',{recursive:true})
 const watch=async()=>page.evaluate(()=>{
  const a=game.audio,cry=a.cry
  window.played=[]
  a.cry=function(...args){
   const before=this.voice
   cry.apply(this,args)
   if(this.voice&&before!==this.voice)played.push([this.voice.id,this.voice.auto,game.page])
  }
 })
 const hear=async id=>wait(n=>played.at(-1)?.[0]===n,id)
 const log=()=>page.evaluate(()=>played)
 const current=()=>page.evaluate(()=>game.audio.voice?.id)
 const is=k=>wait(v=>game.page===v,k)
 await watch()
 const initial=await page.evaluate(()=>JSON.stringify(game.b))
 await cmd('inspect:1');await is('inspect');await cmd('fieldCry:1')
 await hear(25)
 assert.equal(await page.evaluate(()=>game.settings.sound),false)
 assert.equal(await page.evaluate(()=>!!game.audio.player?.song),false)
 await wait(()=>game.audio.ctx.state==='running')
 await cmd('inspectDex:1');await is('dexEntry')
 await wait(()=>game.viewer?.actor)
 await cmd('clip:cry')
 assert.equal((await log()).length,2)
 await wait(()=>!game.audio.voice)
 assert.equal(await page.evaluate(()=>JSON.stringify(game.b)),initial)
 // Render one full library through Chrome's offline mixer. All of the
 // original waveforms must survive resampling to the output rate.
 const checks=await page.evaluate(async()=>{
  const rate=44100,c=new OfflineAudioContext(1,rate*151,rate)
  const sound=new game.audio.constructor({sound:true,cries:.5})
  sound.ctx=c;sound.cries=c.createGain();sound.cries.connect(c.destination)
  const make=c.createBufferSource.bind(c)
  let next=0
  c.createBufferSource=()=>{
   const s=make(),start=s.start.bind(s)
   s.start=()=>start(next++)
   return s
  }
  const lengths=[]
  for(let i=1;i<=151;i++){
   sound.cry(i,true)
   lengths.push(sound.voice.source.buffer.duration)
   sound.voice=null
  }
  const rendered=(await c.startRendering()).getChannelData(0)
  let bad=0,min=1,max=0
  for(let n=0;n<151;n++){
   const a=rendered.subarray(n*rate,(n+1)*rate)
   let power=0,peak=0
   for(const v of a){power+=v*v;peak=Math.max(peak,Math.abs(v))}
   min=Math.min(min,Math.sqrt(power/(rate*lengths[n])))
   max=Math.max(max,peak)
   if(!Number.isFinite(power)||peak<.03||peak>.23||a.at(-1)!==0)bad++
  }
  return {count:next,bad,min,max,stored:sound.voices.size}
 })
 assert.equal(checks.count,151);assert.equal(checks.bad,0)
 assert.ok(checks.min>.018&&checks.max<.22)
 assert.ok(checks.stored<=12)
 console.log('151 voices through a 44.1 kHz browser mixer',checks)
 // Begin a fresh file and try the starter cards with sound off and on.
 await page.evaluate(()=>localStorage.clear())
 await page.reload();await wait(()=>window.game?.page==='title'&&!game.entering)
 await watch()
 await cmd('firstGame');await cmd('storySkip');await cmd('meetStarters');await is('register')
 await cmd('partnerPick:7')
 assert.deepEqual(await log(),[])
 await page.keyboard.press('Escape');await is('title')
 await cmd('titleSound');await cmd('firstGame');await cmd('storySkip');await cmd('meetStarters')
 for(const id of [1,4,25,7]){
  await cmd('partnerPick:'+id);await hear(id)
  await page.waitForTimeout(115)
 }
 assert.deepEqual((await log()).map(x=>x[0]),[1,4,25,7])
 await cmd('beginJourney');await cmd('enterBattle')
 await wait(()=>game.ready&&game.player())
 await wait(()=>!game.audio.voice)
 await page.evaluate(()=>{game.settings.speed=1;game.settings.reduced=false})
 // A single release after fainting. Catch a frame well inside the new
 // model's appearance rather than sampling the final pose.
 const start=async (d=lineup())=>{
  await page.evaluate(async data=>{
   game.c=data.c;game.autosave=true;game.audio.stopCry()
   await game.start(data.b,data.ctx);played.length=0
  },d)
  await wait(()=>game.ready&&game.player())
 }
 await start()
 await cmd('wait');await is('replace')
 await cmd('replacePick:4');await cmd('sendNext:4')
 await wait(()=>{
  const a=game.stage.models.get(4)
  return a?.walking&&a.root.scale.x>.06&&a.root.scale.x<.95
 })
 await page.screenshot({path:'.work/calls/arrive.png'})
 await wait(()=>game.player()&&!game.acting)
 const partner=await page.evaluate(()=>game.b.units.find(u=>u.uid===4).id)
 await hear(partner)
 assert.deepEqual((await log()).map(x=>x.slice(0,2)),[[partner,true]])
 assert.equal(await page.evaluate(()=>game.stage.models.get(4).root.scale.x),1)
 // Repeat with a voluntary switch. The return and the arrival together
 // must play exactly one voice and pay for exactly one action.
 const shift=lineup()
 shift.b.casts=[];shift.b.units[0].hp=shift.b.units[0].max
 await start(shift)
 await cmd('switch');await cmd('switchPick:4');await cmd('switchYes:4')
 await hear(partner)
 assert.deepEqual((await log()).map(x=>x.slice(0,2)),[[partner,true]])
 assert.equal(await page.evaluate(()=>game.b.actions),1)
 await wait(()=>game.player()&&!game.acting)
 await cmd('menu');await cmd('settings');await cmd('switch:autoCries')
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('pwt-options')).autoCries),false)
 await page.keyboard.press('Escape');await page.keyboard.press('Escape')
 await start(shift)
 await cmd('switch');await cmd('switchPick:4');await cmd('switchYes:4')
 await wait(()=>game.b.actions>=1&&!game.acting)
 assert.deepEqual(await log(),[])
 await page.reload();await ready()
 assert.equal(await page.evaluate(()=>game.settings.autoCries),false)
 await watch()
 await page.evaluate(()=>{game.settings.autoCries=true;game.settings.sound=true;game.audio.unlock();game.audio.toggle()})
 const {browserState}=await import('./browser-state.mjs')
 await start(browserState())
 await page.evaluate(()=>{
  game.c.box[3].held='Thunder Stone';game.b.bag['Thunder Stone']=game.c.bag['Thunder Stone']=2
  for(const m of game.c.box){m.level=7;m.xp=12}
  game.b.reason='Test victory';game.b.end='win';game.begin()
 })
 await is('result');await cmd('newEvolution:3:0');await cmd('evolveYes:0')
 await wait(()=>game.page==='evolution'&&!!game.viewer?.reveal)
 assert.equal(await current(),undefined)
 await hear(26)
 assert.ok(await page.evaluate(()=>game.viewer.reveal?.changed||!game.viewer.reveal))
 assert.deepEqual((await log()).map(x=>x.slice(0,2)),[[26,true]])
 const safeguards=await page.evaluate(()=>{
  const a=game.audio
  a.stopCry();a.settings.cries=0;a.cry(4);a.cry(1,true)
  a.settings.cries=.5;a.room={};a.cry(7);a.room=null
  Object.defineProperty(document,'hidden',{value:true,configurable:true})
  a.cry(25);a.cry(25,true);delete document.hidden
  a.settings.sound=false;a.cry(10,true)
  return !a.voice
 })
 assert.ok(safeguards)
 console.log('Partner choice, field, Pokédex, forced and manual send-outs, evolution timing, sound controls and reload passed.')
})

