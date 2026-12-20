import test from 'node:test'
import assert from 'node:assert/strict'
import {stageApplies,hasStage} from '../src/battle-stats.js'
import {field,plainFight} from './combat-fixture.mjs'
import {moves} from '../src/rules.js'
import {act,undo,active,blockedMove,effectiveness,forecast,where,unit,move,movement,wait,
 speedDelay,projectStart,projectLanding,projectImpact,pivotOptions,validTarget,switchPlan,switchPokemon,waitGain,
 projectSwitch,skyborn,exposure} from '../src/combat.js'
import {preview,switchOutlook,needsWarning} from '../src/planning.js'
import {safeImpact} from '../src/teamwork.js'
import {plan,auto} from '../src/ai.js'
import {restoreSave} from '../src/saves.js'
import {fieldSave} from './kanto-fixtures.mjs'

// A real observer receives the next activation. Do not advance the
// defender's condition clock when comparing the preview to resolution.
function play(f,key,to=f.v,bench){
 const {b}=f,u=active(b),m=moves[key],t=typeof to==='number'?b.tiles[to]:where(b,to)
 if(!u.moves.includes(key))u.moves=[key,...u.moves].slice(0,4)
 for(const v of b.units)if(v!==u&&!v.reserve&&v.hp)v.at=b.time+85
 const observer=b.units.find(v=>v!==u&&v!==to&&v.hp&&!v.reserve&&!v.status.sleep&&!v.status.flinch&&!v.status.recharge&&!Object.keys(v.status).length)
 if(observer)observer.at=b.time+1
 const pristine=structuredClone(b),p=preview(b,u,m,t,bench?.uid)
 assert.ok(p,key+' missing preview at '+t.i)
 const projected=projectImpact(b,u,m,t,bench?.uid)
 assert.deepEqual(b,pristine,key+' preview mutated the field')
 const pre=u.energy,seed=b.seed
 assert.ok(act(b,m,t.i,bench?.uid),key)
 assert.equal(b.seed,seed,key+' must not change the catch stream')
 const stolen=p.berries?.some(e=>e.uid===u.uid&&e.takenFrom&&e.name==='Leppa Berry')
 if(!u.berryUsed&&!u.reserve&&u.hp&&active(b)!==u&&!b.practice)assert.equal(u.energy,Math.min(u.cap,pre+(stolen?3:0))-m.c,key+' EP')
 for(const r of p.rows){
  const v=unit(b,r.uid)
  if(v!==observer&&v!==active(b)){
   assert.equal(v.hp,r.hp,key+' HP of '+v.name)
   assert.equal(v.i,unit(projected,v.uid).i,key+' landing of '+v.name)
  }
 }
 return p
}
function turn(b,u){
 b.cur=u.uid;u.at=b.time;u.moved=false;u.energy=u.cap
}
const row=(p,v)=>p.rows.find(r=>r.uid===v.uid)
test('Bite flinches without draining, paralysis reduces Speed without skipping, Fire Fang burns only up close',()=>{
 for(const [key,status] of [['Bite','flinch'],['Thunder Wave','paralysis'],['Glare','paralysis'],['Fire Fang','burn'],['Will-O-Wisp','burn']]){
  const f=plainFight(),{b,u,v}=f
  u.hp-=50
  const delay=speedDelay(b,v),prior=u.hp
  b.casts=[{uid:v.uid,name:'Solar Beam',i:37,at:42,full:true}]
  const p=play(f,key)
  assert.ok(row(p,v).added.includes(status),key)
  assert.ok(v.status[status])
  assert.equal(u.hp,prior)
  assert.equal(b.casts.length,status==='flinch'?0:1)
  if(status==='paralysis'){
   assert.equal(speedDelay(b,v),delay*2)
   v.at=b.time+1
   assert.ok(wait(b))
   assert.equal(active(b),v)
  }
 }
 const {b,u,v}=plainFight()
 v.i=51
 assert.equal(validTarget(b,u,moves['Fire Fang'],where(b,v)),false)
})
test('Rest fully cures then sleeps for two activations. Lum prevents the nap. Synthesis uses the actual weather',()=>{
 for(const held of ['','Lum Berry']){
  const f=plainFight(),{b,u}=f
  u.held=held;u.hp=60;u.status={burn:1,poison:2,paralysis:2}
  const p=play(f,'Rest',u)
  assert.equal(row(p,u).delta,260)
  assert.equal(u.hp,u.max)
  assert.deepEqual(u.status,held?{}:{sleep:2})
  if(held)assert.equal(u.berryUsed,held)
  else{
   for(let i=0;i<48&&active(b)!==u;i++)assert.ok(wait(b))
   assert.equal(active(b),u)
   assert.equal(b.events.filter(e=>e.uid===u.uid&&e.kind==='skip'&&e.causes.includes('sleep')).length,2)
  }
 }
 for(const [weather,hp] of [['Clear',160],['Sun',213],['Rain',80],['Snow',80],['Thunder',80],['Sandstorm',80]]){
  const f=plainFight({weather});f.u.hp=1
  const p=play(f,'Synthesis',f.u)
  assert.equal(row(p,f.u).delta,hp,weather)
 }
})
test('Wish heals the designated tile in 50 ticks even after the occupant changes sides. No duplicate and no immediate heal',()=>{
 const f=plainFight(),{b,u,v,g}=f
 g.hp=94;v.hp=43
 const p=play(f,'Wish',g)
 assert.deepEqual(p.wish,{uid:u.uid,i:g.i,at:50,hp:160})
 assert.equal(g.hp,94)
 assert.equal(validTarget(b,u,moves.Wish,where(b,g)),false)
 ;[g.i,v.i]=[v.i,g.i]
 while(b.time<50)assert.ok(wait(b))
 assert.equal(g.hp,94)
 assert.equal(v.hp,203)
 assert.equal(b.wishes?.length??0,0)
})
test('Helping Hand empowers only a partner’s next damaging move. Non-attacking turns preserve it',()=>{
 const f=plainFight(),{b,u,g,v}=f
 assert.equal(validTarget(b,u,moves['Helping Hand'],where(b,u)),false)
 const base=forecast(b,g,moves.Swift,v).power
 play(f,'Helping Hand',g)
 assert.equal(g.status.help,1)
 turn(b,g);assert.ok(wait(b))
 assert.equal(g.status.help,1)
 const enhanced=forecast(b,g,moves.Swift,v).power
 assert.ok(Math.abs(enhanced-1.5*base)<=1)
 turn(b,g)
 play(f,'Swift',v)
 assert.equal(g.status.help,undefined)
 assert.equal(forecast(b,g,moves.Swift,v).power,base)
})
test('Burn, seed, worsening Toxic and traps apply for their stated duration, without immediate extra activations',()=>{
 for(const key of ['Fire Spin','Whirlpool','Wrap','Bind','Sand Tomb','Infestation']){
  const f=plainFight({fieldLimit:2}),{b,v}=f
  const p=play(f,key)
  assert.ok(v.status.bind&&row(p,v).added.includes('bind'),key)
  turn(b,v)
  assert.match(switchPlan(b,v,f.y).reason,/Trapped/)
  assert.ok([...movement(b,v).values()].every(path=>path.length<=2))
  assert.ok(projectStart(b,v).hp<=v.hp-Math.ceil(v.max/16))
 }
 const f=plainFight(),{b,u,v}=f
 u.hp=110
 play(f,'Leech Seed')
 assert.equal(v.seededBy,u.uid)
 v.at=b.time+1
 wait(b)
 assert.equal(u.hp,150)
 assert.equal(v.hp,280)
 const t=plainFight()
 t.v.status.poison=2
 play(t,'Toxic')
 assert.equal(t.v.status.poison,undefined)
 for(const n of [1,2,3,4]){
  t.v.at=t.b.time+1
  const before=t.v.hp
  for(let i=0;i<15&&active(t.b)!==t.v;i++)wait(t.b)
  assert.equal(before-t.v.hp,20*n)
  assert.ok(wait(t.b))
 }
 assert.equal(t.v.status.toxic,undefined)
})
test('Protect and Detect block one round of attacks, share a cooldown and can be pierced with Feint',()=>{
 for(const key of ['Protect','Detect']){
  const f=plainFight(),{b,u,v}=f
  play(f,key,u)
  assert.equal(u.status.protect,1)
  assert.match(blockedMove(u,moves.Detect),/recover/)
  assert.match(blockedMove(u,moves.Protect),/recover/)
  turn(b,v)
  const p=play(f,'Thunder Wave',u)
  assert.equal(row(p,u).reason,'Protected')
  assert.ok(!u.status.paralysis)
  turn(b,v);play(f,'Feint',u)
  assert.ok(!u.status.protect&&u.hp<u.max)
 }
})
test('Light Screen and Reflect halve only the correct category. Brick Break and Psychic Fangs remove both before the hit',()=>{
 for(const [key,stat,kind] of [['Reflect','reflect','Physical'],['Light Screen','screen','Special']]){
  const f=plainFight(),{b,u,v,g}=f
  const attacks=['Scratch','Ember','Brick Break','Psychic Fangs'].map(k=>moves[k])
  const base=attacks.map(m=>forecast(b,v,m,u).power)
  play(f,key,u)
  assert.ok(g.status[stat]&&u.status[stat])
  attacks.forEach((m,i)=>{
   const dmg=forecast(b,v,m,u).power
   if(m.category===kind&&i<2)assert.ok(Math.abs(dmg*2-base[i])<=1)
   else assert.equal(dmg,base[i])
  })
  turn(b,v)
  play(f,key==='Reflect'?'Brick Break':'Psychic Fangs',u)
  assert.ok(!u.status[stat])
 }
})
test('Substitute consumes exactly a quarter and never feeds excess damage into HP. The AI breaks a decoy',()=>{
 for(const difficulty of ['Relaxed','Standard','Expert']){
  const f=plainFight({difficulty}),{b,u,v}=f
  play(f,'Substitute',u)
  assert.equal(u.hp,240);assert.equal(u.decoy,80)
  assert.match(blockedMove(u,moves.Substitute),/Already/)
  turn(b,v);play(f,'Toxic',u)
  assert.equal(u.status.toxic,undefined)
  turn(b,v)
  v.moves=['Scratch'];v.attack=400
  for(const x of b.units)if(x!==v&&x!==u){x.hp=0;x.replaced=true}
  const intent=plan(b)
  assert.equal(intent.m?.name,'Scratch')
  auto(b,intent)
  assert.equal(u.hp,240)
  assert.equal(u.decoy,undefined)
  assert.ok(!b.end)
 }
})

