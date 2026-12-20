import {mistyGift} from './progress.js'
import {signals} from './silph.js'
import {species,evoText} from '../roster.js'
import {towerFloors} from '../tower.js'
import {canStudy} from './family-study.js'
import {requests,complete} from '../story.js'
import {locationsFor} from './atlas.js'
import {wildRequirement,wildTier} from './populations.js'
import {trailTo} from './travel.js'
import {giftId} from './rewards.js'

// A species can have a known wild home, a quest, a previous form or a
// two-part legendary story. A quest marker is never a promise of a wild spawn.
export function partnerSources(c,id){
 const from=species[species[id].parent]
 const evo=from?.evolutions.find(e=>e[0]===id)
 const jobs=requests.filter(q=>{
  if(q.pick)return (c.picks[q.key]?[c.picks[q.key]]:q.pick).includes(id)
  if(q.edict)return q.enemy[0]===id
  if(!q.partner&&!mistyGift(c,q))return false
  if(q.partner==='otherFossil'&&!c.picks.fossilLab||q.partner==='otherFighter'&&!c.picks.spar)return false
  return giftId(c,q)===id
 })
 const tower=towerFloors.flatMap((f,i)=>f.pool.includes(id)?[i+1]:[])
 const remaining=jobs.filter(q=>!complete(c,q)||q.pick&&!c.picks[q.key])
 const study=id===133&&canStudy(c)
 const special=id===143&&!complete(c,'flute')?'flute':c.commitment==='Research'&&!complete(c,'silphTest')&&signals.Research.enemy.includes(id)?'silphTest':''
 return {tower,remaining,study,special,wild:locationsFor(id),from:evo&&from,how:evo&&evoText(evo).split(' • ')[1],jobs,first:(c.trainer?.first||c.box[0]?.id)===id}
}

// A species reaching its wild tier does not open the path to its habitat.
// Suggest a reachable location first. If none are open, prefer earning a
// field move over waiting for the Badge check or the Championship.
export function habitatPlan(c,id,places=locationsFor(id)){
 const routes=places.map(place=>{
  const {steps,blocked=''}=trailTo(c,place.id)
  const stage=!blocked?0:place.gate==='champion'?3:place.gate==='badges'||place.id==='victory'?2:1
  return {place,blocked,stage,hops:steps.length}
 }).sort((a,b)=>a.stage-b.stage||a.hops-b.hops)
 if(!routes.length)return null
 const {place,blocked,stage}=routes[0]
 const champion=!c.ending&&(stage===3||wildTier(id)===9)
 const badges=stage===2&&c.badges.length<8
 const requirement=champion?'Become Champion':badges?'8 Badges':wildRequirement(c,id)
 const when=champion?'after you become Champion':requirement?'with '+requirement:''
 const access=(champion&&stage===3||badges)?'':blocked
 return {place,access,requirement,when}
}
