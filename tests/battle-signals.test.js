import test from 'node:test'
import assert from 'node:assert/strict'
import {plainFight,field} from './combat-fixture.mjs'
import {act,active,itemMove,move,unit,validTarget,wait,where} from '../src/combat.js'
import {moves} from '../src/rules.js'
import {preview} from '../src/planning.js'
import {roleOf} from '../src/field-cues.js'
import {inspectContent,initiativeQueue,initiative,missionContent} from '../src/ui.js'
import {arrangeSignals,eventLines,impactSignals,clearResultSignal,resetSignals} from '../src/field-feedback.js'
import {captureMoment,catchWatch,witnesses} from '../src/catch-feedback.js'
import {breakFree} from '../src/action-motion.js'
import {catchTarget,throwLimit} from '../src/auto-catch.js'

const lines=b=>b.events.flatMap(eventLines).map(q=>[q.value,q.text].filter(Boolean).join(' ')).join(' | ')
const skill=(b,u,name,i)=>{
 u.moves=[name]
 assert.ok(act(b,moves[name],i),name+' @ '+i)
}
test('Sleep, Flinch and Recharge each present a reason when one action traverses several activations',()=>{
 const {b,g,u,v,w}=plainFight()
 for(const [j,q]of [g,v,w].entries()){
  q.at=2+j
  q.status=[{sleep:1},{flinch:1},{sleep:1,recharge:1,flinch:1}][j]
 }
 const copy=structuredClone(b)
 const display=initiativeQueue(b)
 assert.deepEqual(display.filter(e=>e.reason).map(e=>e.reason),['Asleep','Flinched','Recharging'])
 const html=initiative(b,{key:()=>'',mode:'move'})
 assert.match(html,/Asleep in 2 ticks/)
 assert.match(html,/Flinched in 3 ticks/)
 assert.match(html,/recharges in 4 ticks/)
 assert.deepEqual(copy,b)
 assert.ok(wait(b))
 assert.deepEqual(b.events.filter(e=>e.kind==='skip').map(e=>[e.uid,e.causes]),[
  [g.uid,['sleep']],[v.uid,['flinch']],[w.uid,['recharge','sleep','flinch']]])
 assert.equal(b.events.filter(e=>e.kind==='clear').length,4)
 assert.ok(b.events.every(e=>e.i===unit(b,e.uid).i))
 assert.match(lines(b),/Asleep · Turn skipped.+Woke up.+Flinched · Turn skipped.+Flinch ended.+Recharge \+ Asleep \+ Flinched/)
 assert.equal(u.turns,1)
 assert.equal(b.actions,1)
})
test('Burn, poison and Leftovers have separate source, amount and HP snapshots. Damage wakes once',()=>{
 const {b,v}=plainFight()
 v.at=2;v.hp=200;v.status={burn:2,poison:2,sleep:2};v.held='Leftovers'
 assert.ok(wait(b))
 assert.equal(active(b),v)
 const hits=b.events.filter(e=>e.type==='hp')
 assert.deepEqual(hits.map(e=>[e.uid,e.source,e.amount,e.hp]),[[v.uid,'Burn',23,177],[v.uid,'Poison',40,137],[v.uid,'Leftovers',-20,157]])
 assert.match(lines(b),/−23 Burn.+Woke up · Burn.+−40 Poison.+\+20 Leftovers/)
 assert.equal(b.events.filter(e=>e.kind==='clear').length,1)
 assert.ok(!b.events.some(e=>e.kind==='skip'))
 assert.equal(v.hp,157)
})
test('Exposure, water, immune types, prevention and cure are distinguishable without affecting a preview',()=>{
 for(const mode of ['water','cloud','lum','immune']){
  const {b,u}=plainFight()
  u.mode='walk'
  const t=b.tiles[37]
  if(mode==='water'){u.status.burn=2;t.kind='water'}
  else t.cloud=2
  if(mode==='lum')u.held='Lum Berry'
  if(mode==='immune')u.types=['Steel']
  assert.ok(move(b,t.i))
  if(mode==='water'){assert.match(lines(b),/Burn ended · Water/);assert.ok(!u.status.burn)}
  if(mode==='cloud'){assert.match(lines(b),/Poisoned · Cloud/);assert.equal(u.status.poison,2)}
  if(mode==='lum'){assert.match(lines(b),/Lum Berry · Prevented Poison/);assert.ok(!u.status.poison)}
  if(mode==='immune')assert.doesNotMatch(lines(b),/Cloud|Poison/)
 }
 for(const name of ['Rest','Full Restore','Ether']){
  const {b,u}=plainFight()
  u.moves=[name];u.status={poison:3,burn:3};u.hp=110;u.energy=4
  b.bag[name]=2
  const m=moves[name]||itemMove(name),copy=structuredClone(b)
  assert.ok(preview(b,u,m,where(b,u)))
  assert.deepEqual(b,copy)
  assert.ok(act(b,m,u.i))
  {
   assert.match(lines(b),new RegExp('Burn ended · '+name))
   assert.match(lines(b),new RegExp('Poison ended · '+name))
  }
  if(name==='Ether')assert.match(lines(b),/EP · /)
 }
})
test('The combat events differentiate charge, evasion, release and interruption',()=>{
 const {b,u,v,g}=plainFight()
 g.at=3;v.at=10
 skill(b,u,'Sky Attack',v.i)
 assert.match(lines(b),/Charging · 46 ticks/)
 assert.equal(active(b),g)
 assert.ok(wait(b))
 assert.equal(active(b),v)
 assert.ok(move(b,60))
 assert.ok(wait(b))
 assert.ok(b.events.some(e=>e.type==='cast'&&e.delayed))
 assert.match(lines(b),/Missed · Clear tile/)
 const pair=plainFight()
 pair.b.casts=[{uid:pair.v.uid,name:'Solar Beam',at:43,i:pair.u.i}]
 pair.v.status.sleep=1
 skill(pair.b,pair.u,'Slash',pair.v.i)
 assert.equal(pair.b.casts.length,0)
 assert.match(lines(pair.b),/Woke up · Slash.+Interrupted/)
})
test('Impact annotations identify boosts, a block, drain and assist without rewriting the forecast',()=>{
 const {b,u,v}=plainFight({fieldLimit:2})
 u.hp=110;u.passive='Technician';u.status.burn=2;u.held='Expert Belt'
 v.types=['Water'];v.status.guard=1;v.stages={spDefense:-2}
 u.assist={uid:2,move:'Metal Sound',targets:[v.uid],cells:[],at:0}
 skill(b,u,'Absorb',v.i)
 const hit=b.events.find(e=>e.uid===v.uid&&e.type==='hp')
 assert.equal(hit.by,u.uid)
 assert.equal(hit.gear,'Expert Belt')
 assert.equal(hit.mult,2)
 assert.ok(hit.prevented>0)
 assert.match(lines(b),/Super effective.+Blocked.+Metal Sound assist.+Technician.+Drain/)
 const f=plainFight()
 f.v.types=['Flying'];f.v.passive='Levitate'
 skill(f.b,f.u,'Earthquake',f.v.i)
 assert.match(lines(f.b),/Levitate/)
 assert.equal(f.v.hp,f.v.max)
})
test('Infestation on either side traps the target without spawning a proxy or adding a turn',()=>{
 for(const foe of [false,true]){
  const {b,u,v}=field({team:[46],enemy:[46],wild:true})
  b.cur=foe?v.uid:u.uid
  v.at=foe?0:25;u.at=foe?25:0
  const actor=active(b),target=foe?u:v
  assert.equal(roleOf(actor),undefined)
  assert.equal(roleOf(target),undefined)
  assert.match(inspectContent(b,actor),/Paras/)
  const sequence=b.units.map(q=>q.uid),serial=b.serial
  skill(b,actor,'Infestation',target.i)
  assert.deepEqual(b.units.map(q=>q.uid),sequence)
  assert.equal(b.serial,serial)
  assert.ok(target.status.bind)
  assert.equal(active(b),target)
  assert.doesNotMatch(inspectContent(b,target)+missionContent(b),/Wisp|Summon|>Bulbasaur</)
  assert.ok(!b.events.some(e=>e.summon))
  assert.equal(validTarget(b,u,itemMove('Poké Ball'),where(b,v)),true)
  actor.hp=1
  skill(b,target,'Scratch',actor.i)
  assert.equal(b.end,foe?'win':'loss')
  assert.deepEqual(b.captured,[])
 }
})

