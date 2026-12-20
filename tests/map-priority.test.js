import {test} from 'node:test'
import assert from 'node:assert/strict'
import {clear,visit,viridian} from './kanto-path.mjs'
import {postgame} from './kanto-fixtures.mjs'
import {landmarks,places,gymPlaces} from '../src/kanto/atlas.js'
import {mapPriority} from '../src/kanto/world-ui.js'
import {pinInfo,mapArt,mapLegend} from '../src/kanto/map.js'
import {requests,storyline} from '../src/story.js'
import {unmet} from '../src/kanto/progress.js'

test('The map shows all seven first choices, a trip in progress, a pinned mission, the local Gym or Indigo Plateau',()=>{
 const c=viridian()
 assert.equal(mapPriority(c).action,'gyms')
 assert.equal(mapPriority(c).tag,'7 open')
 assert.equal(mapPriority(c).line,'Choose your first Gym')
 const stage=id=>pinInfo(c,landmarks[id],c.place)
 for(const id of gymPlaces.slice(0,7))assert.equal(stage(id).flag,'gym')
 assert.equal(stage('moon').flag,'story')
 assert.equal(stage('pallet').flag,'request')
 assert.equal(stage('indigo').count,0)
 c.focus='coach6'
 assert.equal(mapPriority(c).action,'pin:cinnabar')
 assert.equal(stage('cinnabar').flag,'target')
 c.destination='pewter'
 assert.equal(mapPriority(c).action,'pin:pewter')
 delete c.destination;delete c.focus
 visit(c,'pewter')
 assert.equal(mapPriority(c).action,'mission:coach0')
 clear(c,'coach0')
 assert.equal(mapPriority(c).action,'mission:gym0')
 const past=postgame()
 delete past.ending
 assert.equal(mapPriority(past).action,'locate:indigo')
 assert.equal(mapPriority({...past,place:'indigo'}).action,'leagueDesk')
})

test('Filtering only changes markers and keeps current, selected, tracked and followed stops discoverable',()=>{
 const filter={mapRequests:false,mapCleared:false},c=viridian()
 const first=structuredClone(c)
 const info=id=>pinInfo(c,landmarks[id],c.place,filter)
 assert.ok(info('r1').hide)
 assert.ok(!info('pallet').hide)
 assert.equal(info('pallet').count,0)
 assert.equal(info('moon').flag,'story')
 assert.equal(info('pewter').flag,'gym')
 assert.match(mapArt(c,'r1',true,filter),/data-place="r1"/)
 assert.doesNotMatch(mapArt(c,'viridian',false,filter),/data-place="r1"/)
 assert.deepEqual(c,first)
 c.focus='pallet0'
 assert.equal(info('pallet').flag,'target')
 assert.equal(info('pallet').count,1)
 c.trail=16
 assert.equal(info('r1').flag,'tracks')
 assert.ok(!info('r1').hide)
 assert.match(mapLegend(filter),/aria-pressed="false"/)
})

test('Every destination uses the same availability as the journal, before and after the League, with or without requests',()=>{
 for(const c of [viridian(7),postgame()])for(const p of places){
  const ready=[...requests,...storyline].filter(q=>q.place===p.id&&!unmet(c,q))
  for(const mapRequests of [true,false]){
   const info=pinInfo(c,p,c.place,{mapRequests})
   const matches=ready.filter(q=>mapRequests||!q.side)
   assert.equal(info.count,matches.length,p.id)
   assert.equal(info.kinds.includes('gym'),matches.some(q=>!!q.gym||q.coach!=null),p.id)
   assert.equal(info.kinds.includes('story'),matches.some(q=>!q.side&&!q.gym&&q.coach==null),p.id)
   assert.equal(info.kinds.includes('request'),matches.some(q=>!!q.side),p.id)
  }
 }
})
