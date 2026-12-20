import test from 'node:test'
import assert from 'node:assert/strict'
import {plainFight} from './combat-fixture.mjs'
import {lightningArea,wait,where,area,changeWeather,act} from '../src/combat.js'
import {incoming,orderImpact,routeInfo} from '../src/planning.js'
import {orderPanel,fieldOrder} from '../src/orders.js'
import {moves} from '../src/rules.js'

// The center square can carry an instant Electric hit and stop carrying
// lightning one tick later, or become conductive precisely at the boundary.
const surfaces=[
 [{kind:'water'},true,true],
 [{kind:'marsh'},true,true],
 [{kind:'water',flood:1,dry:'grass'},true,false],
 [{kind:'water',flood:2,dry:'grass'},true,true],
 [{kind:'ice',ice:1,thaw:'water'},false,true],
 [{kind:'ice',ice:1,thaw:'marsh',flood:1,dry:'sand'},false,false],
 [{kind:'ice',ice:1,thaw:'water',flood:2,dry:'grass'},false,true],
 [{kind:'ice',ice:2,thaw:'water',flood:2,dry:'grass'},false,false],
 [{kind:'wood',burn:1},false,true],
 [{kind:'wood',burn:2},false,false],
 [{kind:'bridge'},false,false]
]
function storm(surface,center=false){
 const f=plainFight({weather:'Thunder'})
 const {b,u,g,v}=f
 b.nextRound=5;b.lightning=center?u.i:g.i
 where(b,g).kind=where(b,v).kind='water'
 Object.assign(where(b,u),surface)
 return f
}
test('Storm forecasts resolve the terrain first and preserve the current reach of instant attacks',()=>{
 for(const [surface,now,later] of surfaces)for(const center of [true,false]){
  const {b,u,v,g}=storm(surface,center)
  const key=JSON.stringify(surface)+' · '+b.lightning
  const before=structuredClone(b)
  assert.equal(lightningArea(b).includes(where(b,v)),now,key)
  assert.equal(area(b,v,moves['Thunder Shock'],where(b,g)).includes(where(b,v)),now,key)
  const [order]=incoming(b)
  assert.equal(order.cells.includes(v.i),later,key)
  assert.equal(orderImpact(b,order).hits.some(h=>h.uid===v.uid),later,key)
  assert.equal(routeInfo(b,v,where(b,v),[]).danger.length,Number(later),key)
  assert.equal(fieldOrder(b).find(e=>e.kind==='impact').tick,5)
  assert.deepEqual(b,before,key)
  const hp=v.hp
  assert.ok(wait(b,true))
  const strike=b.events.find(e=>e.name==='Lightning'&&e.type==='cast')
  assert.deepEqual(strike.cells,order.cells,key)
  assert.equal(hp-v.hp,later?12:0,key)
  if(surface.kind==='wood'&&later)assert.equal(where(b,u).h,0)
 }
})

test('Lightning names immunities, Volt Absorb, Berry healing, damage and KO using their actual net results',()=>{
 for(const [setup,hp,energy,label] of [
  [{types:['Ground']},320,8,'unharmed'],[{passive:'Volt Absorb',energy:7,hp:319},320,7,'+1 HP'],
  [{passive:'Volt Absorb',energy:1,hp:213},293,1,'+80 HP'],[{held:'Sitrus Berry',hp:164},232,8,'+68 HP · Sitrus Berry'],
  [{held:'Sitrus Berry',hp:12},0,8,'KO'],[{},308,8,'−12 HP']
 ]){
  const {b,v}=storm({kind:'ice',thaw:'water',ice:1})
  Object.assign(v,setup)
  const initial=structuredClone(b)
  const html=orderPanel(b)
  assert.ok(html.includes(v.name+' '+label),label)
  assert.deepEqual(b,initial,label)
  assert.ok(wait(b,true))
  assert.equal(v.hp,hp,label)
  assert.equal(v.energy,energy,label)
 }
})

test('An aimed weather change removes lightning from the order, and cancellation restores it without rolling a new tile',()=>{
 const {b,u}=storm({kind:'water',flood:1,dry:'grass'})
 u.moves=['Rain Dance','Thunder','Surf','Harden']
 const initial=structuredClone(b),m=moves['Rain Dance']
 assert.ok(orderPanel(b).includes('Lightning'))
 const projected=fieldOrder(b,m,where(b,u))
 assert.ok(!projected.some(e=>e.order?.name==='Lightning'))
 assert.ok(orderPanel(b).includes('Lightning'))
 assert.deepEqual(b,initial)
 assert.ok(act(b,m,u.i))
 assert.equal(b.weather,'Rain')
 assert.ok(!b.events.some(e=>e.name==='Lightning'))
 changeWeather(b,'Thunder')
 assert.equal(incoming(b)[0].i,b.lightning)
})