test('U-turn, Volt Switch and Baton Pass use a single action, respect the selected duplicate and pay normal deployment time',()=>{
 for(const key of ['U-turn','Volt Switch','Baton Pass']){
  const f=field({team:[133,19,25,25],fieldLimit:2}),{b,u,v}=f
  const reserve=b.units[3],m=moves[key]
  u.moves=[key];u.status={poison:2};u.stages={attack:2,spDefense:-3}
  reserve.energy=1
  const options=pivotOptions(b,u,m),cost=switchPlan(b,u,reserve,true),hp=v.hp,ep=u.energy,pos=u.i
  assert.deepEqual(options.map(v=>v.uid),[3,4])
  const state=structuredClone(b)
  const t=key==='Baton Pass'?u:v
  assert.equal(act(b,m,t.i,f.g.uid),false)
  assert.deepEqual(b,state)
  const p=play(f,key,t,reserve)
  assert.equal(p.turn.pivot.uid,reserve.uid)
  if(key==='Baton Pass'){
   const {stages}=p.turn.pivot
   assert.deepEqual(stages.map(a=>[a.key,a.before,a.value,a.stage]),[
    ['attack',reserve.attack,Math.round(reserve.attack*2),2],
    ['spDefense',reserve.spDefense,Math.round(reserve.spDefense*2/5),-3]
   ])
   assert.equal(p.rows.find(r=>r.uid===u.uid).passing,true)
  }else assert.ok(!p.turn.pivot.stages)
  assert.equal(p.turn.pivot.ticks,cost.ticks)
  assert.equal(reserve.at,cost.ticks)
  assert.equal(reserve.i,pos)
  assert.equal(b.actions,1)
  assert.equal(b.units[2].reserve,true)
  assert.ok(u.reserve&&!reserve.reserve)
  assert.equal(u.energy,ep-m.c)
  assert.equal(v.hp<hp,key!=='Baton Pass')
  assert.deepEqual(reserve.status,{})
  assert.deepEqual(reserve.stages,key==='Baton Pass'?{attack:2,spDefense:-3}:undefined)
  assert.equal(u.status.poison,1)
  assert.equal(u.stages,undefined)
  const d=fieldSave(b),later=restoreSave(structuredClone(d))
  assert.ok(later,key+' after exchange')
  assert.equal(unit(later.b,4).i,pos)
  assert.deepEqual(unit(later.b,4).status,reserve.status)
  assert.deepEqual(unit(later.b,4).stages,reserve.stages)
 }
})
test('A damaging pivot can attack without a swap. No empty Baton Pass, no switching through a trap or recharge',()=>{
 for(const kind of ['no bench','fainted','bind','ingrain','recharge','charging']){
  for(const name of ['U-turn','Volt Switch','Baton Pass']){
   const f=field({fieldLimit:kind==='no bench'?3:2}),{b,u,v,observer}=f
   const m=moves[name]
   u.moves=[name]
   if(kind==='fainted')observer.hp=0
   if(kind==='charging')b.casts.push({uid:u.uid,i:v.i,name:'Future Sight',at:32})
   if(['bind','ingrain','recharge'].includes(kind))u.status[kind]=1
   assert.deepEqual(pivotOptions(b,u,m),[])
   const t=m.p?v:u
   const hp=t.hp
   const ok=act(b,m,t.i)
   assert.equal(ok,!!m.p&&kind!=='recharge',name+' · '+kind)
   if(ok)assert.ok(t.hp<hp)
   assert.ok(!u.reserve)
  }
 }
 const f=field({fieldLimit:2,enemy:[27,19,16]})
 f.u.moves=['Volt Switch']
 const p=play(f,'Volt Switch')
 assert.equal(p.turn.pivot,undefined)
 assert.ok(!f.u.reserve)
 assert.equal(f.v.hp,f.v.max)
 const d=field({fieldLimit:2})
 d.v.decoy=8
 const q=play(d,'U-turn')
 assert.equal(row(q,d.v).decoy,8)
 assert.equal(row(q,d.v).immune,false)
 assert.equal(d.v.hp,d.v.max)
 assert.ok(d.u.reserve)
})
test('Baton Pass after walking uses the landing tile. No passing traps or ailments. Toxic ground is forecast, including a fatal return',()=>{
 const f=field({team:[133,7,25],fieldLimit:2}),{b,u,observer}=f
 const incoming=observer
 u.moves=['Baton Pass']
 const i=[...movement(b,u).keys()][0]
 assert.ok(move(b,i))
 b.tiles[i].burn=3
 incoming.turns=1;incoming.hp=1
 assert.ok(switchPlan(b,u,incoming).reason)
 const p=preview(b,u,moves['Baton Pass'],where(b,u),incoming.uid)
 assert.equal(p.turn.pivot.at,i)
 assert.equal(p.turn.pivot.hp,0)
 assert.ok(act(b,moves['Baton Pass'],i,incoming.uid))
 while(incoming.hp&&!b.end&&b.time<200)wait(b)
 assert.equal(incoming.hp,0)
 assert.equal(incoming.i,i)
})
test('Pursuit charges a one-time follow-up for retreat or recall, matching the preview. Undo restores the marker',()=>{
 for(const how of ['walk','recall','stay','out','knockout']){
  const f=field({team:[19,7,25],fieldLimit:2}),{b,u,v,y}=f
  const prior=v.hp
  play(f,'Pursuit')
  const n=Math.ceil((prior-v.hp)/2)
  assert.equal(v.pursuit.hit,n)
  turn(b,v)
  const hp=v.hp
  if(how==='out'){
   u.hp=0
   assert.ok(!switchPlan(b,v,y).pursuit)
   continue
  }
  if(how==='stay'){assert.ok(wait(b));assert.equal(v.hp,hp);assert.ok(!v.status.pursuit);continue}
  if(how==='walk'){
   const tile=b.tiles[60]
   assert.equal(projectLanding(b,v,tile).arriving.hp,hp-n)
   assert.ok(move(b,tile.i))
   assert.equal(v.hp,hp-n)
   assert.ok(undo(b))
   assert.equal(v.hp,hp)
   assert.ok(v.status.pursuit)
   assert.ok(move(b,tile.i))
   assert.equal(v.hp,hp-n)
  }else{
   if(how==='knockout')v.hp=1
   const q=projectSwitch(b,y.uid)
   assert.equal(unit(q,v.uid).hp,how==='knockout'?0:hp-n)
   assert.ok(switchPokemon(b,y.uid))
   assert.equal(v.hp,unit(q,v.uid).hp)
   assert.equal(!!v.reserve,how!=='knockout')
   assert.equal(y.i,v.i)
   assert.ok(!y.reserve)
   assert.equal(b.units.filter(w=>w.hp&&!w.reserve&&w.side).length,2)
  }
 }
})
test('Actual secondary effects, utility and recoil agree with forecasts and leave the clock unmodified on preview',()=>{
 for(const [name,status] of [['Withdraw','defenseUp'],['Crunch','defenseDown'],['Confusion','confusion'],['Confuse Ray','confusion'],['Smack Down','grounded'],['Ingrain','ingrain'],['Aqua Ring','aquaRing']]){
  const f=plainFight(),target=moves[name].target==='ally'?f.u:f.v
  while(!stageApplies(f.b,f.u,target,moves[name]))f.b.seed++
  const p=play(f,name,target)
  assert.ok(row(p,target).added.includes(status)&&(target.status[status]||hasStage(target,status)),name)
 }
 const f=plainFight();f.v.held='Sitrus Berry';f.v.hp=175;f.u.hp=180
 play(f,'Bug Bite')
 assert.equal(f.v.berryUsed,'Sitrus Berry')
 assert.equal(f.v.held,'')
 assert.ok(f.u.hp>180&&f.v.hp<175)
 const a=plainFight()
 play(a,'Submission')
 assert.equal(a.u.max-a.u.hp,Math.ceil((a.v.max-a.v.hp)/4))
 const g=plainFight()
 g.u.status.confusion=2
 play(g,'Scratch')
 assert.equal(g.u.hp,g.u.max-Math.ceil(g.u.max/8))
 for(const name of ['Roar','Whirlwind','Dragon Tail','Circle Throw','Seismic Toss']){
  const {b,u,v,...rest}=plainFight()
  const before=v.i
  b.units.find(w=>w.i===47).i=29
  b.units.find(w=>w.i===50).i=30
  const p=play({b,u,v,...rest},name)
  assert.notEqual(v.i,before,name)
  assert.equal(v.i,row(p,v).landing)
  if(name==='Seismic Toss')assert.equal(v.hp,v.max-u.level)
 }
})

