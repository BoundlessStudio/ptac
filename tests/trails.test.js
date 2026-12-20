import {habitats,huntParty} from './kanto-fixtures.mjs'
import {save as file,visit} from './kanto-path.mjs'
import {localPool} from '../src/kanto/atlas.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {newCampaign,encounter,expedition,settle,roamer,heal,night,advance} from '../src/campaign.js'
import {pinTrail,trackable,inHabitat,progress,trailGoal,expeditionHints} from '../src/trails.js'
import {validSave,restoreSave} from '../src/saves.js'
import {populations} from '../src/story.js'
import {ids,species} from '../src/roster.js'

function outing(c,end='win',catchId=0){
 const ctx={expedition:expedition(c)}
 const b=encounter(c,ctx)
 b.end=end
 if(catchId)b.captured=[b.units.find(u=>u.side&&u.id===catchId).uid]
 const result=settle(c,b,ctx)
 assert.equal(result,settle(c,b,ctx))
 return result
}
test('The atlas names the actual wild lead across all regions, times and trail types without spending a roll',()=>{
 assert.equal(habitats.length,53)
 for(const p of habitats){
  const c=huntParty(34,p.id)
  const kinds=new Set(),maps=new Set()
  for(let i=0;i<96;i++){
   c.seed=i;c.hour=i%24;c.expeditions=i;c.day=1+Math.floor(i/24)
   const before=structuredClone(c)
   const hint=expeditionHints(c,expedition(c))
   assert.deepEqual(c,before)
   const q=expedition(c),b=encounter(c,{expedition:q})
   const group=b.units.filter(v=>v.side&&v.wild&&v.deployed&&!v.reserve)
   assert.deepEqual(group.map(v=>v.id),q.enemy)
   assert.equal(hint.tracks,(q.rare?'Rare trail · ':'Tracks of ')+group[0].name)
   assert.equal(hint.pin,'')
   if(q.rare)assert.equal(group[0].id,roamer(c))
   kinds.add(q.rare);maps.add(q.map)
  }
  assert.equal(kinds.size,2);assert.deepEqual([...maps],[p.map])
 }
})
test('A Pokédex search distinguishes clues, nonlocal pins and real sightings without replacing the tracks',()=>{
 const c=huntParty()
 const first=expedition(c),hint=expeditionHints(c,first)
 assert.equal(species[roamer(c)].name,'Tangela')
 assert.equal(hint.tracks,'Tracks of Weedle')
 for(const [id,n,pin] of [[131,2,'5 Badges'],[54,2,'Find habitat'],[10,0,'0 / 2 clues'],[10,1,'1 / 2 clues'],[10,2,'In this group'],[14,0,'In this group']]){
  const state={...c,trail:id,clues:{[id]:n}},q=expedition(state)
  assert.deepEqual(expeditionHints(state,q),{tracks:hint.tracks,pin})
  assert.equal(q.enemy.includes(id),pin==='In this group')
  if(n<2)assert.deepEqual(q.enemy,first.enemy)
 }
})
test('Each natural habitat can produce its full population. A ready trail keeps the original roamer and group size.',()=>{
 assert.deepEqual(ids.filter(id=>!trackable(id)),[1,2,3,4,5,6,7,8,9,40,106,107,133,134,135,136,137,138,139,140,141,142,144,145,146,150,151])
 for(const p of habitats){
  const {region}=p
  for(const id of localPool(p)){
   const c=huntParty(101,p.id,true)
   const original=expedition(c,{rare:true})
   assert.ok(pinTrail(c,id)&&inHabitat(id,region,p.id))
   c.clues={[id]:trailGoal}
   const q=expedition(c,{rare:true})
   assert.equal(q.enemy[0],roamer(c));assert.equal(q.enemy.length,original.enemy.length)
   assert.deepEqual(expeditionHints(c,q),{tracks:'Rare trail · '+species[roamer(c)].name,pin:'In this group'})
   assert.ok(q.enemy.includes(id))
   assert.equal(new Set(q.enemy).size,q.enemy.length)
   assert.equal(Object.hasOwn(q,'shiny'),false)
   const b=encounter(c,{expedition:q})
   const initial=encounter(c,{expedition:original})
   assert.equal(b.units.find(v=>v.wild).luminous,initial.units.find(v=>v.wild).luminous)
   assert.ok(b.units.some(u=>u.side&&u.id===id&&u.wild&&u.uid===b.trailUid),id)
   assert.equal(validSave(file(c,{...b,trailUid:1},{expedition:q})),false)
   assert.equal(validSave(file(c,b,{expedition:q})),true)
  }
 }
})
test('Local clues survive travel, a loss and changing the pin. Catching the tracked species ends the trail.',()=>{
 // A natural Caterpie sighting would award both clues on the first win.
 const c=huntParty(483)
 assert.equal(pinTrail(c,150),false)
 pinTrail(c,10)
 outing(c,'loss');assert.equal(progress(c),0)
 assert.equal(c.place,'viridian');visit(c,'forest')
 for(let step=0;step<12&&expedition(c).enemy.includes(10);step++)advance(c,1)
 assert.ok(!expedition(c).enemy.includes(10))
 outing(c);assert.equal(progress(c),1)
 pinTrail(c,10);assert.equal(c.trail,undefined)
 pinTrail(c,131);outing(c);assert.equal(progress(c),0)
 pinTrail(c,10);assert.equal(progress(c),1)
 visit(c,'cerulean');outing(c);assert.equal(progress(c),1)
 visit(c,'forest');outing(c);assert.equal(progress(c),trailGoal)
 assert.equal(restoreSave(file(c)).c.trail,10)
 assert.ok(expedition(c).enemy.includes(10))
 outing(c,'win',10);assert.ok(c.caught.includes(10))
 assert.equal(c.trail,undefined);assert.equal(progress(c,10),0)
})
test('A deployed Pokémon with 125 Speed earns both clues. Imported clues and pins are validated.',()=>{
 const c=huntParty()
 pinTrail(c,10);c.box[1].nature='Curious';c.box[1].held='Choice Scarf'
 outing(c);assert.equal(progress(c),trailGoal)
 const save=file(c)
 assert.ok(validSave(save))
 for(const extra of [{trail:144},{trail:2511},{trail:'10'},{clues:{10:3}},{clues:{150:1}},{clues:{10:-1}},{clues:{'010':1}}]){
  assert.equal(validSave({...save,c:{...c,...extra}}),false)
 }
})
test('The Centre can take a party into night or back to morning without skipping a requested date',()=>{
 const c=newCampaign();c.box[0].condition=.54
 heal(c,true);assert.equal(c.hour,19);assert.equal(c.day,1);assert.ok(night(c));assert.ok(!c.box[0].condition)
 const ctx={expedition:expedition(c)}
 assert.equal(encounter(c,ctx).night,true)
 heal(c);assert.equal(c.hour,7);assert.equal(c.day,2);assert.ok(!night(c))
})
