import assert from 'node:assert/strict'
import test from 'node:test'
import {landmarks,localPool} from '../src/kanto/atlas.js'
import {habitatRoster,wildCard} from '../src/kanto/world-ui.js'
import {availablePool,wildRequirement} from '../src/kanto/populations.js'
import {encounter,prepareExpedition,revealExpedition,expedition,register} from '../src/campaign.js'
import {habitats,huntParty,charmParty} from './kanto-fixtures.mjs'
import {viridian,helper,save,verify,clear,visit} from './kanto-path.mjs'
import {restoreSave} from '../src/saves.js'
import {pinTrail} from '../src/trails.js'

const ids=h=>Array.from(h.matchAll(/data-act="entry:(\d+)"/g),r=>+r[1])
const badges=c=>c.badges.length
const reload=c=>restoreSave(JSON.parse(JSON.stringify(save(c)))).c

test('Arrival and departure leave all 53 regional field guides intact. Travel, supplies, party, weather and encounter are read-only',()=>{
 assert.equal(habitats.length,53)
 const c=charmParty(337)
 for(const p of Object.values(landmarks)){
  const pool=localPool(p)
  if(!pool.length){
   assert.equal(wildCard(c,p,false),'')
   assert.equal(wildCard(c,p,true),'')
   assert.deepEqual(habitatRoster(c,p),[])
   continue
  }
  visit(c,p.id)
  const before=structuredClone(c)
  assert.deepEqual(ids(wildCard(c,p)),pool)
  assert.deepEqual(c,before)
  const q=prepareExpedition(c)
  assert.ok(q,p.id)
  for(const reveal of [false,true]){
   if(reveal)revealExpedition(c,q)
   const before=structuredClone(c),real=expedition(c)
   const opened=encounter(structuredClone(c),{expedition:real})
   for(const current of [true,false]){
    const html=wildCard(c,p,current)
    assert.deepEqual(ids(html),pool,p.id)
    assert.equal((html.match(/data-hub="wild"/g)||[]).length,1)
    assert.equal(html.includes('data-act="explore"'),current)
    assert.equal(html.includes('Confirmed group'),current&&reveal)
    assert.equal(html.includes('This outing'),current&&!reveal)
    assert.equal(html.includes('Local habitat'),true)
    if(current){
     assert.ok(html.indexOf('data-act="explore"')<html.indexOf('Local habitat'))
     const levels=opened.units.filter(u=>u.wild).map(u=>u.level)
     const shown=html.match(/Lv\. (\d+)(?:–(\d+))?/)
     assert.deepEqual([+shown[1],+(shown[2]||shown[1])],[Math.min(...levels),Math.max(...levels)],p.id)
    }
   }
   assert.deepEqual(c,before)
   const restored=reload(c)
   assert.deepEqual(expedition(restored),real)
   assert.deepEqual(encounter(restored,{expedition:expedition(restored)}),opened)
  }
 }
})
test('Route 7 shows the actual wild levels before and after a tracked substitution',()=>{
 const c=viridian(25,232),p=landmarks.r7
 helper(c,16,4);helper(c,69,3)
 c.box[0].level=7
 visit(c,p.id)
 const deployed=()=>encounter(structuredClone(c),{expedition:expedition(c)}).units.filter(u=>u.wild).map(u=>u.level)
 assert.equal(prepareExpedition(c).level,12)
 assert.deepEqual(deployed(),[12,12,12])
 assert.match(wildCard(c,p),/Lv\. 12 · 3 wild Pokémon/)
 assert.ok(pinTrail(c,43))
 assert.match(wildCard(c,p),/Lv\. 12 · 3 Pokémon[\s\S]*0 \/ 2 clues/)
 c.clues={43:2}
 assert.deepEqual(deployed(),[12,12,10])
 assert.match(wildCard(c,p),/Lv\. 10–12 · 3 Pokémon[\s\S]*In this group/)
})
test('Badge 0 to Champion · all 530 roster previews use the actual population and describe every lock and category',()=>{
 const c=viridian(25)
 for(let i=0;i<=9;i++){
  c.badges=Array.from({length:Math.min(8,i)},(_,n)=>n);if(i===9)c.ending='League'
  for(const p of habitats){
   const pool=localPool(p)
   const rows=habitatRoster(c,p,true)
   assert.deepEqual(rows.map(r=>r.id),pool)
   assert.deepEqual(rows.filter(r=>!r.lock).map(r=>r.id),availablePool(c,p))
   const preview={...c,visited:[p.id]}
   const html=wildCard(preview,p,false)
   assert.ok(html.includes(availablePool(c,p).length+' available now'))
   for(const r of rows){
    assert.equal(r.lock,wildRequirement(c,r.id))
    assert.equal(r.state,c.caught.includes(r.id)?'Caught':c.seen.includes(r.id)?'Seen':'Undiscovered')
    assert.ok(html.includes(r.name.replaceAll('&','&amp;').replaceAll("'",'&#39;')+' · '+r.state),r.name)
    if(r.lock)assert.ok(html.includes(r.lock==='Become Champion'?'Needs Champion title':'Needs '+r.lock))
   }
  }
 }
})
test('A remote page respects research rank, previously visited routes and pins. Opening it never books a hunt',()=>{
 const c=viridian(1),p=landmarks.moon
 c.bond.Research=7
 assert.ok(!c.visited.includes('moon'))
 assert.equal(wildCard(c,p),'')
 assert.deepEqual(habitatRoster(c,p),[])
 c.bond.Research++
 assert.deepEqual(ids(wildCard(c,p)),localPool(p))
 c.bond.Research--
 assert.ok(pinTrail(c,46))
 assert.deepEqual(ids(wildCard(c,p)),localPool(p))
 assert.ok(habitatRoster(c,p).find(t=>t.id===46).pinned)
 assert.ok(!c.hunt)
 assert.equal(wildCard(c,landmarks.forest,false).includes('explore'),false)
 assert.ok(pinTrail(c,46))
 c.visited.push(p.id)
 assert.deepEqual(ids(wildCard(c,p)),localPool(p))
 assert.equal(c.place,'viridian')
})
test('Route 4, two Badges · eleven residents, eight caught, nine available, Golbat and Clefable locks, pins and completion',()=>{
 const c=viridian(25,43),p=landmarks.r4
 for(const key of ['coach0','gym0','coach1','gym1'])clear(c,key)
 visit(c,'r4')
 assert.equal(badges(c),2)
 for(const id of [41,74,35,46,39,75,95,19])register(c,id)
 if(!c.seen.includes(54))c.seen.push(54)
 const rows=habitatRoster(c,p)
 assert.equal(rows.length,11);assert.equal(rows.filter(r=>r.state==='Caught').length,8)
 assert.equal(rows.find(r=>r.id===54).state,'Seen')
 assert.deepEqual(rows.filter(r=>r.lock).map(r=>[r.id,r.lock]),[[42,'3 Badges'],[36,'4 Badges']])
 const q=prepareExpedition(c)
 const shown=wildCard(c,p)
 assert.ok(shown.includes('8 / 11 caught')&&shown.includes('9 available now')&&shown.includes('Show missing only'))
 assert.match(shown,/Golbat · Undiscovered · Needs 3 Badges/)
 assert.match(shown,/Clefable · Undiscovered · Needs 4 Badges/)
 revealExpedition(c,q)
 assert.ok(pinTrail(c,42))
 assert.deepEqual(expedition(c).enemy,q.enemy)
 assert.ok(wildCard(c,p).includes('Tracking · Needs 3 Badges'))
 verify(c)
 const restored=reload(c)
 assert.equal(wildCard(restored,p),wildCard(c,p))
 for(const id of localPool(p))register(c,id)
 assert.match(wildCard(c,p),/All caught!/)
 assert.doesNotMatch(wildCard(c,p),/Show missing only/)
 assert.deepEqual(ids(wildCard(c,p)),localPool(p))
})
test('Previously revealed and waiting expeditions keep the same roster, colors, traits, tracking and clock on repeated inspection',()=>{
 for(const p of habitats){
  const c=huntParty(43,p.id)
  prepareExpedition(c)
  for(const revealed of [false,true]){
   if(revealed)revealExpedition(c,expedition(c))
   const copy=structuredClone(c)
   for(let i=0;i<3;i++){
    const html=wildCard(c,p,true)
    assert.deepEqual(ids(html),localPool(p))
    assert.equal(wildCard(c,p,true),html)
   }
   assert.deepEqual(c,copy)
  }
 }
})