test('Lightning Rod, Volt Absorb, Dry Skin, Water Absorb, Flash Fire and Levitate agree between impact, forecast and field',()=>{
 for(const [id,name,ability] of [[104,'Thunder Shock','Lightning Rod'],[105,'Thunder Wave','Lightning Rod'],[135,'Volt Switch','Volt Absorb'],[46,'Water Gun','Dry Skin'],[131,'Water Gun','Water Absorb'],[37,'Ember','Flash Fire'],[92,'Earthquake','Levitate'],[93,'Earthquake','Levitate']]){
  const f=field({enemy:[id,19,25]}),{b,u,v}=f
  const m=moves[name]
  v.hp=Math.floor(v.max/2)
  const start=v.hp
  assert.equal(v.passive,ability)
  assert.equal(forecast(b,u,m,v).reason,ability)
  const p=play(f,name)
  assert.equal(row(p,v).reason,ability)
  if(ability==='Lightning Rod')assert.equal(v.stages.spAttack,1)
  if(ability==='Flash Fire'){
   assert.ok(v.flash)
   const out=forecast(b,v,moves.Ember,u).power
   delete v.flash
   assert.ok(forecast(b,v,moves.Ember,u).power<out)
  }
  if(['Volt Absorb','Dry Skin','Water Absorb'].includes(ability))assert.equal(v.hp,start+Math.floor(v.max/4))
  else assert.equal(v.hp,start)
 }
 for(const id of [81,82]){
  const f=field({enemy:[id,19,25]}),{v}=f
  assert.equal(v.passive,'Sturdy')
  assert.equal(effectiveness(moves.Earthquake,v),4)
  play(f,'Earthquake')
  assert.ok(v.hp>0&&v.hp<v.max)
 }
 const f=field({enemy:[92,19,25]})
 assert.ok(skyborn(f.v))
 play(f,'Smack Down')
 assert.ok(!skyborn(f.v))
 assert.equal(effectiveness(moves.Earthquake,f.v),2)
})
test('Contact and stat reactions respect source, category, duration, protection, type, Berry use and the selected Ability',()=>{
 for(const [id,effect] of [[25,'paralysis'],[126,'burn'],[32,'poison']]){
  for(const [key,held] of [['Scratch',''],['Scratch','Lum Berry'],['Swift','']]){
   const f=field({team:[19,25,7],enemy:[id,35,7]})
   f.u.held=held
   play(f,key)
   assert.equal(!!f.u.status[effect],key==='Scratch'&&!held)
   assert.equal(!!f.u.berryUsed,!!held)
  }
 }
 for(const [id,key,status] of [[41,'Bite','flinch'],[49,'Ember','burn'],[96,'Sing','sleep'],[56,'Hypnosis','sleep'],[98,'Growl','attackDown'],[132,'Thunder Wave','paralysis'],[108,'Confuse Ray','confusion'],[72,'Tail Whip','defenseDown']]){
  const f=field({enemy:[id,20,18]})
  f.v.held='Lum Berry'
  play(f,key)
  assert.equal(f.v.status[status],undefined,key)
  assert.equal(f.v.stages,undefined,key)
  assert.equal(f.v.held,'Lum Berry',key)
 }
 const c=field({enemy:[40,7,25]})
 play(c,'Tail Whip')
 assert.deepEqual(c.v.stages,{defense:-1,spAttack:2})
 const s=field({enemy:[151,7,25],team:[19,7,1]})
 play(s,'Will-O-Wisp')
 assert.ok(s.u.status.burn&&s.v.status.burn)
 const t=field({team:[88,19,25]})
 play(t,'Scratch')
 assert.equal(t.v.status.poison,2)
 const a=field({enemy:[94,7,25]})
 play(a,'Bite')
 assert.equal(a.u.disabled.name,'Bite')
 assert.match(blockedMove(a.u,moves.Bite),/disabled/)
})
test('Restoring Abilities and weather conditions work at real turn boundaries and when recalled',()=>{
 for(const id of [79,80,113,120,121]){
  const {b,u,observer}=field({team:[id,25,7],fieldLimit:2})
  u.status={poison:2,burn:2};u.hp=10
  assert.ok(switchPokemon(b,observer.uid))
  if(u.passive==='Natural Cure'){
   assert.deepEqual(u.status,{})
   assert.equal(u.hp,10)
  }else{
   assert.equal(u.passive,'Regenerator')
   assert.equal(u.hp,10+Math.floor(u.max/3))
   assert.equal(u.status.poison,1)
  }
 }
 const d=field({team:[11,4,25]});d.u.turns=2;d.u.status={sleep:1,burn:2}
 assert.deepEqual(projectStart(d.b,d.u).status,{burn:2})
 const f=field({team:[46,25,7]})
 f.u.hp=50
 for(const [weather,diff] of [['Sun',-1],['Rain',1],['Clear',0]]){
  f.b.weather=weather
  assert.equal(Math.sign(projectStart(f.b,f.u).hp-50),diff)
  f.u.held='Utility Umbrella'
  assert.equal(projectStart(f.b,f.u).hp,50)
  f.u.held=''
 }
 const p=field({team:[35,25,7]})
 p.u.status={burn:2,toxic:2,bind:1};p.u.turns=2;where(p.b,p.u).kind='lava'
 assert.equal(projectStart(p.b,p.u).hp,p.u.hp)
 assert.equal(exposure(p.b,p.u).scorch,0)
 const q=field({enemy:[144,25,7]})
 assert.equal(waitGain(q.b,q.u),1)
 q.v.i=52
 assert.equal(waitGain(q.b,q.u),2)
})
test('Abilities modify only their eligible class, weather or direction. No raw changes to the base Pokémon',()=>{
 for(const [id,move] of [[107,'Fire Punch'],[52,'Scratch'],[137,'Swift'],[66,'Scratch'],[15,'Bug Bite'],[12,'Bug Bite']]){
  const {b,u,v}=field({team:[id,25,7]})
  if(id===137)v.turns=2
  if(id===66)u.status.poison=1
  if(id===15)u.hp=1
  if(id===12)v.types=['Fire']
  const m=moves[move]
  const boosted=forecast(b,u,m,v).power
  assert.ok(boosted>forecast(b,{...u,passive:''},m,v).power,id+' '+u.passive)
 }
 for(const [id,key] of [[149,'Scratch'],[86,'Ember'],[122,'Poison Sting'],[27,'Scratch'],[130,'Scratch']]){
  const {b,u,v}=field({enemy:[id,25,7]})
  if(id===27)b.weather='Sandstorm'
  const before=forecast(b,u,moves[key],v).power
  v.passive=''
  assert.ok(before<forecast(b,u,moves[key],v).power,id+' '+key)
 }
 for(const [id,sky] of [[43,'Sun'],[54,'Rain']]){
  const {b,u}=field({team:[id,25,7]})
  const ticks=speedDelay(b,u)
  b.weather=sky
  assert.ok(speedDelay(b,u)<ticks)
 }
 const {b,u,v,w}=field({enemy:[7,39,25]})
 w.i=60
 const guarded=forecast(b,u,moves.Scratch,v).power
 w.i=70
 assert.ok(guarded<forecast(b,u,moves.Scratch,v).power)
})
test('Metronome, Big Root and Choice Scarf repeat, boost or lock exactly as advertised. Recall resets borrowed power',()=>{
 const f=plainFight({fieldLimit:2})
 const {b,u,v,observer}=f
 u.held='Metronome'
 const base=forecast(b,u,moves.Scratch,v).power
 for(let count=1;count<=3;count++){
  turn(b,u);play(f,'Scratch')
  assert.equal(u.repeat.count,Math.min(2,count))
  assert.ok(Math.abs(forecast(b,u,moves.Scratch,v).power-base*(1+Math.min(2,count)*.2))<=1)
 }
 turn(b,u);play(f,'Withdraw',u);assert.equal(u.repeat,undefined)
 u.held='Choice Scarf'
 turn(b,u);play(f,'Scratch')
 assert.equal(u.locked,'Scratch')
 assert.ok(!blockedMove(u,moves.Scratch))
 assert.match(blockedMove(u,moves.Withdraw),/Choice Scarf/)
 turn(b,u)
 assert.ok(switchPokemon(b,observer.uid))
 assert.equal(u.locked,undefined)
 for(const held of ['','Big Root']){
  const a=plainFight()
  a.u.hp=50;a.u.held=held
  play(a,'Absorb')
  const loss=a.v.max-a.v.hp,heal=Math.ceil(loss/2)
  assert.equal(a.u.hp-50,heal+(held?Math.ceil(heal*.3):0))
 }
})

