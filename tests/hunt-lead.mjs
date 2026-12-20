// Direct route to the Thunder Gym, followed by the counter on the loss screen.
import {viridian,clear,visit,verify} from './kanto-path.mjs'
import {withParty} from './kanto-fixtures.mjs'
import {pinTrail} from '../src/trails.js'
import {healAtCentre,prepareExpedition} from '../src/campaign.js'

export function diglettParty(seed=3041,atCave=true){
 const c=withParty(viridian(7,seed),[7,16,69])
 clear(c,'coach2')
 healAtCentre(c)
 c.box.forEach((m,i)=>{
  m.level=[7,3,6][i]
  m.xp=0
  m.skills=i===1?[]:[0]
 })
 c.coins=345
 c.expeditions=5
 c.cityStep=5
 pinTrail(c,50)
 if(atCave){
  visit(c,'diglett')
  prepareExpedition(c)
 }
 verify(c)
 return c
}
