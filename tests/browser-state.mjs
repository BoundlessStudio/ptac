// A real suspended Kanto request for UI checks that need a party, shop,
// reserves and an active battle. Opening tests use a fresh browser instead.
import {fieldParty,postgame} from './kanto-fixtures.mjs'
import {save,verify,visit,clear} from './kanto-path.mjs'
import {catalogByKey,contextOf} from '../src/story.js'
import {encounter,prepareExpedition} from '../src/campaign.js'
import {active} from '../src/combat.js'
import assert from 'node:assert/strict'
export function browserState(scenario='town',seed=483){
 const c=scenario==='champion'?postgame(seed):fieldParty(Number.isInteger(scenario)?scenario:['route','pursuit'].includes(scenario)?6:483,[4,7,25,1])
 if(scenario==='champion')for(const m of c.box)m.level=55
 else c.order=[3,1,2,0]
 c.cityStep=5
 if(scenario==='pursuit'){
  // One worn-out starter makes the opening turn consequential on this trail.
  c.box[1].condition=.4
  scenario='route'
 }
 if(scenario==='route')visit(c,'r1')
 const ctx={...scenario==='route'?{expedition:prepareExpedition(c)}:contextOf(catalogByKey.viridian0),read:true}
 const b=encounter(c,ctx)
 assert.equal(active(b).id,25)
 verify(c,b,ctx)
 return save(c,b,ctx)
}

// Reach Blaine after five wins so the roster really contains all five
// opponents, and a campaign reload validates Badges and the TM Case.
export function atBlaine(){
 const {c}=browserState()
 for(const i of [1,2,3,4,5])for(const step of ['coach','gym'])clear(c,step+i)
 clear(c,'coach6')
 verify(c)
 return c
}
