// Real GLB playback. Probe the executing walk and the restored anchor,
// including changes of terrain, waterline, disguise and camera orientation.
const fs=require('node:fs')
const dir='.work/kanto/acting'
fs.mkdirSync(dir,{recursive:true})
require('./launch.cjs')(async({page,assert,cmd,wait})=>{
 const {plainFight}=await import('./combat-fixture.mjs')
 const {act,battle}=await import('../src/combat.js')
 const {battlefields}=await import('../src/boards.js')
 const {moves}=await import('../src/rules.js')
 const {b}=plainFight({team:[25,9,6],enemy:[16,50,63],wild:true})
 b.mode='Expedition'
 await page.evaluate(async initial=>{
  game.suspended=true;game.autosave=false
  await game.start(initial,{main:0,read:true},true)
  const field=game.stage
  await Promise.all([...field.models.values()].map(a=>a.ready))
  window.checkStep=async spec=>{
   const {id,tiles=[],high=0,style,events,speed=1,reduced=false,forage}=spec
   const b=field.b
   field.settings.speed=speed;field.settings.reduced=reduced
   let free=0
   const u=b.units.find(x=>x.id===id),a=field.models.get(u.uid)
   for(const q of b.units){
    q.i=q===u?48:[12,14,16,19,21][free++]
    q.dir=q===u?1:0
    q.status={}
   }
   for(const t of b.tiles){t.kind=tiles.find(z=>z[0]===t.i)?.[1]||'grass';t.h=t.i===high?2:1}
   await field.sync()
   const path=spec.path||[48,37]
   const grass=field.garden.grass
   const originalVersions=new Map(grass.map(t=>[t.pos,t.pos.version]))
   let bend=0
   const before=structuredClone(b),asJSON=JSON.stringify(before)
   const trace=[],plays=[],added=[]
   const play=a.play
   a.play=(name,...args)=>{plays.push(name);return play(name,...args)}
   let sampling=true
   const begin=performance.now()
   const observe=event=>{
    const o=event.child
    if(o.name==='Footfall')added.push(...o.userData.surfaces)
    if(o.name==='Berry'||o.name.startsWith('Signal '))added.push(o.name)
   }
   field.scene.addEventListener('childadded',observe)
   const frame=()=>{
    if(!sampling)return
    for(const {pos,rest,start} of grass)if(pos.version!==originalVersions.get(pos)){
     bend=Math.max(bend,rest[22]-pos.array[start+22])
    }
    trace.push({t:Math.round(performance.now()-begin),m:a.motion,
     x:a.root.position.x,y:a.root.position.y,z:a.root.position.z,bank:a.show.rotation.z,
     scale:a.root.scale.y,display:a.show.scale.y,walk:a.walking||false,
     berry:!!field.scene.getObjectByName('Berry')})
    requestAnimationFrame(frame)
   }
   const walk={uid:u.uid,path,type:'walk',style}
   const acts=events?.map(e=>({...e,uid:u.uid}))||(forage?[{uid:u.uid,i:u.i,type:'response',pose:'eat',text:'Foraging'},
    walk,{uid:u.uid,i:path.at(-1),type:'instinct',text:'+2 EP',guard:false}]:[walk])
   u.i=path.at(-1);u.dir=3
   const resolved=JSON.stringify(b)
   frame()
   try{await field.animate(acts,undefined,undefined,before)}
   finally{
    sampling=false
    a.play=play
    field.scene.removeEventListener('childadded',observe)
   }
   const p=field.anchor(u)
   const gap=Math.hypot(p.x-a.root.position.x,p.z-a.root.position.z)
   return {trace,added,plays,gap,scale:a.root.scale.y,roll:a.show.rotation.z,bend,
    settledGrass:grass.every(({pos,rest,start})=>rest.every((v,j)=>v===pos.array[start+j])),
    pushedGrass:grass.some(({pos})=>originalVersions.get(pos)!==pos.version),
    disposed:!field.scene.getObjectByName('Footfall')&&!field.scene.getObjectByName('Berry'),
    unchanged:JSON.stringify(b)===resolved&&JSON.stringify(before)===asJSON,
    text:[...document.querySelectorAll('.wild-action')].map(n=>n.innerText)}
  }
 },b)
 const path=[48,37,26,27]
 const check=async(spec,pose,marks)=>{
  const r=await page.evaluate(s=>checkStep(s),spec)
  const stamp=JSON.stringify([spec,r.plays,r.added,r.gap,r.scale,r.roll])
  assert.ok(r.disposed&&r.unchanged&&r.gap<.0001&&Math.abs(r.scale-1)<.0001&&Math.abs(r.roll)<.0001,stamp)
  assert.ok(r.settledGrass,stamp)
  assert.ok(r.trace.length&&r.trace.every(row=>[row.y,row.x,row.z,row.bank,row.scale].every(Number.isFinite)),stamp)
  if(pose)assert.ok(r.plays.includes(pose),stamp)
  if(marks)assert.deepEqual(r.added,marks,stamp)
  console.log('Travel',spec.id,spec.style||pose,r.trace.length+' frames',r.plays.join('/'),r.added.join('/'))
  return r
 }
 for(const [id,name,pose]of [[50,'Dig'],[63,'Teleport'],[9,'Splash','spring']]){
  const {u,b}=plainFight({team:[id,1],enemy:[53,19]})
  u.moves=[name]
  assert.ok(act(b,moves[name],26))
  const r=await check({id,path:[48,26],events:b.events},pose,name==='Splash'?['grass']:[])
  const mid=r.trace.filter(f=>f.walk)
  assert.ok(mid.length)
  if(name==='Dig')assert.ok(Math.min(...mid.map(x=>x.display))<r.trace[0].display*.5)
  if(name==='Teleport')assert.ok(Math.min(...mid.map(x=>x.scale))<.5)
  if(name!=='Splash')assert.equal(r.pushedGrass,false)
  if(name==='Splash')assert.ok(Math.max(...mid.map(x=>x.y))>r.trace[0].y+.44)
 }
 const foot=await check({id:25},'walk',['grass'])
 assert.ok(foot.pushedGrass&&foot.bend>.012,'The moving model should bend the real blades, not just spawn a footfall')
 await check({id:25,path,tiles:[[37,'snow'],[26,'sand']]},'run',['snow','sand','grass'])
 const high=await check({id:25,high:37},'spring',['grass'])
 assert.ok(high.plays.includes('land'))
 await check({id:50,path},'run',['earth'])
 const crossing=await check({id:9,path,tiles:[[37,'water'],[26,'water']]},'swim',['splash','wake','emerge'])
 assert.equal(crossing.plays.at(-1),'run')
 await check({id:9,tiles:[[48,'water'],[37,'water']]},'paddle',['wake'])
 await check({id:25,path:[48,37,26]},'walk',['grass'])
 await check({id:25,path:[48,37,26],style:'push'},'flinch',['grass'])
 const flight=await check({id:6,path},'flight',[])
 assert.equal(flight.pushedGrass,false)
 assert.ok(flight.trace.some(x=>x.walk&&Math.abs(x.bank)>.004))
 await page.setViewportSize({width:390,height:844})
 const forage=await check({id:16,forage:true},'walk',['Berry'])
 assert.deepEqual(forage.plays.slice(0,2),['walk','eat'])
 assert.ok(forage.trace.some(x=>x.berry&&x.m==='eat'))
 assert.ok(forage.trace.every(x=>!x.walk||!x.berry))
 assert.ok(forage.text.some(s=>s.includes('Foraging · +2 EP')))
 await page.setViewportSize({width:844,height:390})
 const still=await check({id:16,forage:true,reduced:true,speed:2.5},null,[])
 assert.equal(still.pushedGrass,false)
 assert.ok(!still.trace.some(x=>x.berry||x.bank))
 assert.ok(!still.plays.includes('eat'))
 await check({id:25,path,speed:2.5},'run',['grass'])
 const alert=await page.evaluate(async()=>{
  const f=game.stage,b=f.b
  f.settings.speed=1
  const a=[...f.models.values()].find(a=>a.model===16)
  const enemy=b.units[0],u=a.u
  u.i=48;u.dir=0;enemy.i=46
  await f.sync()
  const history=[]
  for(const reduce of [false,true]){
   const old=structuredClone(b)
   old.units.find(x=>x.uid===u.uid).notice={tile:48,uid:enemy.uid,reason:'throw'}
   const steps=[],start=a.root.rotation.y,pos=a.root.position.clone()
   f.settings.reduced=reduce
   let active=true
   const record=()=>{
    if(!active)return
    steps.push({rot:a.root.rotation.y,pos:pos.distanceTo(a.root.position),facing:u.dir})
    requestAnimationFrame(record)
   }
   record()
   await f.animate([{uid:u.uid,i:48,type:'response',pose:'notice',text:'On alert'}],undefined,undefined,old)
   active=false
   history.push([Math.max(...steps.map(x=>Math.abs(x.rot-start))),steps.some(x=>x.pos>.001||x.facing!==0),Math.abs(a.root.rotation.y-start)])
  }
  return history
 })
 assert.ok(alert[0][0]>.42&&!alert[0][1]&&alert[0][2]<.001,JSON.stringify(alert))
 assert.deepEqual(alert[1],[0,false,0])
 console.log('Every route settled on the original center, with visual-only accents and no lingering scene nodes.')

 // This legal move once shrank Aerodactyl to 64% until it guarded east.
 // Watch both scene nodes throughout playback, including the turn in place.
 await page.setViewportSize({width:1366,height:768})
 const map=battlefields.find(m=>m.name==='Cinnabar Gym').id
 const gym=battle({team:[142],enemy:[79],level:32,seed:11,map,manual:true,wild:false})
 await page.evaluate(async b=>{
  game.settings.speed=1;game.settings.reduced=false
  await game.start(b,{kind:'sandbox'})
  const a=game.stage.models.get(b.units[0].uid)
  window.scaleTrace=[]
  const record=()=>{
   if(!window.scaleTrace)return
   window.scaleTrace.push({fixed:a.root.scale.toArray().every(v=>v===1)&&a.show.scale.toArray().every(v=>v===a.scale),
    walk:a.walking,turn:a.turning})
   requestAnimationFrame(record)
  }
  record()
  game.tileClick(b.tiles[16])
 },gym)
 await wait(()=>game.player()&&game.b.units[0].i===16)
 const stance=()=>page.evaluate(()=>{
  const f=game.stage,u=game.b.units[0],a=f.models.get(u.uid)
  return {i:u.i,dir:u.dir,lift:a.stance.lift,marker:a.ring.position.distanceTo(f.anchor(u)),scale:a.show.scale.x/a.scale}
 })
 const north=await stance()
 await cmd('guard');await cmd('face:0')
 await wait(()=>game.player()&&game.b.units[0].dir===0)
 const east=await stance()
 const trace=await page.evaluate(()=>{const frames=window.scaleTrace;delete window.scaleTrace;return frames})
 assert.deepEqual([north.i,north.dir,east.i,east.dir],[16,3,16,0])
 assert.deepEqual([north.marker,east.marker,north.scale,east.scale],[0,0,1,1])
 assert.ok(north.lift>0&&east.lift>0)
 assert.ok(trace.some(s=>s.walk)&&trace.some(s=>s.turn)&&trace.every(s=>s.fixed))
 console.log('Aerodactyl held full scale at Cinnabar Gym through the move and Guard turn across',trace.length,'frames.')

 for(const [name,id] of [['Ferry',131],['Air lift',142]]){
  const {b:after,u,g}=plainFight({team:[id,143],enemy:[79]})
  u.moves=[name]
  // Ferry targets a destination. Air lift targets a distant ally.
  if(name==='Air lift')g.i=26
  const before=structuredClone(after)
  assert.ok(act(after,moves[name],26,name==='Ferry'?g.uid:null))
  assert.notEqual(g.i,before.units[1].i)
  const ride=await page.evaluate(async({before,after})=>{
   await game.start(before,{kind:'sandbox'})
   const f=game.stage,[carrier,rider]=before.units.map(u=>f.models.get(u.uid))
   const frames=[]
   before.units.forEach((u,i)=>Object.assign(u,after.units[i]))
   const sample=()=>{
    if(!f.playing)return
    if(rider.walking)frames.push([carrier,rider].every(a=>a.root.scale.toArray().every(v=>v===1)&&a.show.scale.toArray().every(v=>v===a.scale)))
    requestAnimationFrame(sample)
   }
   const trip=f.animate(after.events)
   sample()
   await trip
   return {frames,landed:rider.ring.visible&&rider.ring.position.distanceTo(f.anchor(rider.u))<.001}
  },{before,after})
  assert.ok(ride.frames.length&&ride.frames.every(Boolean)&&ride.landed,name)
  console.log(name,'kept both Pokémon at full scale and restored the landing marker.')
 }
},1366,768,undefined,true)