test('Rest can cleanse an injured condition at full HP, but not spend EP on a healthy partner',()=>{
 const f=plainFight(),{b,u}=f
 assert.equal(validTarget(b,u,moves.Rest,where(b,u)),false)
 u.status.poison=2
 assert.equal(validTarget(b,u,moves.Rest,where(b,u)),true)
 const p=play(f,'Rest',u)
 assert.equal(u.hp,u.max)
 assert.ok(!u.status.poison&&u.status.sleep)
 assert.ok(row(p,u).removed.includes('poison'))
})

test('Bug Bite consumes the target’s Berry, preserves the attacker’s gear and previews the actual effect',()=>{
 for(const name of ['Leppa Berry','Lum Berry']){
  const f=plainFight(),{u,v}=f
  u.held='Muscle Band'
  v.held=name
  u.energy=2
  u.status.burn=3
  const p=play(f,'Bug Bite')
  assert.deepEqual([u.held,u.berryUsed,v.held,v.berryUsed],['Muscle Band',undefined,'',name])
  assert.equal(p.berries.length,1)
  const [e]=p.berries
  assert.deepEqual([e.name,e.uid,e.takenFrom],[name,u.uid,v.uid])
  const heal=name==='Lum Berry'
  assert.equal(!!u.status.burn,!heal)
  assert.equal(u.energy,2-moves['Bug Bite'].c+(heal?0:3))
  assert.equal(u.energy,p.turn.ep)
  assert.equal(e.effect,heal?'Cleansed':'+3 EP')
 }
})

