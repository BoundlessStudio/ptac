const fs=require('node:fs')
require('./launch.cjs')(async({page,assert,snap,wait})=>{
 fs.mkdirSync('.work/motion',{recursive:true})
 const {field}=await import('./combat-fixture.mjs')
 const {b,u,g,v}=field({team:[122,13],enemy:[25]})
 u.i=48;g.i=50;v.i=17
 u.dir=g.dir=2
 await page.evaluate(async b=>{
  game.settings.reduced=true
  await game.start(b,{main:0,read:true},true)
  const f=game.stage
  for(const p of [f.view,f.pose])Object.assign(p,{angle:.22,pitch:.48,zoom:2.06,x:0,y:0})
  f.layout()
 },b)
 await wait(()=>game.ready&&game.stage.models.size===3)
 const actors=[u.uid,g.uid]
 const before=await page.evaluate(keys=>keys.map(k=>game.stage.models.get(k).root.position.toArray()),actors)
 await snap('motion/resting')
 for(const clip of ['melee','cast','hit','faint','victory','rest','idle']){
  const rows=await page.evaluate(({keys,clip})=>keys.map(k=>{
   const a=game.stage.models.get(k),origin=a.body.getObjectByName('Origin')||a.body.getObjectByName('origin')
   // Drive a complete gait, cross the real blending window, and freeze
   // the target pose while the renderer continues drawing normally.
   a.mixer.timeScale=1
   a.play('run',.55,true)
   a.update(.55)
   const at=()=>Math.hypot(origin.position.x,origin.position.z)*a.scale
   const shift=[at()]
   a.play(clip,.9)
   for(const dt of [.01,.035,.045,.05,.12,.15]){
    a.update(dt)
    shift.push(at())
   }
   a.mixer.timeScale=0
   return {dex:a.u.id,stride:a.stride,peak:Math.max(...shift),motion:a.motion}
  }),{keys:actors,clip})
  for(const row of rows){
   assert.equal(row.motion,clip)
   assert.ok(row.stride>0)
   assert.ok(row.peak<.0001,'#'+row.dex+' '+clip+' jumped '+row.peak+' tiles')
  }
  await snap('motion/'+clip)
  const pos=await page.evaluate(keys=>keys.map(k=>game.stage.models.get(k).root.position.toArray()),actors)
  assert.deepEqual(pos,before,clip+' moved a field actor')
 }
 console.log('Mr. Mime and Weedle stayed on their tiles in the WebGL battle renderer for all 14 run transitions.')
},1000,670)
