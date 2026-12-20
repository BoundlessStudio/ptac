// On-screen verification of passive triggers, different kinds of impact and
// the queue moving through several health values before returning controls.
const fs=require('node:fs')
const dir='.work/kanto/acting'
fs.mkdirSync(dir,{recursive:true})
require('./launch.cjs')(async({page,assert,wait})=>{
 const {plainFight}=await import('./combat-fixture.mjs')
 const {act,wait:pass}=await import('../src/combat.js')
 const {moves}=await import('../src/rules.js')
 const base=()=>plainFight({team:[25,132,95],enemy:[114,140,14],wild:true})
 await page.evaluate(()=>{
  game.autosave=false;game.suspended=true
  window.playOut=async({before,after,events,reduced,speed})=>{
   game.settings.reduced=reduced;game.settings.speed=speed
   await game.start(before,{main:0,read:true},true)
   const f=game.stage,b=game.b
   f.settings.reduced=reduced;f.settings.speed=speed
   const players=[...f.models.values()],effects=[],stages=[],hp=[]
   await Promise.all(players.map(a=>a.ready))
   for(const a of players){
    const play=a.play
    a.play=(name,...args)=>{stages.push([a.u.uid,name]);return play(name,...args)}
    const bar=a.hp.querySelector('.health i')
    if(!bar)throw Error('Missing health meter')
    const track=new MutationObserver(changes=>{
     for(const ev of changes)hp.push([a.u.uid,ev.oldValue,bar.getAttribute('style')])
    })
    track.observe(bar,{attributes:true,attributeOldValue:true,attributeFilter:['style']})
    a.hpTrack=track
   }
   const onAdd=ev=>{
    const name=ev.child.name
    if(name.startsWith('Signal ')||name==='Berry')effects.push(name)
   }
   f.scene.addEventListener('childadded',onAdd)
   const prior=structuredClone(before)
   for(const u of after.units)Object.assign(b.units.find(v=>v.uid===u.uid),u)
   b.casts=after.casts;b.time=after.time;b.cur=after.cur
   const snapshot=JSON.stringify(b)
   await f.animate(events,undefined,undefined,prior)
   f.scene.removeEventListener('childadded',onAdd)
   const actors=players.map(a=>{
    a.hpTrack.disconnect()
    return {uid:a.u.uid,name:a.u.name,accent:a.accents?.key,pose:a.resting,charge:a.aura?.name,
     hp:a.hp.querySelector('.health i')?.style.width,clock:a.hp.querySelector('.charge-clock')?.innerText}
   })
   return {effects,stages,hp,actors,unchanged:JSON.stringify(b)===snapshot,
    debris:f.scene.children.filter(o=>o.name.startsWith('Signal ')||o.name==='Berry').length,
    lines:[...document.querySelectorAll('.field-receipt')].map(el=>el.getAttribute('aria-label'))}
  }
 })
 const playback=async({b},fn,settings={})=>{
  const before=structuredClone(b)
  const events=fn()||b.events
  const result=await page.evaluate(d=>playOut(d),{before,after:b,events,speed:1.5,reduced:false,...settings})
  assert.ok(result.unchanged&&!result.debris)
  return result
 }
 const shot=name=>page.screenshot({path:dir+'/'+name+'.png'})
 const {u,b,v}=plainFight({team:[1,132,95],enemy:[7,140,14],wild:true})
 u.hp=110;u.passive='Overgrow';u.status.burn=2;u.held='Expert Belt'
 u.moves=['Mega Drain'];v.types=['Water'];v.status.guard=1;v.stages={spDefense:-1}
 u.assist={uid:2,move:'Metal Sound',targets:[v.uid],cells:[],at:0}
 const hit=await playback({b},()=>{assert.ok(act(b,moves['Mega Drain'],v.i))})
 const desc=hit.lines.join(' ')
 for(const s of ['Super effective','Expert Belt','Metal Sound assist','Blocked','Overgrow','Drain'])assert.ok(desc.includes(s),desc)
 for(const s of ['Signal combo','Signal item','Signal regen'])assert.ok(hit.effects.includes(s),JSON.stringify(hit))
 assert.ok(hit.lines.some(q=>q.startsWith('Bulbasaur')&&q.includes('Overgrow')&&q.includes('Expert Belt')))
 assert.ok(hit.lines.some(q=>q.startsWith('Squirtle')&&q.includes('Blocked')&&!q.includes('Overgrow')))
 await shot('drain')
 for(const [kind,mult,damage,actName]of [['resist',.5,10,'hit'],['strong',2,55,'flinch'],['heavy',1,125,'flinch'],['block',1,8,'hit']]){
  const s=base()
  const r=await playback(s,()=>{
   s.v.hp-=damage
   return [{uid:s.v.uid,type:'hp',amount:damage,mult,i:s.v.i,max:s.v.max,move:'Swift',hp:s.v.hp,prevented:kind==='block'?34:0}]
  })
  assert.ok(r.stages.some(([id,k])=>id===s.v.uid&&k===actName),JSON.stringify([kind,r]))
  if(kind!=='resist')assert.ok(r.effects.includes('Signal '+(kind==='block'?'block':'strong')))
  if(kind==='resist')assert.match(r.lines.join(' '),/Resisted/)
 }
 const safe=base()
 safe.v.types=['Flying'];safe.v.passive='Levitate';safe.u.moves=['Earthquake']
 const immune=await playback(safe,()=>{assert.ok(act(safe.b,moves.Earthquake,safe.v.i))})
 assert.ok(!immune.stages.some(([id,k])=>id===safe.v.uid&&['flinch','hit'].includes(k)))
 assert.ok(immune.effects.includes('Signal block')&&immune.lines.some(k=>k.includes('Levitate')))
 const charge=base()
 charge.u.moves=['Sky Attack'];charge.g.at=6
 const ready=await playback(charge,()=>{assert.ok(act(charge.b,moves['Sky Attack'],charge.v.i))})
 assert.equal(ready.actors[0].charge,'Sky Attack')
 assert.equal(ready.actors[0].pose,'windup')
 assert.match(ready.actors[0].clock,/40 ticks/)
 await shot('winding-up')
 const stop=base()
 stop.b.casts=[{uid:stop.v.uid,name:'Solar Beam',at:44,i:stop.u.i}]
 stop.u.moves=['Slash']
 const broken=await playback(stop,()=>{assert.ok(act(stop.b,moves.Slash,stop.v.i))})
 assert.ok(broken.effects.includes('Signal interrupt')&&broken.lines.some(k=>k.includes('Interrupted')))
 assert.equal(broken.actors.find(a=>a.uid===stop.v.uid).charge,undefined)
 const life=base()
 Object.assign(life.v,{at:1,turns:1,hp:168,held:'Sitrus Berry',status:{sleep:2,burn:2,poison:2}})
 const meter=await playback(life,()=>{assert.ok(pass(life.b))})
 const target=meter.actors.find(a=>a.uid===life.v.uid)
 const log=meter.hp.filter(([id])=>id===target.uid).map(([,orig])=>parseFloat(orig.split(':')[1])*life.v.max/100)
 const snapshots=log.concat(parseFloat(target.hp)*life.v.max/100).map(Math.round)
 assert.deepEqual(snapshots,[168,145,225,185])
 assert.ok(meter.stages.some(([u,n])=>u===target.uid&&n==='eat'))
 console.log('Actual health snapshots',snapshots,'signals',meter.lines)
 await shot('hp')
 // A second actor's expiring boost used to cover part of Tangela's
 // poison icon while the three separate HP changes were on screen.
 const crowd=base()
 const conditions=[{snare:2,reflect:1},{paralysis:2},{guard:2},{sleep:2,burn:2,poison:2},{},{aquaRing:2}]
 crowd.u.stages={attack:1};crowd.w.stages={defense:2};crowd.y.stages={spDefense:-2}
 crowd.b.units.forEach((u,i)=>u.status=conditions[i])
 Object.assign(crowd.v,{at:1,turns:1,hp:168,held:'Sitrus Berry'})
 const busy=await playback(crowd,()=>{assert.ok(pass(crowd.b))},{speed:1,reduced:true})
 assert.ok(busy.lines.some(s=>s.startsWith('Pikachu')&&s.includes('Reflect ended')))
 assert.equal(crowd.u.stages.attack,1)
 assert.ok(!busy.lines.some(s=>/Atk.*ended/.test(s)))
 assert.ok(busy.lines.some(s=>s.startsWith('Tangela')&&s.includes('−23 Burn')&&s.includes('+80 HP Sitrus Berry')&&s.includes('−40 Poison')))
 const clearLabels=async(guard=false)=>{
  const shown=await page.evaluate(()=>{
   const f=game.stage
   const cards=[...document.querySelectorAll('.field-receipt,.wild-action')].map(el=>el.getBoundingClientRect())
   const hit=(r,q)=>Math.min(r.right,q.right)-Math.max(r.left,q.left)>.5&&Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top)>.5
   const covered=[]
   if(cards.some((p,i)=>cards.slice(i+1).some(q=>hit(p,q))))covered.push('overlapping captions')
   for(const a of f.models.values()){
    for(const e of a.hp.querySelectorAll('.condition-strip,.health')){
     if(cards.some(c=>hit(c,e.getBoundingClientRect())))covered.push([a.u.name,e.className])
    }
   }
   const icons=[...document.querySelectorAll('.condition-strip [data-condition]')].map(el=>el.dataset.condition)
   return {n:document.querySelectorAll('.field-receipt').length,action:document.querySelector('.wild-action')?.innerText,icons,covered}
  })
  assert.equal(shown.n,2)
  if(guard)assert.match(shown.action,/Guard/)
  assert.ok(shown.icons.includes('poison')&&shown.icons.includes('burn')&&shown.icons.includes('attackUp'))
  assert.deepEqual(shown.covered,[])
 }
 await clearLabels(true)
 await shot('hp-many')
 await page.evaluate(()=>{game.stage.view.angle+=.2})
 await wait(()=>Math.abs(game.stage.pose.angle-game.stage.view.angle)<.001)
 await clearLabels()
 await page.setViewportSize({width:320,height:568})
 const long=base()
 const all=['Restored','Burn ended','Guarded','Fled','Flinch ended','EP restored','Protected','Poison','Cloud ended','Woke up']
 const many=await playback(long,()=>all.map(text=>({uid:1,i:48,type:'label',text})),{speed:2.5,reduced:true})
 assert.ok(all.every(q=>many.lines[0].includes(q)))
 const card=page.locator('.field-receipt[data-actor="1"]')
 assert.match(await card.innerText(),/1\/2/)
 await wait(()=>document.querySelector('.field-receipt')?.innerText.includes('2/2'))
 assert.match(await card.innerText(),/Woke up/)
 await wait(()=>!document.querySelector('.field-receipt'))
 // A reduced-motion device still sees all of the condition indicators.
 const stay=base()
 const statuses=[{flinch:2},{sleep:1},{recharge:1},{},{snare:2,aquaRing:1},{guard:1,burn:2,poison:2}]
 stay.b.units.forEach((x,i)=>{x.status=statuses[i]})
 stay.v.stages={attack:1,defense:-1}
 stay.y.hp=15
 const paused=await playback(stay,()=>[{uid:stay.v.uid,type:'label',kind:'energy',i:stay.v.i,text:'+3 EP'}],{reduced:true})
 assert.deepEqual(paused.effects,[])
 assert.deepEqual(paused.actors.map(a=>a.accent),['daze','sleep','recharge','up down','snare regen','guard burn poison low'])
 assert.deepEqual(paused.actors.slice(0,3).map(a=>a.pose),['daze','doze','nap'])
 assert.match(paused.lines.join(' '),/\+3 EP/)
 await shot('conditions-reduced')
 await page.setViewportSize({width:844,height:390})
 await page.waitForTimeout(230)
 await shot('conditions-rotated')
 const refresh=await page.evaluate(async()=>{
  const f=game.stage
  for(const u of f.b.units){u.status={};delete u.stages;u.hp=u.max}
  await f.sync()
  return [...f.models.values()].map(a=>[a.resting,!!a.root.getObjectByName('Conditions')])
 })
 assert.ok(refresh.every(([p,marks])=>p==='idle'&&!marks))
 // Freeze the reduced-motion clock. Every simultaneous condition must
 // still be legible without waiting for a different time slice.
 const stacked=await page.evaluate(async()=>{
  const f=game.stage,a=[...f.models.values()][0],u=a.u
  u.stages={attack:2,spDefense:-1};u.status={aquaRing:2,paralysis:2,snare:1,guard:1,burn:2,poison:1,recharge:1}
  u.hp=12
  await f.sync()
  game.select('move')
  return [...Object.keys(u.status),'attackUp','spDefenseDown'].sort()
 })
 for(const [width,height,angle] of [[320,568,0],[844,390,1.8],[1366,768,-.7]]){
  await page.setViewportSize({width,height})
  await page.evaluate(yaw=>{game.stage.view.angle=yaw},angle)
  await page.waitForTimeout(250)
  const visible=await page.evaluate(()=>{
   const f=game.stage,a=[...f.models.values()][0]
   const g=a.root.getObjectByName('Condition stack')
   const strip=a.hp.querySelector('.condition-strip')
   const icons=[...strip.querySelectorAll('[data-condition]')]
   const overlap=icons.map(el=>el.getBoundingClientRect()).some((p,i,all)=>all.slice(i+1).some(q=>
    Math.min(p.right,q.right)-Math.max(p.left,q.left)>.5&&Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top)>.5))
   return {names:icons.map(el=>el.dataset.condition).sort(),overlap,
    size:strip.offsetWidth,height:strip.offsetHeight,low:a.hp.querySelector('.health[data-low]')?.getAttribute('aria-label'),
    readable:icons.every(el=>el.offsetHeight>=12&&el.offsetWidth>=10),
    kinds:g.parent.visible&&g.visible&&g.userData.kinds,draws:g.parent.children.length}
  })
  assert.deepEqual(visible.names,stacked)
  assert.ok(!visible.overlap&&visible.readable&&visible.size<=84&&visible.height<=30,JSON.stringify(visible))
  assert.match(visible.low,/Low HP/)
  assert.deepEqual(visible.kinds,['daze','recharge','guard','burn','poison','snare','regen','up','down','low'])
  assert.equal(visible.draws,1)
  await shot('stacked-'+width)
 }
 await page.evaluate(async()=>{
  const f=game.stage,a=[...f.models.values()][0]
  a.u.status={};delete a.u.stages;a.u.hp=a.u.max
  await f.sync()
 })
 assert.equal(await page.locator('.condition-strip,.health[data-low]').count(),0)
 console.log('Damage classes, immunity, drain, coordination, charging, interruption, held items, paged causes and reduced motion passed.')
},1366,768,undefined,true)
