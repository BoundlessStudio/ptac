import assert from 'node:assert/strict'
import test from 'node:test'
import {travel} from '../src/campaign.js'
import {createMon,evolve,ids,species} from '../src/roster.js'
import {catalogByKey,passes} from '../src/story.js'
import {canTraverse,compatible,guideFor,fieldSkills,travelHint,travelNote,teachers} from '../src/traversal.js'
import {fieldCompatibility} from '../src/kanto/field-data.js'
import {travelPlan,access,startPuzzle,puzzleMove,flyStops} from '../src/kanto/travel.js'
import {landmarks,places} from '../src/kanto/atlas.js'
import {navigation,worldScreens} from '../src/kanto/world-ui.js'
import {charmParty} from './kanto-fixtures.mjs'
import {viridian,clear,visit,verify,helper,solutions} from './kanto-path.mjs'

test('Every species uses learnability across all 55 levels. Walking, flight and swimming animations confer no travel rights',()=>{
 assert.deepEqual(passes,{cut:'Cut',fly:'Fly',swim:'Surf',strength:'Strength',flash:'Flash',burrow:'Dig',phase:'Teleport'})
 const mismatch={swim:[],fly:[],burrow:[],phase:[]}
 for(const id of ids){
  const s=species[id]
  for(let level=1;level<=55;level++){
   const m=createMon(id,level),expected=[]
   for(const [gate,name] of Object.entries(passes)){
    const ok=gate in fieldCompatibility?fieldCompatibility[gate].includes(id):s.learn.includes(name)
    if(level===55&&gate in mismatch&&ok!==(s.mode===gate))mismatch[gate].push(id)
    assert.equal(canTraverse(m,gate),ok,s.name+' '+level+' '+name)
    if(ok)expected.push(name)
   }
   assert.deepEqual(fieldSkills(m),expected)
  }
 }
 assert.deepEqual(mismatch,{swim:[60,61,62,129],fly:[12,15,49,81,82,84,85,123,151],burrow:[23,24,46],
  phase:[79,80,92,93,94,96,97,102,103,121,124,137,151]})
 assert.equal(canTraverse(null,'fly'),false)
 assert.equal(canTraverse(createMon(84),'invalid'),false)
})
test('Seven field techniques must be earned even with compatible guides, then work from the PC at any level',()=>{
 for(const [gate,id] of Object.entries({fly:84,cut:19,swim:60,strength:7,flash:25,burrow:46,phase:63})){
  const c=viridian(gate==='cut'?7:4),key=teachers[gate],q=catalogByKey[key]
  assert.equal(q.tech,gate)
  const m=createMon(id,1)
  m.nickname='Scout'
  c.box.push(m);c.seen.push(id);c.caught.push(id)
  assert.ok(compatible(c,gate))
  assert.equal(guideFor(c,gate),undefined)
  assert.match(travelNote(c,gate),new RegExp('Unlock '+passes[gate]))
  const before=m.moves.slice()
  if(gate==='cut')for(const k of ['west','riverside'])clear(c,k)
  clear(c,key)
  // Every starter can help with Strength, including from storage.
  if(gate==='strength'){
   assert.equal(guideFor(c,gate),c.box[0])
   assert.match(travelNote(c,gate),/^Charmander can help/)
   c.order=[1]
   assert.equal(guideFor(c,gate),m)
   helper(c,129)
   c.order=[2]
   assert.equal(guideFor(c,gate),c.box[0])
   assert.match(travelNote(c,gate),/Charmander \(PC\)/)
  }else{
   assert.equal(guideFor(c,gate),m)
   assert.match(travelNote(c,gate),/Scout \(PC\) can help with .*No battle slot/)
  }
  verify(c)
  assert.deepEqual(m.moves,before)
  assert.equal(species[m.id].mode,species[id].mode)
  const noHelper={...c,order:[0],box:[createMon(129)]}
  assert.equal(guideFor(noHelper,gate),undefined)
  assert.match(travelHint(noHelper,gate),new RegExp('Find a partner for '+passes[gate]))
 }
})
test('Dig escapes through the actual mouth, Teleport goes to the last Center, and Fly requires a previous visit',()=>{
 const c=viridian(1)
 for(const id of [46,63,84])helper(c,id)
 c.order=[0]
 assert.ok(!travel(c,'pallet','fly'))
 for(const key of ['network','post','tunnel'])clear(c,key)
 assert.equal(c.place,'diglett')
 assert.ok(!travel(c,'cinnabar','fly'))
 assert.ok(!travel(c,'pallet','dig'))
 assert.ok(!travel(c,'pallet','fly'))
 const exit=c.entrance
 assert.ok(travel(c,exit,'dig'));assert.equal(c.place,exit)
 assert.ok(!travel(c,'cinnabar','fly'))
 const hour=c.hour
 assert.ok(travel(c,'pallet','fly'));assert.equal(c.hour,(hour+1)%24)
 visit(c,'r1')
 assert.ok(!travel(c,'cerulean','teleport'))
 assert.ok(travel(c,'pallet','teleport'))
 assert.equal(c.place,'pallet');verify(c)
})
test('Fly uses outdoor departures and visited Center towns for every map preview, list and trip',()=>{
 const c=charmParty(4114)
 for(const p of places)visit(c,p.id)
 verify(c)
 assert.ok(!c.order.includes(c.box.indexOf(guideFor(c,'fly'))),'The guide travels from the PC')
 const indoors=['moon','cave','rock','seafoam','victory','diglett','bill','silph','dojo','hideout','tower','plant','mansion','lab']
 const stops=['pallet','viridian','pewter','cerulean','saffron','vermilion','celadon','lavender','fuchsia','cinnabar']
 assert.ok(landmarks.indigo.center,'A Center alone does not make Indigo Plateau a town')
 for(const {id:from} of places){
  visit(c,from)
  const allowed=indoors.includes(from)?[]:stops.filter(id=>id!==from)
  assert.deepEqual(flyStops(c).map(p=>p.id).sort(),allowed.toSorted(),from)
  for(const p of places){
   const key=from+' → '+p.id,can=allowed.includes(p.id)
   assert.equal(navigation(c,p).includes('go:'+p.id+':fly'),can,key+' preview')
   const plan=travelPlan(c,p.id,'fly')
   if(!can){
    const before=JSON.stringify(c)
    assert.ok(plan.blocked,key)
    assert.equal(travel(c,p.id,'fly'),false,key)
    assert.equal(JSON.stringify(c),before,key+' changed the journey')
   }else{
    assert.deepEqual(plan,{steps:[p.id],to:p.id,how:'fly',hours:1},key)
    const trip=structuredClone(c)
    assert.ok(travel(trip,p.id,'fly'),key)
    assert.deepEqual([trip.place,trip.lastCenter,trip.day*24+trip.hour,trip.coins,trip.order],
     [p.id,p.id,c.day*24+c.hour+1,c.coins,c.order],key)
   }
  }
 }
})
test('A stale Fly action cannot abandon a tracked trip, cave entrance or field puzzle',()=>{
 const c=viridian(1)
 helper(c,84);c.order=[0]
 assert.match(travelPlan(c,'pallet','fly').blocked,/Air mail/)
 assert.match(catalogByKey.post.closing,/outdoors.*town or city.*visited.*Pokémon Center.*PC/)
 clear(c,'post')
 const app={...worldScreens,c,home:true,dialog:()=>assert.fail('Unexpected Fly list'),world:()=>assert.fail('Unexpected map change')}
 worldScreens.destinations.call({home:false},true)
 function refuse(to,reason){
  let message
  app.toast=s=>message=s
  const before=structuredClone(c)
  app.atlasAction('go',[to,'fly'])
  assert.match(message,reason)
  assert.deepEqual(c,before)
 }
 refuse('r1',/town or city/)
 refuse('cinnabar',/visited/)
 assert.equal(navigation(c,landmarks.cinnabar).includes('go:cinnabar:fly'),false)
 for(const place of ['diglett','hideout']){
  visit(c,place)
  c.destination='pallet'
  app.atlasAction('destinations',['fly'])
  refuse('pallet',/outside/)
 }
 delete c.destination
 helper(c,25);clear(c,'beacon')
 visit(c,'r9')
 assert.ok(startPuzzle(c,'rock'))
 c.destination='rock'
 app.atlasAction('destinations',['fly'])
 refuse('pallet',/map/)
 verify(c)
})
test('Surf respects ability after evolution, with no active move slot and a second gate at Seafoam',()=>{
 const c=viridian(4)
 helper(c,129)
 assert.match(access(c,'r19'),/Unlock Surf/)
 clear(c,'warden')
 assert.match(access(c,'r19'),/Find a partner for Surf/)
 helper(c,60,30)
 const m=c.box.at(-1)
 assert.ok(evolve(m,species[m.id].evolutions[0],c))
 c.caught.push(m.id);c.seen.push(m.id)
 m.moves=species[m.id].learn.filter(k=>k!=='Surf').slice(0,4)
 c.order=[0]
 assert.equal(guideFor(c,'swim'),m)
 assert.equal(access(c,'r19'),'')
 assert.match(access(c,'seafoam'),/Strength/)
 clear(c,'boulder')
 visit(c,'r19')
 assert.ok(startPuzzle(c,'seafoam'))
 assert.equal(puzzleMove(c,'across'),false)
 verify(c)
 for(const turn of solutions.seafoam)assert.ok(puzzleMove(c,turn))
 assert.equal(travelPlan(c,'seafoam').puzzle,'')
 assert.ok(travel(c,'seafoam'))
 verify(c)
})
test('Cut and Flash open persistent puzzle shortcuts. Cleared roads work in both directions and never demand another solve',()=>{
 for(const [place,key,near] of [['grove','ship','celadon'],['rock','beacon','r9']]){
  const c=viridian()
  assert.ok(access(c,place))
  if(key==='ship')for(const k of ['west','riverside'])clear(c,k)
  clear(c,key);visit(c,near)
  assert.ok(!travel(c,place))
  assert.ok(startPuzzle(c,place))
  assert.equal(puzzleMove(c,place==='grove'?'cut':16),false)
  for(const step of solutions[place]){assert.ok(puzzleMove(c,step));verify(c)}
  assert.ok(travel(c,place))
  assert.ok(travel(c,near))
  assert.ok(!startPuzzle(c,place))
  assert.ok(travel(c,place))
  assert.deepEqual(c.opened,[place])
 }
})

test('An evolved Paras still guides Dig from storage. A wild Parasect and an unrelated inherited move do not grant passage',()=>{
 const c=viridian(4)
 helper(c,46,24)
 const m=c.box.at(-1)
 c.order=[0]
 assert.equal(guideFor(c,'burrow'),undefined)
 assert.ok(evolve(m,species[m.id].evolutions[0],c))
 c.caught.push(m.id);c.seen.push(m.id)
 assert.equal(m.id,47)
 assert.ok(m.legacy.includes('Dig'))
 m.moves=species[47].learn.slice(0,4)
 assert.ok(!m.moves.includes('Dig'))
 assert.equal(canTraverse(createMon(47),'burrow'),false)
 assert.equal(canTraverse({...createMon(16),legacy:['Dig']},'burrow'),false)
 assert.equal(canTraverse(m,'constructor'),false)
 clear(c,'tunnel')
 assert.equal(guideFor(c,'burrow'),m)
 assert.ok(fieldSkills(m).includes('Dig'))
 assert.match(travelNote(c,'burrow'),/Parasect .PC./)
 verify(c)
 assert.ok(travel(c,c.entrance,'dig'))
 verify(c)
})
