// Capture the opening (including the automatically timed prologue), the
// guided lesson and Chapter 1 directly from the browser build. Use a new
// browser profile, a steady game clock, and the actual game audio graph.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {resolve}=require('node:path')
const fs=require('node:fs')
const {spawnSync}=require('node:child_process')
const finale=process.argv.includes('--finale')
const movie=finale?'finale':'opening'
const timing=process.argv.includes('--timing')
const folder='.work/'+movie+'/reel',fps=30,rate=44100
fs.mkdirSync(folder,{recursive:true})
fs.mkdirSync('preview',{recursive:true})
async function run(){
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
 const page=await browser.newPage({viewport:{width:1600,height:900},offline:true})
 const errors=[]
 page.on('pageerror',err=>errors.push(err.message))
 page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
 try{
  const start=Date.parse('2026-12-14T13:20:00Z')
  await page.clock.install({time:new Date(start)})
  await page.clock.pauseAt(new Date(start+20000))
  await page.addInitScript(rate=>{
   const audio=new OfflineAudioContext(2,rate*98,rate)
   let time=performance.now()
   window.startTake=()=>{time=performance.now()}
   const ctx=new Proxy(audio,{get(target,key){
    if(key==='state')return 'running'
    if(key==='currentTime')return (performance.now()-time)/1000
    const prop=target[key]
    return typeof prop==='function'?prop.bind(target):prop
   }})
   window.AudioContext=class{constructor(){return ctx}}
   window.renderAudio=()=>audio.startRendering()
   // Keep compositor-driven captions in sync with the WebGL animation clock.
   const ages=new WeakMap()
   window.frameStatus=()=>{
    window.cinematography?.()
    const t=performance.now()
    for(const anim of document.getAnimations()){
     if(!ages.has(anim)){
      const paused=anim.playState==='paused'
      ages.set(anim,{t,paused});anim.pause()
     }
     const state=ages.get(anim)
     anim.currentTime=state.paused?0:t-state.t
    }
    return {track:game.audio.player?.current?.song.id,zero:game.audio.player?.zero,page:game.page,n:game.storyIndex,loading:!!game.entering,acting:!!game.acting,lesson:game.b?.lesson,mode:game.mode,chapter:game.ctx?.main,phase:game.b?.units.find(v=>v.boss)?.phase,seconds:game.audio.ctx?.currentTime,end:game.b?.end}
   }
  },rate)
  await page.goto(pathToFileURL(resolve('index.html')).href+'#test',{waitUntil:'domcontentloaded'})
  let n=0,st
  const markers=[]
  const mark=name=>{markers.push({name,frame:n});console.log('Frame',n,name)}
  const frame=async()=>{
   await page.clock.runFor(Math.round((n+1)*1000/fps)-Math.round(n*1000/fps))
   st=await page.evaluate(()=>window.frameStatus())
   if(errors.length)throw Error(errors.join(' '))
   if(!timing||n%150===0)await page.screenshot({type:'jpeg',quality:94,path:folder+'/'+String(n).padStart(5,'0')+'.jpg'})
   n++
  }
  const shot=async count=>{for(let i=0;i<count;i++)await frame()}
  async function until(fn,max=180){
   let i=0
   while(!fn(st)){
    if(i++>=max)throw Error('Timed out '+JSON.stringify(st)+' at '+n)
    await frame()
   }
  }
  const click=async action=>{
   await page.evaluate(name=>{
    const el=document.querySelector('button[data-act="'+name+'"]')
    if(!el||el.disabled)throw Error('Missing button '+name)
    el.click()
   },action)
   await frame()
  }
  if(finale)await require('./finale-take.cjs')({page,shot,click,until,frame,mark,status:()=>st})
  else{
  mark('Loading')
  await frame()
  await until(s=>s.page==='title'&&!s.loading)
  mark('Main menu')
  await shot(19);await click('titleSound');await shot(203)
  const downbeat=st.zero
  assert.equal(st.track,'route209')
  await click('firstGame');await click('beginJourney')
  for(const [i,name] of ['Eight gates','Millboat','Pikachu','Tamsin'].entries()){
   await until(s=>s.page==='prologue'&&s.n===i,325)
   mark(name)
   assert.equal(st.zero,downbeat)
   await shot(84)
  }
  await until(s=>!s.loading&&s.lesson===0,300)
  mark('River lesson')
  for(let i=0;i<5;i++){
   assert.equal(st.lesson,i)
   await shot(i===0?95:76)
   await click('lessonAim')
   assert.equal(st.mode,'aim')
   await shot(i<2?61:41)
   mark('Move '+(i+1))
   await click('confirm')
   await until(s=>!s.acting&&s.lesson===i+1)
  }
  assert.equal(st.page,'lessonComplete')
  assert.equal(st.zero,downbeat);assert.equal(st.track,'route209')
  mark('Lesson complete')
  await shot(87)
  await click('finishMode')
  await until(s=>s.chapter===0&&!s.acting&&s.mode==='move')
  assert.equal(st.track,'wild')
  mark('Chapter 1')
  await shot(240)
  }
  if(timing)return
  assert.ok(n<98*fps)
  const pcm=await page.evaluate(async({n,fps,rate})=>{
   game.audio.master.gain.setTargetAtTime(0,n/fps-.72,.15)
   const rendered=await window.renderAudio()
   const stereo=[rendered.getChannelData(0),rendered.getChannelData(1)]
   const clipped=new Int16Array(Math.round(n*rate/fps)*2)
   for(let i=0;i<clipped.length;i++)clipped[i]=Math.round(Math.min(1,Math.max(-1,stereo[i%2][i>>1]))*32766)
   const bytes=new Uint8Array(clipped.buffer),parts=[]
   for(let i=0;i<bytes.length;i+=8192)parts.push(String.fromCharCode(...bytes.subarray(i,i+8192)))
   return btoa(parts.join(''))
  },{n,fps,rate})
  fs.writeFileSync(folder+'/music.pcm',Buffer.from(pcm,'base64'))
  fs.writeFileSync(folder+'/index.json',JSON.stringify({n,fps,markers},null,2))
  const render=spawnSync('ffmpeg',['-loglevel','error','-y','-framerate',String(fps),'-i',folder+'/%05d.jpg','-f','s16le','-ar',String(rate),'-ac','2','-i',folder+'/music.pcm','-frames:v',String(n),'-c:v','libx264','-threads','6','-crf','18','-preset','fast','-pix_fmt','yuv420p','-af','volume=8dB,alimiter=limit=.82:attack=4:release=90:level=false:latency=1','-c:a','aac','-b:a','224k','-movflags','+faststart','preview/'+movie+'.mp4'],{stdio:'inherit',windowsHide:true})
  assert.equal(render.status,0)
  console.log('Captured',n,'frames ·',n/fps,'seconds')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

