import test from 'node:test'
import assert from 'node:assert/strict'
import {battle,actions,act,validTarget,changeWeather,forecast,affected} from '../src/combat.js'
import {preview} from '../src/planning.js'
import {fieldOrder,pendingAim} from '../src/orders.js'
import {template} from '../src/workshop.js'
import {moves,moveInfo,moveInWeather} from '../src/rules.js'
import {moveNote} from '../src/move-guide.js'

function setup(first=1){
 const map=template(-1).map
 map.starts=[[48,47],[49,51]]
 const b=battle({map,team:[first,38],enemy:[9,4],wild:false,level:20,seed:910})
 const [u,ally,v,other]=b.units
 b.cur=u.uid;b.time=0;u.at=0;u.turns=1;u.moved=true
 ally.at=3;v.at=72;other.at=87
 ally.moves=['Sunny Day','Flamethrower','Quick Attack','Fire Spin']
 u.moves=['Solar Beam','Absorb','Tackle','Splash']
 u.energy=u.cap;ally.energy=ally.cap;b.events=[]
 return {b,u,ally,v,other,t:b.tiles[v.i]}
}

test('Solar Beam keeps its chosen impact time if Sunny Day is used while charging',()=>{
 const {b,u,ally,v,t}=setup(),m=moves['Solar Beam']
 const p=preview(b,u,m,t),hp=v.hp
 assert.equal(p.delay,42)
 assert.equal(pendingAim(b,m).tick,42)
 assert.equal(fieldOrder(b,m).find(e=>e.kind==='preview').tick,42)
 assert.ok(act(b,m,t.i))
 assert.equal(v.hp,hp)
 assert.equal(b.cur,ally.uid)
 assert.equal(b.casts[0].at,42)
 assert.equal(fieldOrder(b).find(e=>e.kind==='impact').tick,39)
 assert.ok(act(b,moves['Sunny Day'],ally.i))
 assert.equal(b.weather,'Sun')
 assert.equal(b.casts.length,0)
 assert.equal(v.hp,p.rows.find(r=>r.uid===v.uid).hp)
 assert.equal(m.delay,42)
})

test('Solar Beam in sun fires immediately, with consistent cost, range and forecast',()=>{
 const {b,u,v,t}=setup(),m=moves['Solar Beam'],energy=u.energy
 const base=actions(u,b)[0]
 changeWeather(b,'Sun')
 const quick=actions(u,b)[0]
 assert.equal(quick.delay,0)
 assert.match(moveInfo(quick),/Instant in sun/)
 assert.equal(moveInWeather(quick,'Rain'),base)
 assert.equal(pendingAim(b,base),undefined)
 assert.ok(!fieldOrder(b,base).some(e=>e.kind==='preview'))
 assert.equal(preview(b,u,base,t).delay,0)
 b.tiles[49].prop='wall'
 assert.ok(validTarget(b,u,quick,b.tiles[51]))
 delete b.tiles[49].prop
 const p=preview(b,u,base,t)
 assert.ok(act(b,base,t.i))
 assert.equal(b.time,3)
 assert.equal(b.casts.length,0)
 assert.equal(u.energy,energy-base.c)
 assert.equal(v.hp,p.rows.find(r=>r.uid===v.uid).hp)
})

test('Splash crosses an obstacle and Flail grows stronger at low HP',()=>{
 const {b,u,v,t}=setup(129)
 u.moves=['Splash','Flail','Quick Attack','Tackle']
 const m=moves.Flail,full=forecast(b,u,m,v).power
 u.hp=1
 const last=forecast(b,u,m,v).power
 assert.ok(last>2*full&&last<2.6*full)
 const dest=b.tiles[50]
 assert.ok(!validTarget(b,u,moves.Splash,t))
 assert.ok(act(b,moves.Splash,dest.i))
 assert.equal(u.i,dest.i)
 assert.equal(b.events.find(e=>e.type==='walk').style,'hop')
 assert.equal(v.hp,v.max)
})

test('Tri Attack jumps to nearby opponents without conducting through water',()=>{
 const {b,u,v,t,other,ally}=setup(137)
 u.moves[0]='Tri Attack'
 ally.i=38
 for(const i of [49,38,51,50])b.tiles[i].kind='water'
 assert.doesNotMatch(moveNote(moves['Tri Attack'],20),/water/)
 assert.match(moveNote(moves.Thunderbolt,20),/water/)
 assert.deepEqual(affected(b,u,moves['Tri Attack'],t).map(k=>k.uid),[v.uid,other.uid])
 assert.ok(affected(b,u,moves.Thunderbolt,t).includes(ally))
})

