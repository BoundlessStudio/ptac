import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {newCampaign,openField} from '../src/campaign.js'
import {ids,species,createMon,getLearn,levelUp} from '../src/roster.js'
import {moves,coverageMove,moveInfo,altersStats} from '../src/rules.js'
import {currentName,updateMoveNames} from '../src/move-names.js'
import {restoreSave,validSave} from '../src/saves.js'
import {actions,active,unit,effectiveness,battle} from '../src/combat.js'
import {recallMove} from '../src/move-reminder.js'
import {termList} from '../src/terms.js'
import {changes} from '../src/battle-stats.js'

const json=name=>JSON.parse(readFileSync(new URL(name,import.meta.url)))
const prior=json('./learnsets-v28.json').map(row=>row.split('/'))
const official=json('./reference-modern.json')
const aliases={
 Raincall:'Rain Dance',Noonday:'Sunny Day','Sap tap':'Mega Drain','Gravel spray':'Rock Tomb',
 'Poison fang':'Poison Fang','Metal claw':'Metal Claw','Static veil':'Static Boost',Magnet:'Magnetic Tug',
 Numb:'Venom Jet','Thought lock':'Mind Burst','Drake breath':'Dragon Stream'
}
const translate=key=>aliases[key]||key
const copy=x=>JSON.parse(JSON.stringify(x))