test('Breakout at throw time remains asleep or flinched even after the queue advances',()=>{
 for(const status of ['sleep','flinch','hurt','timid','keeper','other']){
  const {b,u,v}=plainFight({seed:1950,wild:true})
  b.mode='Expedition'
  v.at=2;v.style=status
  if(status==='sleep'||status==='flinch')v.status[status]=1
  if(status==='hurt')v.hp=90
  b.bag['Poké Ball']=3
  assert.ok(act(b,itemMove('Poké Ball'),v.i))
  const ev=b.events.find(e=>e.type==='capture')
  assert.equal(ev.success,false,status)
  const expected={sleep:'doze',flinch:'daze',hurt:'flinch',timid:'notice',keeper:'snarl',other:'shake'}
  assert.equal(breakFree(ev).pose,expected[status])
  assert.equal(ev.uid,u.uid)
  assert.equal(v.status[status],undefined)
  assert.equal(b.bag['Poké Ball'],2)
  assert.equal(b.actions,1)
  assert.equal(v.notice.reason,'throw')
 }
})
test('Catch presentations distinguish first, new, ordinary and shiny, and exclude sleeping or distant witnesses',()=>{
 const {b,v,w,y}=plainFight({wild:true})
 const app={b,c:{caught:[25]},ctx:{expedition:{}}}
 const ev={target:v.uid,to:v.i,success:true}
 assert.equal(captureMoment(app,b,ev).kind,'new')
 b.tutorial='catch'
 assert.equal(captureMoment(app,b,ev).kind,'first')
 v.luminous=ev.shiny=true
 assert.equal(captureMoment(app,b,ev).kind,'shiny')
 ev.shiny=false
 app.c.caught.push(v.id)
 assert.equal(captureMoment(app,b,ev).kind,'caught')
 w.status.flinch=1
 assert.deepEqual(witnesses(b,ev),[y])
 y.i=10
 assert.deepEqual(witnesses(b,ev),[])
 w.status={sleep:1}
 assert.deepEqual(witnesses(b,ev),[])
 delete w.status.sleep
 assert.deepEqual(witnesses(b,ev),[w])
 assert.equal(captureMoment(app,b,{...ev,success:false,asleep:true}).note,'Still asleep')
})
test('Auto Catch shows the actual protected target, remaining throws and all current dangers',()=>{
 const {b,v,w,u}=plainFight({wild:true})
 const app={auto:true,b,c:{caught:[25]},ctx:{expedition:{}},autoThrows:new Map(),settings:{autoCatch:'Tracked & Shiny'}}
 assert.equal(catchWatch(app),undefined)
 b.trailUid=v.uid;w.luminous=true
 assert.equal(catchTarget(app),w)
 for(let n=0;n<=throwLimit;n++){
  app.autoThrows.set(w.uid,n)
  const snap=structuredClone(b)
  assert.equal(catchWatch(app).attempts,throwLimit-n)
  assert.equal(catchWatch(app).uid,w.uid)
  assert.deepEqual(snap,b)
 }
 w.status.burn=2;v.hp=2;v.status.poison=1
 where(b,v).burn=3;v.turns=1
 b.casts=[{uid:u.uid,name:'Solar Beam',at:42,i:v.i}]
 const copy=structuredClone(b)
 const watch=catchWatch(app)
 assert.deepEqual(copy,b)
 assert.equal(watch.risks[0].uid,v.uid)
 assert.ok(watch.risks[0].lethal)
 assert.match(watch.lines.join(' '),/Poison, Scorch, Solar Beam in 42 ticks/)
 assert.match(watch.lines.join(' '),/Shiny .+Burn/)
 assert.match(missionContent(b,watch),/automatic throws left/)
 app.auto=false
 assert.equal(catchWatch(app).uid,undefined)
 assert.equal(catchWatch(app).risks.length,2)
 b.end='win'
 assert.equal(catchWatch(app),undefined)
})
test('Readout placement avoids overlaps on phone portrait, landscape and desktop',()=>{
 for(const [w,h] of [[320,568],[390,844],[568,320],[844,390],[1366,768]]){
  const boxes=Array.from({length:6},(_,i)=>({left:w/2+i%2,top:h/2+i,w:99,h:i%3?36:58}))
  const placed=arrangeSignals(boxes,w,h,47,h-60)
  for(const [i,a] of placed.entries()){
   assert.ok(a.x>=0&&a.x+a.w<w&&a.y>=47&&a.y+a.h<=h-60)
   for(const q of placed.slice(0,i))assert.ok(a.x>=q.x+q.w||a.x+a.w<=q.x||a.y>=q.y+q.h||a.y+a.h<=q.y)
  }
 }
})

