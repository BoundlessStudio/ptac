import {speedRate,battleStat,statGroups,changeStat,clearStats,shortCondition,conditionName} from './battle-stats.js'
import {rollShiny,shinyDenominator} from './wild-odds.js'
import {startAssist,finishAssist} from './assists.js'
import {barriers,barrierUp,layerLabel,layerHP,barrierTip} from './barriers.js'
import {ailment,innateBlock} from './conditions.js'
import {takeBerry} from './berries.js'
import {ballBonus,capsuleStyles} from './balls.js'
import {clamp,affinity,skies,balls,moves,typeItems,moveInWeather,struggle} from './rules.js'
import {canCopy,transform,revert,needsStruggle,formNameOf} from './transform.js'
import {board,at,closest,dist,near,dirs,valid,wet} from './boards.js'
import {createMon,wildMon,derive,species,ids,health} from './roster.js'
import {bosses,guardianPhase} from './story.js'
import {finalTick,bannerState,missionUnit,canRally,timed,escorting,travelPartner,reinforcement,waveBlocked,waveFull} from './objectives.js'
import {openingTeam,openingFoes} from './catalog.js'

export const objectives={
 defeat:'Defeat or capture all foes',duel:'Defeat the opposing trainer',capture:'Catch the marked Pokémon',guard:'Protect the beacon for 5 rounds',
 escort:'Guide the traveler to the far gate',survive:'Hold out for 5 rounds',rescue:'Reach the prisoner and break the seal',
 control:'Hold the banner for 3 rounds',block:'Keep foes from your gate for 5 rounds',escape:'Reach the exit before round 6',
 boss:'Overcome the guardian',siege:'Break the enemy beacon',sneak:'Reach the seal before raising 3 alarms'
}
export const rulesHelp={
 guard:'Keep the blue beacon standing through five rounds. In campaign battles, put a Pokémon on a shield next to the beacon to halve the damage it takes. Cut off reinforcements and keep attacks away from the beacon, including your own.',
 escort:'The traveler must reach the far gate alive. Stay beside the traveler to reduce incoming move damage by 35%. Carry them across rivers with Ferry, or move a blocker with a shove.',
 capture:'Only a successful capture will do. Reduce HP without knocking out the marked target. Status ailments help.',
 control:'End three rounds with a Pokémon on or beside the flag and no enemies there. Contested rounds give no credit. Push defenders out before the clock ticks.',
 survive:'Keep a Pokémon standing through five full rounds. Watch both sides for reinforcements.',
 block:'Hold the blue gate for five rounds. Even one foe stepping onto it ends the battle. Block their paths with partners and barriers.',
 rescue:'Move onto the golden seal or beside it to rescue the captive. Fallen opponents leave the path clear.',
 escape:'Move a team member onto the golden tile by the end of round five. The edges collapse inward.',
 siege:'Destroy the red beacon. Aim a damaging move at its tile or include it in the area of an attack. Defeating its defenders leaves it exposed.',
 sneak:'Reach the seal before the third alarm. Your Pokémon ring one alarm per turn if they cross a striped tile or finish in sight. Switching before moving avoids it. Guest Pokémon do not set off alarms. Sentries watch three tiles ahead. Cover, sleep, stun and concealment break sight. A safe route is preferred if it fits your movement.',
 boss:'The guardian changes the terrain and summons help at two health thresholds. Concentrate on the marked guardian.',
 duel:'Outmaneuver the other trainer and defeat their team. Trained partners cannot be captured.',
 defeat:'Reduce the enemy team to zero HP, capture the wild creatures, or combine both tactics.'
}
export const sideOf=(a,u)=>u.side===a.side
export const alive=b=>b.units.filter(u=>u.hp>0&&!u.reserve)
export const unit=(b,uid)=>b.units.find(u=>u.uid===uid)
export const active=b=>unit(b,b.cur)
export const fronts=['East','South','West','North']
export const facing=(a,t)=>Math.abs(t.x-a.x)>=Math.abs(t.z-a.z)?(t.x>=a.x?0:2):(t.z>a.z?1:3)
export const flank=(t,d,src)=>['Front','Flank','Rear','Flank'][(4+facing(t,src)-d)%4]
export const log=(b,msg)=>{b.log.unshift(msg);if(b.log.length>160)b.log.length=160}
const event=(b,type,data)=>b.events.push({type,...data})
function triggerBerry(b,v,trigger){
 const use=takeBerry(v,trigger)
 if(!use)return false
 event(b,'berry',use)
 log(b,v.name+' ate its '+use.name+' · '+use.effect+'.')
 return true
}
function spendEnergy(b,u,m){
 if(b.practice){u.energy=u.cap;return}
 u.energy=Math.max(0,u.energy-m.c)
 if(m.c&&!u.energy)triggerBerry(b,u,'ep')
}
export const where=(b,u)=>b.tiles[u.i]
export const skyborn=u=>u.mode==='fly'||u.passive==='Levitate'
const ghost=u=>u.mode==='phase'
const digs=u=>u.mode==='burrow'
const swimming=u=>u.mode==='swim'
const foes=(b,u)=>alive(b).filter(v=>u.side!==v.side)
const friends=(b,u)=>alive(b).filter(v=>u.side===v.side&&v.uid!==u.uid)
const sick=u=>Object.keys(u.status).some(ailment)
// Multiplication by .07 rounds just above an integer at 100 or 200 HP.
const burnDamage=u=>Math.ceil(u.max*7/100)
const poisonDamage=u=>Math.ceil(u.max*.125)
export function startDamage(b,u){
 const damage=(u.status.burn?burnDamage(u):0)+(u.status.poison?poisonDamage(u):0)+(u.turns?exposure(b,u).scorch:0)
 // A Berry after the first hit can keep a catch alive through later hits.
 return damage&&u.held==='Sitrus Berry'?Math.max(0,u.hp-projectStart(b,u).hp):damage
}
function roll(b){b.seed=(Math.imul(b.seed,1664525)+1013904223)>>>0;return b.seed/4294967296}
// The anchor is the only occupied square, including during boss battles.
// Keep the array API for callers combining a party or an area of effect.
export const footprint=(b,u,t=where(b,u))=>t?[t]:[]
export const occupant=(b,t,except)=>t&&b.units.find(u=>u!==except&&u.hp>0&&!u.reserve&&u.i===t.i)
export const gap=(b,u,v,src=where(b,u),dest=where(b,v))=>dist(src,dest)
export const groundedInWater=(b,v)=>!skyborn(v)&&wet(where(b,v))
export const protectsBeacon=(b,v,t=where(b,v))=>{
 if(!b.fieldLimit||!b.goalHP)return false
 const ally=b.objective==='guard'&&missionUnit(v)
 const rival=b.barrier&&!barrierUp(b)&&v.side===b.goalSide&&v.hp&&!v.reserve&&!v.npc&&!v.wisp
 return !!(ally||rival)&&dist(t,b.tiles[b.goal])<=1
}
export function travelerGuard(b,traveler=travelPartner(b),actor=null,from=null){
 if(!traveler?.hp)return
 return b.units.find(p=>missionUnit(p)&&gap(b,traveler,p,where(b,traveler),p===actor?from:where(b,p))===1)
}
export const beaconGuard=(b,except)=>(b.objective==='guard'||b.barrier)&&b.fieldLimit?b.units.find(v=>v!==except&&protectsBeacon(b,v)):undefined
function postDefender(b){
 if(!b.fieldLimit||b.objective!=='guard'||b.starts||beaconGuard(b))return
 // Keep the player's first partner near the signal when the ground permits
 // it. This gives even a slow party protection before the fastest foe acts.
 for(const u of b.units.filter(missionUnit)){
  const origin=where(b,u)
  const choices=b.tiles.filter(t=>t.x<=3&&protectsBeacon(b,u,t)&&canLand(b,t,u)&&
   footprint(b,u,t).every(p=>p.kind!=='lava'&&!p.burn&&!p.cloud))
  if(!choices.length)continue
  const rating=t=>dist(origin,t)+(wet(t)&&!swimming(u)&&!skyborn(u)?2:0)-t.h*.2
  u.i=choices.sort((x,y)=>rating(x)-rating(y)||x.i-y.i)[0].i
  return
 }
}
const positions=[[3,4],[3,2],[3,6],[1,4],[1,6],[3,1]]
const rivals=[[9,3],[7,1],[7,4],[8,4],[7,6],[9,2]]
function spawn(b,mon,side,x,z,extra={}){
 // Campaign opponents arrive as fully rolled partners. Only unconfigured
 // wild opponents in a custom field still need a color here.
 const randomWild=b.wild&&side===1&&!extra.boss&&extra.wild!==false
 const m=typeof mon!=='number'?structuredClone(mon):randomWild?
  wildMon(mon,b.level,roll(b),rollShiny(shinyDenominator(mon),()=>roll(b))):
  createMon(mon,b.level,Math.floor(roll(b)*9999))
 const s=species[m.id],d=derive(m)
 const u={...m,...d,name:m.nickname||s.name,types:s.types.slice(),mode:s.mode,passive:s.passive,side,dir:side?2:0,
  uid:++b.serial,turns:0,at:0,status:{},wild:!!side&&b.wild,style:s.style,...extra}
 if(extra.boss){
  u.max=Math.round(u.max*(b.fieldLimit?1.7+.3*Math.min(b.playerCount,b.fieldLimit):b.playerCount>=5?3.5:2.5));u.phase=1;u.wild=false;u.cap+=4
 }
 const available=t=>valid(t)&&!occupant(b,t)&&!['lava'].includes(t.kind)&&t.i!==b.goal
 const t=closest(b,x,z,available)
 if(!t)return null
 u.i=t.i;u.hp=Math.max(1,health(m,u.max));u.energy=u.cap;u.at=extra.at??(b.time+Math.max(0,Math.round(126-(u.speed*.83))))
 if(u.wild)u.den=u.i
 b.units.push(u)
 return u
}
// A switch replaces one active Pokémon on its existing tile. The two costs
// belong to the field slot. Neither member gets another action on this turn.
export const fieldSize=level=>level>=12?3:2
export const restTicks=24
export const recallTicks=18
export const fieldCap=(b,side)=>!b.fieldLimit?Infinity:side&&(b.wild||b.objective==='boss')?3:b.fieldLimit
const teamMember=u=>!u.npc&&!u.wisp&&!u.escort&&u.index!=null
export const reserves=(b,u)=>b.units.filter(v=>v.side===u.side&&v.reserve&&v.hp>0&&!v.wild&&teamMember(v))
const onField=(b,side)=>alive(b).filter(v=>v.side===side&&(teamMember(v)||side&&!v.wisp))
const readyDelay=(b,u)=>Math.ceil(speedDelay(b,u)/2)
function canLand(b,t,except){
 return valid(t)&&!occupant(b,t,except)&&!(b.goalHP&&t.i===b.goal)
}
export function switchPlan(b,u,v){
 if(!u||!v||b.end||b.replacement||active(b)!==u||u.reserve||!u.hp||u.wild||u.boss||!teamMember(u)||!reserves(b,u).includes(v))return
 const delay=readyDelay(b,v)
 const reason=u.status.recharge?'Recharge before switching.':u.moved?'Undo movement before switching.':b.casts.some(c=>c.uid===u.uid)?'Wait for the charged move to land.':
  !canLand(b,where(b,u),u)?'The landing tile is blocked.':''
 return {reason,recall:recallTicks,deploy:delay,ticks:recallTicks+delay,i:u.i}
}
function sendOut(b,v,i,dir,ticks){
 v.i=i;v.dir=dir;v.at=b.time+ticks;v.deployed=true
 delete v.reserve;delete v.restAt
 event(b,'arrive',{uid:v.uid,i:v.i})
}
function exchange(b,u,v,plan){
 event(b,'recall',{uid:u.uid,i:u.i,to:v.uid})
 revert(u)
 clearStats(u)
 u.reserve=true;u.restAt=b.time
 sendOut(b,v,u.i,u.dir,plan.ticks)
}
// Project only the exchange. The player must confirm before the queue advances.
export function projectSwitch(b,uid){
 const plan=switchPlan(b,active(b),unit(b,uid))
 if(!plan||plan.reason)return
 const copy=structuredClone({...b,events:[],log:[]}),u=active(copy)
 exchange(copy,u,unit(copy,uid),plan)
 endConditions(u);tickStatus(u)
 return copy
}
export function switchPokemon(b,uid){
 const u=active(b),v=unit(b,uid),plan=switchPlan(b,u,v)
 if(!plan||plan.reason)return false
 exchange(b,u,v,plan)
 log(b,u.name+' returned to its Poké Ball. '+v.name+' enters and acts in '+plan.ticks+' ticks.')
 finish(b,u)
 return true
}
function advance(b,time){
 b.time=time
 for(const v of b.units){
  if(!v.reserve||v.wild)continue
  const recovered=Math.floor((time-v.restAt)/restTicks)
  if(recovered>0){
   v.energy=Math.min(v.cap,v.energy+recovered)
   v.restAt+=recovered*restTicks
  }
 }
}
// Auto and simulations keep party order. A manual action may stop the
// queue only when the Trainer has a real choice. This scope is never
// copied into forecasts, replays or save files.
const asking=new WeakSet()
export function withReplacementChoice(b,fn){
 if(asking.has(b))return fn()
 asking.add(b)
 try{return fn()}finally{asking.delete(b)}
}
const fallenMembers=(b,side)=>b.units.filter(v=>v.side===side&&!v.hp&&teamMember(v)&&!v.replaced)
function replacementCell(b,partner,down){
 const origin=where(b,!partner.wild&&down?down:partner)
 const available=t=>t.i!==b.goal&&canLand(b,t)
 return closest(b,origin.x,origin.z,a=>available(a)&&!a.burn&&a.kind!=='lava')||closest(b,origin.x,origin.z,available)
}
function insertReserve(b,v,down,t){
 if(down)down.replaced=true
 sendOut(b,v,t.i,down?.dir??(v.side?2:0),readyDelay(b,v))
 if(v.wild)v.den=t.i
 log(b,(v.wild?'Wild ':'')+v.name+' entered the field.')
}
function choicesFor(b,down){
 if(!down||!b.fieldLimit||onField(b,0).length>=b.fieldLimit)return []
 return reserves(b,down).flatMap(v=>{
  const cell=replacementCell(b,v,down)
  return cell?[{uid:v.uid,i:cell.i,ticks:readyDelay(b,v)}]:[]
 })
}
export function replacements(b){
 if(!b?.replacement||b.end)return []
 const down=fallenMembers(b,0)[0]
 return down?.uid===b.replacement?choicesFor(b,down):[]
}
function chooseReserve(b,uid){
 const option=replacements(b).find(o=>o.uid===uid)
 if(!option)return false
 const down=unit(b,b.replacement)
 delete b.replacement
 insertReserve(b,unit(b,uid),down,b.tiles[option.i])
 return true
}
export function projectReplacement(b,uid){
 if(!b.replacement)return
 const field=structuredClone({...b,log:[],events:[]})
 if(chooseReserve(field,uid))return field
}
export function sendReplacement(b,uid,manual=true){
 if(!chooseReserve(b,uid))return false
 // Another spot may be empty after the same area attack. Resolve that
 // choice at this tick as well, before any other actor or charge advances.
 const resume=()=>{
  check(b)
  if(!b.end&&!b.replacement)next(b)
  return true
 }
 return manual?withReplacementChoice(b,resume):resume()
}
function fillField(b){
 if(!b.fieldLimit)return
 // Resolve the rival's landing before offering the player any tiles.
 // Auto must see the same occupied squares as a manual replacement,
 // including when the two teams are competing for the same dry tile.
 for(const side of [1,0]){
  let slots=fieldCap(b,side)-onField(b,side).length
  if(slots<=0)continue
  const fallen=fallenMembers(b,side)
  for(const v of b.units){
   if(v.side!==side||!v.reserve||!v.hp)continue
   const down=fallen[0]
   if(!side&&asking.has(b)&&down&&choicesFor(b,down).length>1){
    b.replacement=down.uid
    return
   }
   const t=replacementCell(b,v,down)
   if(!t)continue
   insertReserve(b,v,fallen.shift(),t)
   if(--slots===0)break
  }
 }
}

