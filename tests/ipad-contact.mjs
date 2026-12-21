// A legal, validated practice save. The opponent's ability will poison a
// one-HP attacker. Delay the other team so nobody else can finish it off.
import assert from 'node:assert/strict'
import {fieldSave} from './kanto-fixtures.mjs'
import {verify} from './kanto-path.mjs'
import {pairs} from './contract/reference.mjs'
import {scenario} from './contract/oracle.mjs'
import {build} from './contract/exercise.mjs'
import {fit} from './ipad-checks.mjs'
import {pairedBattle} from './ipad-battle.mjs'

function checkpoint({hp}){
 const row=pairs.find(r=>r.case==='129-flail')
 const {b,u,v,w,y}=build(scenario(row,32,'Clear',4237028404))
 b.mode='Skirmish'
 u.hp=hp;v.at=117;w.at=115;y.at=116
 const data=fieldSave(b)
 verify(data.c,b,data.ctx)
 return data
}
const cases=[{old:true,key:1,hp:1},{old:false,key:1,hp:1},{old:false,key:30,hp:30}]
await pairedBattle('contact',cases,checkpoint,async({page,press,item,read,photo,data})=>{
 const {old,hp}=data
 const before=await read()
 assert.deepEqual([before.cur,before.units[0].hp,before.units[0].max,before.units[4].hp],[1,hp,227,238])
 for(const key of ['skills','aim:Flail','aimAt:5'])await press(key)
 await item('confirm').waitFor()
 const cost=page.locator('.turn-cost:visible')
 data.prediction=(await cost.innerText()).replace(/\s+/g,' ')
 if(old)assert.match(data.prediction,/Recovery \+88/)
 else if(hp===1){
  assert.match(data.prediction,/Poison could knock you out/)
  assert.doesNotMatch(data.prediction,/Ready in|Go again/)
  assert.match(await cost.locator('.missed-turn .term').getAttribute('data-tip'),/faint in 88 ticks/)
 }else assert.match(data.prediction,/Go again before the next foe/)
 const loss=hp===1?81:75
 assert.ok((await page.locator('[data-hit="5"]').innerText()).includes('−'+loss+' HP'))
 await fit(page,'.turn-cost,.aim-panel,.aim-panel .confirm')
 await photo('.turn-cost')
 assert.deepEqual(await read(),before,'Preview must preserve the battle')
 await press('confirm')
 const advance=async tick=>{
  await page.waitForFunction(t=>JSON.parse(localStorage.getItem('ptac-kanto-3-1')).b.time>t,tick)
  await item('wait').waitFor()
  return read()
 }
 let state=await advance(0)
 assert.deepEqual([state.units[0].energy,state.units[0].status.poison,state.units[4].hp],[5,2,238-loss])
 for(const tick of [1,68]){
  assert.deepEqual([state.time,state.cur],[tick,3])
  await press('wait')
  state=await advance(tick)
 }
 data.end=[state.time,state.cur,state.units[0].hp]
 assert.deepEqual(data.end,hp===1?[90,2,0]:[88,1,1])
 assert.equal(state.log.includes('Magikarp fainted.'),hp===1)
})