test('A held berry uses the condition and HP at its actual bite, even if a later tick changes both',()=>{
 for(const condition of ['sleep','flinch']){
  const {b,v}=plainFight()
  v.at=1;v.turns=1;v.hp=168;v.held='Sitrus Berry';v.status={[condition]:1,burn:2,poison:2}
  assert.ok(wait(b))
  const bite=b.events.find(e=>e.type==='berry')
  assert.ok(bite)
  assert.equal(bite.asleep,false)
  assert.equal(bite.flinched,condition==='flinch')
  assert.equal(bite.hp,225)
  assert.equal(bite.heal,80)
  assert.equal(v.hp,185)
  assert.match(lines(b),/−23 Burn.+\+80 HP Sitrus Berry.+−40 Poison/)
  assert.equal(v.status[condition],undefined)
 }
})

test('A physical hit credits abilities to the attacker, defender and nearby Intimidate user independently',()=>{
 const {b,u,v,w}=plainFight()
 u.status.burn=2;u.passive='Guts';u.held='Expert Belt'
 v.types=['Water'];v.passive='Multiscale'
 w.passive='Intimidate';w.i=37
 skill(b,u,'Thunder Punch',v.i)
 const hit=b.events.find(e=>e.type==='hp'&&e.uid===v.uid)
 assert.equal(hit.intimidator,w.uid)
 const display=impactSignals(hit)
 assert.deepEqual(display.parts.map(q=>[q.uid,q.text]),[[u.uid,'Expert Belt'],[u.uid,'Guts +25%'],[w.uid,'Intimidate −13%']])
 assert.match(eventLines(display.hit).map(q=>q.text).join(' '),/Multiscale −50%/)
 assert.ok(hit.notes.includes('Guts +25%'))
 assert.ok(!display.hit.notes.includes('Guts +25%'))
})
test('Volt Absorb and lightning show actual partial or capped HP recovery. Sturdy survives a super-effective hit',()=>{
 for(const storm of [true,false])for(const gain of [0,1,80,100]){
  const {b,u,v}=plainFight({weather:storm?'Thunder':'Clear'})
  v.passive='Volt Absorb';v.hp=v.max-gain
  if(storm){
   b.nextRound=3;b.lightning=v.i
   u.types=['Ground'];where(b,u).kind=where(b,v).kind='water'
   assert.ok(wait(b))
   assert.match(lines(b),/Lightning · Immune/)
  }else skill(b,u,'Thunder Shock',v.i)
  assert.equal(v.energy,v.cap)
  assert.equal(v.max-v.hp,gain-Math.min(gain,80))
  assert.match(lines(b),/Volt Absorb/)
  const health=b.events.filter(e=>e.type==='hp'&&e.uid===v.uid)
  assert.deepEqual(health.map(e=>e.amount),gain?[-Math.min(gain,80)]:[])
 }
 const {b,u,v}=plainFight()
 v.types=['Water'];v.hp=v.max=6;v.passive='Sturdy'
 skill(b,u,'Thunderbolt',v.i)
 assert.match(lines(b),/Super effective.+Sturdy · 1 HP left/)
 assert.equal(v.hp,1)
})

