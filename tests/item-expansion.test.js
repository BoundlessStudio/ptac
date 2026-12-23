import test from 'node:test'
import assert from 'node:assert/strict'
import {items,gear,vitamins,moves,battleSupplies} from '../src/rules.js'
import {itemIcon} from '../src/item-icons.js'
import {ballIcon,balls} from '../src/balls.js'
import {derive,createMon} from '../src/roster.js'
import {stageOf} from '../src/battle-stats.js'
import {trade,forSale} from '../src/mart.js'
import {bagTabs,tabFor,stone,applyItemPlan,itemPlan,inactiveGear} from '../src/bag.js'
import {act,active,affordable,forecast,itemMove,medicinePlan,move,movement,movementBudget,projectImpact,
 projectStart,targets,undo,unit,useReserveMedicine,validTarget,wait,where,allyGuard} from '../src/combat.js'
import {stepReading} from '../src/step-guide.js'
import {routeInfo,preview,targetPoints} from '../src/planning.js'
import {fresh,save} from './kanto-path.mjs'
import {fieldParty} from './kanto-fixtures.mjs'
import {encounter,expedition,leaveWild,returnPlan,settle} from '../src/campaign.js'
import {useMedicine} from '../src/kanto/care.js'
import {validSave,restoreSave} from '../src/saves.js'
import {field,plainFight} from './combat-fixture.mjs'

const prices={
 'Float Stone':90,'Magic Balloon':85,'Charging Charm':110,'Buddy Barrier':130,
 'Rescue Hood':100,'Rocky Helmet':110,'Focus Sash':65,
 'Eject Button':65,'Slow Smoke':45,'Siren Song':45,'Winged Boots':35,'Fluffy Tail':35,
 Protein:45,Iron:45,Calcium:45,Zinc:45,Carbos:45,'Full Heal':30
}
function supply(name,opts){
 const f=plainFight(opts)
 f.b.bag[name]=2
 f.m=itemMove(name)
 f.observer.at=1
 return f
}
function use(f,i){
 const {b,m,u}=f,prior=structuredClone(b)
 const p=preview(b,u,m,b.tiles[i])
 assert.ok(p,m.name+' preview')
 assert.deepEqual(b,prior)
 assert.ok(act(b,m,i))
 assert.equal(b.bag[m.name],1)
 assert.equal(b.actions,1)
 assert.equal(u.energy,prior.units[0].energy)
 assert.equal(active(b),f.observer)
 return p
}
function blocked(b,m,i){
 const before=structuredClone(b)
 assert.equal(validTarget(b,active(b),m,b.tiles[i]),false)
 assert.equal(preview(b,active(b),m,b.tiles[i]),undefined)
 assert.equal(act(b,m,i),false)
 assert.deepEqual(b,before)
}