export function battle(opts={}){
 let map=board(opts.map??0),player=opts.team||openingTeam,enemy=opts.enemy||openingFoes
 const b={...map,gym:!!opts.gym,fieldLimit:opts.fieldLimit||0,serial:0,units:[],events:[],log:[],casts:[],time:0,round:1,nextRound:105,
  seed:opts.seed??7311,catchEdition:1,level:opts.level??5,weather:opts.weather||'Clear',difficulty:opts.difficulty||'Standard',wild:opts.wild??true,
  objective:opts.objective||'defeat',captured:[],progress:0,playerCount:player.length,lightning:null,practice:!!opts.practice,manual:!!opts.manual,night:!!opts.night,edict:opts.edict||'mirror',
  bag:{...(opts.bag||{'Poké Ball':8,'Great Ball':2,'Ultra Ball':1,Potion:4,'Full Restore':2,Revive:1,Ether:2})}, 
  label:opts.label||map.name,mode:opts.mode||'Story',desc:opts.desc||'',goalHP:0}
 const left=['guard','block'].includes(b.objective)
 if(['guard','block','rescue','siege','escape','sneak','escort','control'].includes(b.objective)){
  const spot=b.objective==='control'?b.w>>1:left?1:b.w-2
  b.goal=(valid(b.tiles[opts.goal])?b.tiles[opts.goal]:closest(b,spot,Math.floor((b.h-1)/2),t=>valid(t)&&!wet(t)&&t.kind!=='lava')).i
  if(b.objective==='guard'||b.objective==='siege'){b.goalHP=b.goalMax=70+b.level*3;b.goalSide=left?0:1}
  if(b.objective==='siege'&&Object.hasOwn(barriers,opts.barrier))b.barrier=opts.barrier
 }
 const place=(party,side)=>party.slice(0,side?8:6).forEach((m,k)=>{
  const point=b.starts?.[side]?.[k]
  const [x,z]=point!=null&&b.tiles[point]?[b.tiles[point].x,b.tiles[point].z]:(side?rivals:positions)[k]||[side?9:1,k]
  const u=spawn(b,m,side,x,z,{boss:b.objective==='boss'&&!!side&&k===0,index:k})
  if(u&&side&&k===0)b.mark=u.uid
  if(u&&k>=fieldCap(b,side)){u.reserve=true;if(!u.wild)u.restAt=0}
  else if(u)u.deployed=true
 })
 place(player,0);place(enemy,1)
 if(b.objective==='escort'&&!spawn(b,createMon(opts.traveler||openingTeam[2],b.level),0,1,4,{npc:true,escort:true}))throw Error('Leave room for the traveler.')
 if(opts.ally)spawn(b,opts.ally,0,1,2,{npc:true})
 // Only the authored two-part rescues have a named partner. Previously
 // suspended missions and player-created seal puzzles keep their rules.
 if(b.objective==='rescue'&&opts.traveler)b.rescue={id:opts.traveler,seal:b.goal}
 if(!b.mark||!b.units.some(u=>u.side===0&&!u.npc))throw Error('Leave room for two squads.')
 postDefender(b)
 if(b.objective==='capture')unit(b,b.mark).wild=true
 if(opts.lessonOrder&&b.practice){
  for(const u of b.units){
   const turn=opts.lessonOrder.indexOf(u.id)
   u.at=turn<0?34+u.uid:turn*6
  }
  b.lesson=0
 }
 changeWeather(b,b.weather)
 const arrival=reinforcement(b)
 if(arrival)b.wave=arrival
 log(b,b.label+' · '+goalTitle(b)+'.')
 if(b.fieldLimit){
  const lineup=side=>alive(b).filter(v=>v.side===side&&v.index!=null).map(v=>v.name)
  const call=names=>names.length<2?names[0]:names.slice(0,-1).join(', ')+' and '+names.at(-1)
  const opponents=lineup(1)
  if(opponents.length)log(b,(b.wild?'Wild ':'The opposing Trainer sent out ')+call(opponents)+(b.wild?' appeared!':'!'))
  log(b,'Go, '+call(lineup(0))+'!')
 }
 next(b)
 return b
}
export function speedDelay(b,u,wait=false){
 return Math.max(37,Math.round((wait?6600:9500)/speedRate(b,u)))
}
// The skipped activation and the following action can be different lengths.
// For example, Speed may return to normal at the end of this attack.
export function recoveryClock(b,u){
 const skip=speedDelay(b,u)
 const after={...u,status:{...u.status}}
 tickStatus(after)
 return {skip,ticks:skip+speedDelay(b,after)}
}
export const missedTurn=u=>u.status.recharge?'Recharging':u.status.sleep?'Asleep':u.status.stun?'Stunned':''
function skipActivation(b,u){
 const disabled=u.status.stun||u.status.sleep
 u.at+=speedDelay(b,u)
 delete u.status.recharge
 tickStatus(u)
 // Recharge isn't a disability. Only actual sleep/stun earns Alert.
 if(disabled)u.status.alert=1
}
// For an instant move, keep the current turn visible but show the clock
// after its known impact and end-of-turn effects. Do not simulate a future
// player's choice of replacement, spend a ball or pre-resolve a charge.
export function projectedTurn(b,move,aim,passenger){
 if(!move||!aim||move.target==='wild'||b.end||b.replacement)return
 move=moveInWeather(move,b.weather)
 if(move.delay)return
 const caster=active(b),turn={}
 const field=projectImpact(b,caster,move,aim,passenger,turn)
 if(!field)return
 const user=active(field)
 endConditions(user)
 if(user.hp)user.at=b.time+(turn.skip??turn.ticks)
 tickStatus(user)
 return field
}
// Project normal recovery with the same status clock as finish() and
// next(). Future movement, attacks and changes of weather remain unknown.
export function timeline(b,count=8,throughUid=null,{skips,move,aim,passenger,projected=projectedTurn(b,move,aim,passenger)}={}){
 const list=[]
 if(projected&&count>0){
  list.push({uid:b.cur,tick:0})
  if(throughUid===b.cur)return list
 }
 const original=b
 if(projected)b=projected
 else if(move?.effect==='weather'&&!aim)b={...b,weather:move.arg}
 // Newly summoned Pokémon are shown by the arrival preview. They
 // have no inspection target on the real field until confirmation.
 const queue=alive(b).filter(v=>!projected||unit(original,v.uid)).map(state=>{
  const u={...state,status:{...state.status}}
  while(missedTurn(u)){
   // Burn, poison and an active fire wake a sleeper before the skip check.
   // The first appearance has no ground damage. Fire may expire first.
   if(u.status.sleep&&(u.status.burn||u.status.poison||u.turns&&
      exposure(b,u,where(b,u),u.at).scorch))delete u.status.sleep
   const reason=missedTurn(u)
   if(!reason)break
   skips?.push({uid:u.uid,tick:Math.max(0,u.at-b.time),reason})
   skipActivation(b,u);u.turns++
  }
  return u
 })
 while(queue.length&&list.length<count){
  queue.sort((v,w)=>v.at-w.at||v.uid-w.uid)
  const u=queue[0];list.push({uid:u.uid,tick:Math.max(0,u.at-b.time)})
  if(u.uid===throughUid)break
  const first=list.length===1&&u.uid===b.cur
  u.at+=speedDelay(b,u,first&&move?.name==='Quick Attack');tickStatus(u)
  if(first&&move?.recharge){
   skips?.push({uid:u.uid,tick:u.at-b.time,reason:'Recharging'})
   u.at+=speedDelay(b,u);tickStatus(u)
  }
 }
 return list
}
const naturalSteps=u=>u.steps+(u.passive==='Runaway'&&u.hp<u.max/2?2:0)
export function terrainCost(b,u,t){
 if(skyborn(u)||ghost(u)||digs(u))return 1
 const cost=1+Number(wet(t)&&!swimming(u))+Number(t.kind==='lava'&&!u.types.includes('Fire'))
  +Number((t.kind==='snow'||b.weather==='Snow')&&!u.types.includes('Ice'))
  +Number(t.kind==='sand'&&b.weather==='Rain'&&!swimming(u))
 // Snare allows one adjacent tile, including in snow. Never grant a
 // crossing the Pokémon couldn't make with its normal movement budget.
 return u.status.snare&&cost<=naturalSteps(u)?1:cost
}
export function movement(b,u,journey=false){
 const paths=walkable(b,u,journey)
 if(!journey&&b.objective==='sneak'&&missionUnit(u)&&!u.status.veil){
  // Keep every legal destination, replacing risky paths only when an
  // unseen route fits this unit's actual movement and jump budget.
  const exposed=new Set(b.tiles.filter(t=>watched(b,u,t)).map(t=>t.i))
  if(exposed.size)for(const [i,path] of walkable(b,u,false,exposed))paths.set(i,path)
 }
 return paths
}
export function movementBudget(u){
 return u.status.snare?1:naturalSteps(u)
}
function walkable(b,u,journey,avoid,origin=where(b,u)){
 const max=journey?Infinity:movementBudget(u)
 const cost=new Map([[origin.i,0]]),paths=new Map([[origin.i,[]]]),open=[origin]
 const occupied=new Map()
 for(const other of alive(b))if(other!==u)for(const t of footprint(b,other))occupied.set(t.i,other)
 if(b.goalHP>0)occupied.set(b.goal,{side:b.goalSide})
 const soar=skyborn(u),phase=ghost(u),dig=digs(u)
 function landable(t){return valid(t)&&!occupied.has(t.i)}
 const ok=new Set()
 while(open.length){
  let current=open.pop()
  for(const [dx,dz] of dirs){
   let t=at(b,current.x+dx,current.z+dz)
   if(!t||!soar&&t.kind==='void'||t.prop&&!soar&&!phase&&!dig)continue
   if(avoid?.has(t.i))continue
   const rival=occupied.get(t.i)
   if(rival&&rival.side!==u.side&&!soar&&!phase&&!dig)continue
   if(!soar&&!phase&&!dig&&t.h-current.h>u.jump)continue
   const extra=terrainCost(b,u,t)
   const n=cost.get(current.i)+extra+(journey?routePenalty(b,u,t):0)
   if(n>max||cost.get(t.i)<=n)continue
   cost.set(t.i,n);paths.set(t.i,[...paths.get(current.i),t.i]);open.push(t)
   if(landable(t))ok.add(t.i)
  }
 }
 return new Map([...ok].map(i=>[i,paths.get(i)]))
}
// Look beyond the next action so a traveler can walk around a wall even
// when the first step leads away from the gate. Commit only a legal move.
function routePenalty(b,u,t){
 const e=exposure(b,u,t)
 return (e.scorch?15:0)+(e.poison?6:0)+(occupant(b,t,u)?2:0)
}
// A continuous path over a gap can be impossible in separate turns. Route
// between legal stopping points instead, keeping the exact walk for this turn.
export function landingRoute(b,u,paths,end,avoid=null){
 const origin={i:u.i,cost:0,route:[]},best=new Map([[u.i,0]]),open=[origin]
 while(open.length){
  open.sort((x,y)=>y.cost-x.cost)
  const step=open.pop()
  if(step.cost>best.get(step.i))continue
  if(step.i===end.i)return {i:step.first,path:paths.get(step.first),remaining:step.route,blocked:end.i!==b.goal}
  const choices=step===origin?paths:walkable(b,u,false,avoid,b.tiles[step.i])
  for(const [i,path] of choices){
   const t=b.tiles[i]
   if(exposure(b,u,t).scorch>=u.hp)continue
   const cost=step.cost+6+path.length+routePenalty(b,u,t)
   if(cost>=(best.get(i)??Infinity))continue
   best.set(i,cost)
   open.push({i,first:step.first??i,cost,route:[...step.route,...path]})
  }
 }
}
export function escortPlan(b,u=travelPartner(b)){
 if(!u?.hp||u.i===b.goal||u.moved)return {i:u?.i,path:[],remaining:[]}
 const paths=movement(b,u),routes=movement(b,u,true)
 const goal=b.tiles[b.goal]
 let end=goal
 if(!routes.has(goal.i)){
  const choices=[where(b,u),...Array.from(routes.keys(),i=>b.tiles[i])]
  end=choices.sort((a,d)=>dist(a,goal)-dist(d,goal)||(routes.get(a.i)?.length||0)-(routes.get(d.i)?.length||0))[0]
 }
 const remaining=routes.get(end.i)||[]
 let i=u.i,best=-Infinity
 for(const [j,k] of remaining.entries()){
  if(!paths.has(k))continue
  const t=b.tiles[k],e=exposure(b,u,t)
  if(e.scorch>=u.hp)continue
  const danger=foes(b,u).filter(v=>!missedTurn(v)&&gap(b,u,v,t)<=1).length
  const score=(j+1)*5-routePenalty(b,u,t)-danger*4+(k===b.goal?200:0)
  if(score>best){i=k;best=score}
 }
 if(remaining.length&&(i===u.i||skyborn(u)&&remaining.some(k=>!valid(b.tiles[k])))){
  const detour=landingRoute(b,u,paths,end)
  if(detour)return detour
 }
 return {i,path:paths.get(i)||[],remaining,blocked:end!==goal||i===u.i}
}
// After the last opponent falls, follow the same walkable route on the
// board and in auto battle. A bridge may start farther from the seal.
export function rescueApproach(b,u){
 if(!b.rescue||b.rescue.uid||b.end||!missionUnit(u)||u.moved||foes(b,u).length)return null
 if(atSeal(b,u))return {i:u.i,path:[],remaining:[]}
 const route=escortPlan(b,u)
 // A legal stop beside the seal leaves its center free for the captive.
 const beside=route.remaining.at(-1)===b.goal?route.remaining.at(-2):route.remaining.at(-1)
 if(beside!=null&&atSeal(b,u,b.tiles[beside])){
  const path=movement(b,u).get(beside)
  if(path&&exposure(b,u,b.tiles[beside]).scorch<u.hp)return {i:beside,path,remaining:path}
 }
 return route.blocked?null:route
}
export function move(b,i){
 const u=active(b)
 if(!u||b.end||b.replacement||u.moved||u.status.recharge)return false
 const path=movement(b,u).get(i)
 if(!path)return false
 const phase=u.phase
 u.undo=[u.i,u.dir,u.hp,{...u.status},[...b.log]]
 u.dir=facing(where(b,u),b.tiles[i]);u.i=i;u.moved=true
 event(b,'walk',{uid:u.uid,path:[u.undo[0],...path]})
 if(routeAlarm(b,u,path)){
  u.spotted=true
  soundAlarm(b)
 }
 const held=u.held
 hazard(b,u)
 if(held&&u.berryUsed===held)u.undo[5]=held
 if(phase!==u.phase)delete u.undo
 if(u.hp<=0){delete u.undo;delete u.spotted;check(b);if(!b.end&&!b.replacement)next(b)}
 if(!b.end)check(b)
 return true
}
export function undo(b){
 const u=active(b)
 if(u?.undo&&!u.status.recharge&&!b.end&&!b.replacement){
  if(u.undo[4])b.log=u.undo[4]
  if(u.undo[5]){u.held=u.undo[5];delete u.berryUsed}
  if(u.spotted){b.progress=Math.max(0,b.progress-1);delete u.spotted}
  ;[u.i,u.dir,u.hp,u.status]=u.undo;u.moved=false;delete u.undo
  return true
 }
 return false
}
export function los(b,src,t,u,m){
 // Sunlight shortens Solar Beam’s charge, preserving its path over cover.
 if(dist(src,t)<=1||['burst'].includes(m.shape)||m.delay||m.name==='Solar Beam'||['warp','ferry','summon'].includes(m.effect)||m.type==='Ghost')return true
 let n=Math.max(Math.abs(t.x-src.x),Math.abs(t.z-src.z))
 const eye=src.h+(skyborn(u)?3:1.6)
 for(let k=1;k<n;k++){
  const a=k/n,p=at(b,Math.round(src.x+(t.x-src.x)*a),Math.round(src.z+(t.z-src.z)*a))
  if(p&&p.kind!=='void'&&p.h+(p.prop?2.6:0)>eye*(1-a)+(t.h+1)*a)return false
 }
 return true
}
export function range(b,u,m,src=where(b,u)){
 let r=m.r
 if(u.passive!=='Keen eye')r=Math.min(r,b.weather==='Sandstorm'?3:b.weather==='Snow'?4:10)
 return r
}
export const passengers=(b,u,src=where(b,u))=>friends(b,u).filter(v=>!v.boss&&gap(b,u,v,src)===1)
export function ferryPlan(b,u,dest,uid,src=where(b,u)){
 const partners=passengers(b,u,src)
 const ally=uid==null?partners[0]:partners.find(v=>v.uid===uid)
 if(!ally||!dest)return
 const danger=t=>Number((t.burn||t.kind==='lava')&&!ally.types.includes('Fire'))*6+Number(!!t.cloud)*3+Number(wet(t)&&!swimming(ally))
 const landing=near(b,dest).filter(c=>valid(c)&&!occupant(b,c,u)&&!(b.goalHP&&c.i===b.goal)&&c.i!==src.i)
  .sort((a,c)=>danger(a)-danger(c))[0]
 if(landing)return {ally,landing}
}
export function reviveTarget(b,u,t){
 if(!canLand(b,t))return
 return b.units.find(v=>!v.hp&&!v.reserve&&!v.left&&!v.wisp&&v.side===u.side&&v.i===t.i)
}
function reaches(b,u,m,t,p,r){
 const d=dist(p,t)
 return d<=r+(r>1&&p.h>t.h+1&&!m.item?1:0)&&!(r===1&&Math.abs(p.h-t.h)>2&&!skyborn(u))&&los(b,p,t,u,m)
}
export function attackFrom(b,u,m,t,src=where(b,u)){
 if(!t||t.kind==='void'||!m)return
 const r=range(b,u,m,src)
 if(!r)return src.i===t.i?src:undefined
 return reaches(b,u,m,t,src,r)?src:undefined
}
// Trees stay rooted. Keep occupied tiles and mission markers clear.
export const shiftsCover=m=>m?.effect==='swap'&&m.p===0
export const movableCover=t=>['wall','vines','rock'].includes(t?.prop)
const immovable=v=>v.boss||v.passive==='Clear scales'
function shiftSpace(b,u,src){return near(b,src).find(c=>valid(c)&&!(b.goalHP&&c.i===b.goal)&&!occupant(b,c,u)&&!footprint(b,u,src).includes(c))}
export const tooLate=(b,m)=>!!m?.delay&&b.time+(moveInWeather(m,b.weather).delay||0)>=finalTick(b)
export function validTarget(b,u,m,t,src=where(b,u),checkUnit=true){
 if(tooLate(b,m))return false
 const p=attackFrom(b,u,m,t,src)
 if(!p)return false
 const d=dist(p,t),self=t.i===src.i
 if(self&&m.r>0&&['tile','enemy','empty','wild','pokemon'].includes(m.target))return false
 if(m.effect==='struggle'&&!needsStruggle(b,u))return false
 if(!checkUnit)return true
 const v=self?u:occupant(b,t,u)
 if(m.effect==='copy')return canCopy(u,v)&&(v.side===u.side||!v.status.veil||d<=2)
 if(m.target==='tile')return !v?.status.veil||v.side===u.side||d<=2
 if(m.target==='ally'){
  if(v?.side!==u.side)return false
  if(m.effect==='shift')return v!==u&&!immovable(v)&&!!shiftSpace(b,u,src)
  if(m.item)return canTreat(v,m.name)
  return true
 }
 if(shiftsCover(m)&&movableCover(t)){
  return !v&&!u.boss&&valid(src)&&src.i!==b.goal&&t.i!==b.goal
 }
 // Dashes and other contact moves can strike an opposing beacon without
 // inventing a Pokémon on its tile or displacing the structure.
 if(m.target==='enemy'&&m.p>0&&b.goalHP&&t.i===b.goal&&b.goalSide!==u.side)return true
 if(m.target==='enemy')return !!v&&v.side!==u.side&&(!v.status.veil||d<=2)&&!(m.effect==='swap'&&!m.p&&(immovable(v)||u.boss))
 if(m.target==='wild')return !!v&&v.side!==u.side&&v.wild
 if(m.target==='fallen')return !!reviveTarget(b,u,t)
 if(m.effect==='summon'&&(t.i===b.goal||t.kind==='lava'||alive(b).filter(a=>a.side===u.side&&a.wisp).length>=2))return false
 if(m.target==='empty')return (m.effect!=='ferry'||!!ferryPlan(b,u,t,null,src))&&!v&&valid(t)&&!(b.goalHP>0&&t.i===b.goal)&&(!u.boss||!['warp','ferry'].includes(m.effect))&&!(['vines','wall'].includes(m.effect)&&t.i===b.goal)
 return false
}
export function targets(b,u,m,src=where(b,u),strict=true){return b.tiles.filter(t=>validTarget(b,u,m,t,src,strict))}
export function actions(u,b){
 if(b&&needsStruggle(b,u))return [struggle]
 return u.moves.map(k=>b?moveInWeather(moves[k],b.weather):moves[k])
}
export const itemMove=name=>({name,type:'Normal',r:balls.includes(name)?5:3,c:0,p:0,item:true,target:balls.includes(name)?'wild':name==='Revive'?'fallen':'ally',shape:'single'})
export const affordable=(u,m)=>m&&u.energy>=m.c&&!(m.effect==='copy'&&u.original)

