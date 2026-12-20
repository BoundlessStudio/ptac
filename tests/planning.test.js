import {fieldParty} from './kanto-fixtures.mjs'
import assert from 'node:assert/strict'
import {test} from 'node:test'
import * as E from '../src/combat.js'
import * as P from '../src/planning.js'
import * as C from '../src/campaign.js'
import {moves} from '../src/rules.js'
import {valid,wet} from '../src/boards.js'
import {template} from '../src/workshop.js'

function field(team=[25],enemy=[4],starts=[[46],[49]],opts={}){
 const map=template(-1).map
 map.starts=starts
 const b=E.battle({map,team,enemy,wild:false,...opts})
 b.cur=b.units[0].uid
 b.time=10
 b.units.forEach((v,k)=>v.at=b.time+k)
 return b
}
function cast(b,name,i,passenger){
 const a=E.active(b),m=moves[name]
 a.moves=[name];a.energy=a.cap
 return E.act(b,m,i,passenger)
}
function cycle(b){
 const n=b.round
 for(let k=0;b.round===n&&!b.end&&k<50;k++)E.wait(b)
 assert.ok(b.end||b.round>n)
}
test('Surf creates a real follow-up. Previewing attacks or capture odds never mutates a turn.',()=>{
 const b=field([9,25],[143,7],[[46,35],[49,60]],{wild:true})
 const [water,bolt,foe,turtle]=b.units
 for(const i of [47,48,49,59,60])b.tiles[i].h=0
 b.tiles[60].kind='water'
 b.tiles[48].burn=2;b.tiles[48].cloud=2
 const before=structuredClone(b)
 const p=P.preview(b,water,moves.Surf,b.tiles[48])
 assert.ok(p.changes.flood.includes(49))
 assert.deepEqual(p.changes.douse,[48]);assert.deepEqual(p.changes.wash,[48])
 assert.equal(p.follow.uid,bolt.uid)
 assert.equal(p.follow.foes,2)
 const odds=P.preview(b,water,E.itemMove('Great Ball'),b.tiles[49])
 assert.equal(odds.rows[0].chance,E.captureOdds(b,water,foe,E.itemMove('Great Ball')))
 assert.deepEqual(Object.keys(odds.rows[0]),['uid','chance'])
 assert.deepEqual(b,before)
 assert.ok(cast(b,'Surf',48))
 assert.equal(E.active(b),bolt)
 const arc=P.preview(b,bolt,moves['Thunder Shock'],b.tiles[47])
 assert.ok(arc.changes.conduct.includes(60))
 assert.ok(P.targetPoints(b,bolt,moves['Thunder Shock']).has(turtle.uid))
 assert.ok(cast(b,'Thunder Shock',47))
 for(const r of arc.rows)assert.equal(E.unit(b,r.uid).hp,r.hp)
})
test('Onix attacks, conducts and takes damage only on its anchor.',()=>{
 const b=field([95],[9],[[46],[59]])
 const [onix,foe]=b.units
 assert.equal(E.gap(b,onix,foe),3)
 assert.ok(!E.validTarget(b,onix,moves.Tackle,E.where(b,foe)))
 assert.ok(!P.targetPoints(b,foe,moves.Tackle).has(onix.uid))
 foe.i=45
 assert.equal(E.gap(b,onix,foe),1)
 assert.ok(E.validTarget(b,onix,moves.Tackle,E.where(b,foe)))
 assert.equal(P.targetPoints(b,foe,moves.Tackle).get(onix.uid),46)
 const q=P.preview(b,foe,moves.Tackle,b.tiles[46])
 assert.equal(q.rows[0].uid,onix.uid)
 assert.ok(q.rows[0].delta<0)
 for(const i of [46,47,57,58])b.tiles[i].kind='water'
 onix.types=['Water']
 const shock=P.preview(b,foe,moves['Thunder Shock'],b.tiles[46])
 assert.equal(shock.rows.filter(v=>v.uid===onix.uid).length,1)
 assert.equal(shock.changes.conduct.length,4)
 assert.equal(E.area(b,onix,moves['Bulldoze'],b.tiles[46]).length,4)
 assert.ok(E.affected(b,onix,moves['Bulldoze'],b.tiles[46]).includes(foe))
 b.tiles[46].kind='grass'
 b.weather='Thunder';b.lightning=57
 assert.ok(P.incoming(b)[0].cells.includes(58))
 const hp=onix.hp
 cycle(b)
 assert.equal(onix.hp,hp)
})
test('Friendly fire, Volt Absorb, status immunity and broken charges are forecast separately',()=>{
 const b=field([25,135,7],[9,50],[[46,35,48],[49,60]])
 const [u,jolt,sq,foe,ground]=b.units
 for(const i of [35,36,47,48,49,60])b.tiles[i].kind='water'
 b.casts.push({uid:foe.uid,name:'Hydro Pump',i:u.i,at:b.time+25})
 jolt.energy=1;jolt.hp-=12
 const p=P.preview(b,u,moves['Thunder Shock'],b.tiles[47])
 assert.deepEqual(p.risks,[sq.uid])
 assert.ok(!p.rows.find(r=>r.uid===foe.uid).interrupted)
 const absorb=p.rows.find(r=>r.uid===jolt.uid)
 assert.ok(absorb.immune);assert.equal(absorb.delta,12);assert.equal(absorb.energy,0)
 assert.ok(p.rows.find(r=>r.uid===ground.uid).immune)
 assert.ok(cast(b,'Thunder Shock',47))
 assert.equal(b.casts.length,1);assert.equal(jolt.hp,jolt.max);assert.equal(ground.hp,ground.max)
 const d=field([25],[50])
 assert.ok(cast(d,'Thunder Wave',49))
 assert.ok(!d.units[1].status.paralysis)
})
test('Forecast includes actual fall damage, blocked shoves, harmful terrain, and phase caps',()=>{
 const b=field([7],[4]),[u,v]=b.units
 b.tiles[49].h=3;b.tiles[50].h=0;b.tiles[50].burn=2
 const p=P.preview(b,u,moves['Water Gun'],b.tiles[49])
 assert.deepEqual(p.landings,[50])
 assert.ok(-p.rows[0].delta>E.forecast(b,u,moves['Water Gun'],v).power)
 b.tiles[50].prop='wall'
 assert.deepEqual(P.preview(b,u,moves['Water Gun'],b.tiles[49]).landings,[])
 b.tiles[50].prop=''
 assert.ok(cast(b,'Water Gun',49))
 assert.equal(v.hp,p.rows[0].hp)
 const d=field([25],[150],[[46],[49]],{objective:'boss',edict:'mirror'})
 const [x,y]=d.units
 y.hp=Math.floor(y.max*.66)+1
 const phase=P.preview(d,x,moves.Thunderbolt,d.tiles[y.i])
 assert.equal(phase.rows.find(r=>r.uid===y.uid).delta,-1)
 assert.equal(phase.rows.find(r=>r.uid===y.uid).phase,2)
 assert.ok(phase.arrivals.length)
 assert.equal(y.phase,1)
})
test('Rain and snow affect the terrain immediately. Reflooding ice restores the original dry ground.',()=>{
 const b=field([9,25],[143],[[46,35],[52]])
 b.tiles[48].burn=2;b.weather='Thunder';b.lightning=48
 assert.ok(cast(b,'Rain Dance',46))
 assert.ok(!b.tiles[48].burn&&b.lightning==null)
 b.cur=1;assert.ok(cast(b,'Surf',48))
 assert.equal(b.tiles[48].dry,'grass')
 b.cur=1;assert.ok(cast(b,'Hail',46))
 assert.equal(b.tiles[48].kind,'ice')
 b.cur=1;assert.ok(cast(b,'Rain Dance',46))
 b.cur=1;assert.ok(cast(b,'Surf',48))
 assert.equal(b.tiles[48].dry,'grass')
 for(let n=0;n<4;n++)cycle(b)
 assert.equal(b.tiles[48].kind,'grass')
 const d=field([25],[4],[[46],[51]],{objective:'escape'})
 Object.assign(d.tiles[44],{kind:'ice',thaw:'water',ice:2,dry:'grass',flood:2,cloud:3})
 assert.ok(P.incoming(d).some(c=>c.name==='Collapse'&&c.cells.includes(44)))
 for(let n=0;n<3;n++)cycle(d)
 assert.equal(d.tiles[44].kind,'void')
 assert.ok(!d.tiles[44].ice&&!d.tiles[44].flood&&!d.tiles[44].cloud)
})
test('A movement preview includes steps, fatal landing hazards and every incoming line tile',()=>{
 const b=field([25],[9]),[u,v]=b.units
 u.hp=1;b.tiles[47].burn=2;b.tiles[47].kind='water'
 b.casts=[{uid:v.uid,name:'Hydro Pump',at:b.time+15,i:46}]
 const route=P.routeInfo(b,u,b.tiles[47],E.movement(b,u).get(47))
 assert.equal(route.cost,2);assert.ok(route.fatal);assert.equal(route.danger[0].tick,15)
 assert.deepEqual(P.incoming(b)[0].cells.sort(),[46,47,48])
 const before=structuredClone(b),reach=P.threatMap(b,v)
 assert.ok(reach.get(46)&&!reach.get(46).moving)
 assert.ok([...reach.values()].some(o=>o.moving))
 assert.deepEqual(before,b)
 v.status.sleep=1;assert.equal(P.threatMap(b,v).size,0)
})
test('Captures spend the contract loan first and never convert unused loaned balls into inventory',()=>{
 for(const spent of [0,1,2,3,4,5]){
  const c=fieldParty(453),key='Great Ball',owned=c.bag[key]
  c.bond.Research=3
  const ctx={expedition:C.expedition(c)}
  const b=C.encounter(c,ctx),loan=b.bag[key]-owned
  assert.ok(loan>0)
  b.bag[key]-=spent;b.end='win'
  C.settle(c,b,ctx)
  assert.equal(c.bag[key],Math.min(owned,owned+loan-spent))
 }
})

