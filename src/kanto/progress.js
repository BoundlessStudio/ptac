import {list} from './wording.js'
import {firstId} from '../trainer.js'
import {gymBriefing} from './lineup.js'
import {silphCase} from './silph.js'
import {rematches} from './arenas.js'
import {rocketTeam} from './opponents.js'
import {reactions,sceneFor,battledInPallet} from './plot.js'
import {catalogByKey,complete,guilds,choices,requests,storyline,contextOf} from '../story.js'
import {gyms,gymTeam,rivalTeam,capFor,encounterCapFor,levelFor,elite,titleDefense,leagueFarewell} from './leaders.js'
import {towns,landmarks,gymPlaces,atEnd} from './atlas.js'
import {guideFor,travelHint,helperPlaces} from '../traversal.js'
import {honors,localFor} from './requests.js'
import {worldOpen,honor,access,gateFor,exclusive,requiredMove} from './travel.js'
import {species} from '../roster.js'
import {guardianTrial} from '../collection.js'
export const ranks={
 Research:['Research Assistant','Field Researcher','Senior Researcher','Research Specialist','Pokémon Professor'],
 Rescue:['Volunteer','Rescuer','Senior Rescuer','Rescue Captain','Kanto Hero'],
 League:['Challenger','Recognized Trainer','Veteran Trainer','Elite Trainer','League Legend']
}
export const benefits={
 Research:['Two loaned Great Balls per hunt','See habitats before visiting','Five Ultra Balls','Five Quick Balls','A Master Research kit'],
 Rescue:['20% off medicine','Emergency Revives','Extra help on rescues','Free Full Restores','Kanto Hero’s medical kit'],
 League:['20% off battle gear','An Eviolite','Competitive held items','Elite supplies','League Legend’s prize']
}
export const rankAt=[3,8,15,25,40]
export const notorietyNames=['Unknown','Nuisance','Trouble Maker','Major Threat','Public Enemy #1']
export const notoriety=c=>[1,3,6,10].filter(n=>n<=c.heat).length
export const standing=(c,org)=>rankAt.filter(n=>c.bond[org]>=n).length
export const firstTeam=firstId
export const mistyGift=(c,q)=>q?.key==='mentor1'&&firstTeam(c)===25
export const rocketLeads=['fossils','bridge','harbor']
export const leads=c=>rocketLeads.filter(k=>complete(c,k)).length
export function leadProgress(c,all=false){
 const still=rocketLeads.filter(k=>!complete(c,k)).map(k=>landmarks[catalogByKey[k].place].name)
 const n=3-still.length
 if(all){
  if(n===3)return 'All three reports are in.'
  return n+'/3 reports · Silph Co. needs '+(n===2?'the last report':'all three reports')+
   '. Check '+list(still)+'.'
 }
 if(n>=2)return '2/2 leads · You found the Rocket Hideout.'
 return n+'/2 leads · '+(n?'Finish one more investigation. Try '+still.join(' or '):
  'Investigate any two places. Try Mt. Moon, Nugget Bridge or Vermilion City')+'.'
}
export {worldOpen,honor}
export const chapter=c=>c.ending?'Champion':c.badges.length===8?'Pokémon League':!worldOpen(c)?'Oak’s field lessons':c.badges.length===7?'The final Badge':'Kanto Gym circuit'
export const orgAt=(c,key)=>c.flags[catalogByKey[key].n]
export function pendingChoice(c){
 const q=storyline.find(q=>choices[q.n]&&complete(c,q)&&!c.flags[q.n])
 return q||requests.find(q=>q.pick&&complete(c,q)&&!c.picks[q.key])
}
export const legendName=q=>q.edict?species[q.enemy[0]].name:''
export function unmet(c,q){
 if(!q)return 'Choose a mission.'
 if(q.league!=null)return ''
 if(complete(c,q))return 'Complete'
 if(q.post&&!c.ending)return 'Become Champion.'
 if((q.side||!q.tutorial)&&!worldOpen(c))return 'Finish the Route 1 introduction.'
 if(q.min>c.badges.length)return 'Earn '+q.min+' Badge'+(q.min===1?'':'s')+'.'
 if(q.evidence>leads(c))return leadProgress(c)
 if(q.honor&&!honor(c,q.honor))return 'Complete all three jobs in '+landmarks[q.honor].name+'.'
 if(q.notoriety>notoriety(c))return 'Stop more Team Rocket operations. They see you as '+notorietyNames[notoriety(c)]+' now. Reach '+notorietyNames[q.notoriety]+' to unlock this mission.'
 const blocked=q.requires.find(k=>!complete(c,k))
 if(blocked){
  const prev=catalogByKey[blocked],where=landmarks[prev.place]
  if(q.key==='lift'&&rocketLeads.includes(blocked))return leadProgress(c,true)
  return 'Finish “'+prev.title+'” '+atEnd(where)
 }
 // A requirement can be complete on paper while the route remains locked.
 // Use the map's own gate (including PC helpers) for the Journal and pins.
 return q.place&&q.place!==c.place&&!q.tutorial?access(c,q.place):''
}
export function missionAt(c,q){
 if(!q)return
 if(q.key==='silphTest'&&c.commitment)q=silphCase(q,c.commitment)
 const badgeCount=c.badges.length,cap=encounterCapFor(c)
 const out={...q,...sceneFor(c,q),enemy:q.enemy.slice(),level:q.fixed||q.tutorial?q.level:Math.min(cap-1,levelFor(c)+(q.side?0:2))}
 if(mistyGift(c,q))out.partner=7
 if(q.coach!=null){
  out.level=cap-4
  if(badgeCount>=2){
   const {teams}=gyms[q.coach]
   // Reinforce with two different partners. Keep the current Leader’s
   // pair when possible, using the first roster if a species is in play.
   const pool=[...teams[0],...teams[Math.min(badgeCount,teams.length-1)]]
   const fresh=pool.filter((id,i)=>!out.enemy.includes(id)&&pool.lastIndexOf(id)===i)
   out.enemy.push(...fresh.slice(-2))
  }
 }
 if(q.gymId!=null||q.rematch!=null){
  const g=gyms[q.gymId??q.rematch]
  out.gym=true;out.enemy=gymTeam(g,badgeCount,q.rematch!=null)
  out.level=q.rematch!=null?54:cap-2
  out.signature=g.tm
  if(q.rematch!=null){
   const {weather,brief}=rematches[g.id]
   out.weather=weather;out.setup=brief
   out.talk=[...out.talk,[g.npc,brief]]
  }
  // Preserve Surge’s tempo moves when a compatible partner has learned them.
  if(g.id===2)out.openingMoves={101:[0,'Thunder Wave'],82:[1,'Electroweb'],125:[3,'Thunder Punch']}
 }
 if(q.support&&complete(c,'mentor'+q.support.mentor)){
  const {mentor,partner}=q.support
  out.ally=partner
  out.branch=gyms[mentor].name+' sent '+species[partner].name+' to help. It acts on its own.'
 }
 if(q.assist&&!complete(c,q.assist)){
  const job=catalogByKey[q.assist]
  const name=species[job.support.partner].name
  out.closing+=' I’ll send '+name+' to help you with “'+job.title+'”.'
  out.setup='Complete this request for help from '+name+' in “'+job.title+'”.'
 }
 if(q.rival!=null)out.enemy=rivalTeam(firstTeam(c),q.rival,badgeCount)
 if(q.rocket)out.enemy=rocketTeam(c,q)
 if(q.key===(c.lateMoon?'signal':'raid')){
  const path=orgAt(c,'fossils')
  if(path==='Research'){out.map=c.lateMoon?35:13;out.branch='Museum plans reveal a side entrance.'}
  if(path==='Rescue'){out.ally=35;out.branch='The Clefairy you rescued joins you.'}
  if(path==='League'){out.enemy.pop();out.branch='The shift schedule lets you avoid a guard.'}
 }
 if(q.key==='gym7'&&c.commitment){
  out.ally=({Research:65,Rescue:113,League:68})[c.commitment]
  out.branch=c.commitment+' sent '+(species[out.ally]?.name||'a partner')+' to help.'
  out.talk=[[11,'So you chose '+c.commitment+'. My people have a name for you. '+notorietyNames[notoriety(c)]+'.'],...out.talk]
 }
 if(q.rocket&&notoriety(c)>0){
  const greeting=reactions[q.key]?.[notoriety(c)>2?1:0]
  if(greeting)out.talk=[[q.speaker,greeting],...out.talk]
 }
 // Tracks describe the choice. Only the selected Pokémon takes the field.
 if(q.tracks)out.enemy=[q.tracks.includes(c.grassPick??c.meadowPick)?(c.grassPick??c.meadowPick):q.tracks[0]]
 if(q.edict){
  const trial=guardianTrial(c,out)
  if(trial.trial.previous&&!trial.trial.done)trial.level=54
  return trial
 }
 gymBriefing(c,contextOf(q),out)
 return out
}
export function leagueEncounter(c){
 if(!c.league)return
 const run=c.league,e=elite[run.n]
 if(!e)return
 const level=run.rematch?55:e.level
 const enemy=run.n===4?rivalTeam(firstTeam(c),7):e.enemy.slice()
 if(run.rematch&&run.n<3)enemy.unshift([91,95,97][run.n])
 if(run.rematch&&run.n===3)enemy.splice(3,0,6)
 const details=run.rematch?titleDefense(run.n,species[enemy.at(-1)].name):run.n===4&&battledInPallet(c)?
  'I kept thinking about that first step in Oak’s yard. Imagine if I’d stood one square to the left. Let’s find out.':e.line
 const title=run.n===4?run.rematch?'Title defense':'Champion battle':'Elite Four · '+e.name
 return {league:run.n,n:200+run.n,key:'league'+run.n,title,
  place:'indigo',region:6,map:e.map,speaker:e.npc,level,weather:e.weather,enemy,talk:[[e.npc,details]],
  details,objective:'duel',requires:[],closing:leagueFarewell(run.n,run.rematch)}
}
export const leagueNext=c=>!c.ending&&!c.league&&complete(c,'summit')
export function canEnterLeague(c){
 return c.badges.length===8&&complete(c,'summit')&&c.place==='indigo'&&!c.league
}
// Follow the actual prerequisites back from the takeover. The player may
// have reached the bridge, the ship or Mt. Moon in any order. Jenny can
// point to every remaining lead, even after the Hideout opens.
export function investigation(c){
 const found=leads(c)
 const missing=rocketLeads.filter(k=>!complete(c,k)).map(k=>catalogByKey[k])
 const solved=complete(c,'takeover')
 if(solved){
  const remaining=['ambush','executive','escapees','intercept'].map(k=>catalogByKey[k]).filter(q=>!complete(c,q))
  // Leave a gated operation visible with its unlock hint (e.g. Surf).
  const next=remaining.filter(q=>!q.post||c.ending)
  const text=c.badges.length<7?'Giovanni’s key fits Viridian Gym. He’ll take your challenge once you have the other seven Badges.':
   c.badges.length===7?'That key belonged to the Viridian Gym Leader. Giovanni is waiting there for your final Badge.':
   !c.ending?'The Earth Badge is yours. We’ll keep watch while you take on the League.':
   next.length?'Some of Giovanni’s crews are still at work. Help me bring the last partners home.':
   'Every Rocket operation on my list is closed. Thank you, Champion.'
  return {found,solved,next,missing,text}
 }
 let q=catalogByKey.takeover
 for(let need;(need=q.requires.find(k=>!complete(c,k)));)q=catalogByKey[need]
 if(q.evidence>found)return {found,solved,next:[],missing,text:
  found?'One more lead should tell us where the stolen Pokémon go. Try '+missing.map(q=>landmarks[q.place].name).join(' or ')+'.':
  'I’ve got three reports of stolen Pokémon. Follow any two leads to find out who’s behind this.'}
 const text={
  raid:'Head to the Rocket Hideout under the Game Corner in Celadon City. Look for the lift.',
  scope:'I’ve got the lift running on emergency power. Someone is waiting downstairs in the Rocket Hideout.',
  fuji:'Use the Silph Scope at Pokémon Tower. Mr. Fuji went upstairs to look for a frightened Pokémon.',
  west:'Your rival was training on Route 22, west of Viridian City. Ask what they’ve seen on the road.',
  riverside:'Your rival went ahead to Cerulean City. Meet by the river to pick up the trail.',
  ship:'Look for your rival on the S.S. Anne. The captain knows where Rocket unloaded the crates.',
  farewell:'Your rival is looking for a service key upstairs at Pokémon Tower.',
  lift:'Your rival has the service key. Meet inside Silph Co. and help the staff escape.',
  employees:'Joy is holding the stairwell. Help her protect the employees as they head outside.',
  signal:'The employees are safe. The transmitter upstairs is still giving away their location.',
  takeover:'One call came through before the network went dark. Giovanni wants to talk.'
 }[q.key]||'We need the last report before Silph will let us use the lift. Meet me '+atEnd(landmarks[q.place])
 return {found,solved,next:missing.includes(q)?[]:[q],missing,text}
}
// Preserve the player's pin while resolving only the next playable stop.
// Deriving it again after a reward, PC change or reload avoids stale routes.
const missionStep=q=>({q,place:q.place})
export function nextStep(c,q){
 if(!q||complete(c,q)||!worldOpen(c)||c.league)return
 if(!unmet(c,q))return missionStep(q)
 const follow=key=>nextStep(c,catalogByKey[key])
 const badges=()=>{
  if(c.badges.length===7)return follow('gym7')
  const local=storyline.find(job=>job.place===c.place&&(job.coach!=null||job.gym)&&!unmet(c,job))
  return local?missionStep(local):{gyms:true}
 }
 if(q.min>c.badges.length||q.place==='victory'&&c.badges.length<8)return badges()
 if(q.evidence>leads(c))return follow(rocketLeads.find(k=>!complete(c,k)))
 if(q.notoriety>notoriety(c)){
  const next=storyline.find(job=>job.rocket&&!unmet(c,job))
  if(next)return missionStep(next)
 }
 const first=q.requires.find(key=>!complete(c,key))
 if(first)return follow(first)
 const dest=landmarks[q.place]
 const town=q.honor||exclusive[dest.gate]
 if(town&&!honor(c,town))return nextStep(c,localFor(town).find(job=>!complete(c,job)))
 const lesson=gateFor(c,dest)
 if(lesson)return nextStep(c,lesson)
 const move=requiredMove(c,dest)
 if(helperPlaces[move]&&access(c,dest.id)&&!guideFor(c,move))
  return {helper:move,place:helperPlaces[move],hint:travelHint(c,move)}
 if(q.post&&!c.ending){
  if(c.badges.length<8)return badges()
  return leagueNext(c)?{league:true,place:'indigo'}:follow('summit')
 }
}
export function gymHint(c){
 const open=gymPlaces.slice(0,7).filter((_,i)=>!c.badges.includes(i))
 if(!open.length)return ''
 if(open.length===1)return 'The last open Gym is '+atEnd(landmarks[open[0]])
 return open.length===7?'Any of the first seven Gyms can be next.':'You can choose any of the '+open.length+' remaining open Gyms.'
}
export function currentStep(c){
 const goal=catalogByKey[c.focus]
 return nextStep(c,goal)||(!c.league&&c.badges.length===8&&!complete(c,'summit')?nextStep(c,catalogByKey.summit):undefined)
}
// Advisory, never a sequential story lock. A badge can be the player's
// next destination at the same time as a distant Rocket investigation.
export function goalOptions(c){
 if(c.league)return [leagueEncounter(c)]
 if(!worldOpen(c))return [storyline.find(q=>q.tutorial&&!complete(c,q))]
 const ready=q=>!unmet(c,q)
 const focus=c.focus&&catalogByKey[c.focus]
 const rivals=['west','riverside','ship','farewell','lift','summit'].map(k=>catalogByKey[k])
 const unlock=currentStep(c)?.q
 const lastGym=c.badges.length===7&&!complete(c,'takeover')?investigation(c):null
 const casework=lastGym?[...lastGym.next,...lastGym.missing]:[]
 const goals=[focus,unlock,...casework,...storyline.filter(q=>q.place===c.place&&(q.coach!=null||q.gym)),...storyline.filter(q=>q.rocket&&q.place===c.place),
  ...storyline.filter(q=>q.coach!=null||q.gym),...storyline.filter(q=>q.rocket),...rivals,
  ...['boulder','gate','summit','warden','notebook'].map(k=>catalogByKey[k]),
  ...requests.filter(q=>q.edict),...requests.filter(q=>q.post),...storyline,...requests]
 return [...new Set(goals.filter(q=>q&&ready(q)))]
}
export function hometown(c){
 return towns.filter(town=>honor(c,town)).length
}
export {honors,contextOf,gyms,capFor,gymPlaces}
