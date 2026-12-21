import assert from 'node:assert/strict'
import test from 'node:test'
import {playJourney} from './kanto-player.mjs'
import {ceruleanRoute} from './cerulean-route.mjs'
import {clockRoute} from './clock-route.mjs'
import {sandRoute} from './viridian-weather.mjs'
import {verify} from './kanto-path.mjs'

// Same seeds and Gym orders as the clock, scouting and sand regressions.
// This time leave Auto Catch on from the first voluntary outing onward.
for(const run of [clockRoute,sandRoute,ceruleanRoute('2354601'),ceruleanRoute('2450361')]){
 test('Unregistered Auto Catch from Pallet to Champion · '+run.difficulty+' '+run.order.join(''),()=>{
  const {c,log}=playJourney(run)
  const hunts=log.battles.filter(b=>b.key==='hunt')
  const setups=hunts.flatMap(b=>b.setups),throws=hunts.flatMap(b=>b.throws)
  assert.ok(setups.some(n=>n>1),'The pilot must count follow-up moves against the same target')
  assert.ok(throws.includes(3),'Exercise the per-target throw limit')
  assert.ok([...throws,...setups].every(n=>n>=1&&n<=3))
  assert.ok(hunts.some(b=>b.won&&b.caught.length))
  assert.deepEqual(c.badges,[...run.order,7])
  assert.equal(c.ending,run.route)
  assert.ok(c.hall)
  verify(c)
 })
}
