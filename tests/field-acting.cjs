// Playback on the real renderer, including the phone camera and actual
// per-species banks. No WebGL stubs, sprite substitutes or network fallback.
const fs=require('node:fs')
const dir='.work/kanto/acting'
fs.mkdirSync(dir,{recursive:true})
const pre=page=>page.addInitScript(()=>{
 localStorage.setItem('pwt-options',JSON.stringify({quality:'Balanced',speed:1,reduced:false,sound:false}))
})
require('./launch.cjs')(async({page,wait,assert})=>{
 const {plainFight}=await import('./combat-fixture.mjs')
 const {act,wait:guard,where,itemMove}=await import('../src/combat.js')
 const {moves}=await import('../src/rules.js')
 const {captureMoment}=await import('../src/catch-feedback.js')
 const shots=async name=>{
  await page.screenshot({path:dir+'/'+name+'.png',animations:'allow'})
 }
 await page.evaluate(()=>{
  game.autosave=false
  game.auto=false
  window.viewField=async(b,ctx={main:0,read:true},settings={})=>{
   clearTimeout(game.autoTimer)
   Object.assign(game.settings,{speed:1,reduced:false},settings)
   await game.start(b,ctx,true)
   clearTimeout(game.autoTimer)
   const f=game.stage
   Object.assign(f.settings,game.settings)
   if(!f.phone.enabled){
    for(const p of [f.view,f.pose])Object.assign(p,{angle:.27,pitch:.58,zoom:1.72,x:.021,y:.014})
    f.layout()
   }
   window.acts=[]
   const loaded=[]
   for(const a of f.models.values()){
    const run=a.play
    a.play=(name,...args)=>{acts.push([a.model,name]);return run(name,...args)}
    const settle=a.settle
    a.settle=name=>{acts.push([a.model,name||'normal']);return settle(name)}
    loaded.push([a.model,await a.ready,Object.keys(a.actions)])
   }
   return loaded
  }
  window.readCards=()=>[...document.querySelectorAll('.field-receipt')].map(el=>{
   const r=el.getBoundingClientRect(),style=getComputedStyle(el)
   return {id:el.dataset.actor,text:el.innerText,aria:el.getAttribute('aria-label'),
    overHud:[...document.querySelectorAll('#hud .turn-label,#hud .order-strip,#hud .obj,#hud .tools')].some(h=>{
     const b=h.getBoundingClientRect()
     return b.height&&b.width&&b.left<r.right&&b.right>r.left&&b.bottom>r.top&&b.top<r.bottom
    }),x:r.x,y:r.y,w:r.width,h:r.height,scroll:el.scrollWidth>el.clientWidth+1,
    motion:style.animationName,pointer:style.pointerEvents}
  })
  window.animateEvents=async(events,before)=>{
   const f=game.stage
   await f.animate(events,undefined,undefined,before)
   return {cards:readCards(),acts:acts.slice(),motions:[...f.models].map(([k,a])=>[k,a.model,a.motion,a.accents?.key||'',a.fallback,a.resting])}
  }
 })
 const launch=(b,ctx,settings)=>page.evaluate(async arg=>viewField(...arg),[b,ctx||{main:0,read:true},settings||{}])
 const run=(events,before)=>page.evaluate(async({events,before})=>animateEvents(events,before),{events,before})
 const checkFrames=(cards,width,height)=>{
  assert.ok(cards.length)
  for(const [i,c]of cards.entries()){
   const stamp=JSON.stringify({c,width,height})
   assert.ok(c.x>=0&&c.x+c.w<=width+.5&&c.y>=0&&c.y+c.h<=height+.5&&!c.scroll&&!c.overHud,stamp)
   assert.ok(c.aria&&c.text&&c.pointer==='none',stamp)
   for(const d of cards.slice(0,i))assert.ok(c.x>=d.x+d.w||c.x+c.w<=d.x||c.y>=d.y+d.h||c.y+c.h<=d.y,JSON.stringify(cards))
  }
 }
 const {b,v,w}=plainFight({team:[25,95,6],enemy:[16,11,14],wild:true})
 b.mode='Expedition'
 const loaded=await launch(b)
 console.log('Banks',loaded.map(([id,ok,n])=>[id,ok,n.length]))
 for(const [id,ok,n]of loaded){
  assert.ok(ok,'bank '+id)
  assert.equal(n.includes('eat'),![11,14].includes(id))
 }
 for(const [width,height,reduced,speed] of [[1366,768,false,1],[390,844,false,1],[844,390,true,2.5],[320,568,true,1],[568,320,false,2.5]]){
  await page.setViewportSize({width,height})
  const f=plainFight({team:[25,6,9],enemy:[16,114,19],wild:true})
  f.v.at=12;f.v.turns=1;f.v.hp=213;f.v.status={burn:2,poison:2,sleep:2};f.v.held='Leftovers'
  f.g.at=3;f.g.status={sleep:1};f.w.at=6;f.w.status={flinch:1}
  const before=structuredClone(f.b)
  guard(f.b)
  await launch(before,null,{speed,reduced})
  await page.waitForTimeout(175)
  const data=await run(f.b.events,before)
  checkFrames(data.cards,width,height)
  const group=data.cards.find(c=>+c.id===f.v.uid)
  assert.ok(group&&/Burn/.test(group.text)&&/Poison/.test(group.text)&&/Leftovers/.test(group.text),JSON.stringify(data))
  assert.equal(data.cards.filter(c=>c.text.includes('Turn skipped')).length,2)
  assert.equal(group.motion==='none',reduced)
  await shots(width+'-effects')
  console.log('Stack',width,height,speed+'x',reduced?'reduced':'animated',data.cards.map(k=>[k.x,k.y,k.w,k.h]))
 }
 await page.setViewportSize({width:1366,height:768})
 for(const [id,pose]of [[16,'eat'],[11,'cocoon'],[14,'cocoon']]){
  await launch(b)
  const who=b.units.find(q=>q.id===id)
  const ev={type:'berry',uid:who.uid,i:who.i,name:'Sitrus Berry',heal:22,effect:'+22 HP'}
  await page.evaluate(ev=>{
   window.frames=[]
   let running=true
   function record(){
    const f=game.stage,a=f.models.get(ev.uid)
    frames.push([a.motion,a.root.rotation.z,!!f.scene.getObjectByName('Berry')])
    if(running)requestAnimationFrame(record)
   }
   record()
   window.done=animateEvents([ev]).finally(()=>{running=false})
  },ev)
  await page.waitForTimeout(226)
  checkFrames(await page.evaluate(()=>readCards()),1366,768)
  await shots('berry-'+id)
  const frames=await page.evaluate(async()=>{await done;return window.frames})
  assert.ok(frames.some(a=>a[2]))
  if(pose==='eat')assert.ok(frames.some(a=>a[0]==='eat'))
  else assert.ok(frames.some(a=>Math.abs(a[1])>.01))
  assert.equal(await page.evaluate(()=>!!game.stage.scene.getObjectByName('Berry')),false)
 }
 for(const [condition,expected]of [['sleep','doze'],['flinch','daze'],['paralysis','daze'],['flinch','fallback'],['hurt','flinch'],['keeper','snarl'],['timid','notice']]){
  const id=condition!=='sleep'&&expected==='daze'?25:16
  const f=plainFight({team:[1,25],enemy:[id,19],wild:true,seed:1950})
  f.v.style=condition
  if(['sleep','flinch','paralysis'].includes(condition))f.v.status[condition]=2
  if(condition==='hurt')f.v.hp=90
  f.b.bag['Poké Ball']=1
  const before=structuredClone(f.b)
  assert.ok(act(f.b,itemMove('Poké Ball'),f.v.i))
  const capture=f.b.events.find(e=>e.type==='capture')
  assert.equal(capture.success,false)
  capture.moment=captureMoment({b:f.b},before,capture)
  await launch(before,null,{speed:2.5})
  const data=await run(f.b.events,before)
  const seen=data.acts.filter(e=>e[0]===id).map(e=>e[1])
  assert.ok(seen.includes(expected==='fallback'?'daze':expected)&&!seen.includes('victory'),JSON.stringify([condition,data]))
  assert.equal(seen.includes('notice'),!['sleep','flinch','paralysis'].includes(condition))
  if(['sleep','flinch','paralysis'].includes(condition)){
   const target=data.motions.find(e=>e[0]===f.v.uid)
   if(expected==='fallback')assert.equal(target[4],'daze')
   else assert.equal(target[2],expected)
   assert.match(target[3],condition==='sleep'?/sleep/:/daze/)
  }
  if(condition==='sleep')await shots('sleep-breakout')
 }
 const ally=plainFight({team:[46,16],enemy:[46,16],wild:true})
 // Both positions use Paras's real binding move. No additional unit,
 // model, turn, pseudo-species or receipt can be created by the attack.
 const origin=structuredClone(ally.b)
 ally.v.at=1
 for(const a of [ally.u,ally.v])a.moves=['Infestation']
 assert.ok(act(ally.b,moves.Infestation,ally.v.i))
 assert.equal(ally.b.cur,ally.v.uid)
 assert.ok(act(ally.b,moves.Infestation,ally.u.i))
 assert.ok(ally.u.status.bind&&ally.v.status.bind)
 const events=ally.b.events.splice(0)
 assert.deepEqual(ally.b.units.map(a=>a.uid),origin.units.map(a=>a.uid))
 assert.ok(!events.some(e=>e.type==='arrive'||e.summon))
 await launch(ally.b)
 const summary=await page.evaluate(()=>[...game.stage.models.values()].map(a=>[a.model,a.hp.innerText,a.accents?.key]))
 assert.deepEqual(summary.map(([id])=>id).sort(),[16,16,46,46])
 for(const [id,text,accents]of summary){
  assert.doesNotMatch(text,/Summoned|Wisp/)
  if(id===46)assert.match(accents,/snare/)
 }
 const trace=await run(events,origin)
 assert.ok(!trace.cards.some(c=>/Summoned|Wisp/.test(c.text)))
 await shots('paras-bind')
 await launch(b)
 const pairs=[]
 for(const name of ['Water Gun','Ember','Thunderbolt','Hypnosis','Thunder Wave','Sleep Powder','Tackle']){
  const {u,v,b}=plainFight({team:[25,7],enemy:[19,1]})
  u.moves=[name]
  assert.ok(act(b,moves[name],v.i))
  const ev=b.events.find(e=>e.type==='cast')
  await page.evaluate(()=>{window.acts=[];game.stage.settings.speed=2.5})
  const result=await run([ev])
  const motion=result.acts.find(q=>q[0]===25)[1]
  assert.equal(['melee','strike'].includes(motion),name==='Tackle')
  pairs.push([name,motion])
 }
 console.log('Adjacent attacks',pairs)
 // An altered Ditto must use the copied rig, including its sleep pose.
 const ditto=plainFight({team:[132,7],enemy:[25,19]})
 ditto.u.moves=['Transform']
 assert.ok(act(ditto.b,moves.Transform,ditto.v.i))
 assert.equal(ditto.u.transformed,25)
 ditto.u.status.sleep=2
 await launch(ditto.b)
 const model=await page.evaluate(async()=>{
  const f=game.stage,v=f.b.units.find(u=>u.id===132)
  const obj=f.models.get(v.uid)
  return [obj.model,await obj.ready,obj.motion,obj.root.position.toArray(),f.anchor(v).toArray()]
 })
 assert.deepEqual(model.slice(0,3),[25,true,'doze'])
 assert.ok(Math.hypot(model[3][0]-model[4][0],model[3][2]-model[4][2])<.001)
 console.log('Real berries, status during breakouts, Infestation on both sides, transformations and short-range casting passed.')
},1366,768,pre,true)
