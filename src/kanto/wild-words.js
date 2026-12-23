// A stored briefing describes the group when it first appeared. The player
// may shop, change the pin, fill the PC or use their last ball before
// reading it again. Check what is possible when the words are displayed.
import {species} from '../roster.js'
import {ballCount} from '../balls.js'
import {firstHuntTip,firstBattleTip} from '../campaign.js'
import {canBringBalls,blockedCatch} from '../capacity.js'
import {discoveries,discoveriesAt,found,harborSpecies} from './discoveries.js'
import {spotted,fullHealthSurvey} from '../trails.js'
import {pierIntro} from './plot.js'
import {catchResult} from './catch-help.js'

export function briefLine(c,q){
 if(q.key==='flute')return 'Snorlax is asleep at the pier on Route 12. The Poké Flute will wake it when the battle starts.'
 if(q.wild&&q.trail&&q.enemy.includes(q.trail))return spotted(c,q)
 return q.details||q.talk?.[0][1]||''
}

export function setupLine(c,q){
 if(!q.setup||!q.wild)return q.setup
 const ready=canBringBalls(c,q)
 if(q.setup===firstHuntTip||q.setup===firstBattleTip)return ready?firstHuntTip:firstBattleTip
 const key=discoveriesAt(q.place).find(k=>discoveries[k].goal&&q.setup.startsWith(discoveries[k].title+' · '))
 if(!key)return q.setup
 const tip='Optional · '+discoveries[key].title+' · '
 if(!ready&&['bugs','lantern','pool','buoy','quick','quiet'].includes(key))
  return tip+'You can come back for this catch on another trip.'
 const has=t=>q.enemy.some(id=>species[id].types.includes(t))
 if(key==='buoy'&&!q.enemy.includes(harborSpecies(c)))return tip+species[harborSpecies(c)].name+' isn’t in this group. Check the harbor clock before your next trip.'
 if(key==='bugs'&&!has('Bug'))return tip+'No Bug types in this group. Try another outing.'
 if(key==='pool'&&!has('Water'))return tip+'No Water types in this group. Try another outing.'
 if(key==='chime'&&!has('Ghost'))return tip+'No Ghost types in this group. Try another outing.'
 if(key==='relay'&&!found(c,'shaft'))return tip+'Open the miners’ passage at Mt. Moon first.'
 return 'Optional · '+q.setup
}

export function fieldNote(b,c){
 if(!b.wild||b.objective!=='defeat')return b.desc
 if(b.mode==='Story'&&b.place==='r12')return pierIntro
 if(b.mode!=='Expedition')return b.desc
 const tracked=b.trailUid==null?null:b.units.find(u=>u.uid===b.trailUid)
 if(tracked){
  const result=catchResult(b,tracked)
  if(result)return result
  if(fullHealthSurvey(c,b.place)&&tracked.hp===tracked.max&&b.bag['Net Ball']&&!blockedCatch(b))
   return 'Try a Net Ball on '+tracked.name+' while it still has all its HP.'
  return b.desc?.startsWith('Tracking ')?b.desc:'Tracking '+tracked.name+' on the field.'
 }
 if(c&&b.place==='moon'&&!c.observations?.includes('lantern')){
  if(b.units.some(v=>b.captured.includes(v.uid)&&v.caughtIn==='Dusk Ball'))
   return 'Win or use Run to keep your Dusk Ball catch and earn the miners’ field note.'
  if(b.bag['Dusk Ball']&&!blockedCatch(b))return 'For “By lantern light”, catch any wild Pokémon here with a Dusk Ball.'
 }
 if((blockedCatch(b)||!ballCount(b.bag))&&b.desc==='Catch new partners or clear the field.')return ''
 return b.desc
}
