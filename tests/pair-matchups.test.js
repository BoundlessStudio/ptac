// The committed first-use tests in pair-calculations.test.js guarantee that
// each attack lands at least once. Here every first-use attack meets every
// defender, including immunities, with six sets of terrain and status inputs.
// This is deliberately a forecast sweep, not 1.8 million campaign battles.
import test from 'node:test'
import assert from 'node:assert/strict'
import {dex,ids,rules,skies} from './contract/reference.mjs'
import {damage,routes,stats} from './pair-arithmetic.mjs'
import {field} from './combat-fixture.mjs'
import {evolved} from './evolution-fixture.mjs'
import {moves} from '../src/rules.js'
import {actions,affected,forecast,validTarget} from '../src/combat.js'
import {species,derive,createMon,getLearn,ids as gameIds} from '../src/roster.js'

const states={
 Clear:{angle:'Front',dir:2,high:0},
 Rain:{angle:'Flank',dir:1,high:1,atk:1,def:-1,belt:true,low:true,chip:true},
 Sun:{angle:'Rear',dir:0,high:-2,atk:-1,def:1,screen:true,acted:true,above:true},
 Snow:{angle:'Flank',dir:3,high:-1,atk:-6,def:6,help:true,guard:true,chip:true},
 Sandstorm:{angle:'Front',dir:2,high:2,def:2,atk:2,guard:true,acted:true,help:true},
 Thunder:{angle:'Rear',dir:0,high:3,atk:6,def:-6,sash:true,last:true}
}
const attacks=routes.map(x=>x.first).filter(k=>rules[k.move].p>0)
// Compare by identity in both directions. A newly added pair, a replacement
// that keeps the count unchanged, or a changed native level must all fail.
test('The live 2.1 roster contains exactly the 2,982 native and 125 retained pairs under test',()=>{
 assert.deepEqual(gameIds,ids)
 assert.deepEqual(Object.keys(moves).sort(),Object.keys(rules).sort())
 for(const [name,expected] of Object.entries(rules))assert.deepEqual(moves[name],expected,'move rule '+name)
 const pool=new Map(ids.map(id=>[id,[]]))
 for(const {row} of routes)pool.get(row.id).push(row.move)
 for(const id of ids){
  const expected=[...dex[id].native]
  assert.deepEqual(species[id].learn,expected.map(([name])=>name),'native moves '+id)
  assert.deepEqual(species[id].levels,expected.map(([,level])=>level),'native levels '+id)
  assert.deepEqual(getLearn(evolved(id)).sort(),pool.get(id).sort(),'complete move pool '+id)
 }
})
const cache=new Map()
function members(level){
 if(!cache.has(level)){
  const entry={}
  for(const id of ids){
   const s=species[id]
   const game={...derive(createMon(id,level,0)),id,level,passive:s.passive,types:s.types,mode:s.mode}
   const reference={...stats(id,level),id,passive:dex[id].passive,types:dex[id].types,mode:dex[id].mode}
   entry[id]={game,reference}
  }
  cache.set(level,entry)
 }
 return cache.get(level)
}
test('Independent Bold, zero-IV combat stats for all 151 species at levels 1 through 55',()=>{
 assert.deepEqual(Object.keys(states).sort(),[...skies].sort())
 let count=0
 for(let level=1;level<=55;level++)for(const {game,reference} of Object.values(members(level))){
  for(const [k,value] of Object.entries(reference))assert.deepEqual(game[k],value,game.id+' Lv. '+level+' '+k)
  count++
 }
 assert.equal(count,8305)
})
const inputHP=(max,state)=>state.last?1:state.low?Math.floor(max/2):state.above?Math.floor(max/2)+1:max
const checked=['power','mult','offense','defense','angle','high','same','weather']
for(const [sky,state] of Object.entries(states)){
 test('First-use damage · '+sky+' · 2,050 attacks × 151 defenders',()=>{
  const {b,u,v}=field({weather:sky})
  b.units=[u,v]
  u.status=state.help?{help:1}:{}
  v.status=state.guard?{guard:1}:state.screen?{reflect:2,screen:2}:{}
  u.stages=state.atk?{attack:state.atk,spAttack:state.atk}:{}
  v.stages=state.def?{defense:state.def,spDefense:state.def}:{}
  u.held=state.belt?'Expert Belt':''
  v.held=state.sash?'Focus Sash':''
  v.dir=state.dir
  v.turns=state.acted?2:0
  let count=0,immune=0,cliffs=0
  for(const row of attacks){
   const group=members(row.level),a=group[row.id]
   Object.assign(u,a.game)
   u.moves=[row.move]
   u.hp=inputHP(u.max,state)
   const attacker={...a.reference,hp:inputHP(a.reference.max,state)}
   const move=rules[row.move],actual=actions(u,b)[0]
   assert.equal(actual.name,row.move)
   // Dig lands on an empty cell and strikes the neighbor. Ring attacks
   // center on the user and hit adjacent targets. Grounded
   // melee users can attack across two steps but cannot cross three.
   const adjacent=move.target!=='empty'
   v.i=adjacent?49:50
   const aim=b.tiles[move.r?49:u.i]
   const limited=move.r===1&&attacker.mode!=='fly'&&attacker.passive!=='Levitate'
   const high=limited?Math.min(2,state.high):state.high
   if(high!==state.high)cliffs++
   const config={...state,high,adjacent}
   b.tiles[u.i].h=Math.max(0,high)
   b.tiles[49].h=b.tiles[v.i].h=Math.max(0,-high)
   for(const id of ids){
    const d=group[id]
    Object.assign(v,d.game)
    v.hp=state.chip?19:v.max
    const defender={...d.reference,hp:state.chip?19:d.reference.max}
    if(!validTarget(b,u,actual,aim)||!affected(b,u,actual,aim).includes(v)){
     assert.fail('unreachable forecast '+row.case+' vs '+id+' in '+sky)
    }
    const want=damage(move,attacker,defender,sky,config)
    const hit=forecast(b,u,actual,v)
    for(const key of checked)if(want[key]!==hit[key]){
     assert.fail(JSON.stringify({pair:row.case,level:row.level,defender:id,sky,config,key,want,hit}))
    }
    if(!want.mult)immune++
    count++
   }
  }
  assert.equal(count,309550)
  assert.equal(cliffs,sky==='Thunder'?453:0)
  assert.ok(immune>0&&immune<count)
 })
}
