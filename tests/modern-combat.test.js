import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {newCampaign,openField} from '../src/campaign.js'
import {ids,species,createMon,getLearn,levelUp} from '../src/roster.js'
import {moves,coverageMove,moveInfo,altersStats} from '../src/rules.js'
import {fieldSave} from './kanto-fixtures.mjs'
import {restoreSave,validSave} from '../src/saves.js'
import {actions,active,unit,effectiveness,battle} from '../src/combat.js'
import {recallMove} from '../src/move-reminder.js'
import {termList} from '../src/terms.js'
import {changes} from '../src/battle-stats.js'

const json=name=>JSON.parse(readFileSync(new URL(name,import.meta.url)))
const prior=json('./learnsets-v28.json').map(row=>row.split('/'))
const official=json('./reference-modern.json')
const beta=json('./legacy-catalog.json').kits
const eligible=json('./reference-moves.json')
const aliases={
 Raincall:'Rain Dance',Noonday:'Sunny Day','Sap tap':'Mega Drain','Gravel spray':'Rock Tomb',
 'Poison fang':'Poison Fang','Metal claw':'Metal Claw','Static veil':'Static Boost',Magnet:'Magnetic Tug',
 Numb:'Venom Jet','Thought lock':'Mind Burst','Drake breath':'Dragon Stream'
}
const translate=key=>aliases[key]||key
const copy=x=>JSON.parse(JSON.stringify(x))

test('Verify every new pairing at its original form, modern coverage and compatible prior evolutions',()=>{
 assert.equal(prior.length,151)
 const modern=new Set(),used=new Set(),introduced=new Set()
 let pairs=0,ready=0,openers=0,withStat=0,early=0
 for(const id of ids){
  const s=species[id],old=new Set(beta[id-1].learn)
  const kit=s.learn.slice(0,4),names=kit.filter(k=>official[k])
  assert.ok(names.length>=(id===132?1:2),s.name)
  if(names.length>=3)openers++
  if(kit.some(k=>altersStats(moves[k])))withStat++
  if(names.some(k=>coverageMove(s,moves[k])))early++
  for(const name of s.learn){
   used.add(name)
   if(official[name]?.generation>=8)modern.add(name)
   if(old.has(name))continue
   assert.ok(eligible[name]?.slice(2).includes(id),s.name+' lacks compatibility for '+name)
   introduced.add(name)
   pairs++
  }
  if(s.learn.some((name,j)=>s.levels[j]<=10&&coverageMove(s,moves[name])))ready++
 }
 assert.equal(used.size,192)
 assert.equal(pairs,870)
 assert.equal(introduced.size,49)
 assert.equal(ready,143)
 assert.deepEqual([openers,withStat,early],[150,90,76])
 // Every still-available direct modern pairing added in the earlier
 // overhaul remains backed by Sword/Shield, BD/SP or Scarlet/Violet.
 const direct=ids.flatMap(id=>species[id].learn.filter(k=>!prior[id-1].map(translate).includes(k)&&official[k]?.direct.includes(id)))
 assert.ok(direct.length>=1600)
 assert.deepEqual([...modern].sort(),['Breaking Swipe','Chilling Water','Life Dew','Pounce','Skitter Smack','Trailblaze'])
 for(const [id,k,level] of [[135,'Trailblaze',5],[4,'Breaking Swipe',30],[35,'Chilling Water',5],[52,'Snarl',5]]){
  const m=createMon(id,level)
  assert.ok(getLearn(m).includes(k),species[id].name)
  assert.ok(coverageMove(species[id],moves[k]))
  assert.ok(altersStats(moves[k]))
 }
})

test('No two fresh starting sets are completely immune to each other, including mirrors',()=>{
 const canHit=(a,z)=>a.learn.slice(0,4).some(k=>moves[k].p>0&&effectiveness(moves[k],z)>0)
 let pairs=0
 for(const i of ids)for(const j of ids){
  const a=species[i],z=species[j]
  if(i===132&&j===132){
   const b=battle({team:[i],enemy:[j]})
   for(const u of b.units)assert.deepEqual(actions(u,b).map(m=>m.name),['Struggle'])
  }else assert.ok(canHit(a,z)||canHit(z,a),a.name+' vs '+z.name)
  pairs++
 }
 assert.equal(pairs,22801)
})

