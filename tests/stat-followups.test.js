import test from 'node:test'
import assert from 'node:assert/strict'
import {partnerSetup} from './partner-fixture.mjs'
import {act,unit,active,where,forecast} from '../src/combat.js'
import {moves} from '../src/rules.js'
import {preview,needsWarning} from '../src/planning.js'
import {followThrough} from '../src/teamwork.js'
import {statExample} from '../src/stat-preview.js'
import {statSummary} from '../src/battle-stats.js'
import {validSave,restoreSave} from '../src/saves.js'
import {plan} from '../src/ai.js'
import {at} from '../src/boards.js'

const cases=[
 ['Tail Whip','Tackle','defenseDown','Swift'],['Rock Smash','Tackle','defenseDown','Swift'],
 ['Metal Sound','Swift','spDefenseDown','Tackle'],['Acid Spray','Swift','spDefenseDown','Tackle'],
 ['Fake Tears','Swift','spDefenseDown','Tackle'],['Energy Ball','Swift','spDefenseDown','Tackle'],
 ['Bug Buzz','Swift','spDefenseDown','Tackle'],['Flash Cannon','Swift','spDefenseDown','Tackle']
]
function fixture([first,reply]){
 const team=partnerSetup('Helping Hand')
 const {b,u,v,w,x,y,z}=team
 y.i=at(b,3,3).i
 y.types=['Normal'];y.passive='Runaway';y.hp=y.max=250
 x.i=at(b,9,6).i
 z.i=at(b,9,2).i
 w.moves=['Harden','Agility','Swords Dance','Nasty Plot']
 u.moves=[first,'Water Gun','Agility','Swords Dance']
 v.moves=[reply,'Agility','Harden','Calm Mind']
 return {...team,m:moves[first],t:where(b,y)}
}
test('Defense openings recommend only a legal and stronger follow-up of the right category, including across a reload',()=>{
 for(const pair of cases){
  const [first,reply,drop]=pair
  const {b,c,ctx,u,v,y,m,t}=fixture(pair)
  const base=forecast(b,v,moves[reply],y).power
  const before=structuredClone(b)
  const projected=preview(b,u,m,t)
  assert.deepEqual(b,before)
  assert.equal(projected.follow?.bonus,drop,first)
  assert.equal(projected.follow.move,reply,first)
  assert.ok(act(b,m,t.i))
  assert.equal(active(b),v)
  const offer=followThrough(b,v)
  assert.deepEqual(offer,projected.follow)
  assert.deepEqual(v.assist.targets,[y.uid])
  assert.deepEqual(offer.targets,[y.uid])
  assert.ok(offer.damage>base,first)
  const saved=JSON.parse(JSON.stringify({version:2,home:false,b,c,ctx}))
  assert.ok(validSave(saved),first)
  const loaded=restoreSave(structuredClone(saved))
  assert.deepEqual(followThrough(loaded.b,active(loaded.b)),offer)
  for(const targets of [[],[v.uid],[999],[y.uid,y.uid],[String(y.uid)],null]){
   const corrupt=structuredClone(saved)
   unit(corrupt.b,v.uid).assist.targets=targets
   assert.equal(validSave(corrupt),false)
  }
  const p=preview(b,v,moves[reply],b.tiles[offer.i])
  assert.equal(needsWarning(p),false)
  assert.equal(-p.rows.find(r=>r.uid===y.uid).delta,offer.damage)
  const ep=v.energy,hp=y.hp
  assert.ok(act(b,moves[reply],offer.i))
  assert.equal(hp-y.hp,offer.damage)
  assert.equal(ep-v.energy,moves[reply].c)
  assert.equal(v.assist,undefined)
 }
})

test('A single partner can compare a stronger attack with its unchanged opposite category',()=>{
 for(const first of ['Tail Whip','Metal Sound']){
  const lowered=first==='Tail Whip'?'Tackle':'Swift',same=lowered==='Tackle'?'Swift':'Tackle'
  const {b,u,v,y,m,t}=fixture([first,lowered])
  v.moves[3]=same
  const before=structuredClone(b)
  const p=preview(b,u,m,t),row=p.rows.find(r=>r.uid===y.uid)
  const sample=statExample(b,row,p.follow)
  assert.equal(sample.linked,true)
  assert.equal(sample.move,lowered)
  assert.equal(sample.category,moves[lowered].category)
  assert.deepEqual(sample.unchanged,{move:same,category:moves[same].category,damage:forecast(b,v,moves[same],y).power})
  assert.deepEqual(before,b)
  assert.ok(act(b,m,t.i))
  assert.equal(active(b),v)
  const hp=y.hp
  assert.ok(act(b,moves[same],y.i))
  assert.equal(hp-y.hp,sample.unchanged.damage)
 }
})

