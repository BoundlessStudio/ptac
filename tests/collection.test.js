import {fieldParty,huntParty} from './kanto-fixtures.mjs'
import {save} from './kanto-path.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {completeDex,dexIndex,guardians,wildStars,recordSightings,sanctuaries} from '../src/collection.js'
import {newCampaign,expedition,encounter,settle,leaveWild,register} from '../src/campaign.js'
import {ids,createMon,getLearn} from '../src/roster.js'
import {populations} from '../src/story.js'
import {battle,itemMove} from '../src/combat.js'
import {moves} from '../src/rules.js'
import {preview,needsWarning} from '../src/planning.js'
import {template} from '../src/workshop.js'
import {restoreSave} from '../src/saves.js'

test('The Pokédex distinguishes registered species, individual partners, current areas and sanctuaries',()=>{
 const c=fieldParty()
 c.box.push(createMon(25,9,820,true),createMon(25,7))
 register(c,133)
 const d=dexIndex(c)
 assert.equal(d.all.caught,5)
 assert.equal(d.all.missing.length,146)
 assert.deepEqual(d.partners.get(25),[1,4,5])
 assert.equal(d.partners.has(133),false)
 assert.deepEqual([...d.shine],[25])
 for(const [i,q] of d.regions.entries()){
  assert.equal(q.total,populations[i].length)
  assert.deepEqual(q.missing,populations[i].filter(id=>!c.caught.includes(id)))
 }
 assert.deepEqual(guardians,[144,145,146,150,151])
 assert.ok(guardians.every(id=>sanctuaries(id).length===2))
 assert.deepEqual(d.special.missing,guardians)
 c.caught=[...ids.slice(1),151]
 assert.equal(completeDex(c),false)
 c.caught=[...ids].reverse()
 assert.ok(completeDex(c))
 assert.ok(dexIndex(c).regions.every(v=>!v.missing.length))
})

test('Any completed Pokédex earns a second shiny roll that preserves the original encounters',()=>{
 const c=newCampaign()
 c.caught=ids.slice();c.seen=ids.slice()
 const partial={...c,caught:ids.filter(id=>id!==151)}
 // Mew is a sanctuary partner. Missing it does not change wild pools.
 let extra=0,ordinary=0,nonLead=0
 for(let n=0;n<4096;n++){
  partial.region=c.region=n%8
  partial.seed=c.seed=Math.imul(n+100,19081)>>>0
  partial.expeditions=c.expeditions=n
  const base=expedition(partial),reward=expedition(c)
  assert.deepEqual(reward,base)
  const before=encounter(partial,{expedition:base}).units.filter(v=>v.wild)
  const after=encounter(c,{expedition:reward}).units.filter(v=>v.wild)
  const expected=before.map((u,i)=>{
   if(u.luminous){ordinary++;assert.ok(after[i].luminous)}
   if(!u.luminous&&after[i].luminous){extra++;if(i)nonLead++}
   return {...u,luminous:after[i].luminous}
  })
  assert.deepEqual(after,expected,'Only palettes may change on expedition '+n)
  if(n%97===0)assert.deepEqual(after,encounter(c,{expedition:reward}).units.filter(v=>v.wild))
 }
 assert.ok(extra>0&&ordinary>0&&nonLead>0,JSON.stringify({extra,ordinary,nonLead}))
})

test('A Pokémon counts as seen after deployment, including a recalled partner. Fresh reserves do not count',()=>{
 const c=newCampaign()
 const b={units:[{id:37,side:1},{id:110,reserve:true},{id:137,reserve:true,deployed:true},{id:71,reserve:true,deployed:false},{id:37,side:1,hp:0}]}
 recordSightings(c,b);recordSightings(c,b)
 assert.ok(c.seen.includes(37)&&c.seen.includes(137))
 assert.equal(c.seen.filter(id=>id===37).length,1)
 assert.ok(!c.seen.includes(110)&&!c.seen.includes(71))
 b.units[1].deployed=true
 recordSightings(c,b)
 assert.ok(c.seen.includes(110))
})

test('A forecast warns about all shiny wild knockouts, including collateral on a water chain',()=>{
 const map=template(-1).map
 map.starts=[[48],[49,38,39]]
 const b=battle({map,team:[25],enemy:[9,7,129],wild:true,level:20})
 const [u,v,w,z]=b.units
 b.cur=u.uid;u.moved=true
 for(const t of [49,38,39])b.tiles[t].kind='water'
 w.luminous=z.luminous=true;w.hp=z.hp=1
 assert.deepEqual(wildStars(b),[w,z])
 const atRisk=preview(b,u,moves.Thunderbolt,b.tiles[49])
 assert.deepEqual(atRisk.shinyRisk,[w.uid,z.uid])
 assert.equal(atRisk.trailRisk,false)
 assert.ok(needsWarning(atRisk))
 assert.equal(needsWarning(preview(b,u,itemMove('Poké Ball'),b.tiles[w.i])),false)
 w.hp=0;z.reserve=true
 assert.equal(wildStars(b).length,0)
 z.reserve=false;z.wild=false
 assert.equal(wildStars(b).length,0)
})

test('Catches keep the four moves seen on a suspended hunt and revert temporary Transform',()=>{
 for(const copy of [false,true])for(const leave of [false,true]){
  const c=huntParty(101,copy?'lavender':'cerulean'),q=expedition(c)
  q.enemy=copy?[132,92]:[129,54]
  const ctx={expedition:q},b=encounter(c,ctx)
  const u=b.units[0],v=b.units.find(a=>a.wild)
  const wanted=copy?[...v.moves]:[...v.moves.slice(2),...v.moves.slice(0,2)]
  if(copy){
   v.original={moves:wanted.slice(),types:v.types.slice()}
   v.copy=2;v.moves=[...u.moves];v.types=[...u.types]
  }else v.moves=wanted.slice()
  b.captured=[v.uid];v.left=v.captured=true;v.hp=0;v.caughtIn='Ultra Ball';b.bag['Ultra Ball']--
  b.cur=u.uid
  if(leave)assert.ok(leaveWild(c,b,ctx))
  else{b.end='win';settle(c,b,ctx)}
  const m=c.box.at(-1)
  assert.deepEqual(m.moves,wanted)
  assert.ok(wanted.every(k=>getLearn(m).includes(k)))
  const next=restoreSave(JSON.parse(JSON.stringify(save(c))))
  assert.deepEqual(next?.c.box.at(-1).moves,wanted)
 }
})