export function connected(b,t,conducts=wet){
 const set=new Set([t])
 for(const k of set)for(const j of near(b,k))if(conducts(j))set.add(j)
 return set
}
export function area(b,u,m,t,src=where(b,u)){
 let set=new Set([t])
 if(m.shape==='line'){
  const n=Math.max(Math.abs(src.x-t.x),Math.abs(src.z-t.z))
  for(let j=1;j<n;j++){
   const tile=at(b,Math.round(src.x+(t.x-src.x)*j/n),Math.round(src.z+(t.z-src.z)*j/n))
   if(tile&&tile.kind!=='void')set.add(tile)
  }
 }
 if(m.shape==='cone'){
  // Use the actual aim vector, including diagonals. Clip the sides of
  // the cone against intervening cover just like the primary ray.
  const x=t.x-src.x,z=t.z-src.z,limit=x*x+z*z
  for(const c of b.tiles){
   const dx=c.x-src.x,dz=c.z-src.z,dot=x*dx+z*dz
   if(c.kind!=='void'&&dot>0&&dot<=limit&&Math.abs(x*dz-z*dx)*2<=dot&&los(b,src,c,u,m))set.add(c)
  }
 }
 if(m.shape==='ring'){
  const body=footprint(b,u,src)
  set=new Set(body.flatMap(p=>near(b,p)).filter(c=>!body.includes(c)))
 }
 if(m.shape==='cross'||m.shape==='burst')for(const c of b.tiles)if(c.kind!=='void'&&dist(c,t)<=(m.shape==='cross'?1:2))set.add(c)
 if(m.effect==='chain'){
  const other=foes(b,u).map(v=>where(b,v)).filter(p=>p!==t&&dist(p,t)<=2).sort((p,q)=>dist(p,t)-dist(q,t))
  for(const p of other.slice(0,2))set.add(p)
 }
 if(m.type==='Electric'&&!m.item&&m.p>0)for(const k of [...set])if(wet(k))for(const c of connected(b,k))set.add(c)
 return [...set]
}
export function affected(b,u,m,t,src=where(b,u)){
 const cells=area(b,u,m,t,src)
 return alive(b).filter(v=>(m.shape!=='ring'&&m.name!=='Dig'||v!==u)&&(m.target!=='ally'||v.side===u.side)&&footprint(b,v,v===u?src:where(b,v)).some(c=>cells.includes(c)))
}
function captureField(b,v){
 if(['Rain','Snow'].includes(b.weather))return b.weather
 for(const tile of footprint(b,v)){
  if(tile.burn)return 'Burning ground'
  if(tile.cloud)return 'Poison cloud'
  if(wet(tile)&&!swimming(v))return 'Wet ground'
 }
 return ''
}
const speciesPoints=v=>22*species[v.id].catchRate/255
const healthPoints=(v,hp)=>62*(1-hp/v.max)
const catchPercent=points=>clamp(Math.round(points),5,99)
function capturePoints(b,u,v,m,hp,ailment,field){
 const bonus=ballBonus(b,v,m.name)
 if(b.catchEdition===1){
  return speciesPoints(v)+healthPoints(v,hp)+(ailment?16:0)+bonus+
   (u.held==='Wild whistle'?12:0)+(field?5:0)-(v.luminous?6:0)
 }
 // Preserve the original order and half-point rounding in suspended battles.
 let chance=.19+.62*(1-hp/v.max)+(ailment?.16:0)-species[v.id].rarity*.085+bonus/100
 if(u.held==='Wild whistle')chance+=.12
 if(field)chance+=.05
 if(v.luminous)chance-=.06
 return 100*chance
}
export function captureOdds(b,u,v,m){
 return v.wild?catchPercent(capturePoints(b,u,v,m,v.hp,sick(v),captureField(b,v))):0
}
export function catchGuide(b,u,v,m){
 if(!v?.wild||v.hp<1||v.reserve||!balls.includes(m?.name))return
 const ailments=Object.keys(v.status).filter(ailment),field=captureField(b,v)
 const calc=(hp,status=ailments.length>0)=>catchPercent(capturePoints(b,u,v,m,hp,status,field))
 const half=Math.max(1,Math.floor(v.max/2))
 const points=capturePoints(b,u,v,m,v.hp,ailments.length>0,field)
 const base=catchPercent(capturePoints(b,{},v,{name:'Poké Ball'},v.max,false,''))
 return {chance:catchPercent(points),points,base,field,ailments,bonus:ballBonus(b,v,m.name),whistle:u.held==='Wild whistle',
  species:b.catchEdition===1?speciesPoints(v):null,health:healthPoints(v,v.hp),
  half:v.hp>half&&half>1?{hp:half,chance:calc(half)}:null,last:v.hp>1?calc(1):null,
  withAilment:ailments.length?null:calc(v.hp,true)}
}
export function ballChoices(b,u,v){
 if(!v?.wild||v.hp<=0||v.reserve)return []
 return balls.filter(k=>b.bag[k]>0).map(name=>({
  name,chance:captureOdds(b,u,v,itemMove(name)),bonus:ballBonus(b,v,name),count:b.bag[name]
 })).sort((a,c)=>c.chance-a.chance||capsuleStyles[a.name].price-capsuleStyles[c.name].price)
}
export function statusGuard(b,v,src,passive){
 return alive(b).find(w=>w!==v&&w.side===v.side&&w.passive===passive&&gap(b,v,w,src)<=1)
}
function synergy(b,u,src){
 return friends(b,u).some(w=>w.bond>=35&&u.bond>=35&&gap(b,u,w,src)<=1)
}
export function effectiveness(m,v){
 if(m.effect==='struggle')return 1
 if(m.item||m.target==='ally'||m.target==='empty'&&!m.p)return 1
 if(v.passive==='Levitate'&&m.type==='Ground'||v.passive==='Conduit'&&m.type==='Electric')return 0
 if(m.p<=0)return m.type==='Electric'&&v.types.includes('Ground')?0:1
 return affinity(m.type,v.types)
}
export function weatherPower(weather,type){
 if(type==='Fire')return weather==='Rain'?.7:weather==='Sun'?1.25:1
 if(type==='Water')return weather==='Sun'?.7:weather==='Rain'?1.25:1
 if(type==='Ice'&&weather==='Snow')return 1.25
 if(type==='Electric'&&weather==='Thunder')return 1.3
 if(weather==='Sandstorm'&&['Ground','Rock'].includes(type))return 1.2
 return 1
}
// Decimal bonuses can put a mathematically exact half HP a few binary
// ulps below the tie. Allow the round-off from the modifier chain before
// rounding once, to the nearest whole HP. No intermediate rounding.
const roundPower=n=>Math.round(n+Math.abs(n)*Number.EPSILON*8)
// Only an inspection supplies a notes array. Keep each explanation next
// to the actual multiplier so a weather change or charge cannot drift.
export function forecast(b,u,m,v,src=where(b,u),charge=null,notes=null){
 const dest=v===u?src:where(b,v)
 if(m.target==='wild')return {chance:captureOdds(b,u,v,m),power:0,mult:1}
 if(m.item)return {power:m.name==='Potion'?-Math.min(32,v.max-v.hp):m.name==='Full Restore'?v.hp-v.max:m.name==='Revive'?-Math.ceil(v.max/2):0,mult:1}
 const mult=effectiveness(m,v)
 if(!mult)return {power:0,mult:0,reason:(v.passive==='Levitate'&&m.type==='Ground'||v.passive==='Conduit'&&m.type==='Electric')?v.passive:'No effect'}
 if(!m.p&&ailment(m.effect)){
  const source=immune(b,v,m.effect)
  if(source)return {power:0,mult:0,blockedBy:source,reason:source+' blocks '+(m.effect==='slow'?'Speed drop':m.effect)}
 }
 if(m.p<=0)return {power:Math.max(v.hp-v.max,m.p-(m.p?u.level:0)),mult:1}
 const origin=src
 const facingSide=v===u?'Front':flank(dest,v.dir,origin)
 const angle=v.passive==='Shadow'?'Front':facingSide
 if(facingSide!==angle)notes?.push('Shadow blocks '+facingSide.toLowerCase()+' bonus')
 const high=clamp(origin.h-dest.h,-2,3)
 let factor=(1+high*.07)*(angle==='Rear'?1.35:angle==='Flank'?1.15:1)
 const same=m.effect!=='struggle'&&u.types.includes(m.type)
 if(same){
  const adapt=u.passive==='Adapt'&&(charge?.first??u.turns<=1)
  factor*=1.18*(adapt?1.15:1)
  if(adapt)notes?.push('Adapt +15%')
 }
 if(u.hp<=u.max/2&&({Blaze:'Fire',Torrent:'Water',Overgrow:'Grass'})[u.passive]===m.type){
  factor*=1.4;notes?.push(u.passive+' +40%')
 }
 if(m.name==='Flail')factor*=1+1.5*(1-u.hp/u.max)
 const guts=u.passive==='Guts'&&sick(u)
 if(guts||u.status.power){factor*=1.25;notes?.push((guts?'Guts':'Power')+' +25%')}
 if(u.passive==='Hustle'&&v.hp<v.max/2){factor*=1.2;notes?.push('Hustle +20%')}
 const weather=weatherPower(b.weather,m.type)
 factor*=weather
 if(b.weather==='Sandstorm'&&v.passive==='Sand veil'){factor*=.8;notes?.push('Sand veil −20%')}
 if(v.status.guard){factor*=.5;notes?.push('Guard −50%')}
 if(v.status.shell){factor*=.65;notes?.push('Shell status −35%')}
 if(v.escort&&travelerGuard(b,v,u,src)){factor*=.65;notes?.push('Protected by a partner −35%')}
 if(v.status.marked){factor*=1.2;notes?.push('Marked +20%')}
 if(foes(b,u).some(w=>w.passive==='Intimidate'&&gap(b,u,w,src)<=1)){factor*=.87;notes?.push('Intimidate −13%')}
 const friendship=synergy(b,u,src)
 if(friendship)factor*=1.10
 if(m.type==='Electric'&&!skyborn(v)&&(v===u?footprint(b,v,src).some(wet):groundedInWater(b,v))){factor*=1.15;notes?.push('Wet +15%')}
 const special=m.category==='Special'
 const offense=battleStat(u,special?'spAttack':'attack'),defense=battleStat(v,special?'spDefense':'defense')
 const gearBoost=!!(typeItems[u.held]===m.type||u.held==='Expert Belt'&&mult>1)
 if(gearBoost)factor*=1.15
 const base=(m.p*(1+u.level*.021)+offense*.46-defense*.5)*factor
 const rolled=roundPower(base*mult)
 let power=Math.max(1,rolled-(v.passive==='Shell'?3:0))
 if(notes&&ailment(m.effect)&&power<v.hp){
  const source=immune(b,v,m.effect)
  if(source)notes.push(source+' blocks '+(m.effect==='slow'?'Speed drop':m.effect))
 }
 if(rolled>power)notes?.push('Shell −'+(rolled-power)+' HP')
 const stopped=power<v.hp?'':m.name==='False Swipe'?m.name:v.hp!==v.max?'':v.passive==='Sturdy'?'Sturdy':v.held==='Focus Sash'?'Focus Sash':''
 if(stopped)power=v.hp-1
 return {power,mult,angle,high,same,gearBoost,weather,friendship,offense,defense,category:m.category,stopped}
}
function cancelCharge(b,v){
 if(!b.casts.some(c=>c.uid===v.uid))return
 b.casts=b.casts.filter(c=>c.uid!==v.uid)
 log(b,v.name+' lost its charge.');event(b,'label',{i:v.i,text:'Interrupted'})
}
function harm(b,v,dmg,source=''){
 if(!v.hp||!dmg)return 0
 const old=v.hp
 v.hp=clamp(v.hp-dmg,0,v.max)
 if(v.boss&&v.phase<3&&dmg>0&&source!=='Collapse')v.hp=Math.max(v.hp,Math.floor(v.max*(v.phase===1?.66:.33)))
 const lost=old-v.hp
 if(!v.hp&&v.assist)delete v.assist
 if(dmg>0)delete v.status.sleep
 if(v.hp!==old){
  const amount=lost
  event(b,'hp',{uid:v.uid,i:v.i,amount})
  log(b,v.name+(dmg>0?' lost ':' recovered ')+Math.abs(amount)+' HP'+(source?' · '+source:'')+(/[.!?…]$/.test(source)?'':'.'))
 }
 if(!v.hp){revert(v);clearStats(v);delete v.status.recharge;cancelCharge(b,v);log(b,v.name+' fainted.');event(b,'faint',{uid:v.uid,i:v.i})}
 else if(v.boss&&v.phase<3&&v.hp<=v.max*(v.phase===1?.66:.33)){
  v.phase++
  const late=v.phase===3,k=!late&&b.firstEdict||b.edict,rule=bosses[k]||bosses.mirror
  const weather=k==='tide'&&late?'Snow':k==='mirror'&&late?'Sun':k==='seed'&&late?'Sun':rule[3]
  v.status.power=2
  if(k==='echo'){b.night=!b.night;v.status.veil=2;v.energy=v.cap}
  if(k==='storm')changeStat(v,'haste',2)
  if(k==='seed'||k==='frost')v.status.shell=2
  log(b,'Phase '+v.phase+' · '+(b.firstEdict?guardianPhase(k,late):rule[1]+' · '+rule[2]))
  event(b,'label',{i:v.i,text:rule[1]+' · '+v.phase})
  const cells=[],hit=new Set()
  for(const t of b.tiles){
   if(t.kind==='void'||t.i===b.goal||['bridge','wood'].includes(t.kind))continue
   const d=Math.min(...footprint(b,v).map(p=>dist(t,p)))
   const band=d===v.phase-1||late&&d===3
   const chosen=k==='storm'?Math.min(t.x,t.z,b.w-1-t.x,b.h-1-t.z)===v.phase-2:
    k==='current'?t.h<=(late?1:0):k==='tide'&&late?wet(t):band
   if(!chosen)continue
   cells.push(t.i)
   if(k==='seed'){
    if(valid(t)&&!occupant(b,t)&&(t.i+(late?1:0))%3===0){t.prop='vines';t.duration=3}
   }else if(k==='frost'||k==='tide'&&late){
    if(!t.prop&&t.kind!=='ice'){t.thaw=t.kind;t.kind='ice';t.ice=3;delete t.burn}
   }else if(k==='flare'||k==='ash'||k==='mirror'&&late){
    if(!wet(t)){removeCover(t);t.burn=3;if(k==='ash'){t.h=Math.max(t.h-1,0);if(late&&t.i%3===1)t.kind='lava'}}
   }else if(k==='quake'){
    removeCover(t);t.h=Math.max(0,t.h-1);if(!t.h)flood(t)
   }else if(k==='storm'){
    const rival=occupant(b,t)
    if(rival&&!rival.side&&!hit.has(rival.uid)){hit.add(rival.uid);harm(b,rival,10,'Crosswind')}
   }else if(k!=='echo')flood(t)
  }
  event(b,'cast',{uid:v.uid,i:v.i,to:v.i,name:rule[1],element:v.types[0],cells,phase:v.phase})
  const m=onField(b,v.side).length<fieldCap(b,v.side)&&spawn(b,rule[4],v.side,where(b,v).x-1,where(b,v).z,{npc:true,wild:false})
  if(m)event(b,'arrive',{uid:m.uid,i:m.i})
  changeWeather(b,weather)
 }
 if(lost>0&&v.hp)triggerBerry(b,v,'hp')
 return lost
}
function chooseAid(u){return ids.filter(i=>species[i].rarity<3&&species[i].types.some(t=>u.types.includes(t)))[0]||openingFoes[0]}
// Terrain applies once per unit, regardless of the number of covered squares.
export function exposure(b,v,src=where(b,v),time=b.time){
 const body=footprint(b,v,src)
 if(skyborn(v)||v.passive==='Magic guard')return {scorch:0,poison:false,wet:false,heal:0}
 const soaked=body.some(wet)
 const rounds=time>=b.nextRound?1+Math.floor((time-b.nextRound)/105):0
 return {
  scorch:body.some(p=>p.burn>rounds&&(!rounds||b.weather!=='Rain')||p.kind==='lava')&&!v.types.includes('Fire')?Math.ceil(v.max*.12):0,
  poison:body.some(p=>p.cloud>rounds)&&!v.types.includes('Poison')&&!v.types.includes('Steel'),
  wet:soaked,heal:soaked&&v.held==='Rain charm'?5:0
 }
}
function hazard(b,v){
 if(!v.hp)return
 const e=exposure(b,v)
 if(e.scorch)harm(b,v,e.scorch,'Scorch')
 if(!v.hp)return
 if(e.poison&&!triggerBerry(b,v,{status:'poison'}))v.status.poison=Math.max(v.status.poison||0,2)
 if(e.wet)delete v.status.burn
 if(e.heal)harm(b,v,-e.heal,'Rain charm')
}
// Use the same hazard handling for a movement forecast. Work on a copy so
// checking a destination cannot consume a held item, roll or turn.
export function projectLanding(b,u,t){
 const field=structuredClone({...b,log:[],events:[]}),arriving=unit(field,u.uid)
 arriving.i=t.i;arriving.reserve=false
 hazard(field,arriving)
 return {arriving,berry:field.events.find(ev=>ev.type==='berry'&&ev.uid===u.uid)}
}
function displace(b,u,v,m,src){
 if(!v.hp||immovable(v)||v===u)return
 let t=where(b,v)
 const origin=src
 let [dx,dz]=dirs[facing(origin,t)]
 if(m.effect==='pull'){dx*=-1;dz*=-1}
 const n=m.arg
 let steps=[v.i]
 if(m.effect==='throw'||m.effect==='shift'){
  const dest=m.effect==='throw'?at(b,src.x-dx,src.z-dz):shiftSpace(b,u,src)
  if(valid(dest)&&!occupant(b,dest)&&!(b.goalHP&&dest.i===b.goal))steps.push(dest.i)
 }else for(let k=1;k<=n;k++){
  let dest=at(b,t.x+dx*k,t.z+dz*k)
  if(!valid(dest)||occupant(b,dest)||b.goalHP&&dest.i===b.goal||dest.h>b.tiles[steps.at(-1)].h+1)break
  steps.push(dest.i)
 }
 if(steps.length>1){
  v.i=steps.at(-1)
  event(b,'walk',{uid:v.uid,path:steps,style:m.effect})
  if(!skyborn(v)&&t.h>where(b,v).h+1)harm(b,v,(t.h-where(b,v).h)*5,'Fall')
  cancelCharge(b,v)
  hazard(b,v)
 }
}
function flood(t){
 if(['void','bridge','wood'].includes(t.kind)||t.prop)return
 if(!wet(t)){
  const ground=t.thaw||t.kind
  if(!['water','marsh','ice'].includes(ground))t.dry??=ground
  t.kind=ground==='marsh'?'marsh':'water'
 }
 if(t.dry)t.flood=4
 delete t.ice;delete t.thaw;delete t.burn;delete t.cloud
}
function removeCover(t){
 t.prop=''
 delete t.duration
 delete t.wallType
}
function alter(b,u,m,t,focus){
 if(m.item||m.target==='ally'||m.effect==='weather'||t.kind==='void')return
 const e=m.effect
 if(['wall','vines'].includes(e)&&valid(t)&&!occupant(b,t)&&t.i!==b.goal){
  t.prop=e;t.duration=4
  if(e==='wall'&&['Ice','Steel'].includes(m.type))t.wallType=m.type
  return
 }
 if(e==='break'||(m.p>0&&['Fighting','Rock'].includes(m.type))||e==='pit'&&t.prop==='rock')removeCover(t)
 if(e==='pit'&&!['bridge','wood'].includes(t.kind)){
  t.h=Math.max(0,t.h-1);if(near(b,t).some(c=>wet(c)&&c.h>=t.h))flood(t)
 }
 if(m.type==='Water'&&m.p){
  delete t.burn
  if(e==='splash'||t.h===0&&!['bridge','wood'].includes(t.kind)){
   flood(t)
   if(e==='splash')for(const c of near(b,t))if(c.h<t.h&&c.h<=focus.h)flood(c)
  }
 }
 if(m.type==='Ice'&&wet(t)){t.thaw=t.kind;t.kind='ice';t.ice=3}
 if(m.type==='Fire'&&m.p){
  if(t.kind==='ice'){t.kind=t.thaw||'water';delete t.thaw;delete t.ice;return}
  if(b.weather!=='Rain'&&!wet(t)&&(e==='ignite'||['grass','wood'].includes(t.kind)||['vines','tree'].includes(t.prop))){
   t.burn=b.weather==='Sun'?4:3
   if(['vines','tree'].includes(t.prop))removeCover(t)
  }
 }
 if((m.type==='Poison'&&m.p)||e==='cloud')t.cloud=3
}
function cleanse(v){for(const s of Object.keys(v.status))if(ailment(s))delete v.status[s]}
function immune(b,v,s){
 return innateBlock(v,s)||(v.status.alert&&(s==='sleep'||s==='stun')?'Alert':
  s==='burn'&&groundedInWater(b,v)?'Water':
  s==='sleep'&&statusGuard(b,v,where(b,v),'Synchrony')?'Synchrony':'')
}
// Counters count the recipient's turns. The user's current action will
// tick immediately, so a self boost gets one extra tick at resolution.
function applyStats(b,u,v,effect,count,immediate=true){
 for(const key of statGroups[effect]){
  if(immune(b,v,key)||ailment(key)&&triggerBerry(b,v,{status:key}))continue
  const applied=changeStat(v,key,count+Number(immediate&&v===u))
  event(b,'label',{i:v.i,text:applied?shortCondition(key):'Reset'})
  log(b,v.name+' · '+(applied?conditionName(key):'Stat change cancelled')+'.')
 }
}
function status(b,u,v,m,immediate){
 if(!v.hp)return
 const e=m.effect==='mist'?'veil':m.effect
 if(e==='cleanse')cleanse(v)
 if(e==='energy')v.energy=Math.min(v.cap,v.energy+m.arg)
 if(e==='copy'&&transform(u,v)){
  log(b,u.name+' transformed into '+formNameOf(u)+' until recalled.')
  event(b,'transform',{uid:u.uid,i:u.i,id:u.transformed})
 }
 if(e==='swap'&&!immovable(v)&&!u.boss&&u.hp){
  event(b,'walk',{uid:u.uid,path:[u.i,v.i],style:'warp',partner:v.uid})
  const from=u.i;u.i=v.i;v.i=from
  cancelCharge(b,v);hazard(b,v);hazard(b,u)
 }
 if(['push','pull','throw','shift'].includes(e))displace(b,u,v,m,where(b,u))
 if(m.target!=='ally'&&m.target!=='empty'&&m.effect!=='weather'&&(e==='interrupt'||u.passive==='Static'&&m.type==='Electric'))cancelCharge(b,v)
 if(statGroups[e])return applyStats(b,u,v,e,m.arg,immediate)
 if((ailment(e)||['shell','power','regen','veil'].includes(e))&&!immune(b,v,e)){
  if(ailment(e)&&triggerBerry(b,v,{status:e}))return
  v.status[e]=Math.max(v.status[e]||0,m.arg+(v===u&&immediate?1:0))
  if(e==='stun'||e==='sleep')cancelCharge(b,v)
  event(b,'label',{i:v.i,text:shortCondition(e)})
 }
}
// A launch forecast advances only the user’s known end-of-turn changes.
export function launchStats(u,m){
 if(!m.delay||(!u.copy&&!Object.values(u.status).includes(1)))return u
 const caster={...u,status:{...u.status}}
 endConditions(caster);tickStatus(caster)
 return caster
}
export function beaconHit(b,u,m,shield=beaconGuard(b)){
 const base=m.p+Math.round(battleStat(u,m.category==='Special'?'spAttack':'attack')*.5)
 const same=!!b.barrier&&u.types.includes(m.type)
 const type=barrierUp(b)?affinity(m.type,[b.barrier]):1
 const sky=b.barrier?weatherPower(b.weather,m.type):1
 const amount=roundPower(base*type*sky*(same?1.18:1))
 const power=m.p>0?Math.min(layerHP(b),shield?Math.ceil(amount*.5):amount):0
 return {power,type,sky,same,breaks:power>0&&power===layerHP(b)}
}
function beacon(b,u,m,shield){
 if(!b.goalHP)return
 const {power,type,breaks}=beaconHit(b,u,m,shield)
 const shell=barrierUp(b),name=layerLabel(b)
 b.goalHP-=power
 const note=type>1?' Super effective!':type<1?' Resisted.':''
 log(b,'The '+name.toLowerCase()+' took '+power+' damage.'+(shield?' '+shield.name+' halved the hit.':note))
 event(b,'hp',{i:b.goal,amount:power})
 if(shell&&breaks){
  const {after,event:message}=barriers[b.barrier]
  changeWeather(b,after)
  const cover=beaconGuard(b)
  log(b,message+' '+(cover?cover.name+' guards the beacon.':'The beacon is exposed!'))
  event(b,'label',{i:b.goal,text:'Barrier down · '+after})
 }
}
export const medicines=['Potion','Full Restore','Ether','Revive']
function canTreat(v,name){
 if(name==='Revive')return v.hp===0
 if(!v.hp)return false
 if(name==='Potion')return v.hp<v.max
 if(name==='Full Restore')return v.hp<v.max||sick(v)
 if(name==='Ether')return v.energy<v.cap||sick(v)
 return false
}
function treat(b,v,name,inBall){
 if(name==='Revive'){
  v.hp=Math.ceil(v.max/2);v.at=b.time+65;v.status={};v.moved=false;delete v.undo;delete v.spotted;delete v.replaced
  if(inBall){v.reserve=true;v.restAt=b.time}
  else event(b,'arrive',{uid:v.uid,i:v.i})
 }else if(name==='Ether'){v.energy=Math.min(v.cap,v.energy+5);cleanse(v)}
 else{
  const heal=name==='Full Restore'?v.max:32
  if(inBall)v.hp=Math.min(v.hp+heal,v.max)
  else harm(b,v,-heal,name)
  if(name==='Full Restore')cleanse(v)
 }
}
// A fainted partner whose place was taken can no longer be targeted by
// its former tile. Treat it in its ball without moving the current team.
// An empty place still uses the normal Revive range and landing checks.
export function medicinePlan(b,uid,name){
 const u=active(b),v=unit(b,uid)
 if(!b.fieldLimit||b.end||b.replacement||b.lesson!=null||b.practice||!u?.hp||u.status.recharge||u.reserve||u.side||!teamMember(u))return
 if(!v||v.left||v.wild||v.side||!teamMember(v)||!(b.bag[name]>0)||!canTreat(v,name))return
 if(name==='Revive'?(!v.replaced||onField(b,0).length<fieldCap(b,0)):!v.reserve)return
 const after={...v,status:{...v.status}}
 treat(b,after,name,true)
 const cleared=Object.keys(v.status).filter(k=>!(k in after.status)&&ailment(k))
 return {name,hp:after.hp,energy:after.energy,cleared,ticks:speedDelay(b,u),alarm:routeAlarm(b,u,[u.i])}
}
export function useReserveMedicine(b,uid,name){
 const plan=medicinePlan(b,uid,name)
 if(!plan)return false
 const u=active(b),v=unit(b,uid)
 b.bag[name]--
 // A reserve's last position can now be occupied by a different Pokémon.
 // Cue the acting partner instead of playing a field heal on a stale tile.
 event(b,'cast',{uid:u.uid,i:u.i,to:u.i,name,element:'Fairy',cells:[u.i]})
 const result=[plan.hp>v.hp?'+'+(plan.hp-v.hp)+' HP':'',plan.energy>v.energy?'+'+(plan.energy-v.energy)+' EP':'',...plan.cleared.map(k=>k+' cured')].filter(Boolean)
 log(b,u.name+' used '+name+' on '+v.name+' · '+result.join(' · ')+'.')
 treat(b,v,name,true)
 if(name==='Revive')log(b,v.name+' recovers in its Poké Ball.')
 finish(b,u)
 return true
}
function applyItem(b,u,m,t){
 const v=m.target==='fallen'?reviveTarget(b,u,t):occupant(b,t)
 if(!v||!b.bag[m.name])return
 if(!b.practice)b.bag[m.name]--
 if(balls.includes(m.name)){
  const success=roll(b)*100<captureOdds(b,u,v,m)
  event(b,'capture',{uid:u.uid,i:u.i,to:t.i,name:m.name,element:'toss',target:v.uid,success})
  if(success){
   v.hp=0;revert(v);clearStats(v);delete v.status.recharge;v.left=true;v.captured=true;v.caughtIn=m.name;cancelCharge(b,v)
   b.captured.push(v.uid);log(b,'Caught '+v.name+' in '+(m.name==='Ultra Ball'?'an ':'a ')+m.name+'!');event(b,'label',{i:t.i,text:'Caught!'})
  }else{log(b,v.name+' broke free.');event(b,'label',{i:t.i,text:'Broke free'})}
  return
 }
 log(b,u.name+' used '+m.name+' on '+v.name+'.')
 event(b,'cast',{uid:u.uid,i:u.i,to:t.i,name:m.name,element:'Fairy',cells:[t.i]})
 const returnsToBall=m.name==='Revive'&&teamMember(v)&&onField(b,v.side).length>=fieldCap(b,v.side)
 treat(b,v,m.name,returnsToBall)
 if(returnsToBall)log(b,v.name+' recovers in its Poké Ball.')
}

