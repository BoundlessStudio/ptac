// Capture the live WebGL game and its HUD in Chrome. No effects are
// composited afterwards. Frame time drives the ordinary animation loop.
const fs=require('node:fs'),{spawnSync}=require('node:child_process')
const work='.work/combat/reel',fps=30
fs.mkdirSync(work,{recursive:true})
fs.mkdirSync('preview',{recursive:true})
const fmt=i=>work+'/'+String(i).padStart(5,'0')+'.jpg'
require('../tests/launch.cjs')(async({page,assert,ready})=>{
 const {riverSetup,customBattle}=await import('../src/challenges.js')
 const {storyline}=await import('../src/story.js')
 const {riverSteps}=await import('../src/lesson.js')
 const start=Date.parse('2026-12-14T14:00:00Z')
 await page.clock.install({time:new Date(start)})
 await page.reload()
 await ready()
 await page.clock.pauseAt(new Date(start+20000))
 const sounds=[],chapters={}
 let n=0
 const cue=type=>{sounds.push({time:n/fps,type})}
 const mark=label=>{chapters[label]=n;console.log(n,label)}
 const frame=async()=>{
  const ms=Math.round((n+1)*1000/fps)-Math.round(n*1000/fps)
  await page.clock.runFor(ms)
  await page.screenshot({type:'jpeg',quality:96,path:fmt(n),timeout:12000})
  n++
 }
 const shot=async(frames,animate)=>{
  for(let i=0;i<frames;i++){
   if(animate)await animate(i/frames)
   await frame()
  }
 }
 const camera=async data=>page.evaluate(data=>{
  const f=game.stage
  Object.assign(f.pose,data);Object.assign(f.view,data);f.layout()
 },data)
 const snapshot=name=>page.screenshot({type:'png',path:'preview/'+name+'.png'})
 const dispatch=cmd=>page.evaluate(name=>game.dispatch(name),cmd)
 const smooth=t=>t*t*(3-2*t)
 await page.evaluate(()=>{game.settings.sound=true;game.paint()})
 await snapshot('sunbrook-bridge')
 mark('Sunbrook')
 await shot(97,t=>camera({angle:.507+smooth(t)*3.44,pitch:.58-.16*Math.sin(t*Math.PI),zoom:1+.13*Math.sin(t*Math.PI)}))
 await page.evaluate(q=>game.conversation(q.talk,'enterBattle',q.title),storyline[0])
 await page.clock.runFor(100)
 mark('Tamsin');cue('tick')
 await shot(67);await snapshot('river-courier')
 await page.evaluate(()=>{game.c.hour=10;game.world()})
 await page.clock.runFor(160)
 mark('Day');cue('tick')
 await shot(42);await snapshot('world-map')
 await page.evaluate(()=>{game.c.hour=22;game.world()})
 await page.clock.runFor(160)
 mark('Night');cue('tick')
 await shot(47);await snapshot('world-night')
 const b=customBattle(riverSetup())
 await page.evaluate(async b=>{game.settings.speed=.7;await game.start(b,{kind:'sandbox'})},b)
 await camera({angle:.48,pitch:.59,zoom:1.14})
 await page.clock.runFor(300)
 mark('River lesson')
 await shot(26)
 for(const [index,step] of riverSteps.entries()){
  assert.equal(await page.evaluate(()=>game.b.lesson),index)
  await dispatch('lessonAim')
  await page.clock.runFor(120)
  mark(step[1]+' preview');cue('tick')
  await shot(index<2?34:23)
  if(index<2)await snapshot(index?'chain-preview':'surf-preview')
  mark(step[1])
  const cast=n
  cue(['Water','Electric','Water','Grass','Fire'][index])
  await page.evaluate(()=>{game.reelAction=game.dispatch('confirm')})
  while(await page.evaluate(()=>game.acting)){
   assert.ok(n-cast<140,'Stalled '+step[1])
   await frame()
   if(index===0&&n-cast===25)await snapshot('surf')
   if(index===1&&n-cast===32)await snapshot('electric-current')
   if(index===2&&n-cast===53)await snapshot('ferry')
   if(index===3&&n-cast===33)await snapshot('vines')
   if(index===4&&n-cast===23)await snapshot('flamethrower')
  }
  await page.evaluate(()=>game.reelAction)
  await shot(11)
 }
 assert.equal(await page.evaluate(()=>game.page),'lessonComplete')
 await dispatch('lessonEnd')
 mark('Crossing')
 await shot(57,t=>camera({angle:.48-.64*smooth(t),pitch:.59+.1*smooth(t),zoom:1.14-.2*smooth(t)}))
 // Schedule the game's own score, instrument voices and elemental sounds
 // on an offline audio clock. Capture never changes system volume.
 const audio=await page.evaluate(async({duration,sounds})=>{
  const offline=new OfflineAudioContext(2,Math.ceil(44100*duration),44100)
  let now=0
  const ctx=new Proxy(offline,{get(target,key){
   if(key==='state')return 'running'
   if(key==='currentTime')return now
   const prop=target[key]
   return typeof prop==='function'?prop.bind(target):prop
  }})
  const online=window.AudioContext
  try{
   window.AudioContext=class{constructor(){return ctx}}
   const player=new game.audio.constructor({sound:true,music:.36,effects:.59,cries:.59,ui:.59})
   // Carry the practice tune over the quick map and camera cuts.
   player.setScene('lesson')
   player.unlock();clearInterval(player.timer)
   await player.player.ready
   for(now=0;now<duration;now+=.02)player.score()
   for(const s of sounds){now=s.time+.09;player.fx(s.type);await player.signal?.ready}
   player.master.gain.setTargetAtTime(0,duration-.58,.13)
   const result=await offline.startRendering(),data=[result.getChannelData(0),result.getChannelData(1)]
   const samples=new Int16Array(data[0].length*2)
   for(let j=0;j<samples.length;j++)samples[j]=Math.round(Math.max(-1,Math.min(1,data[j%2][j>>1]))*32766)
   const bytes=new Uint8Array(samples.buffer),parts=[]
   for(let i=0;i<bytes.length;i+=8192)parts.push(String.fromCharCode(...bytes.subarray(i,i+8192)))
   return btoa(parts.join(''))
  }finally{window.AudioContext=online}
 },{duration:n/fps,sounds})
 fs.writeFileSync(work+'/music.pcm',Buffer.from(audio,'base64'))
 fs.writeFileSync(work+'/index.json',JSON.stringify({n,fps,chapters,sounds},null,2))
 const args=['-loglevel','error','-y','-framerate',String(fps),'-i',work+'/%05d.jpg','-f','s16le','-ar','44100','-ac','2','-i',work+'/music.pcm',
  '-frames:v',String(n),'-c:v','libx264','-crf','16','-preset','fast','-pix_fmt','yuv420p','-af','volume=8dB,alimiter=limit=.82:attack=4:release=90:level=false:latency=1','-c:a','aac','-b:a','224k','-movflags','+faststart','preview/tactics.mp4']
 const proc=spawnSync('ffmpeg',args,{stdio:'inherit',windowsHide:true})
 assert.equal(proc.status,0)
 console.log('Rendered',n,'frames at',fps,'fps')
},1600,900)
