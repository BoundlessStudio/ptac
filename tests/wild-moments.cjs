// Run paid turns from the real AI through the actual desktop player.
// Use real model tracks and watch for a visible beat BEFORE the walk/cast.
const fs=require('node:fs')
const out='.work/kanto/wild-reactions'
fs.mkdirSync(out,{recursive:true})
require('./launch.cjs')(async({page,assert})=>{
 const {moment,examples}=await import('./wild-moments.mjs')
 const rows=[]
 for(const [id,state,pose,text] of examples){
  const {before,b,uid}=moment(id,state)
  const events=b.events.splice(0)
  const key=id+'-'+(state||pose)
  const setup=await page.evaluate(async initial=>{
   game.suspended=true;game.autosave=false
   await game.start(structuredClone(initial),{main:0,read:true},true)
   const f=game.stage
   await Promise.all([...f.models.values()].map(a=>a.ready))
   game.acting=true;game.mode='none';game.hud.innerHTML=''
   f.cells('acting')
   return [...f.models.values()].map(a=>a.model)
  },before)
  assert.ok(setup.includes(id),key)
  const test=async(speed,reduced,snap=false)=>{
   const check=await page.evaluate(async({before,b,events,uid,pose,text,speed,reduced,snap})=>{
    const f=game.stage
    Object.assign(f.b,structuredClone(before))
    f.settings.speed=speed;f.settings.reduced=reduced
    await f.sync()
    await Promise.all([...f.models.values()].map(a=>a.ready))
    const a=f.models.get(uid)
    const plays=[]
    const start=performance.now(),old=a.play
    let seen=false,frameCount=0,readable=false,anchored=true,position=false,alive=true,presented=false
    const origin=a.root.position.clone(),tilt=a.show.rotation.x
    const phaseStart=a.root.rotation.y
    const acting=f.b
    const oldList=acting.units
    Object.assign(acting,structuredClone(b))
    for(const u of oldList)Object.assign(u,acting.units.find(x=>x.uid===u.uid))
    acting.units=oldList
    const snapshot=JSON.stringify(f.b)
    let trace=[]
    a.play=(name,...args)=>{
     const clip=old(name,...args)
     plays.push({name,ms:Math.round(performance.now()-start),track:clip?.getClip().name})
     return clip
    }
    const update=()=>{
     if(!alive)return
     const node=document.querySelector('.field-receipt[data-actor="'+uid+'"]')
     const now=Math.round(performance.now()-start)
     if(node?.textContent.includes(text)){
      seen=true
      const r=node.getBoundingClientRect()
      if(node.getAttribute('aria-label')?.includes(a.u.name)&&r.width>0&&r.height>0&&r.top>=0&&r.left>=0&&r.right<=innerWidth+.5&&r.bottom<=innerHeight+.5)readable=true
     }
     const pre=!a.walking&&!plays.some(x=>!['notice','snarl','look','curious','shake','windup','nap'].includes(x.name))
     if(pre||pose==='nap'&&a.motion==='nap'&&!a.walking){
      frameCount++
      const brace=Math.abs(a.show.rotation.x-tilt)
      const turning=Math.abs(a.root.rotation.y-phaseStart)
      const visible=brace>.01||turning>.03||(a.motion!=='idle'&&plays.some(p=>p.name===pose))
      if(visible){
       if(pose!=='nap'&&Math.hypot(a.root.position.x-origin.x,a.root.position.z-origin.z)>.002)anchored=false
       presented=true
      }
      if(trace.length<5)trace.push([now,a.motion,brace.toFixed(2),turning.toFixed(2)])
     }
     requestAnimationFrame(update)
    }
    window.reactionStarted=false
    requestAnimationFrame(update)
    const playing=f.animate(events,undefined,undefined,before)
    window.reactionStarted=true
    await playing
    await new Promise(r=>requestAnimationFrame(r))
    alive=false
    a.play=old
    const current=f.models.get(uid)
    if(current){
     await current.ready
     const p=f.anchor(current.u)
     position=Math.hypot(p.x-current.root.position.x,p.z-current.root.position.z)<.01&&!current.turning
    }
    return {plays,seen,readable,presented,anchored,frameCount,position,trace,same:JSON.stringify(f.b)===snapshot,
     ms:Math.round(performance.now()-start),tilt:Math.abs(tilt-a.show.rotation.x)}
   },{before,b,events,uid,pose,text,speed,reduced,snap})
   rows.push({key,pose,speed,reduced,...check})
   return check
  }
  // Sample the ordinary speed in desktop play. The test for accelerated
  // and reduced motion reuses the same command and actor.
  const normal=test(1,false,true)
  await page.waitForFunction(()=>window.reactionStarted)
  await page.waitForTimeout(state==='nap'?754:108)
  await page.screenshot({path:out+'/'+key+'.png'})
  const sample=await normal
  console.log(key,sample.seen,sample.readable,sample.presented,sample.frameCount,sample.position,sample.same,sample.plays.map(p=>p.name+'@'+p.ms).join('/'))
  await page.evaluate(()=>window.reactionStarted=false)
  if(id===104||id===130||id===54){
   await test(2,false)
   await test(1,true)
  }
  await page.evaluate(()=>window.reactionStarted=false)
 }
 fs.writeFileSync(out+'/results.json',JSON.stringify(rows,null,1))
 for(const r of rows){
  const where=JSON.stringify(r)
  assert.ok(r.seen&&r.readable&&r.position&&r.same&&r.tilt<1e-5,where)
  if(r.pose==='nap'){
   const n=r.plays.findIndex(q=>q.name==='nap')
   assert.ok(n>r.plays.findIndex(q=>q.name==='run')&&n>=0,where)
  }
  if(!r.reduced)assert.ok(r.presented&&r.anchored&&r.frameCount>0,where)
  else assert.ok(!r.presented,where)
 }
},1366,768)
