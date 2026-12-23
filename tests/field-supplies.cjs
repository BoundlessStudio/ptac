// Exercise real paid commands and their recipient identifiers on the live rig.
require('./launch.cjs')(async({page,assert})=>{
 const {plainFight}=await import('./combat-fixture.mjs')
 const {act,itemMove,useReserveMedicine}=await import('../src/combat.js')
 const {medicines:battleSupplies}=await import('../src/combat.js')
 const setup=(name,reserve=false,sleep=false)=>{
  const {b,u,g,v,observer}=plainFight({team:[25,9,6],enemy:[19,7],fieldLimit:2,wild:true})
  b.mode='Expedition'
  b.bag[name]=1
  g.hp=name==='Revive'?0:125
  if(sleep)g.status.sleep=2
  if(name==='Full Heal'||name==='Full Restore')g.status.poison=1
  if(name==='Ether')g.energy=1
  if(reserve){observer.i=g.i;observer.hp=100}
  const dest=name==='Eject Button'?37:['Winged Boots','Siren Song'].includes(name)?u.i:
   ['Slow Smoke','Fluffy Tail'].includes(name)?v.i:g.i
  const before=structuredClone(b)
  const success=reserve?useReserveMedicine(b,observer.uid,name):act(b,itemMove(name),dest)
  assert.ok(success,name)
  const cast=b.events.find(e=>e.type==='cast')
  return {before,b,cast}
 }
 const first=setup('Potion')
 await page.evaluate(async b=>{
  game.suspended=true;game.autosave=false
  await game.start(b,{main:0,read:true},true)
  const f=game.stage
  const sync=f.syncActor.bind(f)
  const watch=a=>{
   if(!a||a.recording)return
   a.recording=true
   for(const method of ['play','gesture']){
    const run=a[method]
    a[method]=(name,...args)=>{
     window.calls.push([a.u.uid,method,name])
     return run(name,...args)
    }
   }
  }
  window.calls=[]
  f.syncActor=async(...args)=>{
   const a=await sync(...args)
   watch(a)
   return a
  }
  const animate=Element.prototype.animate
  Element.prototype.animate=function(...args){
   if(this.dataset.partyUid)window.calls.push([Number(this.dataset.partyUid),'portrait','pulse'])
   return animate.apply(this,args)
  }
  window.checkSupply=async({before,b,reduced})=>{
   f.settings.speed=2;f.settings.reduced=reduced
   Object.assign(f.b,structuredClone(before))
   await f.sync()
   await Promise.all([...f.models.values()].map(a=>a.ready))
   const units=f.b.units
   for(const u of units)Object.assign(u,b.units.find(v=>v.uid===u.uid))
   Object.assign(f.b,b,{units})
   const saved=JSON.stringify(f.b)
   window.calls=[]
   await f.animate(b.events,undefined,undefined,before)
   return {calls:window.calls,models:[...f.models.keys()],unchanged:saved===JSON.stringify(f.b),
    clean:!f.scene.children.some(o=>o.name.startsWith('Skill · '))}
  }
 },first.before)
 const check=async(spec,reduced=false)=>{
  const result=await page.evaluate(s=>checkSupply(s),{...spec,reduced})
  const {cast}=spec
  assert.ok(result.unchanged&&result.clean,cast.name)
  const given=result.calls.filter(c=>c[0]===cast.uid)
  if(!reduced){
   assert.ok(given.some(c=>c[2]==='give'),cast.name)
   assert.ok(!given.some(c=>['cast','melee','strike','release'].includes(c[2])))
  }else assert.ok(!result.calls.some(c=>c[1]==='gesture'))
  return result
 }
 for(const name of battleSupplies){
  const spec=setup(name),{calls}=await check(spec)
  for(const uid of spec.cast.recipients||[spec.cast.recipient]){
   if(uid!==spec.cast.uid)assert.ok(calls.some(c=>c[0]===uid&&c[1]==='gesture'),name+' '+JSON.stringify(calls))
  }
  if(name==='Revive')assert.ok(calls.some(c=>c[0]===2&&c[2]==='rise'),JSON.stringify(calls))
  if(name==='Eject Button')assert.ok(calls.some(c=>c[0]===1&&c[2]==='land'))
  console.log(name,calls.map(([id,,key])=>id+' '+key).join(', '))
 }
 const sleeping=await check(setup('Potion',false,true))
 assert.ok(!sleeping.calls.some(c=>c[0]===2))
 const reserve=await check(setup('Potion',true))
 assert.ok(!reserve.models.includes(3))
 assert.ok(reserve.calls.some(c=>c[0]===3&&c[1]==='portrait'),JSON.stringify(reserve))
 assert.ok(!reserve.calls.some(c=>c[0]===2))
 await check(setup('Ether'),true)
 console.log('All available medicines, sleep, reserve with an occupied last tile and reduced motion passed.')
},1366,768)
