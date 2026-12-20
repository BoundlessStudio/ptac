// Build fresh checkpoints with the current learnsets. Travel and wins
// before the match use fixture helpers. The reviewed matches are played
// by the ordinary battle engine with no forced outcomes or altered stats.

import assert from 'node:assert/strict'
import {save,verify,eight,clear,clearBattle,viridian} from './kanto-path.mjs'
import {fieldParty,withParty} from './kanto-fixtures.mjs'
import {leagueContext,enterLeague} from '../src/kanto/league.js'
import {catalogByKey,contextOf} from '../src/story.js'
import {encounter,settle} from '../src/campaign.js'
import {auto} from '../src/ai.js'
import {active} from '../src/combat.js'
import {getLearn} from '../src/roster.js'
const opts={check:false}

export function jolt(seed=43,level=41){
 const c=withParty(eight(viridian(25,seed),opts),[25,51,61,20,18],level)
 c.trainer.name='Jolt'
 for(const [i,keys] of [
  ['Thunder','Thunderbolt','Disarming Voice','Iron Tail'],
  ['Dig','Earthquake','Rock Slide','Night Slash'],
  ['Ice Beam','Whirlpool','Surf','Water Pulse'],
  ['Rock Smash','Iron Tail','Pursuit','Hyper Beam'],
  ['Air Slash','U-turn','Steel Wing','Hyper Beam']
 ].entries()){
  const m=c.box[c.order[i]]
  m.moves=[...new Set([...keys.filter(k=>getLearn(m).includes(k)),...m.moves])].slice(0,4)
 }
 assert.ok(enterLeague(c))
 for(let i=0;i<4;i++)clearBattle(c,leagueContext(c),opts)
 const ctx={...leagueContext(c),intro:true,dialogStep:0,read:true}
 const b=encounter(c,ctx,'Standard')
 while(active(b).side)auto(b)
 b.events=[]
 verify(c,b,ctx)
 return save(c,b,ctx)
}

export function misty(){
 const c=fieldParty(42,[76,80,20,108,9,51],40)
 for(const id of [5,0,3,4,2,6])for(const prefix of ['coach','gym'])clear(c,prefix+id,opts)
 clear(c,'coach1')
 const sets=[
  ['Thunder Punch','Rock Smash','Mud Shot','Earthquake'],['Rest','Rock Smash','Mud Shot','Future Sight'],
  ['Pursuit','Quick Attack','Rock Smash','Tail Whip'],['Rock Smash','Helping Hand','Quick Attack','Lick'],
  ['Water Gun','Dark Pulse','Life Dew','Aura Sphere'],['Night Slash','Dig','Brick Break','Rock Slide']
 ]
 for(const [i,m] of c.order.map(i=>c.box[i]).entries()){
  m.moves=[...new Set([...sets[i].filter(k=>getLearn(m).includes(k)),...m.moves])].slice(0,4)
 }
 const ctx={...contextOf(catalogByKey.gym1),intro:true,read:true,dialogStep:0}
 const b=encounter(c,ctx,'Expert')
 for(let i=0;i<520&&!b.end;i++){auto(b);b.events=[]}
 settle(c,b,ctx)
 verify(c,b,ctx)
 return save(c,b,ctx)
}
