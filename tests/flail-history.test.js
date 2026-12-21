// Frozen replay of the Cerulean rematch, independent of the live move table.
// HP 39 in Rain was the choice between leaving 1 HP and a flank knockout.
import test from 'node:test'
import assert from 'node:assert/strict'
import {field} from './combat-fixture.mjs'
import {createMon} from '../src/roster.js'
import {actions,act,forecast,validTarget} from '../src/combat.js'
import {preview} from '../src/planning.js'

const skies=['Clear','Rain','Sun','Snow','Sandstorm','Thunder']
const bearings=[['Front',2,100],['Flank',1,115],['Rear',0,135]]
// 12 × 1.084 + 11 × .46 − 15 × .5 = 10.568. Missing HP contributes
// 1.5 × (70 − hp)/70. Round once after multiplying by the direction.
const expected=(hp,rate)=>Math.floor((10568*(140+3*(70-hp))*rate+7000000)/14000000)

test('Flail history · 70 HP × 3 bearings × 6 skies · raw damage, cap, KO, EP and report',()=>{
 let seen=0,powerErrors=0,hpErrors=0,koErrors=0,previewErrors=0,first
 for(const weather of skies){
  const a=createMon(129,4,3),d=createMon(60,6,17)
  a.skills=[0]
  const initial=field({team:[a,25,4],enemy:[d,118,19],level:6,weather})
  initial.observer.at=1
  assert.deepEqual([initial.u.max,initial.u.attack,initial.v.defense],[70,11,15])
  for(let hp=1;hp<=70;hp++)for(const [angle,dir,rate] of bearings){
   const {b,u,v}=structuredClone(initial)
   u.hp=hp;u.energy=5;v.hp=19;v.dir=dir
   const key=['magikarp-004','poliwag-006',weather,hp,angle].join('/')
   const m=actions(u,b).find(x=>x.name==='Flail'),t=b.tiles[v.i]
   assert.ok(m&&validTarget(b,u,m,t),key)
   const before=structuredClone(b),hit=forecast(b,u,m,v),p=preview(b,u,m,t)
   assert.deepEqual(b,before,key+' · preview changed the board')
   assert.equal(hit.angle,angle,key)
   const row=p.rows.find(r=>r.uid===v.uid)
   const raw=expected(hp,rate),loss=Math.min(19,raw),ko=loss===19
   if(weather==='Rain'&&hp===39&&dir)assert.deepEqual([raw,loss,ko],dir===2?[18,18,false]:[20,19,true])
   assert.equal(p.turn.ep,4,key)
   assert.ok(act(b,m,v.i),key)
   assert.equal(u.energy,4,key)
   assert.equal(u.hp,hp,key)
   assert.equal(b.report[0].damage,19-v.hp,key)
   assert.equal(b.report[0].kos,Number(v.hp===0),key)
   if(hit.power!==raw)powerErrors++
   if(v.hp!==19-loss)hpErrors++
   if((v.hp===0)!==ko)koErrors++
   if(row.delta!==-loss||row.ko!==ko||row.hp!==19-loss)previewErrors++
   if(!first&&(powerErrors||hpErrors||koErrors||previewErrors))first={key,expected:raw,actual:hit.power,hpLeft:v.hp}
   seen++
  }
 }
 assert.equal(seen,1260)
 const counts={powerErrors,hpErrors,koErrors,previewErrors}
 assert.deepEqual(counts,{powerErrors:0,hpErrors:0,koErrors:0,previewErrors:0},'FLAIL_HISTORY_MISMATCH '+JSON.stringify({seen,...counts,first}))
})
