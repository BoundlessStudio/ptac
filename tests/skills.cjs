const fs=require('node:fs')
const path=require('node:path')
const dir='.work/combat/skills'
fs.mkdirSync(dir,{recursive:true})
require('./launch.cjs')(async({page,wait,assert,cmd})=>{
 const {moves,types}=await import('../src/rules.js')
 const {createMon,getLearn}=await import('../src/roster.js')
 const {moveScene}=await import('../tools/move-scenes.mjs')
 const {choreography}=await import('../src/skill-style.js')
 const {riverSetup,customBattle}=await import('../src/challenges.js')
 const {area}=await import('../src/combat.js')
 const field=customBattle(riverSetup())
 await cmd('menu');await cmd('modes');await cmd('gameMode:sandbox')
 await page.evaluate(async b=>{
  await game.start(b,{kind:'sandbox'})
  const f=game.stage
  f.view.zoom=f.pose.zoom=1.41
  f.view.angle=f.pose.angle=.41
  f.layout()
 },field)
 await wait(()=>game.ready&&game.stage.models.size===8)
 const watched=new Set(['Solar Beam','Ice Beam','Hyper Beam','Tri Attack','Splash','Surf','Ferry','Hydro Pump','Whirlpool','Thunderbolt','Thunder','Flamethrower','Ember','Fire Blast','Vine Wall','Razor Leaf','Vine Whip','Blizzard','Wish','Future Sight','Shadow Ball','Bite','Hypnosis','Teleport','Dragon Breath','Metal Claw','Tackle','Gust','Sludge Wave','Rock Slide','Earthquake','Sleep Powder','Reflect','String Shot','Rain Dance','Bubble','Quick Attack','Sing','Tri Attack','Power Whip','Thunder Wave','Rock Wall','Rock Wall'])
 const list=[],elements=new Set(),before=await page.evaluate(()=>game.stage.scene.children.length)
 for(const m of Object.values(moves)){
  // The gallery needs a real legal actor, even for late unlocks. Resolve
  // the actual command before testing the renderer's common staging field.
  const scene=moveScene(m.name)
  assert.ok(getLearn(createMon(scene.id,scene.b.units[0].level)).includes(m.name))
  assert.equal(scene.ev.element,m.type,m.name)
  elements.add(scene.ev.element)
  const actor=field.units.find(u=>u.id===({Fire:6,Water:9,Grass:3,Electric:25,Ghost:94}[m.type]||9))
  const aim=field.tiles[m.r===0?actor.i:m.target==='ally'?58:m.r===1?48:m.name==='Vine Wall'?39:51]
  const ev={uid:actor.uid,i:actor.i,to:aim.i,name:m.name,element:m.type,cells:area(field,actor,m,aim).map(t=>t.i)}
  const style=choreography(ev)
  assert.equal(scene.s.style,style.style,m.name)
  list.push({ev,style})
 }
 assert.equal(list.length,192)
 assert.deepEqual(elements,new Set(types))
 // The game passes the cast's element to Sound.fx. Sample the actual
 // synth offline so this sweep makes no sound and needs no device access.
 const routing=await page.evaluate(async elements=>{
  const bad=[]
  for(const type of elements){
   const ctx=new OfflineAudioContext(2,16000,16000)
   const audio=new game.audio.constructor({sound:true,effects:1,ui:1,music:1,cries:1})
   audio.ctx=ctx
   audio.noise=ctx.createBuffer(1,16000,16000)
   audio.noise.getChannelData(0).fill(.25)
   const mix=ctx.createChannelMerger(2)
   mix.connect(ctx.destination)
   for(const key of ['gameEffects','music','ui','cries']){
    audio[key]=ctx.createGain()
    audio[key].connect(mix,0,key==='gameEffects'?0:1)
   }
   audio.fx(type)
   audio.settings.effects=0
   audio.gameEffects=audio.ui
   audio.fx(type)
   const samples=await ctx.startRendering()
   const level=channel=>samples.getChannelData(channel).reduce((peak,v)=>Math.max(peak,Math.abs(v)),0)
   if(!(level(0)>.01)||level(1)!==0)bad.push(type)
  }
  return bad
 },[...elements])
 assert.deepEqual(routing,[])
 console.log('All',elements.size,'types produced Effects audio and respected mute.')
 const snapshots=process.env.SKILL_SHOTS==='all'?list:list.filter(({ev})=>process.env.SKILL_SHOTS?.includes('|')?process.env.SKILL_SHOTS.split('|').includes(ev.name):watched.has(ev.name))
 const checks=await page.evaluate(async list=>{
  const f=game.stage,bad=[]
  const first=f.gfx.info.memory.geometries
  const frame=()=>new Promise(requestAnimationFrame)
  for(const {ev,style} of list){
   await f.castFX(ev,style.duration,async(ms,animate)=>{
    const g=f.scene.children.find(obj=>obj.name==='Skill · '+ev.name)
    if(!g?.children.length)throw Error('Missing choreography '+ev.name)
    if(g.visible)bad.push(ev.name+' visible before its first pose')
    for(const t of [0,.19,style.impact,.52,.83,1]){
     animate(t)
     if(t===style.impact||t===.52)await frame()
     g.traverse(o=>{
      if(!o.isMesh&&!o.isSprite)return
      const values=[...o.position.toArray(),...o.scale.toArray(),...o.quaternion.toArray(),o.material.opacity]
      if(!values.every(Number.isFinite))bad.push(ev.name+' transform')
      for(const attr of Object.values(o.geometry?.attributes||{})){
       if(!attr.array.every(Number.isFinite))bad.push(ev.name+' geometry')
      }
      const fade=o.material.uniforms?.opacity?.value
      if(fade!==undefined&&!(fade>=0&&fade<=1))bad.push(ev.name+' opacity')
      if(o.instanceMatrix&&!o.instanceMatrix.array.every(Number.isFinite))bad.push(ev.name+' instances')
     })
    }
   })
   if(f.skillLight.intensity!==0||f.skillLight.userData.cast!=null)bad.push(ev.name+' light')
   if(f.scene.children.some(o=>o.name.startsWith('Skill · ')))bad.push(ev.name+' cleanup')
  }
  return {first,after:f.gfx.info.memory.geometries,bad,count:f.scene.children.length}
 },list)
 console.log('Rendered',list.length,'skills with',new Set(list.map(q=>q.style.style)).size,'motion families.',checks)
 assert.deepEqual(checks.bad,[])
 assert.equal(before,checks.count)
 assert.ok(checks.after<=checks.first+2)
 // Reactions can overlap successive casts. Old cleanup must never take a
 // newer cast's light, reset a new pose or leave a nudge on the model.
 const lifecycle=await page.evaluate(async()=>{
  const f=game.stage,a=f.models.get(1),lamp=f.skillLight
  const original=a.show.position.clone(),root=a.root.position.clone(),state=JSON.stringify(game.b)
  const anim=(name,element,to=48)=>({uid:1,i:47,name,element,to,cells:[to]})
  const tackle=anim('Tackle','Normal')
  const first=anim('Flamethrower','Fire',51),second=anim('Hydro Pump','Water',51)
  const play=(ev,cb)=>f.castFX(ev,500,(_,tick)=>cb(tick))
  const reset=()=>a.show.position.equals(original)&&a.root.position.equals(root)&&!a.show.userData.shift
  const lit=()=>lamp.intensity>0&&Number.isFinite(lamp.intensity)
  const clean=()=>!lamp.intensity&&lamp.userData.cast==null&&reset()&&
   !f.scene.children.some(o=>o.name.startsWith('Skill · '))
  const expect=(test,reason)=>{if(!test)throw new Error(reason)}
  const reduced=f.settings.reduced
  f.settings.reduced=false
  const hold=(ev,step)=>{
   let advance,release
   const done=play(ev,fn=>new Promise(resolve=>{advance=fn;release=resolve;fn(step)}))
   return {advance,finish:async()=>{release();await done}}
  }
  const fire=hold(first,.35)
  expect(lit(),'missing flame light')
  const water=hold(second,.31)
  const id=lamp.userData.cast,brightness=lamp.intensity
  expect(lit(),'missing water light')
  fire.advance(.66);await fire.finish()
  expect(lamp.userData.cast===id&&lamp.intensity===brightness,'late cleanup stole the new light')
  await water.finish()
  expect(clean(),'effects survived their cast')
  const hit=hold(tackle,.32),pos=a.show.position.clone()
  expect(pos.distanceTo(original)>.1&&a.root.position.equals(root),'lunge must move only the displayed pose')
  const next=hold(tackle,.32)
  hit.advance(.78);await hit.finish()
  expect(a.show.position.equals(pos),'overlapping attacks accumulated offsets or lost the new pose')
  await next.finish()
  expect(clean(),'did not restore pose')
  const cancel=new Error('cancel')
  try{
   await play(tackle,tick=>{tick(.32);throw cancel})
   throw new Error('did not propagate cancellation')
  }catch(e){if(e!==cancel)throw e}
  expect(clean(),'interruption left the display offset')
  f.settings.reduced=true
  await play(tackle,tick=>{tick(.32);expect(!lit()&&reset(),'reduced motion attack moved the model')})
  await play(first,tick=>{tick(.33);expect(!lit(),'cast lit a reduced motion scene')})
  f.settings.reduced=reduced
  const old=hold(first,.24)
  f.fxToken++
  old.advance(.39)
  expect(!f.scene.children.some(o=>o.name.startsWith('Skill · ')&&o.visible),'invalidated effect remained visible')
  await old.finish()
  expect(clean()&&JSON.stringify(game.b)===state,'cast altered the board or left effects behind')
  return 'Light ownership, stance, cancellation, reduced motion and board state checked.'
 })
 console.log(lifecycle)
 if(process.env.SKILL_SHOTS)for(const {ev,style} of snapshots){
  const x=['shield','glow','hymn','sleep','twine','frost','breach','rock','swirl','weather'].includes(style.style)?.64:
    ['seeds','jet','falling','stars','cinder','wind','arc','wisp'].includes(style.style)?.327:
    style.style==='crest'?.442:style.style==='hop'?.869:style.style==='beam'?.48:.408
  await page.evaluate(async({ev,style,x})=>{
   const f=game.stage
   let started
   const stop=new Promise(done=>game.resumeTest=done)
   const start=new Promise(done=>started=done)
   game.skillTest=f.castFX(ev,style.duration,async(ms,at)=>{
    at(x);started();await stop
   })
   await start
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  },{ev,style,x})
  await page.screenshot({path:path.join(dir,ev.name+'.png'),clip:{x:228,y:147,width:866,height:492}})
  await page.evaluate(async()=>{game.resumeTest();await game.skillTest})
 }
},1320,810)