function resolve(b,u,m,t,passenger,charge,reports){
 if(!u.hp||t.kind==='void')return
 const src=where(b,u)
 if(m.item){applyItem(b,u,m,t);return}
 // A saved charge can now be an instant move. Its user already ended
 // the launch turn, so a self effect needs no extra turn to survive it.
 const immediate=!m.delay&&charge?.at==null
 const setup=startAssist(b,u,m)
 const cells=area(b,u,m,t)
 // A single impact is simultaneous. A partner knocked out or shoved by
 // this hit still shields the beacon. Later hits check the new position.
 const hitsBeacon=b.goalHP&&m.p>0&&cells.some(c=>c.i===b.goal)
 const shield=hitsBeacon&&beaconGuard(b)
 const struck=m.effect==='weather'?[]:affected(b,u,m,t).map(v=>{
  const notes=reports?[]:null,hit=forecast(b,u,m,v,src,charge,notes)
  if(reports)reports.set(v.uid,{hit,notes})
  return [v,hit]
 })
 event(b,'cast',{uid:u.uid,i:src.i,to:t.i,name:m.name,element:m.type,cells:cells.map(t=>t.i)})
 log(b,u.name+' used '+m.name+'.')
 if(shiftsCover(m)&&movableCover(t)){
  // Exchange the physical cover. Water, frost, poison, fire and height
  // belong to the ground and apply at the new landing as usual.
  src.prop=t.prop
  if(t.wallType)src.wallType=t.wallType
  if(t.duration)src.duration=t.duration
  else delete src.duration
  removeCover(t)
  u.i=t.i
  event(b,'walk',{uid:u.uid,path:[src.i,t.i],style:'warp',cover:src.prop})
  log(b,u.name+' exchanged places with '+(src.prop==='vines'?'the vines':'a '+src.prop)+'.')
  hazard(b,u)
  return
 }
 if(m.effect==='weather')changeWeather(b,m.arg)
 if(m.effect==='sacrifice')harm(b,u,Math.min(u.hp-1,Math.ceil(u.max*.15)))
 if(m.effect==='summon'&&valid(t)&&!occupant(b,t)&&alive(b).filter(v=>v.side===u.side&&v.wisp).length<2){
  const w=spawn(b,createMon(chooseAid(u),Math.max(1,u.level-2)),u.side,t.x,t.z,{npc:true,wisp:true,at:b.time+60,wild:false})
  if(w){w.name='Wisp';w.hp=w.max=Math.round(w.max*.42);w.moves=['Wisp','Tackle'];event(b,'arrive',{uid:w.uid,i:w.i})}
 }
 if(['warp','ferry','dash'].includes(m.effect)&&!u.boss){
  const dest=m.effect==='dash'?near(b,t).filter(c=>valid(c)&&!occupant(b,c)&&!(b.goalHP&&c.i===b.goal)).sort((a,d)=>dist(a,src)-dist(d,src))[0]:t
  const trip=m.effect==='ferry'?ferryPlan(b,u,dest,passenger):null
  if(dest&&!occupant(b,dest)){
   u.i=dest.i;event(b,'walk',{uid:u.uid,path:[src.i,u.i],style:m.name==='Splash'?'hop':m.effect,ride:trip&&{uid:trip.ally.uid,from:trip.ally.i,to:trip.landing.i}});hazard(b,u)
   if(trip){
    const {ally,landing}=trip
    log(b,u.name+' ferried '+ally.name+' to safety.')
    if(landing){ally.i=landing.i;hazard(b,ally)}
   }
  }
 }
 let drained=0
 for(const [v,{power,mult,reason,stopped}] of struck){
  if(v===u&&m.p>0&&m.shape==='ring')continue
  if((m.p>0&&power===0)||!mult){
   if(reason==='Conduit')v.energy=Math.min(v.cap,v.energy+2)
   event(b,'label',{i:v.i,text:stopped?'1 HP left':reason||'No effect'});continue
  }
  if(stopped==='Focus Sash'){
   v.held=''
   log(b,v.name+' held on with its Focus Sash.')
   event(b,'label',{i:v.i,text:'Focus Sash'})
  }
  const lost=harm(b,v,power,mult>1?'Super effective!':mult<1?'Not very effective…':stopped||'')
  if(v.side!==u.side&&power>0)drained+=Math.max(0,lost)
  if(!v.hp&&u.passive==='Last light'&&v.side!==u.side)harm(b,u,-8,'Last light')
  if(v.passive==='Spines'&&v!==u&&power>0&&gap(b,u,v,src)<=1)harm(b,u,5,'Spines')
  status(b,u,v,m,immediate)
 }
 if(hitsBeacon)beacon(b,u,m,shield)
 if(m.effect==='struggle')harm(b,u,Math.ceil(u.max/4),'Recoil')
 if(m.p>0)for(const c of cells)alter(b,u,m,c,t)
 else if(m.target==='empty')alter(b,u,m,t,t)
 // Only one boost per move. Misses, allies, immunities and scenery give none.
 if(drained&&m.afterHit&&u.hp)applyStats(b,u,u,m.afterHit,2,immediate)
 if(drained&&u.held==='Shell Bell')harm(b,u,-Math.ceil(drained/8),'Shell Bell')
 if(drained&&m.effect==='drain')harm(b,u,-Math.ceil(drained*.5),'Drain')
 finishAssist(b,u,m,setup)
 if(m.recharge&&u.hp){
  u.status.recharge=1
  log(b,u.name+' must recharge next turn.')
  event(b,'label',{i:u.i,text:'Recharge next turn'})
 }
}
// Project just the impact. Never run the turn queue or spend a capture roll
// during planning. Charged attacks are conditional on the same board at impact.
export function projectImpact(b,u,m,t,passenger,receipt=null,reports=null){
 m=moveInWeather(m,b.weather)
 if(!u?.hp||!validTarget(b,u,m,t)||m.target==='wild'||m.item&&!b.bag[m.name])return
 if(m.effect==='ferry'&&!ferryPlan(b,u,t,passenger))return
 const copy=structuredClone({...b,log:[],events:[]})
 const actor=unit(copy,u.uid),aim=copy.tiles[t.i]
 if(t.i!==u.i)actor.dir=facing(where(copy,actor),aim)
 const charge={full:u.energy===u.cap,momentum:!!u.moved,first:u.turns<=1}
 if(!m.delay)resolve(copy,actor,m,aim,passenger,charge,reports)
 spendEnergy(copy,actor,m)
 // A delayed move pays now. A later impact can change the weather, energy
 // or status of the caster but cannot move this scheduled recovery.
 if(receipt&&actor.hp){
  receipt.ep=actor.energy
  if(m.recharge)Object.assign(receipt,recoveryClock(copy,actor))
  else receipt.ticks=speedDelay(copy,actor,m.name==='Quick Attack')
  if(m.delay&&copy.casts.some(c=>c.at<=copy.time+m.delay)){
   const risk=chargeRisk(copy,actor,m,aim)
   if(risk)receipt.interruption=risk
  }
 }
 if(m.delay){
  // Earlier and tied commitments land before this new launch. They can
  // interrupt it but cannot themselves be interrupted by the later hit.
  copy.casts=copy.casts.filter(c=>c.at>b.time+m.delay)
  // Launch spends a turn now. Only unexpired effects apply at impact.
  endConditions(actor);tickStatus(actor)
  resolve(copy,actor,m,aim,passenger,charge,reports)
 }
 return copy
}
export function act(b,m,i,passenger){
 m=moveInWeather(m,b.weather)
 const u=active(b),t=b.tiles[i]
 if(!u||!u.hp||b.end||b.replacement||u.status.recharge||!affordable(u,m)||!validTarget(b,u,m,t)||m.item&&!b.bag[m.name])return false
 if(!m.item&&!actions(u,b).some(a=>a.name===m.name))return false
 if(m.effect==='ferry'&&!ferryPlan(b,u,t,passenger))return false
 if(t.i!==u.i)u.dir=facing(where(b,u),t)
 if(m.delay){
  b.casts.push({uid:u.uid,name:m.name,i,at:b.time+m.delay,full:u.energy===u.cap,momentum:!!u.moved,first:u.turns<=1})
  log(b,u.name+' is charging '+m.name+' for '+m.delay+' ticks.')
  event(b,'label',{i:u.i,text:'Charging'})
 }else resolve(b,u,m,t,passenger)
 spendEnergy(b,u,m)
 finish(b,u,m.name==='Quick Attack')
 return true
}
export const waitGain=(b,u)=>foes(b,u).some(v=>v.passive==='Pressure'&&gap(b,u,v)===1)?1:2
export function wait(b,guard=true,dir){
 if(b.end||b.replacement||active(b).status.recharge)return false
 const u=active(b)
 if(dir!=null)u.dir=dir
 if(guard)u.status.guard=1
 else u.energy=Math.min(u.cap,u.energy+waitGain(b,u))
 log(b,u.name+(guard?' guards the '+fronts[u.dir].toLowerCase()+'.':' waits.'))
 finish(b,u,!guard)
 return true
}
// A lull is voluntary. Guard through the ordinary queue, stop at the
// next reinforcement check, or let the traveler finish a clear route.
export function rally(b){
 if(!canRally(b)||active(b).side||active(b).npc)return false
 const escort=escorting(b)
 if(escort&&!escortPlan(b).path.length)return false
 const round=b.round
 let count=0
 while(!b.end&&canRally(b)&&count++<72&&(escort||b.round===round)){
  const u=active(b)
  if(u.escort){
   const route=escortPlan(b,u)
   if(!route.path.length){wait(b);break}
   move(b,route.i)
   if(b.end)break
   if(active(b)!==u)continue
  }
  if(!wait(b))break
  if(!b.end&&escort&&active(b).escort&&!escortPlan(b).path.length)break
 }
 return true
}
function soundAlarm(b){
 b.progress++
 log(b,'An alarm rings · '+b.progress+' of 3.')
}
export function routeAlarm(b,u,path){
 if(b.objective!=='sneak'||!u||!missionUnit(u)||u.status.veil||u.spotted)return false
 return path.some(i=>footprint(b,u,b.tiles[i]).some(t=>watched(b,u,t)))
}
export function watched(b,u,t){
 if(b.objective!=='sneak'||!u||!t||!missionUnit(u)||u.status.veil||t.kind==='void'||t.prop)return false
 return foes(b,u).some(v=>{
  const p=where(b,v)
  return !missedTurn(v)&&dist(p,t)<=3&&flank(p,v.dir,t)==='Front'&&los(b,p,t,v,moves.Tackle)
 })
}
function endConditions(u){
 // Only a pre-update suspended move copy has a countdown.
 if(u.copy&&--u.copy===0)revert(u)
}
function tickStatus(u){
 if(u.assist)delete u.assist
 for(const key in u.status)if(key!=='guard'&&key!=='recharge'&&--u.status[key]<=0)delete u.status[key]
 u.moved=false;delete u.undo;delete u.spotted
}
// A Hyper Beam queued in an earlier save already paid its charge time.
// Resolve it once at the original power, with no extra recovery penalty.
const priorBeam={...moves['Hyper Beam'],p:38,delay:50,recharge:false}
export const queuedMove=c=>c.name==='Hyper Beam'?priorBeam:moves[c.name]
// A charge has already spent EP, chosen a tile and saved its momentum.
// Resolve only this impact. Other events and intervening turns stay unknown.
export function projectCharge(b,charge,guard=null){
 if(!charge||!unit(b,charge.uid)?.hp||!moves[charge.name]||b.tiles[charge.i]?.kind==='void')return
 const copy=structuredClone({...b,log:[],events:[],casts:b.casts.filter(c=>c!==charge)})
 const caster=unit(copy,charge.uid),move=queuedMove(charge)
 copy.time=charge.at
 let angle
 if(guard){
  const defender=unit(copy,guard.uid)
  defender.dir=guard.dir;defender.status.guard=1
  endConditions(defender);tickStatus(defender)
  angle=forecast(copy,caster,move,defender,where(copy,caster),charge).angle
 }
 resolve(copy,caster,move,copy.tiles[charge.i],null,charge)
 return {after:copy,angle}
}
// Test a pending launch against earlier commitments in impact order.
// Reuse normal displacement, immunities, held items and charge cancellation.
// These are conditional warnings. Allies can still intervene before impact.
function chargeRisk(b,u,m,t){
 const at=b.time+m.delay
 let field=structuredClone({...b,events:[],log:[],casts:b.casts.filter(c=>c.at<=at)})
 const caster=unit(field,u.uid)
 endConditions(caster);tickStatus(caster)
 field.casts.sort((a,c)=>a.at-c.at)
 field.casts.push({uid:u.uid,name:m.name,i:t.i,at,prospective:true})
 while(field.casts.length&&!field.casts[0].prospective){
  const c=field.casts[0]
  const result=projectCharge(field,c)
  if(!result){field.casts.shift();continue}
  field=result.after
  if(field.casts.some(o=>o.prospective))continue
  const hit=unit(field,u.uid)
  return {uid:c.uid,name:c.name,tick:c.at-b.time,
   cause:!hit.hp?'knockout':hit.i!==u.i?'displacement':hit.status.sleep?'sleep':hit.status.stun?'stun':'interruption'}
 }
}
export function projectGuard(b,u,dir,charge){
 const {after,angle}=projectCharge(b,charge,{uid:u.uid,dir})
 const berry=after.events.find(e=>e.type==='berry'&&e.uid===u.uid)?.name
 return {angle,damage:u.hp-unit(after,u.uid).hp,...(berry?{berry}:{})}
}
function finish(b,u,quick){
 endConditions(u)
 if(routeAlarm(b,u,[u.i]))soundAlarm(b)
 u.at=b.time+speedDelay(b,u,quick)
 tickStatus(u)
 b.actions=(b.actions||0)+1
 check(b);if(!b.end&&!b.replacement)next(b)
}
// Offer a conditional look at the turns strictly before a charge. Run the
// real start-of-turn and impact rules on a private field. Intervening
// Pokémon stay put and spend normal recovery without choosing an attack.
export function* chargeTurns(b,uid,m=null,i=null){
 if(b.end||b.replacement||b.lesson!=null)return
 const field=structuredClone({...b,events:[],log:[]})
 let order
 if(m){
  m=moveInWeather(m,b.weather)
  if(!m?.delay||uid!==b.cur||!field.tiles[i])return
  const at=b.time+m.delay
  if(!act(field,m,i))return
  order=field.casts.findLast(c=>c.uid===uid&&c.at===at&&c.i===i&&c.name===m.name)
 }else order=field.casts.find(c=>c.uid===uid)
 if(!order)return
 const known=new Set(alive(b).map(v=>v.uid))
 while(!field.end&&!field.replacement&&field.time<order.at&&field.casts.includes(order)){
  const v=active(field)
  if(!v?.hp)break
  if(known.has(v.uid)&&v.side!==unit(field,uid).side)yield field
  finish(field,v,false)
 }
}

