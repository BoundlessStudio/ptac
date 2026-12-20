// One fixed Lv. 25 Skirmish on both sides of each pairing. Singles use
// every opponent. Doubles rotate the roster so each available partner
// appears once per side, with two distinct, equally frequent opponents.
import assert from 'node:assert/strict'
import {ids,species} from '../src/roster.js'
import {setup,customBattle} from '../src/challenges.js'
import {fieldParty} from './kanto-fixtures.mjs'
import {saveTag} from '../src/saves.js'
import {battleRun} from './battle-runner.mjs'
import {restoreSave} from '../src/saves.js'
import {skies} from '../src/rules.js'

const rows=[]
for(const id of [132,151])for(const size of [1,2]){
 const pool=ids.filter(other=>other!==id)
 const row={name:species[id].name,size,wins:0,ally:0,enemy:0,noCopy:0}
 let picked
 const {play,report}=battleRun({full:true,inspect(d){
  const u=d.b.units.find(v=>v.id===id)
  if(picked||!u.transformed)return
  const source=d.b.units.find(v=>v.id===u.transformed)
  assert.ok(source&&source!==u)
  picked=source.side===u.side?'ally':'enemy'
  const snapshot=JSON.parse(JSON.stringify(d))
  assert.deepEqual(restoreSave(structuredClone(snapshot))?.b,snapshot.b)
 }})
 for(const [i,other] of pool.entries())for(const side of [0,1]){
  const heroes=size===1?[id]:[id,other]
  const rivals=size===1?[other]:[pool[(i+37)%pool.length],pool[(i+91)%pool.length]]
  const rules=setup('skirmish','Standard',0)
  rules.teams=side?[rivals,heroes]:[heroes,rivals]
  const b=customBattle(rules)
  assert.equal(new Set(b.units.map(v=>v.id)).size,size*2)
  assert.equal(b.level,25)
  picked=null
  play({...saveTag,c:fieldParty(rules.seed),b,ctx:{kind:'skirmish',rules},home:false},'auto')
  row[picked||'noCopy']++
  if(b.end===(side?'loss':'win'))row.wins++
 }
 assert.equal(report.battles,300)
 assert.equal(report.late,0)
 assert.ok(row.enemy>0)
 if(size===2)assert.ok(row.ally>0)
 if(id===151)assert.ok(row.noCopy>0,'Mew should keep using its other moves')
 rows.push({...row,battles:report.battles,turns:report.turns})
}
console.table(rows)

// Snow limits the approach to a ledge. Thunder can cut off a route.
// Include Ditto vs Ditto, both starting positions and all six skies.
for(const weather of skies){
 const {play,report}=battleRun({full:true})
 for(const foe of ids)for(const side of [0,1]){
  const rules=setup('skirmish','Standard',0)
  rules.weather=weather
  rules.teams=side?[[foe],[132]]:[[132],[foe]]
  const b=customBattle(rules)
  try{
   play({...saveTag,c:fieldParty(rules.seed),b,ctx:{kind:'skirmish',rules},home:false},'auto')
  }catch(error){
   throw new Error([weather,species[foe].name,side].join(' · '),{cause:error})
  }
 }
 assert.equal(report.battles,302)
 assert.equal(report.late,0)
 console.log(weather,report.battles,'Ditto duels finished before the final round in',report.turns,'turns')
}
