import test from 'node:test'
import assert from 'node:assert/strict'
import {save,verify,clear,visit,viridian,helper,allContent} from './kanto-path.mjs'
import {postgame,fieldParty} from './kanto-fixtures.mjs'
import {recruit,register,registerEvolution} from '../src/kanto/rewards.js'
import {adviceFor} from '../src/kanto/advice.js'
import {boxDefaults,boxSorts,boxFilters,storedPokemon,releaseBlock,releaseDuplicate,sameSpecies,evolutionWarning} from '../src/storage.js'
import {partnerSources,matchingSpecies} from '../src/collection-ui.js'
import {beginStudy,claimStudy,studyStep} from '../src/kanto/family-study.js'
import {encounter,expedition,settle} from '../src/campaign.js'
import {dexIndex,guardians} from '../src/collection.js'
import {evolutionPlan,evolve,species,createMon,ids} from '../src/roster.js'
import {restoreSave} from '../src/saves.js'
import {towerFloors} from '../src/tower.js'
import {places,localPool} from '../src/kanto/atlas.js'

test('PC release is by identity, requires a duplicate and never releases the starter, favorite, shiny, legendary or active partner',()=>{
 const c=fieldParty(54)
 const i=helper(c,16),j=helper(c,16),k=helper(c,16)
 const m=c.box[i]
 m.held='Shell Bell'
 assert.match(releaseBlock(c,0),/first partner/)
 assert.match(releaseBlock(c,j),/Party/)
 assert.match(releaseBlock(c,k+.5),/between battles/)
 assert.match(releaseBlock({...c,league:{}},k),/between battles/)
 assert.match(releaseBlock({...c,towerEntry:{closed:false}},k),/between battles/)
 c.order=[j,0,1,k]
 assert.deepEqual(sameSpecies(c,i),[j,k])
 assert.ok(!releaseDuplicate(c,i,structuredClone(m)))
 for(const [attr,reason] of [['favorite',/Favorites/],['luminous',/Shiny/]]){
  m[attr]=true
  assert.match(releaseBlock(c,i),reason)
  assert.ok(!releaseDuplicate(c,i,m))
  delete m[attr]
 }
 c.bag[m.held]=1e8
 assert.match(releaseBlock(c,i),/Bag/)
 c.bag[m.held]=0
 assert.match(releaseBlock(c,2),/only/)
 for(const id of guardians){
  const slot=recruit(c,createMon(id,44))
  c.order=c.order.filter(v=>v!==slot)
  assert.match(releaseBlock(c,slot),/Legendary/)
  c.box.pop()
  c.seen=c.seen.filter(n=>n!==id);c.caught=c.caught.filter(n=>n!==id)
 }
 const filter={...boxDefaults(),filter:'Releasable duplicates'}
 assert.deepEqual(storedPokemon(c,filter).list,[i])
 const before=c.order.map(v=>c.box[v])
 const log=c.caught.slice()
 assert.equal(releaseDuplicate(c,i,m),true)
 assert.deepEqual(c.order.map(v=>c.box[v]),before)
 assert.equal(c.bag['Shell Bell'],1)
 assert.deepEqual(c.caught,log)
 assert.equal(releaseDuplicate(c,i,m),false)
 assert.deepEqual(storedPokemon(c,filter).list,[])
 verify(c)
})
test('Sorting, paging, searching, favorites and missing evolution filters never renumber a party or rewrite storage',()=>{
 const c=fieldParty(213)
 for(const id of ids.slice(0,92))helper(c,id)
 c.box[28].nickname='Pikachu ★'
 c.box[28].held='Eviolite';c.box[28].favorite=true;c.box[28].luminous=true
 c.box[30].bond=91
 const old=structuredClone(c),f=boxDefaults()
 const query=options=>storedPokemon(c,{...f,...options})
 for(const sort of boxSorts){
  const all=[0,1,2,3].flatMap(page=>query({sort,page}).list)
  assert.deepEqual(all.slice().sort((a,b)=>a-b),c.box.flatMap((m,i)=>!c.order.includes(i)?[i]:[]))
 }
 for(const filter of boxFilters)assert.ok(query({filter}).total>=0)
 assert.equal(query({type:'Water'}).list.every(i=>species[c.box[i].id].types.includes('Water')),true)
 for(const filter of ['Shiny','Favorites','Holding an item'])assert.deepEqual(query({filter}).list,[28])
 for(const term of ['#025','Pika chu','Eviolite'])assert.deepEqual(query({query:term}).list,[28])
 assert.equal(query({query:'not a partner'}).total,0)
 assert.equal(query({page:800}).page,3)
 assert.deepEqual(c,old)
})
test('Two Vaporeon do not lock out another Eevee. Repeat the family study through saves, a loss and a full PC',()=>{
 let c=postgame()
 assert.equal(beginStudy(c),false)
 for(let j=0;j<4;j++)clear(c,'eevee'+j)
 const study=()=>adviceFor(c,'Tracking',{id:133}).text
 const source=partnerSources(c,133)
 assert.equal(source.remaining.length,0)
 assert.ok(source.study)
 assert.match(study(),/repeatable/)
 const choose=(m,id)=>{
  const e=species[m.id].evolutions.find(row=>row[0]===id)
  c.bag[e[2]]=1
  const warning=evolutionWarning(c,m,evolutionPlan(m,e,c))
  assert.ok(evolve(m,e,c))
  registerEvolution(c,id)
  return warning
 }
 const partners=c.box.filter(m=>m.id===133)
 for(let i=0;i<3;i++)assert.equal(choose(partners[i],134),'')
 const warning=choose(partners[3],135)
 assert.match(warning,/last Eevee/)
 assert.match(warning,/Flareon/)
 assert.deepEqual(c.evolved,[134,135])
 assert.equal(dexIndex(c).partners.has(133),false)
 assert.equal(dexIndex(c).caught.has(133),true)
 for(let round=0;round<2;round++){
  visit(c,'pallet')
  assert.equal(studyStep(c),'start')
  assert.ok(beginStudy(c))
  assert.equal(beginStudy(c),false)
  assert.equal(claimStudy(c),false)
  assert.equal(studyStep(c),'observe')
  const previous=c.box.length
  const hunt=(p,win)=>{
   visit(c,p)
   const ctx={expedition:expedition(c)},b=encounter(c,ctx)
   b.end=win?'win':'loss'
   const r=settle(c,b,ctx)
   assert.equal(settle(c,b,ctx),r)
   c=restoreSave(JSON.parse(JSON.stringify(save(c)))).c
  }
  hunt('viridian',false);assert.deepEqual(c.familyStudy,[])
  hunt('viridian',true);hunt('viridian',true)
  assert.deepEqual(c.familyStudy,['viridian'])
  hunt('forest',true)
  assert.equal(claimStudy(c),false)
  visit(c,'pallet')
  assert.equal(studyStep(c),'collect')
  assert.equal(claimStudy({...c,box:Array(5000)}),false)
  assert.equal(claimStudy(c),true)
  assert.equal(claimStudy(c),false)
  assert.equal(c.box.length,previous+1)
  assert.equal(c.box.at(-1).id,133)
  assert.equal(c.box.at(-1).met.place,'pallet')
  if(!round)assert.equal(choose(c.box.at(-1),136),'')
  verify(c)
 }
 assert.ok([133,134,135,136].every(id=>c.box.some(m=>m.id===id)))
 for(const bad of [['forest','forest'],['forest','viridian','pallet'],['dojo'],['made-up']]){
  assert.equal(restoreSave(save({...c,familyStudy:bad})),null)
 }
 for(const bad of [[133],[134,134],[999]])assert.equal(restoreSave(save({...c,evolved:bad})),null)
 const pre=viridian()
 pre.familyStudy=[]
 assert.equal(restoreSave(save(pre)),null)
})
test('The Pokédex distinguishes caught, owned, evolved and active opportunities. Every Tower floor matches its actual offers',()=>{
 const c=viridian()
 assert.equal(c.box[0].met.level,5)
 assert.equal(c.box[0].met.place,'pallet')
 for(const id of ids){
  const src=partnerSources(c,id)
  assert.deepEqual(src.tower,towerFloors.flatMap((f,i)=>f.pool.includes(id)?[i+1]:[]))
  if(guardians.includes(id))assert.equal(src.tower.length,0)
 }
 assert.ok(partnerSources(c,134).tower.length)
 const i=helper(c,133)
 c.order=[0]
 const filters={...boxDefaults(),filter:'Missing evolutions'}
 assert.deepEqual(storedPokemon(c,filters).list,[i])
 register(c,134);registerEvolution(c,135)
 const app={c,dexArea:'all',searchType:'All types'}
 const results=filter=>matchingSpecies({...app,filter},dexIndex(c))
 assert.deepEqual(results('Owned'),[1,133])
 assert.deepEqual(results('Evolved'),[135])
 assert.deepEqual(results('Missing evolutions'),[1,133])
 register(c,136)
 assert.deepEqual(storedPokemon(c,filters).list,[])
 for(const p of places.filter(p=>p.habitat)){
  const area=dexIndex(c).byPlace[p.id]
  assert.equal(area.total,localPool(p).length)
  assert.deepEqual(matchingSpecies({...app,dexArea:p.id,filter:'Missing'},dexIndex(c)),area.missing.slice().sort((a,b)=>a-b))
 }
 assert.equal(dexIndex(c).living,false)
 const full=allContent(postgame(),{check:false})
 for(const id of ids)if(!full.box.some(m=>m.id===id))helper(full,id)
 assert.ok(dexIndex(full).living)
 verify(full)
})