export function changeWeather(b,weather){
 b.weather=weather
 if(weather==='Thunder')announceLightning(b)
 else b.lightning=null
 if(weather==='Rain')for(const t of b.tiles)delete t.burn
 if(weather==='Snow')for(const t of b.tiles)if(wet(t)){
  t.thaw=t.kind;t.kind='ice';t.ice=3;delete t.burn
 }
}
export const stormHit=u=>u.types.includes('Ground')?0:u.passive==='Conduit'?'charge':12
function burnOut(t,weather){
 if(t.kind==='wood'&&weather!=='Rain'){t.kind='water';t.h=0}
 delete t.burn
}
function thawAndDrain(t,weather){
 if(t.ice&&--t.ice<=0){t.kind=t.thaw||'water';delete t.ice;delete t.thaw}
 if(t.flood&&!t.ice&&(t.flood-=weather==='Sun'?2:1)<=0){t.kind=t.dry||'grass';delete t.dry;delete t.flood}
}
// Lightning lands after terrain timers. Keep current tile identities for
// highlights and routes. A forecast must never advance fire spread or RNG.
function conductsNextRound(t){
 if(!t.ice&&!t.flood&&!(t.kind==='wood'&&t.burn===1))return wet(t)
 const surface={...t}
 if(surface.burn===1)burnOut(surface,'Thunder')
 thawAndDrain(surface,'Thunder')
 return wet(surface)
}
export function lightningArea(b,upcoming=false){
 const t=b.weather==='Thunder'&&b.tiles[b.lightning]
 const conducts=upcoming?conductsNextRound:wet
 return !t||t.kind==='void'?[]:conducts(t)?[...connected(b,t,conducts)]:[t]
}
function announceLightning(b){
 const cells=b.tiles.filter(t=>valid(t)&&!['bridge','wood'].includes(t.kind))
 b.lightning=cells[Math.floor(roll(b)*cells.length)]?.i
}
function cycle(b){
 b.round++;b.nextRound+=105
 const ignite=[]
 for(const t of b.tiles){
  if(t.burn){
   if(b.weather==='Rain'||--t.burn<=0)burnOut(t,b.weather)
   else{
    const spots=near(b,t).filter(c=>!c.burn&&(c.kind==='grass'||c.kind==='wood'||c.prop==='tree'))
    if(spots.length&&(b.weather==='Sun'||roll(b)<.32))ignite.push(spots[Math.floor(roll(b)*spots.length)])
   }
  }
  if(t.cloud&&--t.cloud<=0)delete t.cloud
  thawAndDrain(t,b.weather)
  if(t.duration&&--t.duration<=0)removeCover(t)
  if(b.weather==='Snow'&&wet(t)){t.thaw=t.kind;t.kind='ice';t.ice=2}
 }
 for(const t of ignite){t.burn=2;if(t.prop==='tree')removeCover(t)}
 if(b.weather==='Thunder'){
  const t=b.tiles[b.lightning]
  if(t){
   const cells=lightningArea(b)
   event(b,'cast',{i:t.i,to:t.i,name:'Lightning',element:'Electric',cells:cells.map(k=>k.i)})
   for(const u of alive(b))if(footprint(b,u).some(p=>cells.includes(p))){
    const hit=stormHit(u)
    if(hit==='charge')u.energy=Math.min(u.cap,u.energy+2)
    else if(hit)harm(b,u,hit,'Lightning')
   }
  }
  announceLightning(b)
 }else b.lightning=null
 if(b.weather==='Sandstorm')for(const u of alive(b))if(!u.types.some(t=>['Steel','Rock','Ground'].includes(t))&&u.passive!=='Sand veil')harm(b,u,4,'Sandstorm')
 if(b.objective==='control'){
  const flag=bannerState(b)
  if(flag.secure){b.progress++;log(b,'Banner held · '+b.progress+' of 3.')}
  else if(flag.held)log(b,'Banner contested · no progress.')
 }
 if(b.objective==='escape'&&b.round<=5){
  for(const t of b.tiles)if(t.x===b.round-2&&t.kind!=='void'){
   const v=occupant(b,t)
   if(v)harm(b,v,v.hp,'Collapse')
   t.kind='void';removeCover(t)
   for(const k of ['thaw','ice','dry','flood','burn','cloud','duration'])delete t[k]
   if(t.i===b.lightning)b.lightning=null
  }
 }
 if(timed(b)||b.objective==='control'){
  const w=b.wave
  delete b.wave
  if(w&&w.round===b.round&&b.progress<3){
   const t=b.tiles[w.i],name=species[w.id].name
   if(waveBlocked(b,w)){
    log(b,name+' could not enter. '+(waveFull(b)?'The enemy line was full.':'The route was blocked.'))
    event(b,'label',{i:t.i,text:'Entry blocked'})
   }else{
    const aid=spawn(b,createMon(w.id,w.level,b.round*31+w.i),1,t.x,t.z,{npc:true,wild:false})
    if(aid){
     aid.at=b.time+Math.max(18,Math.min(70,aid.at-b.time))
     log(b,name+' arrived as a reinforcement.')
     event(b,'arrive',{uid:aid.uid,i:aid.i})
     hazard(b,aid)
    }
   }
  }
  const wave=reinforcement(b)
  if(wave)b.wave=wave
 }
}
export function goalTitle(q){
 if(q.objective==='defeat'&&q.wild===false)return 'Defeat the opposing team'
 if(q.barrier)return barrierUp(q)?'Break the '+q.barrier+' barrier':beaconGuard(q)?'Hit the guarded beacon':'Destroy the exposed beacon'
 const id=q.rescue?.id||q.traveler||(q.objective==='escort'&&q.units?travelPartner(q)?.id:0)
 if(q.objective==='rescue'&&id)return q.rescue?.uid?'Guide '+species[id].name+' home':'Free '+species[id].name
 if(q.objective==='escort'&&id)return 'Guide '+species[id].name+' to the gate'
 return objectives[q.objective]
}
export function goalHelp(q){
 if(q.objective==='defeat'&&q.wild===false)return q.mode==='Battle Tower'?
  'Knock out the opposing team. After the battle, you can invite one rival to join at full HP.':rulesHelp.duel
 if(q.barrier)return barrierTip(q)+(beaconGuard(q)?' '+beaconGuard(q).name+' is guarding the beacon. Move it away or knock it out to end the protection.':'')
 if(q.objective==='rescue'&&(q.rescue||q.traveler)){
  const name=species[q.rescue?.id||q.traveler].name
  return (q.rescue?.uid?name+' is free. ':'End a turn on or beside the gold seal to free '+name+'. It guards until its first turn. ')+
   'Guide '+name+' back to the blue flag. Stand beside '+name+' to reduce incoming move damage by 35%.'
 }
 return rulesHelp[q.objective]
}
export function atSeal(b,v,t=where(b,v)){
 return !!b.rescue&&!b.rescue.uid&&missionUnit(v)&&footprint(b,v,t).some(q=>dist(q,b.tiles[b.rescue.seal])<=1)
}
function freePartner(b){
 const r=b.rescue,t=b.tiles[r.seal]
 // Choose the return point only when the seal opens. Earlier moves or
 // barriers may have changed the trainer's side of the field.
 const home=closest(b,1,t.z,q=>q.x<=3&&valid(q)&&!wet(q)&&!occupant(b,q)&&q.kind!=='lava'&&!q.burn&&!q.cloud)||
  closest(b,0,t.z,q=>q.x<=4&&valid(q)&&q.kind!=='lava')
 if(!home)return
 b.goal=home.i
 const v=spawn(b,createMon(r.id,b.level),0,t.x,t.z,{npc:true,escort:true})
 if(!v){b.goal=r.seal;return}
 r.uid=v.uid
 v.status.guard=1
 v.at=b.time+readyDelay(b,v)
 event(b,'arrive',{uid:v.uid,i:v.i})
 event(b,'label',{i:v.i,text:v.name+' is free!'})
 log(b,v.name+' is free! Stay beside it on the way back to the blue flag.')
}
function check(b){
 if(b.end||b.replacement)return
 fillField(b)
 const players=alive(b).filter(missionUnit)
 const enemies=alive(b).filter(v=>v.side===1&&!v.wisp)
 const goal=b.tiles[b.goal],obj=b.objective
 let win=false,loss=''
 if(!players.length&&!b.replacement)loss='All your Pokémon fainted.'
 else if(obj==='capture'){
  if(b.captured.includes(b.mark))win=true
  else if(!unit(b,b.mark)?.hp)loss='The marked Pokémon fainted.'
  else if(!balls.some(k=>b.bag[k]>0))loss='There are no Poké Balls left.'
 }else if(escorting(b)){
  const v=travelPartner(b)
  if(!v?.hp)loss=b.rescue?species[b.rescue.id].name+' fainted on the way home.':'The traveler fainted.'
  else if(v.i===b.goal)win=true
 }else if(b.rescue){
  // Walking onto the seal is reversible. Commit only after a turn ends
  // or an ally is delivered by a move, never during a movement preview.
  if(players.some(v=>!v.moved&&atSeal(b,v)))freePartner(b)
 }else if(obj==='escape'||obj==='sneak'||obj==='rescue'){
  if(obj==='sneak'&&b.progress>=3)loss='The third alarm rang.'
  else if(players.some(v=>footprint(b,v).some(t=>dist(t,goal)<=(obj==='rescue'?1:0))))win=true
  else if(obj==='escape'&&b.round>5)loss='The way out collapsed.'
 }else if(obj==='guard'&&!b.goalHP)loss='The beacon was destroyed.'
 else if(obj==='block'&&enemies.some(v=>footprint(b,v).some(t=>t.i===b.goal)))loss='The gate was breached.'
 else if((obj==='defeat'||obj==='duel')&&!enemies.length)win=true
 else if(obj==='boss'&&!unit(b,b.mark)?.hp)win=true
 else if(obj==='control'&&b.progress>=3||obj==='siege'&&!b.goalHP)win=true
 else if(timed(b)&&b.round>5)win=true
 if(!win&&!loss&&b.round>48)loss='Night fell before you could finish the battle.'
 if(win||loss){
  delete b.replacement
  b.end=win?'win':'loss'
  b.reason=loss||(b.rescue?.uid?species[b.rescue.id].name+' brought home':obj==='defeat'?goalTitle(b):objectives[obj])
  log(b,win?'Victory!':loss)
 }
}
// The first appearance gets a grace turn on ground hazards. Returning
// partners keep their turn count and any lingering status conditions.
function startTurn(b,u){
 b.cur=u.uid;u.turns++
 delete u.status.guard
 if(u.status.burn)harm(b,u,burnDamage(u),'Burn')
 if(u.status.poison)harm(b,u,poisonDamage(u),'Poison')
 if(u.turns>1)hazard(b,u)
 if(!u.hp)return
 const nearby=friends(b,u).filter(v=>gap(b,u,v)===1)
 const pressure=foes(b,u).some(v=>v.passive==='Pressure'&&gap(b,u,v)===1)
 if(u.held==='Leftovers')harm(b,u,-Math.max(1,Math.floor(u.max/16)),'Leftovers')
 if(u.passive==='Regrowth'||u.passive==='Frost coat'&&b.weather==='Snow')harm(b,u,-4,'Renewal')
 if(u.passive==='Mender')for(const v of nearby)harm(b,v,-4,'Mender')
 if(u.status.regen)harm(b,u,-9,'Regeneration')
 const natural=b.fieldLimit&&teamMember(u)&&!u.wild&&!u.boss?0:2
 u.energy=Math.min(u.cap,u.energy+Math.max(0,natural+Number(u.passive==='Inner light')-Number(pressure)))
}
// A conditional snapshot of the next turn start, before an action or
// skipped turn. No other actor, weather cycle or charged attack advances.
export function projectStart(b,v){
 const field=structuredClone({...b,events:[],log:[]}),u=unit(field,v.uid)
 startTurn(field,u)
 const berry=field.events.find(e=>e.type==='berry'&&e.uid===v.uid)
 return {hp:u.hp,energy:u.energy,status:u.status,berry}
}
function next(b){
 for(let safe=0;safe<256;safe++){
  const queue=alive(b).sort((v,w)=>v.at-w.at||v.uid-w.uid)
  const u=queue[0]
  if(!u){check(b);return}
  const c=b.casts.sort((a,d)=>a.at-d.at)[0]
  if(b.nextRound<=u.at&&(!c||b.nextRound<=c.at)){
   advance(b,b.nextRound);cycle(b);check(b);if(b.end||b.replacement)return;continue
  }
  if(c&&c.at<=u.at){
   advance(b,c.at);b.casts.shift()
   const caster=unit(b,c.uid)
   if(caster?.hp)resolve(b,caster,queuedMove(c),b.tiles[c.i],null,c)
   check(b);if(b.end||b.replacement)return;continue
  }
  advance(b,u.at);startTurn(b,u)
  if(!u.hp){check(b);if(b.end||b.replacement)return;continue}
  const reason=missedTurn(u)
  if(reason){
   if(u.status.recharge)event(b,'label',{i:u.i,text:'Recharging'})
   log(b,u.name+' is '+reason.toLowerCase()+'.')
   skipActivation(b,u)
   continue
  }
  return
 }
 throw Error('Turn queue stalled')
}