test('The 71 Bag items have unique art, including all nine original balls, and the Mart has 69 prices',()=>{
 const catalog=Object.keys(items)
 assert.equal(catalog.length,71)
 assert.deepEqual(Object.values(bagTabs).flatMap(tab=>Object.values(tab).flat()).sort(),[...catalog].sort())
 assert.equal(tabFor('Float Stone'),'Held items')
 assert.equal(tabFor('Hard Stone'),'Held items')
 assert.equal(tabFor('Thunder Stone'),'Stones')
 assert.equal(tabFor('Zinc'),'Battle items')
 assert.equal(tabFor('Full Heal'),'Supplies')
 assert.deepEqual(catalog.filter(k=>!forSale(k)),['Master Ball','Premier Ball'])
 assert.equal(balls.length,9)
 for(const k of balls)assert.equal(itemIcon(k,44),ballIcon(k,44),k)
 const icons=catalog.filter(k=>!balls.includes(k)).map(k=>itemIcon(k))
 assert.equal(new Set(icons.map(icon=>icon.match(/background-position:([^"]+)/)[1])).size,catalog.length-balls.length)
 assert.equal(itemIcon('missing'),'')
 assert.equal(battleSupplies.length,15)
 const c=fresh()
 c.coins=5000
 for(const [k,cost] of Object.entries(prices)){
  assert.equal(items[k][1],cost,k)
  const before=c.coins
  assert.ok(trade(c,k,true,1),k)
  assert.equal(before-c.coins,cost,k)
  assert.equal(c.bag[k],1,k)
  assert.ok(validSave(save(c)),k)
  assert.equal(stone(k),false,k)
  if(gear[k]){
   const previous=c.box[0].held
   assert.equal(itemMove(k),undefined)
   assert.ok(applyItemPlan(c,0,k,'give'))
   if(previous)assert.equal(c.bag[previous],1)
   assert.equal(c.box[0].held,k)
   assert.equal(restoreSave(save(c)).c.box[0].held,k)
  }else{
   assert.ok(itemMove(k))
   assert.equal(applyItemPlan(c,0,k,'give'),false)
   assert.equal(applyItemPlan(c,0,k,'use'),false)
  }
 }
})

test('Float Stone changes Steps independently of Speed. Magic Balloon grants a Jump and one terrain discount per walk',()=>{
 const mon=createMon(1,10,37),base=derive(mon)
 const float=derive({...mon,held:'Float Stone'})
 assert.deepEqual(float,{...base,steps:base.steps+1})
 const balloon=derive({...mon,held:'Magic Balloon'})
 assert.deepEqual(balloon,{...base,jump:base.jump+1})
 const {b,u}=field({team:[{...mon,held:'Magic Balloon'},7,4]})
 assert.equal(u.jump,base.jump+1)
 u.steps=3
 b.tiles[37].h+=u.jump
 assert.ok(movement(b,u).has(37))
 b.tiles[37].h++
 assert.ok(!movement(b,u).has(37))
 b.tiles[37].h=1
 b.tiles[37].kind=b.tiles[26].kind='snow'
 const paths=movement(b,u)
 assert.deepEqual(paths.get(26),[37,26])
 const info=stepReading(b,b.tiles[37],paths.get(37),[])
 assert.ok(info.notes.includes('Magic Balloon saved 1 Step'))
 assert.ok(!info.notes.some(note=>note.startsWith('Tile cost')))
 assert.equal(routeInfo(b,u,b.tiles[26],paths.get(26),[]).cost,3)
 assert.ok(!paths.has(15))
 u.held=''
 assert.ok(!movement(b,u).has(26))
 u.held='Magic Balloon';u.status.ingrain=1
 assert.equal(movement(b,u).size,0)
})

test('Equipment previews warn about unusable bonuses without preventing a later change of moves',()=>{
 const m=createMon(1,12,123)
 m.moves=['Seismic Toss','Ember','Recover']
 assert.match(inactiveGear(m,'Charging Charm'),/Inactive/)
 assert.match(inactiveGear(m,'Rescue Hood'),/Inactive/)
 for(const move of ['Life Dew','Soft-Boiled','Wish']){
  m.moves=['Scratch',move]
  assert.equal(inactiveGear(m,'Charging Charm'),'')
  assert.equal(inactiveGear(m,'Rescue Hood'),'')
 }
})
test('Charging Charm counts net walk distance for a melee hit, including preview, Undo and turn end',()=>{
 const {b,u,v}=plainFight()
 u.held='Charging Charm';u.steps=5;u.moves[0]='Scratch'
 v.i=16
 const m=moves.Scratch,end=b.tiles[15],aim=where(b,v)
 const expected=forecast(b,u,m,v,end).power
 const bare=forecast(b,{...u,held:''},m,v,end).power
 assert.ok(Math.abs(expected-bare*1.2)<1)
 assert.ok(move(b,15))
 assert.equal(forecast(b,u,m,v).power,expected)
 assert.equal(forecast(b,u,moves.Ember,v).power,forecast(b,{...u,held:''},moves.Ember,v).power)
 assert.equal(forecast(b,u,moves['Seismic Toss'],v).power,u.level)
 const p=preview(b,u,m,aim)
 assert.ok(p.rows.find(r=>r.uid===v.uid).notes.includes('Charging Charm +20%'))
 assert.ok(undo(b));assert.equal(u.i,48)
 // A four-step detour ends only two tiles from the starting point.
 b.tiles[37].prop='wall'
 assert.equal(movement(b,u).get(26).length,4)
 assert.ok(move(b,26))
 assert.equal(forecast(b,u,m,v).power,forecast(b,{...u,held:''},m,v).power)
 assert.ok(undo(b))
 b.tiles[37].prop=''
 assert.ok(move(b,15));assert.ok(act(b,m,aim.i))
 assert.equal(v.max-v.hp,expected)
 assert.equal(forecast(b,u,m,v).power,bare)
})

test('Buddy Barrier protects adjacent teammates during Guard once, sharing a cap with Friend Guard',()=>{
 const {b,u,g,v,observer}=plainFight()
 u.held='Buddy Barrier'
 const hit=()=>forecast(b,v,moves.Ember,g).power,base=hit()
 assert.ok(wait(b,true))
 assert.equal(allyGuard(b,g),u)
 const saved=hit()
 assert.ok(Math.abs(saved-base*.8)<1)
 observer.i=46;observer.status.guard=1;observer.held='Buddy Barrier'
 assert.equal(hit(),saved)
 observer.passive='Friend Guard'
 assert.equal(allyGuard(b,g),observer)
 assert.equal(hit(),saved)
 observer.i=11;u.i=59
 assert.equal(hit(),base)
 u.i=48
 assert.equal(projectStart(b,u).status.guard,undefined)
})

test('Rescue Hood boosts allied healing only. Wish checks the occupant when it lands',()=>{
 const {b,u,g,v}=plainFight()
 u.held='Rescue Hood'
 u.hp=g.hp=v.hp=20
 const m=moves['Life Dew'],base=u.level-m.p
 const projected=projectImpact(b,u,m,where(b,u))
 assert.equal(unit(projected,u.uid).hp,20+base)
 assert.equal(unit(projected,g.uid).hp,20+Math.round(base*1.25))
 assert.equal(unit(projected,v.uid).hp,20)
 assert.equal(forecast(b,u,itemMove('Potion'),g).power,-32)
 g.hp=g.max-3
 assert.equal(forecast(b,u,moves['Soft-Boiled'],g).power,-3)
 for(const recipient of ['ally','caster','enemy']){
  const {b,u,g,v}=plainFight()
  u.moves[0]='Wish';u.held='Rescue Hood'
  const target={ally:g,caster:u,enemy:v}[recipient]
  target.hp=20
  const at=g.i
  const wish=projectImpact(b,u,moves.Wish,where(b,g))
  const receiver=unit(wish,target.uid)
  if(target!==g)unit(wish,g.uid).i=target.i
  receiver.i=at;receiver.at=90
  const expected=20+(recipient==='ally'?200:160)
  assert.equal(projectStart(wish,receiver).hp,expected)
  assert.ok(wait(wish,false))
  assert.equal(receiver.hp,expected)
 }
})

test('Rocky Helmet can retaliate only once against physical HP damage, including multi-target hits',()=>{
 for(const mode of ['adjacent','multiple','special','protected','decoy','immune','far']){
  const {b,u,v,w}=plainFight()
  v.held='Rocky Helmet';u.max=u.hp=311
  if(mode==='multiple'){w.i=37;w.held='Rocky Helmet'}
  if(mode==='protected')v.status.protect=1
  if(mode==='decoy')v.decoy=100
  if(mode==='immune')u.passive='Magic Guard'
  if(mode==='far')v.i=26
  const m=moves[mode==='multiple'?'Bulldoze':mode==='special'?'Ember':mode==='far'?'Rock Slide':'Scratch']
  const t=where(b,mode==='multiple'?u:v)
  const p=preview(b,u,m,t)
  const lost=mode==='adjacent'||mode==='multiple'?32:0
  assert.equal(p.rows.find(r=>r.uid===u.uid)?.selfDamage?.find(h=>h.source==='Rocky Helmet')?.amount||0,lost,mode)
  const after=projectImpact(b,u,m,t)
  assert.equal(unit(after,u.uid).hp,311-lost,mode)
 }
})

test('Focus Sash is spent exactly once on victory, blackout or returning from an expedition, including after reload',()=>{
 for(const result of ['win','loss','escape']){
  const c=fieldParty(483);c.order=[3,0,1,2]
  for(const m of c.box)m.held='Focus Sash'
  const ctx={expedition:expedition(c)},b=encounter(c,ctx)
  const a=b.units.find(v=>!v.side&&!v.reserve),foe=b.units.find(v=>v.side)
  const from=where(b,a),to=b.tiles.find(t=>Math.abs(t.x-from.x)+Math.abs(t.z-from.z)===1&&
   t.kind!=='void'&&!t.prop&&!b.units.some(v=>v.i===t.i)&&Math.abs(t.h-from.h)<3)
  assert.ok(to)
  foe.i=to.i;foe.attack=1000;foe.moves[0]='Scratch';foe.energy=foe.cap
  b.cur=foe.uid
  const p=preview(b,foe,moves.Scratch,from)
  assert.equal(p.rows.find(r=>r.uid===a.uid).stopped,'Focus Sash')
  assert.equal(a.held,'Focus Sash')
  assert.ok(act(b,moves.Scratch,a.i))
  assert.equal(a.hp,1);assert.equal(a.held,'');assert.equal(a.sashUsed,true)
  assert.ok(c.box.every(m=>m.held==='Focus Sash'))
  b.cur=a.uid
  const d=save(c,b,ctx),bad=structuredClone(d)
  bad.b.units.find(v=>v.sashUsed).held='Focus Sash'
  assert.ok(!validSave(bad))
  const resumed=restoreSave(JSON.parse(JSON.stringify(d)))
  assert.ok(resumed)
  const field=resumed.b,party=resumed.c
  if(result==='escape'){
   assert.deepEqual(returnPlan(party,field,ctx).spent,[['Focus Sash',1]])
   assert.ok(leaveWild(party,field,ctx))
   assert.ok(!leaveWild(party,field,ctx))
  }else{
   field.end=result;field.reason=result;settle(party,field,ctx)
  }
  assert.equal(party.box[3].held,'')
  assert.equal(party.box.filter(m=>!m.held).length,1)
  assert.equal(party.bag['Focus Sash']||0,0)
 }
})

test('Eject Button spends an action on a legal landing and obeys roots, terrain damage, Pursuit and occupied tiles',()=>{
 const f=supply('Eject Button'),{b,u,m,v}=f
 blocked(b,m,u.i);blocked(b,m,v.i);blocked(b,m,4)
 b.tiles[37].prop='rock'
 blocked(b,m,37)
 b.tiles[26].kind='void'
 blocked(b,m,26)
 u.status.ingrain=1;blocked(b,m,15);delete u.status.ingrain
 u.status.bind=1;blocked(b,m,15);delete u.status.bind
 u.status.snare=1;blocked(b,m,15);delete u.status.snare
 u.status.pursuit=1;u.pursuit={uid:v.uid,hit:9}
 b.tiles[15].burn=2
 const p=use(f,15)
 assert.equal(u.i,15);assert.equal(u.hp,320-9-Math.ceil(320*.12))
 assert.equal(p.rows.find(r=>r.uid===u.uid).hp,u.hp)
 assert.equal(p.landing.i,u.i)
 assert.ok(!u.status.pursuit&&!u.pursuit)
 assert.ok(!undo(b))
})

test('Slow Smoke affects only nearby enemies for two activations and cannot waste a second use',()=>{
 const f=supply('Slow Smoke'),{b,u,m,g,v,w,y}=f
 blocked(b,m,15)
 w.status.protect=1
 assert.ok(validTarget(b,u,m,where(b,u)),'smoke can be centered on the user')
 const base=movementBudget(v)
 y.steps=1
 const p=use(f,v.i)
 assert.deepEqual(p.rows.map(r=>r.uid).sort(),[v.uid,y.uid].sort())
 assert.ok(!u.status.slowSmoke&&!g.status.slowSmoke&&!w.status.slowSmoke)
 assert.equal(movementBudget(y),1)
 assert.equal(movementBudget(v),base-1)
 assert.equal(v.status.slowSmoke,2)
 b.cur=u.uid
 blocked(b,m,v.i)
 b.cur=v.uid;wait(b,false)
 assert.equal(v.status.slowSmoke,1)
 b.cur=v.uid;wait(b,false)
 assert.equal(v.status.slowSmoke,undefined)
 assert.equal(movementBudget(v),base)
})

test('Siren Song draws only reachable single-target attacks. Area moves, bosses, escort and committed attacks still work',()=>{
 const f=supply('Siren Song'),{b,u,g,m,v}=f
 blocked(b,m,g.i)
 const ranged=moves.Ember,ally=where(b,g)
 assert.ok(validTarget(b,v,ranged,ally))
 use(f,u.i)
 assert.equal(u.status.sirenSong,1)
 assert.equal(projectStart(b,u).status.sirenSong,undefined)
 assert.ok(validTarget(b,v,ranged,where(b,u)))
 assert.ok(!validTarget(b,v,ranged,ally))
 assert.ok(!targetPoints(b,v,ranged).has(g.uid))
 assert.ok(validTarget(b,v,moves['Rock Slide'],ally))
 v.boss=true;assert.ok(validTarget(b,v,ranged,ally));v.boss=false
 g.escort=true;assert.ok(validTarget(b,v,ranged,ally));g.escort=false
 u.i=26;g.i=48
 assert.ok(validTarget(b,v,moves.Scratch,where(b,g)))
 u.i=15
 assert.ok(validTarget(b,v,ranged,where(b,g)))
 u.i=48;g.i=47
 b.casts.push({uid:v.uid,i:g.i,name:'Solar Beam',at:b.time+5})
 const hp=g.hp
 wait(b,false)
 assert.ok(g.hp<hp)
})

test('Winged Boots gives three extra Steps across three turns, never stacks with Float Stone or itself',()=>{
 const f=supply('Winged Boots'),{b,u,m}=f
 const base=movementBudget(u)
 u.held='Float Stone'
 assert.ok(!affordable(u,m));blocked(b,m,u.i)
 u.held=''
 use(f,u.i)
 for(let n=3;n>0;n--){
  b.cur=u.uid
  assert.equal(u.status.wingedBoots,n)
  assert.equal(movementBudget(u),base+1)
  blocked(b,m,u.i)
  wait(b,false)
 }
 assert.equal(movementBudget(u),base)
 assert.ok(!u.status.wingedBoots)
})

test('Fluffy Tail stops the next wild walk, including a dash landing, while an attack still hits',()=>{
 const f=supply('Fluffy Tail',{wild:true}),{b,u,m,v,g}=f
 blocked(b,m,g.i)
 v.wild=false;blocked(b,m,v.i);v.wild=true
 v.boss=true;blocked(b,m,v.i);v.boss=false
 v.moves[0]='Quick Attack'
 const from=v.i
 use(f,v.i)
 assert.equal(movement(b,v).size,0)
 assert.equal(movementBudget(v),0)
 b.cur=v.uid
 assert.ok(!move(b,60))
 assert.ok(act(b,moves['Quick Attack'],u.i))
 assert.ok(u.hp<u.max);assert.equal(v.i,from)
 assert.ok(movementBudget(v)>0&&!v.status.fluffyTail)
})

test('Fluffy Tail also keeps a delayed Skull Bash in place after its turn counter expires',()=>{
 const {b,u,v}=plainFight()
 u.moves[0]='Skull Bash';u.status.fluffyTail=1;u.wild=true;v.i=26
 const m=moves['Skull Bash'],from=u.i,aim=where(b,v)
 const after=projectImpact(b,u,m,aim)
 assert.equal(unit(after,u.uid).i,from)
 assert.ok(act(b,m,v.i))
 assert.equal(u.status.fluffyTail,undefined)
 assert.equal(u.i,from)
 assert.ok(v.hp<v.max)
 assert.equal(unit(after,v.uid).hp,v.hp)
})
test('Vitamins raise only the indicated stage, cancel a drop and stop at +6 without wasting stock',()=>{
 for(const [name,stat] of Object.entries({Protein:'attack',Iron:'defense',Calcium:'spAttack',Zinc:'spDefense',Carbos:'speed'})){
  assert.ok(vitamins[name])
  for(const level of [-1,0,5]){
   const f=supply(name),{b,u,g,v,m}=f
   blocked(b,m,v.i)
   g.stages={[stat]:6}
   blocked(b,m,g.i)
   g.stages={[stat]:level}
   const permanent=g[stat],p=use(f,g.i)
   assert.equal(g[stat],permanent)
   assert.equal(stageOf(g,stat),level+1)
   assert.equal(p.rows.find(r=>r.uid===g.uid).stats[0].stage,level+1)
   assert.equal(stageOf(u,stat),0)
  }
  const f=supply(name)
  use(f,f.u.i)
  assert.equal(stageOf(f.u,stat),1)
  if(name==='Carbos')assert.ok(f.u.at<100)
 }
})

test('Full Heal cures and shields a teammate through the next activation without restoring HP, EP or stages',()=>{
 const f=supply('Full Heal'),{b,g,v,m}=f
 g.hp=70;g.energy=2;g.held='Lum Berry';g.stages={defense:-2}
 g.status={burn:2,paralysis:3,seed:2,pursuit:1,slowSmoke:1};g.seededBy=v.uid;g.pursuit={uid:v.uid,hit:2}
 const p=use(f,g.i)
 assert.deepEqual(g.status,{slowSmoke:1,fullHeal:1})
 assert.ok(!g.pursuit&&!g.seededBy)
 assert.equal(g.hp,70);assert.equal(g.energy,2);assert.equal(g.stages.defense,-2)
 assert.ok(p.rows.find(r=>r.uid===g.uid).added.includes('fullHeal'))
 blocked(b,m,g.i)
 const aim=where(b,g)
 assert.equal(forecast(b,v,moves['Thunder Wave'],g).blockedBy,'Full Heal')
 const after=projectImpact(b,v,moves['Thunder Wave'],aim)
 assert.ok(!unit(after,g.uid).status.paralysis)
 assert.equal(unit(after,g.uid).held,'Lum Berry')
 assert.equal(projectStart(b,g).status.fullHeal,undefined)
 const self=supply('Full Heal')
 use(self,self.u.i)
 assert.equal(self.u.status.fullHeal,1)
 self.u.held='Lum Berry';self.b.tiles[37].cloud=2;self.b.cur=self.u.uid
 assert.ok(move(self.b,37))
 assert.equal(self.u.held,'Lum Berry');assert.ok(!self.u.status.poison)
})

test('Outside battle and in reserve, Full Heal requires a living sick partner, preserves HP and never banks protection',()=>{
 const c=fresh(),name='Full Heal',a=c.box[0]
 c.bag[name]=3
 a.condition=.49
 assert.equal(itemPlan(c,0,name,'use').reason,'No ailments')
 assert.ok(!useMedicine(a,c.bag,name))
 a.fieldAilments={poison:2}
 assert.ok(applyItemPlan(c,0,name,'use'))
 assert.equal(a.condition,.49);assert.ok(!a.fieldAilments)
 a.fieldAilments={sleep:1}
 assert.ok(useMedicine(a,c.bag,name))
 assert.equal(a.condition,.49);assert.ok(!a.fieldAilments)
 a.condition=0
 assert.ok(!applyItemPlan(c,0,name,'use'))
 assert.equal(c.bag[name],1)
 const {b,observer:g}=field({fieldLimit:2})
 b.bag[name]=2
 assert.ok(g.reserve)
 assert.ok(!medicinePlan(b,g.uid,name))
 g.status.poison=2;g.hp=20
 assert.deepEqual(medicinePlan(b,g.uid,name).cleared,['poison'])
 assert.ok(useReserveMedicine(b,g.uid,name))
 assert.deepEqual(g.status,{})
 assert.equal(g.hp,20);assert.equal(b.bag[name],1)
})

test('Campaign suspensions retain item timers and reject illegal clocks and double-spent equipment',()=>{
 const c=fieldParty(483),ctx={expedition:expedition(c)},b=encounter(c,ctx)
 const u=b.units.find(v=>!v.side&&!v.reserve),v=b.units.find(v=>v.side)
 const limits={wingedBoots:3,slowSmoke:2,fluffyTail:1,sirenSong:1,fullHeal:1}
 u.status={wingedBoots:3,sirenSong:1,fullHeal:1}
 v.status={slowSmoke:2,fluffyTail:1}
 const data=save(c,b,ctx)
 const restored=restoreSave(JSON.parse(JSON.stringify(data)))
 assert.deepEqual(unit(restored.b,u.uid).status,u.status)
 assert.deepEqual(unit(restored.b,v.uid).status,v.status)
 for(const [key,n] of Object.entries(limits)){
  const corrupt=structuredClone(data)
  unit(corrupt.b,u.uid).status[key]=n+1
  assert.ok(!validSave(corrupt),key)
 }
 u.held='';u.berryUsed='Sitrus Berry';u.sashUsed=true
 assert.ok(!validSave(data))
})