test('Every retained Kanto move stays learnable. Leveling never changes equipped moves',()=>{
 let count=0
 for(const id of ids){
  const s=species[id],old=beta[id-1],m=createMon(id,1)
  if(id===132)assert.deepEqual(prior[id-1].slice(1),['Vault','Fortify','Transpose','Swift Rush','Drive'])
  const original=m.moves.slice()
  for(const name of old.learn){
   if(!moves[name])continue
   const i=s.learn.indexOf(name)
   const level=s.levels[i]
   assert.ok(i>=0&&level>=1&&level<=55,s.name+' · '+name+' Lv. '+level)
   assert.ok(getLearn({...m,level}).includes(name))
   if(level>1)assert.ok(!getLearn({...m,level:level-1}).includes(name))
   count++
  }
  for(let level=1;level<=55;level++){
   assert.equal(m.level,level)
   assert.deepEqual(m.moves,original)
   assert.ok(m.moves.every(k=>getLearn(m).includes(k)))
   if(level<55)assert.equal(levelUp(m,40+level*4),1)
  }
 }
 assert.equal(count,2112)
})

test('Each unlocked option works in each of four slots. Locked options, duplicates and fifth slots fail',()=>{
 let checks=0
 for(const id of ids){
  const s=species[id]
  for(const [i,k] of s.learn.entries()){
   const at=s.levels[i]
   const m=createMon(id,at)
   if(at>1){
    const earlier={...m,level:at-1}
    for(let from=0;from<4;from++)assert.equal(recallMove(earlier,from,k),undefined)
   }
   const candidates=getLearn(m).filter(name=>name!==k)
   if(id===132){
    assert.deepEqual(candidates,[])
    assert.deepEqual(m.moves,['Transform'])
    for(let slot=0;slot<4;slot++)assert.equal(recallMove(m,slot,'Vault'),undefined)
    continue
   }
   assert.ok(candidates.length>=2)
   m.moves=candidates.slice(0,4)
   const before=copy(m)
   for(let slot=0;slot<4;slot++){
    const result=recallMove(m,slot,k)
    if(slot>m.moves.length){assert.equal(result,undefined);continue}
    const expected=m.moves.slice()
    expected[slot]=k
    assert.deepEqual(result.moves,expected)
    assert.deepEqual(actions(result).map(a=>a.name),expected)
    assert.equal(recallMove(result,(slot+1)%4,k),undefined)
    checks++
   }
   assert.deepEqual(m,before)
   for(const slot of [-1,4,5,1.5,'0'])assert.equal(recallMove(m,slot,k),undefined)
  }
 }
 assert.equal(checks,11918)
})

test('Version 28 journeys are rejected without touching renamed moves, held items, nicknames or suspended fields',()=>{
 const c=newCampaign(28),b=battle({team:[25,4],enemy:[16,19]})
 c.box=ids.map(id=>({...createMon(id,55),moves:prior[id-1].slice(0,4),legacy:prior[id-1].slice()}))
 c.box[80].held=c.box[80].nickname='Magnet'
 const u=active(b),ally=b.units.find(v=>v.side===u.side&&v!==u&&!v.reserve)
 const keys=Object.keys(aliases)
 u.moves=keys.slice(0,4);u.original={moves:keys.slice(4,8),types:['Normal']};u.copy=2
 u.nickname='Numb';u.held='Magnet'
 b.casts.push({name:'Drake breath',uid:u.uid,i:ally.i,at:b.time+42})
 ally.assist={uid:u.uid,move:'Raincall',cells:[],at:b.time}
 b.log.unshift('Magnet used Magnet.')
 const d={version:2,c,b,ctx:{main:0},home:false,resume:copy({ctx:{main:0},b})}
 const before=copy(d)
 assert.equal(restoreSave(d),null)
 assert.deepEqual(copy(d),before)
 const live=fieldSave(battle({team:[25,4],enemy:[16,19]}))
 assert.ok(validSave(live))
 for(const k of ['__proto__','constructor','not a move',null,{},5]){
  const bad=copy(live);bad.b.units[0].moves[0]=k
  assert.equal(restoreSave(bad),null)
 }
})

test('All plain-language stat labels work as terms, including signs, punctuation and fractions',()=>{
 for(const {label} of Object.values(changes)){
  const found=termList('Status • '+label+' · until switched or reset').find(([word])=>word===label)
  assert.ok(found?.[1].length>25,label)
 }
 assert.match(moveInfo(moves['Thunder Wave']),/Paralysis · Speed −50%/)
 assert.match(moveInfo(moves['String Shot']),/Speed −2 · until switched or reset/)
 assert.match(moveInfo(moves['Grass Knot']),/1 step per turn/)
 assert.match(moveInfo(moves['Flame Charge']),/Leap.*user Speed/)
 for(const m of Object.values(moves)){
  assert.doesNotMatch(moveInfo(m),/undefined|NaN|attackUp|attackDown|defenseUp|defenseDown|haste|slow|snare/i,m.name)
  for(const [word,description] of termList(moveInfo(m)))assert.ok(description,m.name+' · '+word)
 }
})
