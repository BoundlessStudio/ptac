import test from 'node:test'
import {gymBoard} from '../src/kanto/gym-ui.js'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {restoreSave} from '../src/saves.js'
import {active} from '../src/combat.js'
import {auto} from '../src/ai.js'
import {catalogByKey,contextOf,storyline} from '../src/story.js'
import {encounter,settle} from '../src/campaign.js'
import {createMon,getLearn} from '../src/roster.js'
import {compareTypes} from '../src/matchups.js'
import {counterOption,rematchTip} from '../src/matchup-ui.js'
import {collectionLimit} from '../src/capacity.js'
import {landmarks} from '../src/kanto/atlas.js'
import {availablePool} from '../src/kanto/populations.js'
import {trailTo} from '../src/kanto/travel.js'
import {pinTrail,trackable} from '../src/trails.js'
import {withParty} from './kanto-fixtures.mjs'
import {viridian,helper,clear,eight,save,verify,visit} from './kanto-path.mjs'

function getLoss(){
 const {c}=restoreSave(JSON.parse(readFileSync(new URL('kanto-quiet-floor-current.json',import.meta.url))))
 visit(c,'tower')
 const ctx=contextOf(catalogByKey.farewell),b=encounter(c,ctx)
 assert.equal(counterOption(c,b),undefined)
 for(let i=0;i<200&&!b.end;i++){
  assert.ok(active(b)?.hp)
  auto(b);b.events=[]
 }
 assert.equal(b.end,'loss')
 settle(c,b,ctx)
 verify(c,b,ctx)
 return {c,b,ctx}
}

test('The four-partner Tower blackout offers a useful fifth partner, with a pin after reload and no change to the seed',()=>{
 const {c,b,ctx}=getLoss(),before=structuredClone([c,b])
 assert.equal(c.order.length,4)
 const option=counterOption(c,b)
 assert.ok(option?.hits?.[0]?.foe,'Missing fifth partner for the Tower rematch')
 assert.deepEqual([option.id,option.place,option.move,option.hits[0].foe.id],[67,'r9','Submission',112])
 const level=Math.max(...b.units.filter(u=>u.side).map(u=>u.level))-6
 assert.ok(availablePool(c,landmarks[option.place]).includes(option.id))
 assert.ok(!trailTo(c,option.place).blocked&&trackable(option.id))
 assert.ok(getLearn({id:option.id,level}).includes(option.move))
 const {out,back}=compareTypes({id:option.id,level,moves:[option.move]},option.hits[0].foe)
 assert.ok(out?.mult>1&&!(back?.mult>1))
 const html=rematchTip(c,b)
 assert.match(html,/Add a partner · 4 vs 5/)
 assert.match(html,/Track Machoke on Route 9.*Submission.*Rhydon/)
 assert.match(html,/data-act="findCounter"/)
 assert.doesNotMatch(html,/Lorelei|League|Guaranteed/)
 assert.deepEqual([c,b],before)
 const d=restoreSave(JSON.parse(JSON.stringify(save(c,b,ctx))))
 assert.ok(pinTrail(d.c,option.id))
 assert.equal(d.c.trail,option.id)
 assert.equal(rematchTip(d.c,d.b),html)
 assert.equal(d.c.seed,c.seed)
 verify(d.c,d.b,d.ctx)
})

test('PC has priority. Never point at a fainted or underlevel duplicate, an unavailable field or a full box',()=>{
 const {c,b}=getLoss()
 const m=createMon(67,35)
 m.moves=['Submission','Bulk Up']
 const first=c.box.length
 c.box.push({...m,condition:0},{...m,level:5},{...m,nickname:'Rock & Roll'},m)
 const o=counterOption(c,b)
 assert.equal(o.index,first+2)
 assert.ok(o.m===c.box[first+2])
 assert.match(rematchTip(c,b),/Add Rock &amp; Roll from your PC/)
 c.box.length=first
 c.box.push(...Array(collectionLimit-first).fill({...m,condition:0}))
 assert.equal(counterOption(c,b),undefined)
 assert.doesNotMatch(rematchTip(c,b),/findCounter|Track Machoke/)
 c.box[collectionLimit-1]=m
 assert.equal(counterOption(c,b).index,collectionLimit-1)
 c.order.push(collectionLimit-1)
 assert.equal(counterOption(c,b),undefined)
 c.order.push(collectionLimit-2)
 assert.equal(counterOption(c,b),undefined)
})