test('An alternate example must be affordable, immediate, effective and clear of friendly fire',()=>{
 for(const key of ['charged','recharge','no EP','immune','friendly','beacon','same category']){
  const {b,u,v,y,m,t}=fixture(['Tail Whip','Tackle'])
  v.moves[3]=({charged:'Solar Beam',recharge:'Hyper Beam','no EP':'Ice Beam',immune:'Shadow Ball',friendly:'Thunder Shock',beacon:'Dazzling Gleam','same category':'Quick Attack'})[key]
  if(key==='no EP')v.energy=1
  if(key==='friendly'){t.kind='water';where(b,u).kind='water'}
  if(key==='beacon'){b.goal=at(b,4,3).i;b.goalHP=120;b.goalSide=0}
  const p=preview(b,u,m,t),row=p.rows.find(r=>r.uid===y.uid)
  const s=statExample(b,row,p.follow)
  assert.ok(s?.linked,key)
  assert.equal(s.unchanged,undefined,key)
 }
})

test('Refreshing, cancelling or ending a stat change only promises damage when the numbers change',()=>{
 for(const mode of ['refresh','cancel','sleep','stun','lethal','none','already lethal']){
  const {b,u,v,y,m,t}=fixture(['Tail Whip','Tackle'])
  if(mode==='refresh')y.status.defenseDown=1
  if(mode==='cancel')y.status.defenseUp=2
  if(mode==='sleep'||mode==='stun')v.status[mode]=1
  if(mode==='already lethal'||mode==='lethal')y.hp=1
  const choice=mode==='lethal'?moves['Rock Smash']:mode==='none'?moves['Water Gun']:m
  u.moves[0]=choice.name
  if(choice===moves['Water Gun'])u.moves[1]='Swift'
  const p=preview(b,u,choice,t),row=p.rows.find(r=>r.uid===y.uid)
  const example=statExample(b,row,p.follow)
  if(mode==='cancel'){
   assert.match(statSummary(row.stats[0]),/reset/)
   assert.ok(example.now>example.old)
   assert.ok(act(b,choice,t.i))
   assert.equal(y.status.defenseUp,undefined)
   assert.equal(y.status.defenseDown,undefined)
   assert.equal(forecast(b,v,moves.Tackle,y).power,example.now)
  }else{
   if(mode==='refresh')assert.match(statSummary(row.stats[0]),/refreshed/)
   if(mode==='lethal')assert.equal(row.ko,true)
   assert.equal(example,undefined,mode)
  }
 }
})

test('A ring around the attacking partner can be the boosted move or the unchanged alternative',()=>{
 for(const physical of [true,false]){
  const name=physical?'Tail Whip':'Metal Sound'
  const {b,u,v,y,m,t}=fixture([name,physical?'Bulldoze':'Water Gun'])
  v.moves[3]=physical?'Water Gun':'Bulldoze'
  const p=preview(b,u,m,t),row=p.rows.find(r=>r.uid===y.uid)
  const pair=statExample(b,row,p.follow)
  assert.equal(pair.linked,true,name)
  assert.equal(pair.move,physical?'Bulldoze':'Water Gun')
  assert.equal(pair.unchanged.move,physical?'Water Gun':'Bulldoze')
  const expected=physical?pair.now:pair.unchanged.damage
  const start=y.hp
  assert.ok(act(b,m,t.i))
  assert.ok(act(b,moves.Bulldoze,v.i))
  assert.equal(start-y.hp,expected)
 }
})