test('A switch and a pivot preview a reserved tile’s Wish and expired hazards at deployment time',()=>{
 for(const pivot of [false,true])for(const pending of [false,true]){
  const {b,u,observer:v}=field({team:[133,7,25],fieldLimit:2})
  u.moves=['Baton Pass']
  const t=where(b,u),cost=switchPlan(b,u,v)
  b.nextRound=15;t.kind='road';t.burn=1;t.cloud=1;v.turns=2;v.hp=1
  b.wishes=[{uid:u.uid,i:t.i,at:cost.ticks+Number(pending),hp:21}]
  const snap=structuredClone(b)
  const info=switchOutlook(b,v.uid),p=preview(b,u,moves['Baton Pass'],t,v.uid)
  assert.deepEqual(b,snap)
  assert.equal(info.effects.scorch,0)
  assert.equal(info.effects.poison,false)
  assert.equal(info.start.wish,pending?undefined:21)
  assert.equal(info.start.hp,pending?1:22)
  assert.equal(p.turn.pivot.hp,info.start.hp)
  assert.equal(needsWarning(p),false)
  assert.ok(pivot?act(b,moves['Baton Pass'],t.i,v.uid):switchPokemon(b,v.uid))
  assert.equal(active(b),v)
  assert.equal(v.hp,info.start.hp)
  assert.equal(v.energy,info.start.energy)
  assert.deepEqual(v.status,info.start.status)
  assert.equal(b.wishes?.length||0,Number(pending))
 }
})