test('A caption beside a tall Pokémon clears its head without jumping to the turn strip',()=>{
 for(const [w,h] of [[1366,768],[320,568],[844,390]]){
  const p={x:w/2-45,y:h/2-10,w:90,h:72}
  const [card]=arrangeSignals([{left:w/2,top:h/2,w:121,h:44}],w,h,48,h-60,[p])
  assert.equal(card.x,w/2-60.5)
  assert.equal(card.y+card.h,p.y-5)
 }
})

test('Adjacent receipts can move sideways to leave a stacked condition visible',()=>{
 const tags={x:640,y:275,w:48,h:29,tag:true}
 const cards=[{left:664,top:244,w:174,h:102},{left:597.5,top:290,w:111,h:41}]
 const [burn,ended]=arrangeSignals(cards,1366,768,121,642,[tags])
 assert.equal(burn.y+burn.h,244)
 assert.equal(ended.y,burn.y+burn.h+5)
 assert.equal(ended.x+ended.w,tags.x-5)
 // Repositioning must not accumulate an offset from the previous pass.
 const snapshot=structuredClone(cards)
 assert.deepEqual(arrangeSignals(cards,1366,768,121,642,[tags]),snapshot)
})

test('A new target preview retires its previous hit, preserving the other recipients and their cues',()=>{
 const removed=[],feedback=new Map(),field={feedback}
 for(const uid of [1,2,'tile34'])feedback.set(uid,{uid,node:{remove:()=>removed.push(uid)}})
 const guard={remove:()=>removed.push('guard')}
 feedback.set(guard,{uid:1,node:guard,action:true})
 clearResultSignal(field,1)
 clearResultSignal(field,1)
 assert.deepEqual(removed,[1])
 assert.deepEqual([...feedback.keys()],[2,'tile34',guard])
 resetSignals(field)
 assert.deepEqual(removed,[1,2,'tile34','guard'])
 assert.equal(field.feedback.size,0)
})
