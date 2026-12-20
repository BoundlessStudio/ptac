import {receiver} from './kanto/silph.js'
import {wildOpen,wildRequirement} from './kanto/populations.js'
import {landmarks,localPool} from './kanto/atlas.js'
import {populations} from './story.js'
import {species,derive} from './roster.js'
import {freeSpaces,canBringBalls} from './capacity.js'

// A trail is optional. Sanctuary encounters and the story keep their authored
// lineups. Only ordinary expeditions in a natural habitat count towards a lead.
export const trailGoal=2
export const inHabitat=(id,r,place)=>landmarks[place]?localPool(landmarks[place]).includes(id):!!populations[r]?.includes(id)
export const trackingHere=(c,id,r,place)=>inHabitat(id,r,place)&&wildOpen(c,id)
export const trackable=id=>populations.some(p=>p.includes(id))
export const progress=(c,id=c.trail)=>c.clues?.[id]||0
export function pinTrail(c,id){
 if(!trackable(id))return false
 if(c.trail===id)delete c.trail
 else c.trail=id
 return true
}
// The atlas names a member of the actual group. A Pokédex pin is a
// separate search and can still be collecting clues on this expedition.
export function expeditionHints(c,q){
 const tracks=(q.rare?'Rare trail · ':'Tracks of ')+species[q.enemy[0]].name
 const pin=!c.trail?'':!wildOpen(c,c.trail)?wildRequirement(c,c.trail):!q.trail?'Find habitat':q.enemy.includes(q.trail)?'In this group':
  progress(c,q.trail)>=trailGoal?'Next group':progress(c,q.trail)+' / '+trailGoal+' clues'
 return {tracks,pin}
}
export const fullHealthSurvey=(c,place)=>place==='reserve'&&!c?.observations?.includes('quiet')&&!c?.discoveries?.includes('quiet')
export function spotted(c,q){
 const greeting='You found '+species[q.trail].name+'! '
 if(!freeSpaces(c))return greeting+'Your PC is full. Make room before you try to catch it.'
 if(!canBringBalls(c,q))return greeting+'Visit the Poké Mart for Poké Balls before trying to catch it.'
 if(fullHealthSurvey(c,q.place))return greeting+'Try a Net Ball while it still has all its HP.'
 return greeting+'Weaken it, then use Catch before clearing the field.'
}
export function planTrail(c,q){
 const id=c.trail
 if(!trackingHere(c,id,q.region,q.place))return q
 q.trail=id
 const name=species[id].name
 if(!q.locked&&progress(c,id)>=trailGoal&&!q.enemy.includes(id)){
  // Preserve a wandering lead, its shiny roll and the rolled group size.
  q.replaced=q.enemy.at(-1)
  q.enemy[q.enemy.length-1]=id
 }
 q.details=q.enemy.includes(id)?spotted(c,q):
  progress(c,id)>=trailGoal?'You already scouted this group. '+name+' will appear in the next new group in its habitat.':
  'No '+name+' in this group. Win here to follow its trail.'
 return q
}
export const trailSpeed=125
const fastEnough=speed=>speed>=trailSpeed
export function trailForecast(c,q,limit){
 if(!q.trail)return ''
 const name=species[q.trail].name
 if(progress(c,q.trail)>=trailGoal)return 'Trail complete · Keep tracking '+name+' for guaranteed sightings in its habitat until you catch it.'
 if(q.enemy.includes(q.trail))return 'Win without catching '+name+' to complete its trail.'
 if(receiver(c))return 'Silph receiver · Win this expedition to complete the trail.'
 if(progress(c,q.trail)===trailGoal-1)return 'One clue on victory · That completes the trail.'
 const ready=c.order.filter(i=>c.box[i].condition!==0)
 const index=ready.findIndex(i=>fastEnough(derive(c.box[i]).speed))
 if(index<0)return 'One clue on victory · For two, send out a partner with at least '+trailSpeed+' Speed. Gear counts. Weather and battle boosts don’t.'
 const m=c.box[ready[index]],who=(m.nickname||species[m.id].name)+' ('+derive(m).speed+' Speed)'
 return index<limit?'Two clues on victory · '+who+' starts on the field.':
  'One clue on victory · Send out '+who+' from reserve to earn two.'
}
// The first local search in a battle earns the clues. Safety markers always
// follow the live pin, including after switching or clearing it mid-battle.
export function syncBattleTrail(c,b,q){
 if(!b||!q||b.end)return
 const id=trackingHere(c,c.trail,q.region,q.place)?c.trail:undefined
 if(q.trail===id&&(!id||b.trailUid!=null||!q.enemy.includes(id)))return
 if(!q.clueTarget&&(q.trail||id))q.clueTarget=q.trail||id
 if(id)q.trail=id
 else delete q.trail
 const target=b.units.find(v=>v.wild&&v.id===id)
 if(target)b.trailUid=target.uid
 else delete b.trailUid
 const credit=q.clueTarget
 const lead=target?'Tracking '+target.name+' on the field.':id?'No '+species[id].name+' in this group.':''
 const note=credit?'This hunt counts toward '+species[credit].name+' on victory.':''
 b.desc=q.details=[lead,note].filter(Boolean).join(' ')||'Catch new partners or clear the field.'
}
export function resolveTrail(c,b,q,recruits){
 for(const id of recruits){
  if(c.clues)delete c.clues[id]
  if(id===c.trail)delete c.trail
 }
 const id=q?.clueTarget??q?.trail
 if(!trackingHere(c,id,q?.region,q?.place)||recruits.includes(id))return
 const quick=b.units.some(u=>!u.side&&!u.npc&&u.deployed&&fastEnough(u.original?.speed??u.speed))
 const clues=c.clues??={}
 const found=q.enemy.includes(id)
 clues[id]=found||receiver(c)?trailGoal:Math.min(trailGoal,progress(c,id)+(quick?2:1))
 const name=species[id].name
 if(clues[id]<trailGoal)return name+' · '+clues[id]+' / '+trailGoal+' clues found'
 return c.trail===id?name+' will appear on your next expedition here. Keep tracking until caught.':
  name+' · Trail complete. Track again for guaranteed sightings.'
}