test('This tip only appears for the real campaign encounter, after a defeat with room to grow',()=>{
 const {c,b}=getLoss()
 for(const change of [{mode:'Skirmish'},{mode:'Request'},{mode:'Community'},{mode:'Tower'},{end:null},{end:'win'},
  {objective:'escort'},{place:'indigo'},{label:'Test'},{id:b.id+1},{wild:true}]){
  assert.equal(counterOption(c,{...b,...change}),undefined,JSON.stringify(change))
 }
 const empty=structuredClone(b)
 empty.units=empty.units.filter(v=>!v.side)
 assert.equal(counterOption(c,empty),undefined)
})

test('All starter matchups at zero to eight Badges check the actual evolved opponent and the attainable habitat',()=>{
 const seen=new Set(),counts=new Set()
 const duels=storyline.filter(q=>q.objective==='duel'&&(q.rocket||q.rival>=2&&q.rival<6||q.key==='gate'))
 for(const first of [1,4,7,25])for(let badges=0;badges<=8;badges++){
  const c=withParty(viridian(first,83),[first,16],5)
  if(badges===8)eight(c,{check:false})
  else for(let i=0;i<badges;i++){clear(c,'coach'+i);clear(c,'gym'+i)}
  assert.equal(c.trainer.first,first)
  assert.equal(c.badges.length,badges)
  for(const q of duels){
   const b=encounter(c,contextOf(q))
   b.end='loss'
   const before=structuredClone([c,b])
   const o=counterOption(c,b)
   if(!o)continue
   assert.deepEqual([c,b],before)
   seen.add(q.key);counts.add(badges)
   assert.ok(o.hits.length)
   const foe=o.hits[0].foe
   assert.ok(b.units.some(u=>u.side&&u.id===foe.id))
   const level=Math.max(...b.units.filter(u=>u.side).map(u=>u.level))-6
   const member=o.m||{id:o.id,level,moves:[o.move]}
   if(o.m){
    assert.ok(c.box[o.index]===o.m&&!c.order.includes(o.index)&&o.m.condition!==0&&o.m.moves.includes(o.move))
   }else{
    assert.ok(availablePool(c,landmarks[o.place]).includes(o.id))
    assert.ok(!trailTo(c,o.place).blocked&&trackable(o.id))
    assert.ok(getLearn({id:o.id,level}).includes(o.move))
   }
   const {out,back}=compareTypes(member,foe)
   assert.ok(out?.mult>1&&!(back?.mult>1))
   assert.match(rematchTip(c,b),/Add a partner/)
  }
 }
 assert.deepEqual([...seen].sort(),duels.map(q=>q.key).sort())
 assert.equal(counts.size,9)
})

test('The first trip compares party and ace levels and uses moves this party can learn, without spending a day or opening the last Gym',()=>{
 for(const first of [1,4,7,25]){
  const c=viridian(first,83)
  const before=structuredClone(c)
  const text=(state=c)=>gymBoard(state).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ')
  const guide=text()
  assert.match(guide,/Your party’s highest level is 5.*wild expedition/)
  assert.equal(guide.match(/Ace · Lv. 9/g)?.length,7)
  assert.match(guide,/Unknown Leader/)
  assert.doesNotMatch(guide,/Giovanni/)
  assert.deepEqual(c,before)
  assert.match(guide,/Diglett is immune.*Psyduck in Cerulean/)
  assert.doesNotMatch(guide,/Mud Shot|Use Rain Dance/)
  if(first===7){
   const trained=structuredClone(c)
   trained.box[0].level=6
   assert.match(text(trained),/Diglett is immune.*Use Rain Dance/)
   trained.box[0].level=7
   assert.match(text(trained),/Mud Shot.*Use Rain Dance/)
  }
  helper(c,54,8)
  assert.equal(c.order[1],1)
  assert.match(text(),/Your party’s highest level is 8.*Diglett is immune.*Use Rain Dance/)
  const trio=structuredClone(c)
  helper(trio,50,8)
  assert.match(text(trio),/Your party’s highest level is 8.*Mud Shot.*Use Rain Dance/)
  trio.box[2].condition=0
  assert.match(text(trio),/Diglett is immune.*Use Rain Dance/)
  c.box[1].condition=0
  assert.match(text(),/Diglett is immune.*Heal your Psyduck for Rain Dance/)
  assert.doesNotMatch(text(),/Psyduck in Cerulean|Use Rain Dance/)
  c.box[1]=createMon(54,9)
  assert.doesNotMatch(text(),/wild expedition/)
  c.box[1]=createMon(54,12)
  assert.match(text(),/Mud Shot.*Use Rain Dance/)
  c.box[1]=createMon(54,5)
  clear(c,'coach0')
  clear(c,'gym0')
  assert.doesNotMatch(text(),/Your party’s highest|Psyduck in Cerulean/)
 }
})