test('A second move that would also hit the beacon is excluded from a single-target comparison',()=>{
 const {b,u,y,v,m,t}=fixture(['Metal Sound','Water Gun'])
 v.moves[3]='Bulldoze'
 b.objective='siege';b.goalSide=1;b.goalHP=b.goalMax=120
 for(const [x,z,hitsBeacon] of [[4,2,true],[6,2,false]]){
  b.goal=at(b,x,z).i
  const effect=preview(b,v,moves.Bulldoze,where(b,v))
  assert.ok(effect.rows.some(row=>row.uid===y.uid))
  assert.equal(!!effect.goal,hitsBeacon)
  const p=preview(b,u,m,t),row=p.rows.find(r=>r.uid===y.uid)
  const pair=statExample(b,row,p.follow)
  assert.ok(pair.linked)
  assert.equal(pair.unchanged?.move,hitsBeacon?undefined:'Bulldoze')
 }
})

test('Partner damage includes falls and hot landings and a Berry may erase the opening',()=>{
 for(const mode of ['fall','hot landing','Berry','protected target','unsafe dash','reactive damage']){
  const reply=mode==='unsafe dash'?'Trailblaze':'Tackle'
  const {b,u,v,y,m,t}=fixture(['Tail Whip',reply])
  const landing=at(b,3,4)
  if(mode==='fall'){t.h=3;landing.h=0}
  if(mode==='hot landing'||mode==='protected target'||mode==='unsafe dash')landing.kind='lava'
  if(mode==='protected target'){y.hp=48;y.wild=true;y.luminous=true}
  if(mode==='unsafe dash')at(b,4,3).kind='lava'
  if(mode==='Berry'){y.held='Sitrus Berry';y.hp=142}
  if(mode==='reactive damage')y.passive='Spines'
  const previous=structuredClone(b)
  const view=preview(b,u,m,t)
  const row=view.rows.find(r=>r.uid===y.uid)
  const hint=statExample(b,row,view.follow)
  assert.deepEqual(previous,b)
  assert.ok(act(b,m,t.i))
  assert.equal(active(b),v)
  const hit=preview(b,v,moves[reply],where(b,y)),hp=y.hp
  const offer=followThrough(b,v)
  assert.deepEqual(view.follow,offer??null)
  if(mode==='hot landing'||mode==='fall'){
   const extra=mode==='fall'?15:Math.ceil(y.max*.12)
   const expected=forecast(b,v,moves[reply],y).power+extra
   assert.equal(offer.damage,expected)
   assert.equal(hint.now,expected)
   assert.ok(act(b,moves[reply],y.i))
   assert.equal(hp-y.hp,offer.damage)
  }else{
   assert.equal(offer,undefined,mode)
   assert.equal(hint,undefined,mode)
   if(mode==='Berry')assert.ok(hit.rows.find(r=>r.uid===y.uid).delta>0)
   else assert.ok(needsWarning(hit),mode)
  }
 }
})

test('Each opening is withdrawn when the partner, target, available energy or safe line changes',()=>{
 for(const pair of cases){
  const [first,reply,drop,other]=pair
  const {b,u,v,y,m,t}=fixture(pair)
  assert.ok(act(b,m,t.i))
  const initial=followThrough(b,v)
  assert.ok(initial)
  for(const edit of [
   (a,z)=>{delete z.status[drop]},(a,z)=>z.hp=0,(a,z)=>z.reserve=true,
   a=>a.moves=[other],a=>a.energy=0,a=>a.status.sleep=1,a=>a.reserve=true,
   (a,z)=>z.i=at(b,10,7).i,(a,z)=>z.types=['Ghost'],(a,z)=>z.hp=1
  ]){
   const field=structuredClone(b),a=unit(field,v.uid),z=unit(field,y.uid)
   edit(a,z)
   assert.equal(followThrough(field,a),undefined,first+' · '+edit)
  }
  const fresh=fixture(pair)
  fresh.y.status[drop]=1
  assert.equal(preview(fresh.b,fresh.u,m,fresh.t).follow,null)
  fresh.y.status=drop==='defenseDown'?{defenseUp:2}:{spDefenseUp:2}
  assert.equal(preview(fresh.b,fresh.u,m,fresh.t).follow,null)
 }
})
test('A trainer can use the new opening without changing its four moves or spending an extra action',()=>{
 const {b,u,v,m,t}=fixture(cases[0])
 assert.ok(act(b,m,t.i))
 const before=structuredClone(b)
 const a=plan(b)
 assert.deepEqual(b,before)
 assert.equal(a.m.name,'Tackle')
 assert.equal(a.target,t.i)
 assert.equal(v.moves.length,4)
})
