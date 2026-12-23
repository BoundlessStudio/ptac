import {fieldParty} from './kanto-fixtures.mjs'
import {saveTag} from '../src/saves.js'
import assert from 'node:assert/strict'
import test from 'node:test'
import {balls,ballBonus,ballIcon} from '../src/balls.js'
import {active,act,battle,ballChoices,captureOdds,forecast,itemMove,move,unit,where} from '../src/combat.js'
import {expedition,encounter,settle} from '../src/campaign.js'
import {ids,species} from '../src/roster.js'
import {moves,items,clamp} from '../src/rules.js'
import {plan} from '../src/ai.js'
import {preview} from '../src/planning.js'
import {validSave} from '../src/saves.js'
import {at} from '../src/boards.js'
const all=Object.fromEntries(balls.map(k=>[k,1]))

test('All 151 species use their catch rates. Net, Quick, Timer and Dusk activate only on their conditions',()=>{
 const b=battle({team:[25],enemy:[7],wild:true,bag:all,weather:'Clear'})
 const [u,v]=b.units
 Object.assign(where(b,v),{kind:'grass',prop:''})
 for(const id of ids){
  const s=species[id]
  Object.assign(v,{id,types:s.types,luminous:false,max:200})
  for(const hp of [1,50,100,150,200])for(const status of [{},{sleep:2}]){
   v.hp=hp;v.status=status
   assert.equal(captureOdds(b,u,v,itemMove('Premier Ball')),captureOdds(b,u,v,itemMove('Poké Ball')))
   for(const [n,k] of balls.slice(0,3).entries()){ 
    const points=22*s.catchRate/255+62*(1-hp/200)+(status.sleep?16:0)+13*n
    assert.equal(captureOdds(b,u,v,itemMove(k)),clamp(Math.round(points),5,99))
   }
  }
  assert.equal(ballBonus(b,v,'Net Ball'),s.types.some(t=>t==='Water'||t==='Bug')?42:0)
 }
 assert.match(items['Quick Ball'][0],/42 points in round 1\b/)
 assert.equal(items['Quick Ball'][1],70)
 assert.match(items['Net Ball'][0],/42 points for Water or Bug/)
 assert.equal(items['Net Ball'][1],60)
 assert.match(items['Dusk Ball'][0],/42 points in caves or at night/)
 assert.equal(items['Dusk Ball'][1],70)
 assert.match(items['Timer Ball'][0],/first 5 rounds.*\+5 points per round.*\+50/)
 assert.equal(items['Timer Ball'][1],55)
 for(const night of [true,false])for(let i=1;i<50;i++){
  b.night=night;b.round=i
  assert.equal(ballBonus(b,v,'Dusk Ball'),night?42:0)
  assert.equal(ballBonus(b,v,'Quick Ball'),i===1?42:0)
  assert.equal(ballBonus(b,v,'Timer Ball'),i<=5?0:i>=15?50:5*(i-5))
  if(i<=5)assert.equal(captureOdds(b,u,v,itemMove('Timer Ball')),captureOdds(b,u,v,itemMove('Poké Ball')))
 }
 assert.equal(balls.length,9)
 assert.equal(new Set(balls.map(k=>ballIcon(k))).size,balls.length)
})
test('Previewing every ball never rolls the outcome. Each throw consumes only its own ball and stores its identity once',()=>{
 for(const k of balls){
  const c=fieldParty(483),ctx={expedition:expedition(c)};Object.assign(c.bag,all)
  const b=encounter(c,ctx),v=b.units.find(u=>u.wild)
  b.cur=b.units[0].uid
  for(const t of b.tiles)Object.assign(t,{kind:'grass',prop:'',h:1})
  v.i=at(b,6,4).i
  assert.ok(move(b,at(b,4,4).i));b.seed=7311;v.hp=1;v.status.sleep=1
  const u=active(b),start=structuredClone(b),list=ballChoices(b,u,v)
  assert.equal(list.length,balls.length)
  for(const {name,chance,count} of list){
   assert.equal(chance,preview(b,u,itemMove(name),where(b,v)).rows[0].chance)
   assert.equal(count,1)
  }
  assert.deepEqual(b,start)
  assert.ok(act(b,itemMove(k),v.i))
  assert.equal(v.caughtIn,k)
  assert.equal(b.bag[k],0);assert.equal(c.bag[k],1)
  for(const other of balls.filter(t=>t!==k))assert.equal(b.bag[other],1)
  assert.ok(validSave({...saveTag,c,b,ctx,home:false}))
  b.end='win';b.reason='Victory'
  const payout=settle(c,b,ctx)
  assert.equal(c.box[4].met.ball,k)
  assert.equal(c.bag[k],0)
  assert.equal(settle(c,b,ctx),payout)
  assert.equal(c.box.length,5)
  assert.ok(validSave({...saveTag,c,b,ctx,home:false}))
 }
})
test('Auto selects the highest actual catch chance and breaks ties with price',()=>{
 const b=battle({team:[25],enemy:[7],wild:true,objective:'capture',bag:all})
 const [u,v]=b.units
 b.cur=u.uid;v.i=at(b,5,4).i;u.i=at(b,3,4).i
 for(const t of b.tiles)Object.assign(t,{kind:'grass',h:1,prop:''})
 const choice=()=>plan(b).m?.name
 v.hp=Math.round(v.max*.8)
 assert.equal(choice(),'Net Ball') // Same odds as Quick Ball on Squirtle, lower price.
 b.bag['Net Ball']=0;assert.equal(choice(),'Quick Ball')
 b.round=2;assert.equal(choice(),'Ultra Ball')
 b.night=true;assert.equal(choice(),'Dusk Ball')
 b.round=6;assert.equal(choice(),'Dusk Ball')
 b.night=false;assert.equal(choice(),'Ultra Ball')
 b.round=10;assert.equal(choice(),'Ultra Ball')
 b.round=11;assert.equal(choice(),'Timer Ball')
 b.night=true;b.round=13;assert.equal(choice(),'Dusk Ball')
 b.round=14;assert.equal(choice(),'Timer Ball')
 v.hp=1;v.status.sleep=2;u.held='Catching Charm'
 const [master,top]=ballChoices(b,u,v)
 assert.equal(master.name,'Master Ball')
 assert.equal(master.chance,100)
 assert.notEqual(choice(),master.name)
 assert.equal(top.chance,99)
 assert.equal(items[choice()][1],items[top.name][1])
 v.wild=false
 assert.deepEqual(ballChoices(b,u,v),[])
})
test('Forecast exposes weather and adjacent Friendship only when they actually multiply damage',()=>{
 const b=battle({team:[25,1],enemy:[20],weather:'Thunder',wild:false})
 const [u,g,v]=b.units
 for(const t of b.tiles)Object.assign(t,{kind:'grass',prop:'',h:1})
 u.i=at(b,2,2).i;g.i=at(b,2,3).i;v.i=at(b,4,2).i
 u.bond=g.bond=35
 const check=()=>preview(b,u,moves.Thunderbolt,where(b,v)).rows.find(r=>r.uid===v.uid)
 const r=check()
 assert.equal(r.weather,1.3);assert.equal(r.friendship,true)
 assert.equal(-r.delta,forecast(b,u,moves.Thunderbolt,v).power)
 g.bond=34
 assert.equal(check().friendship,false)
 assert.ok(-check().delta < -r.delta)
 b.weather='Clear';assert.equal(check().weather,1)
})

