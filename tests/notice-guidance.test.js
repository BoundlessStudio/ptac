import assert from 'node:assert/strict'
import test from 'node:test'
import {fieldParty} from './kanto-fixtures.mjs'
import {field,plainFight} from './combat-fixture.mjs'
import {places,adjacent,landmarks} from '../src/kanto/atlas.js'
import {access,travelPlan} from '../src/kanto/travel.js'
import {mapArt,pinInfo} from '../src/kanto/map.js'
import {roadNotice} from '../src/kanto/world-ui.js'
import {catalogByKey,storyline} from '../src/story.js'
import {partyMarker,partyStrip,heldEffect,initiative,missionContent,battleHUD} from '../src/ui.js'
import {orderPanel} from '../src/orders.js'
import {readMoves} from '../src/move-reading.js'
import {actions,actionRestriction} from '../src/combat.js'
import {affectedLinks} from '../src/tactical-ui.js'
import {esc} from '../src/icons.js'
import {fieldGear,weatherRules} from '../src/rules.js'

const campaign=()=>fieldParty(44,[1,4,7,25,19,74],7)
test('The story HUD names the map stop, even when the battlefield belongs to a different scenery region',()=>{
 const {b}=plainFight()
 const header=(battle,isStory)=>battleHUD({b:battle,isStory,player:()=>true,key:k=>k,settings:{sound:true}})
  .match(/<span class="eyebrow">([^<]+) <i><\/i> Round 01<\/span><b>(.*?)<\/b>/).slice(1)
 for(const q of storyline){
  const [location,title]=header({...b,mode:'Story',place:q.place,label:q.title,region:q.region},true)
  assert.equal(location,esc(landmarks[q.place].name),q.key)
  assert.equal(title.replace(/<[^>]+>/g,''),esc(q.title),q.key)
  assert.notEqual(location,title,q.key)
 }
 assert.deepEqual(header({...b,place:'cerulean',mode:'Sandbox',label:'My custom field'},false),['Sandbox','My custom field'])
})
test('Map pins expose the lock reason and the filtered number and kind of missions',()=>{
 const c=campaign(),initial=JSON.stringify(c)
 for(const settings of [{},{mapRequests:false}]){
  const html=mapArt(c,c.place,false,settings,true)
  const buttons=new Map([...html.matchAll(/<button [^>]+data-place="([^"]+)"[^>]*>/g)].map(([row,id])=>[id,row]))
  assert.equal(buttons.size,places.length)
  for(const place of places){
   const pin=buttons.get(place.id),lock=access(c,place.id)
   const {count,flag,open}=pinInfo(c,place,c.place,settings)
   if(lock||flag)assert.match(pin,/ data-notice/,place.id)
   const label=pin.match(/aria-label="([^"]+)"/)[1]
   if(lock)assert.ok(label.includes('Locked · '+esc(lock)),label)
   if(open&&count)assert.ok(label.includes(count+' mission'+(count===1?'':'s')+' available'),label)
   else assert.doesNotMatch(label,/\d+ missions? available/)
  }
 }
 assert.equal(JSON.stringify(c),initial)
})
test('Connecting paths distinguish a locked shortcut from a blocked destination in both directions',()=>{
 const c=campaign()
 assert.ok(travelPlan(c,'r1').to,'A second way to Route 1 is available')
 const gates={hedge:['cut','Cut','Route 1'],shaft:['strength','Strength','Mt. Moon'],channel:['swim','Surf','Route 19']}
 const each=g=>places.flatMap(p=>adjacent(p.id)).filter(r=>r.gate===g)
 c.discoveries=[]
 for(const [gate,[technique,move,site]] of Object.entries(gates)){
  const paths=each(gate)
  assert.equal(paths.length,2)
  for(const path of paths)assert.ok(roadNotice(c,path).includes(move))
  c.techniques.push(technique)
  for(const path of paths)assert.ok(roadNotice(c,path).includes('in Discoveries at '+site+'.'),gate)
  c.discoveries.push(gate)
  for(const path of paths)assert.equal(roadNotice(c,path),'')
 }
 for(const path of each('flute'))assert.match(roadNotice(c,path),/Mr\. Fuji.*Snorlax/)
 c.done.push(catalogByKey.fuji.n)
 for(const path of each('flute'))assert.match(roadNotice(c,path),/^Wake Snorlax on Route 12/)
 c.done.push(catalogByKey.flute.n)
 for(const path of each('flute'))assert.equal(roadNotice(c,path),'')
})
test('Every battle ball explains its individual markers including duplicates, overlapping conditions and fainted partners',()=>{
 const {b}=field({team:[25,16,16,4,7,1],enemy:[73],fieldLimit:2})
 const [acting,first,second,low,down,resting]=b.units
 first.status={burn:1,poison:1}
 second.status={sleep:1};second.hp=low.hp=1
 down.status={paralysis:1};down.hp=0
 const snapshot=JSON.stringify(b)
 assert.deepEqual([acting,first,second,low,down,resting].map(v=>partyMarker(v).cls),['out','status','status','low','down','resting'])
 const html=partyStrip(b)
 assert.match(html,/Battle party · 5 of 6/)
 assert.match(html,/Gold ring.*Acting now.*Blue dot.*Purple square.*Red diamond.*Slash.*Open Party/)
 assert.match(html,/aria-description="1 · Pikachu · On field.*2 · Pidgey · Burn · Poison · On field.*3 · Pidgey · Sleep · Low HP · In ball.*4 · Charmander · Low HP · In ball.*5 · Squirtle · Fainted.*6 · Bulbasaur · In ball"/)
 assert.equal((html.match(/<span data-notice=/g)||[]).length,6)
 assert.doesNotMatch(html,/Tentacruel|Paralysis/)
 assert.equal(JSON.stringify(b),snapshot)
 first.status={};down.hp=down.max;down.status={}
 assert.doesNotMatch(partyStrip(b),/Burn|Poison|Squirtle · Fainted/)
})
test('Held-item warnings follow the inspected individual and actual active move set',()=>{
 const {u}=field({team:[6],enemy:[1]})
 u.held='Eviolite'
 assert.match(heldEffect(u),/Inactive.*evolve/)
 u.held='Assault Vest';u.moves=['Growl']
 assert.match(heldEffect(u),/Inactive.*damaging/)
 u.moves=['Ember']
 assert.equal(heldEffect(u),fieldGear[u.held][0])
 u.held='Muscle Band'
 assert.match(heldEffect(u),/No physical attacks/)
 u.moves=['Scratch']
 assert.equal(heldEffect(u),fieldGear[u.held][0])
 u.held='Wise Glasses'
 assert.match(heldEffect(u),/No special attacks/)
 u.held='Focus Sash'
 assert.equal(heldEffect(u),fieldGear[u.held][0])
})
test('Only one Pokémon acts now, even when several share a tick in both turn order views',()=>{
 const {b,u,g,v,w}=plainFight({team:[18,26],enemy:[65,112]})
 u.name='Nugget';v.at=w.at=b.time;g.at=b.time+1
 const before=structuredClone(b)
 const strip=initiative(b,{key:k=>k}),panel=orderPanel(b)
 for(const view of [strip,panel]){
  const labels=[...view.matchAll(/aria-label="([^"]+)"/g)].map(m=>m[1])
  assert.equal(labels.filter(s=>s.includes('Acting now')).length,1)
  assert.match(labels[0],/Nugget.*Acting now/)
  assert.match(labels[1],/Alakazam.*Acts next · Same tick/)
  assert.match(labels[2],/Rhydon.*Later this tick/)
  assert.match(labels[3],/Raichu.*Turn in 1 tick$/)
  assert.doesNotMatch(view,/\b[01] ticks\b|<time>\+0</)
 }
 assert.deepEqual([...panel.matchAll(/<time>(.*?)<\/time>/g)].slice(0,4).map(m=>m[1]),['Now','Next','Tied','1 tick'])
 assert.match(panel,/Same tick · Opponent/)
 assert.deepEqual(b,before)
})
test('Order and forecast markers name the actor, consequence, timing and next action',()=>{
 const {b,u,v,w}=plainFight({team:[1,4],enemy:[25,7]})
 const ally=b.units[1]
 b.casts=[{uid:v.uid,name:'Solar Beam',at:b.time+3,i:u.i}]
 ally.status.sleep=2;w.status.recharge=1
 const before=JSON.stringify(b)
 const queue=initiative(b,{key:k=>k})
 assert.match(queue,/aria-label="Bulbasaur · Ally · Acting now" data-notice/)
 assert.match(queue,/aria-label="Pikachu · Solar Beam lands in 3 ticks" data-notice/)
 assert.match(queue,/aria-label="Charmander · Asleep in \d+ ticks and skips this turn" data-notice/)
 assert.match(queue,/aria-label="Squirtle recharges in \d+ ticks and skips this turn" data-notice/)
 const impact=affectedLinks(b,u,{rows:[{uid:ally.uid,delta:-12},{uid:v.uid,immune:true}],risks:[ally.uid]})
 assert.match(impact,/aria-label="Ally · Charmander · −12 HP · Friendly fire · Show forecast" data-notice/)
 assert.match(impact,/aria-label="Foe · Pikachu · Immune · Show forecast" data-notice/)
 assert.equal(JSON.stringify(b),before)
})
test('Hazardous weather is explained once next to the objective before location details',()=>{
 const {b}=plainFight()
 b.desc='Mission context'
 for(const weather of ['Thunder','Sandstorm','Clear']){
  b.weather=weather
  const text=missionContent(b,{lines:['Target in danger']})
  const rule=weatherRules[weather]
  assert.ok(rule)
  assert.equal(text.split(rule).length,2)
  assert.ok(text.indexOf(rule)>text.indexOf('Target in danger'))
  assert.equal(text.indexOf(rule)<text.indexOf(b.desc),weather!=='Clear')
 }
})
test('A blocked move explains the restriction exactly once, with and without target comparison',()=>{
 const {b,u,v}=plainFight({team:[151],enemy:[25]})
 u.moves=['Transform','Rest','Baton Pass','Swift']
 u.original={id:132}
 const reasons=actions(u,b).map(m=>actionRestriction(b,u,m)).filter(Boolean)
 assert.equal(reasons.length,3)
 for(const matchRead of [readMoves(b,v.uid),null]){
  const html=battleHUD({b,mode:'skills',player:()=>true,key:k=>k,matchRead,settings:{sound:true}})
  for(const reason of reasons)assert.equal(html.split(reason).length-1,1,reason)
 }
})