test('Every new pairing has direct modern learn data and every species opens with a recognizable move',()=>{
 assert.equal(prior.length,151)
 const modern=new Set(),used=new Set(),introduced=new Set()
 let pairs=0,ready=0,openers=0,withStat=0,early=0
 for(const id of ids){
  const s=species[id],old=new Set(prior[id-1].map(translate))
  const kit=s.learn.slice(0,4),names=kit.filter(k=>official[k])
  assert.ok(names.length>=(id===132?1:2),s.name)
  if(names.length>=3)openers++
  if(kit.some(k=>altersStats(moves[k])))withStat++
  if(names.some(k=>coverageMove(s,moves[k])))early++
  for(const name of s.learn){
   used.add(name)
   if(old.has(name))continue
   assert.ok(official[name]?.direct.includes(id),s.name+' lacks direct compatibility for '+name)
   if(official[name].generation>=8)modern.add(name)
   introduced.add(name)
   pairs++
  }
  if(s.learn.some((name,j)=>s.levels[j]<=10&&coverageMove(s,moves[name])))ready++
 }
 assert.equal(used.size,257)
 assert.equal(pairs,993)
 assert.ok(introduced.size>=48)
 assert.equal(ready,144)
 assert.ok(openers>=142&&withStat>=88&&early>=66)
 assert.deepEqual([...modern].sort(),['Breaking Swipe','Chilling Water','Life Dew','Pounce','Skitter Smack','Trailblaze'])
 for(const [id,k] of [[135,'Trailblaze'],[4,'Breaking Swipe'],[35,'Chilling Water'],[52,'Snarl']]){
  const m=createMon(id,5)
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

test('2,567 prior unlocks remain after retiring five Ditto moves. Leveling never changes equipped moves',()=>{
 let count=0
 for(const id of ids){
  const s=species[id],old=id===132?['Transform']:prior[id-1],m=createMon(id,1)
  if(id===132)assert.deepEqual(prior[id-1].slice(1),['Vault','Fortify','Transpose','Swift Rush','Drive'])
  m.moves=old.slice(0,4).map(translate)
  const original=m.moves.slice()
  let index=0
  for(const key of old){
   const gate=key==='False Swipe'?5:Math.max(1,(index++-4)*2)
   const name=translate(key)
   const i=s.learn.indexOf(name)
   assert.ok(i>=0&&s.levels[i]<=gate,s.name+' · '+name+' Lv. '+gate)
   count++
  }
  for(let level=1;level<=55;level++){
   assert.equal(m.level,level)
   assert.deepEqual(m.moves,original)
   assert.ok(m.moves.every(k=>getLearn(m).includes(k)))
   if(level<55)assert.equal(levelUp(m,40+level*4),1)
  }
 }
 assert.equal(count,2567)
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
   assert.ok(candidates.length>=4)
   m.moves=candidates.slice(0,4)
   const before=copy(m)
   for(let slot=0;slot<4;slot++){
    const result=recallMove(m,slot,k)
    const expected=m.moves.with(slot,k)
    assert.deepEqual(result.moves,expected)
    assert.deepEqual(actions(result).map(a=>a.name),expected)
    assert.equal(recallMove(result,(slot+1)%4,k),undefined)
    checks++
   }
   assert.deepEqual(m,before)
   for(const slot of [-1,4,5,1.5,'0'])assert.equal(recallMove(m,slot,k),undefined)
  }
 }
 assert.equal(checks,3559*4)
})

test('Version 28 moves migrate in all saved teams, suspended fights, copied moves, casts and linked actions',()=>{
 const c=newCampaign(28),b=openField(c)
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
 const upgraded=restoreSave(copy(d))
 assert.ok(upgraded&&validSave(upgraded))
 assert.deepEqual(restoreSave(copy(upgraded)),upgraded)
 assert.equal(upgraded.c.box[80].nickname,'Magnet')
 assert.equal(upgraded.c.box[80].held,'Magnet')
 for(const [i,m] of upgraded.c.box.entries()){
  if(m.id===132){
   assert.deepEqual(m.moves,['Transform'])
   assert.equal(m.legacy,undefined)
   continue
  }
  assert.deepEqual(m.moves,prior[i].slice(0,4).map(translate))
  assert.deepEqual(m.legacy,prior[i].map(translate))
 }
 for(const field of [upgraded.b,upgraded.resume.b]){
  assert.deepEqual(active(field).moves,keys.slice(0,4).map(translate))
  assert.deepEqual(active(field).original.moves,keys.slice(4,8).map(translate))
  assert.equal(active(field).nickname,'Numb')
  assert.equal(active(field).held,'Magnet')
  assert.equal(unit(field,ally.uid).assist.move,'Rain Dance')
  assert.equal(field.casts.at(-1).name,'Dragon Stream')
  assert.equal(field.log[0],'Magnet used Magnet.')
 }
 const sample={hall:{team:[{moves:keys.slice(-4)}]},reward:{learned:keys.slice()},moves:keys.slice(),name:'Raincall',held:'Magnet'}
 updateMoveNames(sample)
 assert.deepEqual(sample.hall.team[0].moves,keys.slice(-4).map(translate))
 assert.deepEqual(sample.reward.learned,keys.map(translate))
 assert.deepEqual(sample.moves,keys.map(translate))
 assert.equal(sample.name,'Raincall')
 assert.equal(sample.held,'Magnet')
 for(const k of keys)assert.equal(currentName(k),aliases[k])
 for(const k of ['__proto__','constructor','not a move',null,{},5]){
  const bad=copy(d);bad.b.units[0].moves[0]=k
  assert.equal(restoreSave(bad),null)
 }
})

test('All plain-language stat labels work as terms, including signs, punctuation and fractions',()=>{
 for(const {label} of Object.values(changes)){
  const found=termList('Status • '+label+' · 2 turns').find(([word])=>word===label)
  assert.ok(found?.[1].length>25,label)
 }
 assert.match(moveInfo(moves['Thunder Wave']),/skip next turn/)
 assert.match(moveInfo(moves['String Shot']),/Speed −32%/)
 assert.match(moveInfo(moves['Web trap']),/1 step per turn/)
 assert.match(moveInfo(moves['Flame Charge']),/Leap.*user Speed/)
 for(const m of Object.values(moves)){
  assert.doesNotMatch(moveInfo(m),/undefined|NaN|attackUp|attackDown|defenseUp|defenseDown|haste|slow|snare/i,m.name)
  for(const [word,description] of termList(moveInfo(m)))assert.ok(description,m.name+' · '+word)
 }
})