test('Guard reads all four angles and simulates the first charge without touching the turn',()=>{
 const b=field([143],[9],[[46],[49]])
 const [u,v]=b.units
 v.at=b.time+8
 const safe=P.guardPlan(b,u)
 assert.deepEqual(safe.directions.map(d=>d.angle),['Front','Flank','Rear','Flank'])
 assert.equal(safe.source,v)
 assert.equal(safe.guard,E.speedDelay(b,u))
 assert.equal(safe.wait,E.speedDelay(b,u,true))
 u.status.shell=1
 b.casts.push({uid:v.uid,i:u.i,name:'Solar Beam',at:b.time+safe.guard+1})
 assert.equal(P.guardPlan(b,u).move,undefined)
 b.casts.push({uid:v.uid,i:u.i,name:'Hydro Pump',at:b.time+5,full:true,momentum:true,first:true})
 const before=structuredClone(b),p=P.guardPlan(b,u)
 assert.deepEqual(b,before)
 assert.equal(p.tick,5)
 assert.equal(p.move,'Hydro Pump')
 for(const [dir,choice] of p.directions.entries()){
  const live=structuredClone(b)
  E.wait(live,true,dir)
  assert.equal(choice.damage,u.hp-live.units[0].hp)
 }
 assert.ok(p.directions[2].damage>p.directions[0].damage)
 b.casts=[];u.passive='Shell Armor'
 assert.ok(P.guardPlan(b,u).directions.every(d=>d.angle==='Front'))
})

