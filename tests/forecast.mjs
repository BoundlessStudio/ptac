// Run every field move both as a pure hover and as an actual command.
// No one can intervene between launch and impact in these fixtures.
import assert from 'node:assert/strict'
import {battle,act,active,unit,speedDelay,validTarget,targets,affected,forecast,itemMove,area,footprint} from '../src/combat.js'
import {preview} from '../src/planning.js'
import {resultMark} from '../src/field-cues.js'
import {template} from '../src/workshop.js'
import {moves,skies,balls} from '../src/rules.js'
import {valid} from '../src/boards.js'

let casts=0,charges=0,recharges=0,totals=0
const withBerries=process.argv.includes('--berries')
const eaten=new Map()
const actions=[...Object.values(moves),...['Potion','Full Restore','Revive','Ether',...balls].map(itemMove)]
for(const held of withBerries?['Sitrus Berry','Lum Berry']:[''])for(const weather of skies)for(const m of actions){
 const map=template(-1).map
 map.starts=[[48,47,59],[49,38,50]]
 const relay=['pivot','baton'].includes(m.effect)
 const b=battle({map,team:relay?[25,7,4,1]:[25,7,4],fieldLimit:relay?3:0,enemy:[9,1,6],wild:true,level:17,weather,seed:1782})
 const a=b.units[0],ally=b.units[1]
 b.cur=a.uid;b.time=0;a.at=0;a.turns=1;a.skills=[5];a.moved=true
 // Even a Quick Attack must be inspected before its user regains EP.
 a.speed=95
 // An unaffected observer gets the next turn, after all possible charges.
 const observer=b.units[2]
 observer.i=11;observer.at=(m.delay||0)+1
 for(const v of b.units)if(v!==a&&v!==observer)v.at=90
 if(!m.item)a.moves=[m.name]
 else b.bag[m.name]=1
 ally.hp=20;ally.status.burn=2;ally.energy=0
 a.hp-=11
 if(m.name==='Revive')ally.hp=0
 if(held){
  if(m.c){a.held='Leppa Berry';a.energy=m.c}
  else a.held=held
  for(const v of b.units)if(v!==a&&v!==observer){
   v.held=held
   if(v.side)v.hp=Math.ceil(v.max*.59)
  }
 }
 b.events=[]
 if(m.type==='Electric'||m.type==='Ice')for(const i of [38,49,50,60,61,72])b.tiles[i].kind='water'
 if(m.type==='Water')for(const i of [49,38,50])b.tiles[i].h=0
 let t=m.target==='fallen'||m.target==='ally'&&m.r?b.tiles[47]:m.r===0?b.tiles[a.i]:m.target==='empty'?b.tiles[37]:b.tiles[49]
 if(!validTarget(b,a,m,t))t=targets(b,a,m)[0]
 const stamp=m.name+' · '+weather+(held?' · '+held:'')
 assert.ok(t,stamp+' has no target')
 const state=JSON.stringify(b),p=preview(b,a,m,t)
 assert.ok(p,stamp)
 assert.equal(state,JSON.stringify(b),'Hover mutated '+stamp)
 assert.deepEqual(p,preview(b,a,m,t),'Re-preview differs '+stamp)
 for(const row of p.rows){
  const subject=unit(b,row.uid)
  const tag=resultMark(row,!!p.delay,subject.side!==a.side)
  const label=stamp+' → '+subject.name
  if(row.delta)assert.equal(tag.text,(row.delta<0?'−':'+')+Math.abs(row.delta),label+' HP label')
  if(row.chance!=null)assert.equal(tag.text,row.chance+'%',label+' catch label')
  if(row.immune&&!row.stopped&&!row.delta)assert.equal(tag.text,'Immune',label+' immunity')
  assert.equal(tag.kind==='risk',p.risks.includes(row.uid),label+' ally warning')
  if(p.delay)assert.ok(tag.label.includes('At impact'),label+' charge label')
 }
 assert.ok(act(b,m,t.i),stamp+' rejected')
 casts++
 const used=b.events.filter(e=>e.type==='berry')
 assert.deepEqual(p.berries||[],used,stamp+' berry events')
 for(const e of used)eaten.set(e.name,(eaten.get(e.name)||0)+1)
 if(m.target==='wild'){
  assert.equal(b.bag[m.name],0)
  assert.ok(p.rows.length===1&&p.rows[0].chance>0&&p.rows[0].delta===undefined)
  continue
 }
 assert.equal(p.delay,m.name==='Solar Beam'&&weather==='Sun'?0:m.delay||0,stamp+' time until impact')
 if(p.delay)charges++
 if(p.turn.ticks){
  if(m.recharge){
   assert.equal(a.status.recharge,1,stamp+' status')
   assert.equal(a.at,p.turn.skip,stamp+' missed activation')
   assert.equal(a.at+speedDelay(b,a),p.turn.ticks,stamp+' next playable turn')
   assert.equal(p.delay,0,stamp+' immediate damage')
   const actor=p.rows.find(row=>row.uid===a.uid)
   assert.ok(actor.added.includes('recharge'),stamp+' forecast status')
   // An adjacent Blast Burn hits the user. Its damage and friendly-fire
   // warning take precedence over the hourglass on the battlefield.
   const mark=resultMark(actor)
   if(m.name==='Blast Burn'){
    assert.ok(actor.delta<0,stamp+' caught in own blast')
    assert.equal(mark.kind,'risk',stamp+' danger')
   }else{
    assert.equal(mark.kind,'recharge',stamp+' warning')
    assert.equal(mark.icon,'Hourglass',stamp+' icon')
   }
   recharges++
  }else if(p.turn.pivot){
    assert.equal(unit(b,p.turn.pivot.uid).at,p.turn.pivot.delay)
    assert.ok(a.reserve)
   }else assert.equal(a.at,p.turn.ticks,stamp+' next recovery')
  assert.equal(a.energy,p.turn.ep,stamp+' remaining EP')
 }
 assert.equal(b.casts.length,0,stamp+' unresolved')
 const prior=JSON.parse(state)
 for(const v of prior.units){
  const actual=unit(b,v.uid)
  const r=p.rows.find(r=>r.uid===v.uid)
  const label=stamp+' → '+v.name
  assert.equal(r?.hp??v.hp,actual.hp,label+' HP')
  assert.equal(p.turn.pivot?.uid===v.uid?p.turn.pivot.at:r?.landing??v.i,actual.i,label+' landing')
  const reaction=used.find(e=>(e.takenFrom??e.uid)===v.uid)
  assert.equal(actual.held,reaction?'':v.held,label+' held item')
  assert.equal(actual.berryUsed,reaction?.name,label+' receipt')
  if(v.uid!==observer.uid&&actual.hp>0){
   const before=Object.keys(v.status),after=Object.keys(actual.status)
   for(const k of after)if(!before.includes(k))assert.ok(r?.added.includes(k),label+' '+k)
   for(const k of before)if(!after.includes(k))assert.ok(r?.removed.includes(k),label+' cleared '+k)
  }
  totals++
 }
 for(const q of b.tiles){
  const o=prior.tiles[q.i]
  if(q.h!==o.h||q.kind!==o.kind||q.prop!==o.prop||!!q.burn!==!!o.burn||!!q.cloud!==!!o.cloud)
   assert.ok(Object.values(p.changes).some(a=>a.includes(q.i)),stamp+' unreported change at '+q.i)
 }
 assert.equal(p.weather||prior.weather,b.weather,stamp+' weather')
 const occupied=b.units.filter(v=>v.hp&&!v.reserve).flatMap(v=>footprint(b,v))
 assert.equal(new Set(occupied).size,occupied.length,stamp+' overlap')
 assert.ok(occupied.every(valid),stamp+' invalid tile')
}
assert.equal(recharges,3*skies.length*(withBerries?2:1))
console.log(recharges,'recharge forecasts')
console.log('Verified',casts,'previews across',actions.length,'actions in',skies.length,'weather states, including',charges,'charges and',totals,'unit results.')

if(withBerries){
 for(const k of ['Sitrus Berry','Lum Berry','Leppa Berry'])assert.ok(eaten.get(k)>0,k)
 console.log('Verified held-item activations',Object.fromEntries(eaten))
}