test('A combo is unsafe if a phase transition damages an ally away from the targeted area',()=>{
 const {b,u,g,v}=plainFight({team:[36,20],enemy:[145,125]})
 b.edict='storm';v.boss=true;v.phase=2;v.hp=108;g.i=12
 u.moves=['Dazzling Gleam']
 const m=moves[u.moves[0]],t=where(b,v),snap=structuredClone(b)
 const p=preview(b,u,m,t)
 assert.ok(p.risks.includes(g.uid))
 assert.equal(p.rows.find(r=>r.uid===g.uid).delta,-10)
 assert.ok(!p.cells.includes(g.i))
 assert.equal(safeImpact(b,u,m,t,[v]),undefined)
 assert.deepEqual(b,snap)
 const hp=g.hp
 assert.ok(act(b,m,v.i))
 assert.equal(g.hp,hp-10)
 assert.equal(v.phase,3)
})

import {compareOpponent} from '../src/opponent.js'
import {typeOptions} from '../src/matchups.js'
import {guideText} from '../src/battle-moves.js'

test('Seismic Toss ignores type, stats, elevation, Guard and bonuses but still respects immunity, protection, a decoy and survival items',()=>{
 for(const [type,condition,expected] of [
  ['Normal','',15],['Rock','',15],['Fairy','',15],['Ghost','',0],['Flying','protect',0],['Fairy','decoy',0],['Normal','Focus Sash',10],['Rock','Sturdy',10]
 ]){
  const f=plainFight({team:[68,7,4]}),{b,u,v,g}=f,m=moves['Seismic Toss']
  u.moves=[m.name];u.types=['Fighting'];u.held='Black Belt';u.attack=300;u.bond=g.bond=80
  u.status.help=3;v.status.guard=2;v.status.reflect=2;v.defense=500;v.types=[type]
  where(b,u).h++
  if(condition==='protect')v.status.protect=1
  if(condition==='decoy')v.decoy=17
  if(condition==='Focus Sash'||condition==='Sturdy'){
   if(condition==='Sturdy')v.passive=condition
   else v.held=condition
   v.hp=v.max=11
  }
  const hp=v.hp,cover={},notes=[],hit=forecast(b,u,m,v,where(b,u),null,notes,cover)
  assert.equal(hit.power,expected)
  assert.equal(hit.mult,type==='Ghost'||condition==='protect'?0:1)
  const [option]=typeOptions(u,v)
  assert.equal(option.same,false)
  assert.equal(option.mult,type==='Ghost'?0:1)
  assert.doesNotMatch(notes.join(' '),/Guard|Reflect|Helping Hand|%/)
  assert.equal(hit.offense,undefined)
  if(hp===11)assert.equal(cover.prevented,1)
  const row=play(f,m.name).rows.find(x=>x.uid===v.uid)
  assert.equal(hp-v.hp,expected,type+' '+condition)
  assert.equal(row.delta,-expected||0)
  if(condition==='decoy')assert.equal(v.decoy,2)
 }
})

test('Opponent comparison and guide explain the real block before EP and tile support',()=>{
 const {b,u,v}=field({team:[133,7,4],fieldLimit:2})
 for(const [move,status,reason] of [
  ['Rest',{},/full health/],['Baton Pass',{bind:1},/Trapped/],['Baton Pass',{ingrain:2},/rooted/],
  ['Detect',{},/recover/],['Substitute',{},/behind a Substitute/],['Tackle',{},/Cursed Body/],['Quick Attack',{},/Choice Scarf/]
 ]){
  Object.assign(u,{moves:[move,move==='Tackle'?'Quick Attack':'Tackle'],status,protectWait:move==='Detect',decoy:move==='Substitute'?5:0,
   disabled:move==='Tackle'?{name:move}:null,locked:move==='Quick Attack'?'Tackle':null})
  const {rows:[entry]}=compareOpponent(b,v)
  assert.match(entry.blocked,reason)
  assert.doesNotMatch(entry.blocked,/more EP/)
  assert.match(JSON.stringify(guideText(b,u,moves[move])),reason)
 }
 u.locked=null;u.moves=['Wish','Tackle']
 assert.equal(compareOpponent(b,v).rows[0].support,'Choose a tile')
 u.energy=0
 assert.match(compareOpponent(b,v).rows[0].blocked,/Need 2 more EP/)
})
