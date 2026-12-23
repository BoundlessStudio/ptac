import {taskRules,taskText} from './task-rules.js'
import {blocksType,empowers,dampens,contactStatus,ignoreIntimidate} from './abilities.js'
import {noticeWild} from './kanto/wild-sense.js'
import {noteFaint,noteProtection,recordImpact,noteStrike} from './battle-report.js'
import {blockedCatch,catchAllowed} from './capacity.js'
import {changes,stageLimit,statLabels,stageLabel,signedStage,currentStages,clearFieldStats,stageOf,stageToken,stageAmount,stageApplies,isStat,speedRate,battleStat,statGroups,changeStat,clearStats,shortCondition,conditionName} from './battle-stats.js'
import {rollShiny,shinyDenominator} from './wild-odds.js'
import {startAssist,finishAssist} from './assists.js'
import {barriers,barrierUp,layerLabel,layerHP} from './barriers.js'
import {ailment,innateBlock} from './conditions.js'
import {isBerry,takeBerry} from './berries.js'
import {ballBonus,capsuleStyles} from './balls.js'
import {tactics,vitamins,medicines,battleSupplies,conducts,meleeAttack,fixedDamage,sameTypeBonus,clamp,affinity,skies,balls,moves,typeItems,moveInWeather,struggle} from './rules.js'
import {canCopy,transform,revert,needsStruggle,formNameOf} from './transform.js'
import {board,at,closest,dist,near,dirs,valid,wet} from './boards.js'
import {createMon,wildMon,derive,species,health} from './roster.js'
import {bosses,phaseMessage,phaseTiles} from './kanto/legend-rules.js'
import {roundLimit,finalTick,bannerState,missionUnit,canRally,timed,escorting,travelPartner,reinforcement,waveBlocked,waveFull} from './objectives.js'
import {openingTeam,openingFoes} from './catalog.js'

export const objectives={
 defeat:'Defeat or capture all foes',duel:'Defeat the opposing trainer',capture:'Catch the marked Pokémon',guard:'Protect the beacon for 5 rounds',
 escort:'Guide the Pokémon to the exit',survive:'Hold out for 5 rounds',rescue:'Rescue the stranded Pokémon',
 control:'Hold the banner for 3 rounds',block:'Keep foes from your gate for 5 rounds',escape:'Reach the exit by round 5',
 boss:'Defeat the marked boss',siege:'Disable the enemy beacon',sneak:'Reach the flag before raising 3 alarms'
}
export const rulesHelp=Object.fromEntries(Object.keys(objectives).map(objective=>[objective,taskText(taskRules({objective}))]))
export const sideOf=(a,u)=>u.side===a.side
export const alive=b=>b.units.filter(u=>u.hp>0&&!u.reserve)
export const unit=(b,uid)=>b.units.find(u=>u.uid===uid)
export const active=b=>unit(b,b.cur)
export const fronts=['East','South','West','North']
export const facing=(a,t)=>Math.abs(t.x-a.x)>=Math.abs(t.z-a.z)?(t.x>=a.x?0:2):(t.z>a.z?1:3)
export const flank=(t,d,src)=>['Front','Flank','Rear','Flank'][(4+facing(t,src)-d)%4]
export const log=(b,msg)=>{b.log.unshift(msg);if(b.log.length>160)b.log.length=160}
const event=(b,type,data)=>b.events.push({type,...data})
// Snapshot feedback at resolution. Several turns can pass in one command,
// so a later inspection of the unit would lose the reason or point to a
// different square. The queue forecast never writes these to the real field.
function signal(b,v,kind,text,detail){
 event(b,'label',{uid:v.uid,i:v.i,kind,text,...detail})
}
function recovery(b,v,key,reason){
 const label=key==='sleep'?'Woke up':shortCondition(key)+' ended'
 const text=reason?label+' · '+reason:label
 signal(b,v,'clear',text,{key,reason})
 log(b,v.name+' · '+text+'.')
}
function triggerBerry(b,v,trigger){
 const use=takeBerry(v,trigger)
 if(!use)return false
 event(b,'berry',{...use,hp:v.hp,asleep:!!v.status.sleep,flinched:!!v.status.flinch,paralyzed:!!v.status.paralysis})
 log(b,v.name+' ate its '+use.name+' · '+use.effect+'.')
 return true
}
function spendEnergy(b,u,m){
 if(b.practice){u.energy=u.cap;return}
 u.energy=Math.max(0,u.energy-m.c)
 if(m.c&&!u.energy)triggerBerry(b,u,'ep')
}
export const where=(b,u)=>b.tiles[u.i]
export const skyborn=u=>!u.status?.grounded&&(u.mode==='fly'||u.passive==='Levitate')
const ghost=u=>u.mode==='phase'
const digs=u=>u.mode==='burrow'
const swimming=u=>u.mode==='swim'
const foes=(b,u)=>alive(b).filter(v=>u.side!==v.side)
const friends=(b,u)=>alive(b).filter(v=>u.side===v.side&&v.uid!==u.uid)
const sick=u=>Object.keys(u.status).some(ailment)
// Multiplication by .07 rounds just above an integer at 100 or 200 HP.
const burnDamage=u=>Math.ceil(u.max*7/100)
const poisonDamage=u=>Math.ceil(u.max*.125)
const toxicDamage=u=>Math.max(1,Math.ceil(u.max*clamp(5-u.status.toxic,1,4)/16))
const drySkin=(b,u)=>u.passive==='Dry Skin'&&u.held!=='Utility Umbrella'
export function startDamage(b,u){
 if(u.passive==='Magic Guard')return 0
 if(u.status.toxic||u.status.seed||u.status.bind||drySkin(b,u)||u.passive==='Shed Skin')return Math.max(0,u.hp-projectStart(b,u).hp)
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
 const rival=b.barrier&&!barrierUp(b)&&v.side===b.goalSide&&v.hp&&!v.reserve&&!v.npc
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
function spawn(b,mon,side,x,z,extra={},reserved){
 // Campaign opponents arrive as fully rolled partners. Only unconfigured
 // wild opponents in a custom field still need a color here.
 const randomWild=b.wild&&side===1&&!extra.boss&&extra.wild!==false
 const m=typeof mon!=='number'?structuredClone(mon):randomWild?
  wildMon(mon,b.level,roll(b),rollShiny(shinyDenominator(mon),()=>roll(b))):
  createMon(mon,b.level,Math.floor(roll(b)*9999))
 const s=species[m.id],d=derive(m)
 const u={...m,...d,name:m.nickname||s.name,types:s.types.slice(),mode:s.mode,passive:s.passive,side,dir:side?2:0,
  uid:++b.serial,turns:0,at:0,status:{...(m.fieldAilments||{})},wild:!!side&&b.wild,style:s.style,...extra}
 if(extra.boss){
  u.max=Math.round(u.max*(b.fieldLimit?1.7+.3*Math.min(b.playerCount,b.fieldLimit):b.playerCount>=5?3.5:2.5));u.phase=1;u.wild=false;u.cap+=4
 }
 const available=t=>valid(t)&&!occupant(b,t)&&t.kind!=='lava'&&t.i!==b.goal&&!reserved?.includes(t.i)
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
export const fieldCap=(b,side)=>!b.fieldLimit?Infinity:!b.community&&side&&(b.wild||b.objective==='boss')?3:b.fieldLimit
const teamMember=u=>!u.npc&&!u.escort&&u.index!=null
export const reserves=(b,u)=>b.units.filter(v=>v.side===u.side&&v.reserve&&v.hp>0&&!v.wild&&teamMember(v))
const onField=(b,side)=>alive(b).filter(v=>v.side===side&&(teamMember(v)||side))
export const hasFieldSpace=(b,side)=>onField(b,side).length<fieldCap(b,side)
const readyDelay=(b,u)=>Math.ceil(speedDelay(b,u)/2)
function canLand(b,t,except){
 return valid(t)&&!occupant(b,t,except)&&!(b.goalHP&&t.i===b.goal)
}
export const switchingMove=m=>m?.effect==='pivot'||m?.effect==='baton'
function pursuitCost(b,v,to,from=where(b,v)){
 const trail=v.pursuit
 if(!v.status.pursuit||!trail)return 0
 const hunter=unit(b,trail.uid)
 if(!hunter?.hp||hunter.reserve||to&&dist(to,where(b,hunter))<=dist(from,where(b,hunter)))return 0
 return trail.hit
}
export function switchPlan(b,u,v,pivot=false){
 if(!u||!v||b.end||b.replacement||active(b)!==u||u.reserve||!u.hp||u.wild||u.boss||!teamMember(u)||!reserves(b,u).includes(v))return
 const delay=readyDelay(b,v)
 const reason=u.status.recharge?'Recharge before switching.':u.status.bind?'Trapped. Wait for the binding move to end.':u.status.ingrain?'Ingrain keeps this Pokémon rooted.':!pivot&&u.moved?'Undo movement before switching.':b.casts.some(c=>c.uid===u.uid)?'Wait for the charged move to land.':
  !canLand(b,where(b,u),u)?'The landing tile is blocked.':''
 const penalty=pursuitCost(b,u)
 return {reason,recall:recallTicks,deploy:delay,ticks:recallTicks+delay,i:u.i,...(penalty?{pursuit:penalty}:{})}
}
// A pivot is a single paid action. The incoming partner still pays
// recall and deployment time. Enemies use the same reserve ordering.
export function pivotOptions(b,u,m){
 if(!switchingMove(m))return []
 return reserves(b,u).filter(v=>switchPlan(b,u,v,true)?.reason==='')
}
function pivotTarget(b,u,m,uid){
 const options=pivotOptions(b,u,m)
 return uid==null?options[0]:options.find(v=>v.uid===uid)
}
function sendOut(b,v,i,dir,ticks){
 v.i=i;v.dir=dir;v.at=b.time+ticks;v.deployed=true
 delete v.reserve;delete v.restAt
 event(b,'arrive',{uid:v.uid,i:v.i})
}
function clearTransient(u){
 for(const k of ['decoy','flash','repeat','healChain','locked','disabled','seededBy','pursuit','protectWait'])delete u[k]
 for(const k of ['seed','pursuit','help','confusion','guard','protect','grounded','aquaRing','reflect','screen','wingedBoots','slowSmoke','sirenSong','fluffyTail','fullHeal'])delete u.status[k]
}
function exchange(b,u,v,plan,pass=false){
 if(plan.pursuit){
  delete u.status.pursuit
  harm(b,u,plan.pursuit,'Pursuit')
 }
 if(u.hp){
  event(b,'recall',{uid:u.uid,i:u.i,to:v.uid})
  if(u.passive==='Regenerator')harm(b,u,-Math.max(1,Math.floor(u.max/3)),'Regenerator')
  if(u.passive==='Natural Cure')cleanse(u,b,'Natural Cure')
  if(pass&&u.stages){
   v.stages={...u.stages}
   log(b,v.name+' received '+currentStages(v)+' through Baton Pass.')
  }else if(u.stages)log(b,'Recall cleared '+u.name+'’s stat stages ('+currentStages(u)+').')
  revert(u)
  clearStats(u)
  clearTransient(u)
  u.reserve=true;u.restAt=b.time
 }else u.replaced=true
 sendOut(b,v,u.i,u.dir,plan.ticks)
}
// Project only the exchange. The player must confirm before the queue advances.
export function projectSwitch(b,uid){
 const plan=switchPlan(b,active(b),unit(b,uid))
 if(!plan||plan.reason)return
 const copy=structuredClone({...b,events:[],log:[]}),u=active(copy)
 exchange(copy,u,unit(copy,uid),plan)
 tickStatus(u)
 return copy
}
export function switchPokemon(b,uid){
 const u=active(b),v=unit(b,uid),plan=switchPlan(b,u,v)
 if(!plan||plan.reason)return false
 exchange(b,u,v,plan)
 if(b.tutorial==='relay'&&!u.side)(b.coach??={}).swapped=true
 log(b,(u.hp?u.name+' returned to its Poké Ball. ':'')+v.name+' enters and acts in '+plan.ticks+' ticks.')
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
// The controller can pause for a manual or Auto pick when the Trainer
// has a real choice. Simulations and older match tapes keep party order.
// This scope is never copied into forecasts, replays or save files.
const asking=new WeakSet()
export function withReplacementChoice(b,fn){
 if(asking.has(b))return fn()
 asking.add(b)
 try{return fn()}finally{asking.delete(b)}
}
const fallenMembers=(b,side)=>b.units.filter(v=>v.side===side&&!v.hp&&!v.reserve&&teamMember(v)&&!v.replaced)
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
   // A player can have an open spot and a partner revived in its ball.
   // Only a new knockout calls for another automatic replacement.
   if(!side&&!down)break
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
 if(opts.community)b.community={...opts.community,stats:{}}
 if(opts.tutorial)b.tutorial=opts.tutorial
 if(opts.firstEdict)b.firstEdict=opts.firstEdict
 const left=['guard','block'].includes(b.objective)
 if(['guard','block','rescue','siege','escape','sneak','escort','control'].includes(b.objective)){
  const spot=b.objective==='control'?b.w>>1:left?1:b.w-2
  b.goal=(valid(b.tiles[opts.goal])?b.tiles[opts.goal]:closest(b,spot,Math.floor((b.h-1)/2),t=>valid(t)&&!wet(t)&&t.kind!=='lava')).i
  if(b.objective==='guard'||b.objective==='siege'){b.goalHP=b.goalMax=70+b.level*3;b.goalSide=left?0:1}
  if(b.objective==='siege'&&Object.hasOwn(barriers,opts.barrier))b.barrier=opts.barrier
 }else delete b.goal
 // The editor lets either team leave its later positions unmarked. Fill
 // allies around the marked defenders that will actually enter this match.
 const defenders=b.starts?.[1]?.slice(0,enemy.length)
 const place=(party,side)=>{
  let fit=0
  party.slice(0,side?8:6).forEach((m,k)=>{
  const down=!side&&opts.campaign&&m.condition===0
  const rank=down?k:fit++
  const point=side&&opts.wildStarts?opts.wildStarts[rank]:b.starts?.[side]?.[rank]
  const [x,z]=point!=null&&b.tiles[point]?[b.tiles[point].x,b.tiles[point].z]:(side?rivals:positions)[rank]||[side?9:1,k]
  const u=spawn(b,m,side,x,z,{boss:b.objective==='boss'&&!!side&&k===0,index:k},side?undefined:defenders)
  if(u&&side&&k===0)b.mark=u.uid
  if(u&&down){u.hp=0;u.reserve=true;u.restAt=0;return}
  if(u&&rank>=fieldCap(b,side)){u.reserve=true;if(!u.wild)u.restAt=0}
  else if(u)u.deployed=true
  })
 }
 place(player,0);place(enemy,1)
 // Give the switch lesson a tired lead and a head start. The regular
 // reserve clock can then restore energy before the next partner acts.
 if(b.tutorial==='relay'){
  const lead=alive(b).filter(v=>!v.side).sort((a,d)=>a.at-d.at)[0]
  lead.energy=Math.max(1,lead.cap-2)
  lead.at=0
 }
 if(b.objective==='escort'&&!spawn(b,createMon(opts.traveler||openingTeam[2],b.level),0,1,4,{npc:true,escort:true}))throw Error('Leave room for the Pokémon you’re escorting.')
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
  if(opponents.length){
   const names=call(opponents)
   log(b,opponentIntro(b,names))
  }
  log(b,'Go, '+call(lineup(0))+'!')
 }
 next(b)
 return b
}
export function speedDelay(b,u,wait=false){
 return Math.max(37,Math.round((wait?6600:9500)/speedRate(b,u)))
}
// At high Speed the Pokémon can recover before a pending impact.
// The turn clock and the impact clock are intentionally independent.
// The skipped activation and the following action can be different lengths.
// For example, Speed may return to normal at the end of this attack.
export function recoveryClock(b,u){
 const skip=speedDelay(b,u)
 const after={...u,status:{...u.status}}
 tickStatus(after);after.turns++;shedSkin(after)
 return {skip,ticks:skip+speedDelay(b,after)}
}
export const missedTurn=u=>u.status.recharge?'Recharging':u.status.sleep?'Asleep':u.status.flinch?'Flinched':''
function skipActivation(b,u,announce=false){
 const disabled=u.status.sleep||u.status.flinch
 u.at+=speedDelay(b,u)
 delete u.status.recharge
 tickStatus(u,announce?b:null)
 // Recharge isn't a disability. Only actual sleep or flinching earns Alert.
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
 // A fresh Storm Call rolls its marker only when the move is committed.
 if(field.weather==='Thunder'&&field.seed!==b.seed)field.lightning=null
 const user=active(field)
 if(user.hp)user.at=b.time+(turn.skip??turn.ticks)
 tickStatus(user)
 // The opponent's next reserve and its entry delay are already known.
 // Stop at a real choice of our own, just as a manual turn would.
 withReplacementChoice(field,()=>fillField(field))
 return field
}
// Project normal recovery with the same status clock as finish() and
// next(). Future movement, attacks and changes of weather remain unknown.
export function timeline(b,count=8,throughUid=null,{skips,faints,move,aim,passenger,projected=projectedTurn(b,move,aim,passenger),arrivals,includeReserves=!!projected||!!arrivals}={}){
 const list=[]
 if(projected&&count>0){
  list.push({uid:b.cur,tick:0})
  if(throughUid===b.cur)return list
 }
 const original=b
 if(projected)b=projected
 else if(move?.effect==='weather'&&!aim)b={...b,weather:move.arg}
 // New phase reinforcements are shown by the arrival preview. They
 // have no inspection target on the real field until confirmation.
 const scheduled=alive(b).filter(v=>!projected||unit(original,v.uid))
 // Run known residuals in clock order. Keep a single isolated field so a
 // Leech Seed can heal its source, Wishes land once, and a Berry can't
 // save the same Pokémon twice. Harmless fields only need the Speed clock.
 let weatherAt=b.weather==='Sandstorm'||b.weather==='Thunder'&&b.lightning!=null?b.nextRound:Infinity
 const until=throughUid!=null&&unit(b,throughUid)
 if(until&&until.at<weatherAt&&!missedTurn(until))weatherAt=Infinity
 const risk=Number.isFinite(weatherAt)||scheduled.some(u=>{
  const s=u.status
  if(s.sleep||s.burn||s.poison||s.toxic||s.seed||s.bind||drySkin(b,u))return true
  const e=exposure(b,u,where(b,u),u.at)
  return e.scorch||e.poison
 })
 const copy=risk&&structuredClone({...b,log:[],events:[]})
 const queue=scheduled.map(state=>copy?unit(copy,state.uid):{...state,status:{...state.status}})
 function removeFainted(tick){
  for(let i=queue.length-1;i>=0;i--){
   const u=queue[i]
   if(u.hp)continue
   queue.splice(i,1)
   if(faints){
    const loss=copy.events.findLast(e=>e.type==='hp'&&e.uid===u.uid&&!e.hp)
    faints.push({uid:u.uid,tick,source:loss?.source})
   }
   if(u.uid===throughUid)return true
  }
  // Poison and other known damage can open a spot later in the forecast.
  // Queue the incoming partner at its actual arrival time on the copy.
  if(includeReserves&&copy.fieldLimit){
   withReplacementChoice(copy,()=>check(copy))
   for(const v of alive(copy)){
    if(!unit(b,v.uid)?.reserve||queue.includes(v))continue
    queue.push(v)
    arrivals?.set(v.uid,{i:v.i,dir:v.dir})
   }
  }else check(copy)
  return !!copy.end
 }
 while(queue.length&&list.length<count){
  queue.sort((v,w)=>v.at-w.at||v.uid-w.uid)
  const u=queue[0],tick=Math.max(0,u.at-b.time)
  // A tied Wish resolves before the round, which precedes activation.
  // Resolve only announced hazards. Never roll the next lightning tile.
  if(weatherAt<=b.time+tick&&weatherAt<=finalTick(b)){
   forecastClock(copy,weatherAt)
   if(copy.weather==='Sandstorm')applySandstorm(copy)
   else if(copy.weather==='Thunder')strike(copy,lightningArea(copy,true))
   if(queue.some(v=>!v.hp)&&removeFainted(weatherAt-b.time))break
   weatherAt=copy.weather==='Sandstorm'?weatherAt+105:Infinity
   continue
  }
  const first=!list.length&&u.uid===b.cur&&!tick&&!missedTurn(u)
  if(!first){
   if(copy){
    forecastClock(copy,b.time+tick)
    startTurn(copy,u)
    if(!u.hp){
     if(removeFainted(tick))break
     continue
    }
   }else{u.turns++;shedSkin(u)}
   const reason=missedTurn(u)
   if(reason){
    skips?.push({uid:u.uid,tick,reason})
    skipActivation(b,u)
    continue
   }
  }
  list.push({uid:u.uid,tick})
  if(u.uid===throughUid)break
  u.at+=speedDelay(b,u,first&&move?.name==='Quick Attack')
  tickStatus(u)
  if(first&&move?.recharge)u.status.recharge=1
 }
 return list
}
function naturalSteps(u){
 let steps=u.steps
 if(u.passive==='Run Away'&&u.hp<u.max/2)steps+=2
 if(u.status.wingedBoots&&u.held!=='Float Stone')steps++
 return u.status.slowSmoke&&steps>1?steps-1:steps
}
export function terrainCost(b,u,t){
 if(skyborn(u)||ghost(u)||digs(u))return 1
 const cost=1+Number(wet(t)&&!swimming(u))+Number(t.kind==='lava'&&!u.types.includes('Fire'))
  +Number((t.kind==='snow'||b.weather==='Snow')&&!u.types.includes('Ice'))
  +Number(t.kind==='sand'&&b.weather==='Rain'&&!swimming(u))
 // Snare allows one adjacent tile, including in snow. Never grant a
 // crossing the Pokémon couldn't make with its normal movement budget.
 return u.status.snare&&cost<=naturalSteps(u)?1:cost
}
// The balloon pays for one point of rough ground over the entire walk.
export function pathCost(b,u,path){
 const cost=path.reduce((n,i)=>n+terrainCost(b,u,b.tiles[i]),0)
 return cost-Number(u.held==='Magic Balloon'&&cost>path.length)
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
 return u.status.ingrain||u.status.fluffyTail?0:u.status.snare||u.status.bind?1:naturalSteps(u)
}
function walkable(b,u,journey,avoid,origin=where(b,u)){
 const max=journey?Infinity:movementBudget(u)
 const cost=new Map([[origin.i,0]]),paths=new Map([[origin.i,[]]]),open=[origin]
 const free=u.held==='Magic Balloon'?new Set([origin.i]):null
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
   const discount=free?.has(current.i),keep=discount&&extra===1
   const n=cost.get(current.i)+extra-(discount&&!keep?1:0)+(journey?routePenalty(b,u,t):0)
   // On a tie prefer the route that can still waive its next surcharge.
   if(n>max||cost.get(t.i)<n||cost.get(t.i)===n&&(!keep||free.has(t.i)))continue
   if(free)keep?free.add(t.i):free.delete(t.i)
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
// Avoid blocks a whole path, including intermediate tiles. A landing
// restriction only applies when a Pokémon has to finish its move there.
export function landingRoute(b,u,paths,end,avoid=null,stops=null){
 const arrivals=end instanceof Set?end:new Set([end.i])
 const origin={i:u.i,cost:0,route:[]},best=new Map([[u.i,0]]),open=[origin]
 while(open.length){
  open.sort((x,y)=>y.cost-x.cost)
  const step=open.pop()
  if(step.cost>best.get(step.i))continue
  if(arrivals.has(step.i))return {i:step.first,path:paths.get(step.first),remaining:step.route,blocked:step.i!==b.goal}
  const choices=step===origin?paths:walkable(b,u,false,avoid,b.tiles[step.i])
  for(const [i,path] of choices){
   if(stops&&!stops.has(i))continue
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
 const penalty=pursuitCost(b,u,b.tiles[i],b.tiles[u.undo[0]])
 if(penalty){delete u.status.pursuit;harm(b,u,penalty,'Pursuit')}
 if(u.hp)hazard(b,u)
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
 if(dist(src,t)<=1||['burst'].includes(m.shape)||m.delay||m.name==='Solar Beam'||['warp','ferry'].includes(m.effect)||m.type==='Ghost')return true
 let n=Math.max(Math.abs(t.x-src.x),Math.abs(t.z-src.z))
 // Compare in tenths of a level, scaled by the ray length. A shot that
 // just clears cover must not be blocked by a fractional rounding error.
 const eye=src.h*10+(skyborn(u)?30:16),target=(t.h+1)*10
 for(let k=1;k<n;k++){
  const a=k/n,p=at(b,Math.round(src.x+(t.x-src.x)*a),Math.round(src.z+(t.z-src.z)*a))
  if(p&&p.kind!=='void'&&(p.h*10+(p.prop?26:0))*n>eye*(n-k)+target*k)return false
 }
 return true
}
export function range(b,u,m,src=where(b,u)){
 let r=m.r
 if(u.passive!=='Keen Eye')r=Math.min(r,b.weather==='Sandstorm'?3:b.weather==='Snow'?4:10)
 return r
}
export const passengers=(b,u,src=where(b,u))=>friends(b,u).filter(v=>!v.boss&&!v.status.ingrain&&gap(b,u,v,src)===1)
export function ferryPlan(b,u,dest,uid,src=where(b,u)){
 const partners=passengers(b,u,src)
 const ally=uid==null?partners[0]:partners.find(v=>v.uid===uid)
 if(!ally||!dest)return
 const danger=t=>Number((t.burn||t.kind==='lava')&&!ally.types.includes('Fire'))*6+Number(!!t.cloud)*3+Number(wet(t)&&!swimming(ally))
 const landing=near(b,dest).filter(c=>valid(c)&&!occupant(b,c,u)&&!(b.goalHP&&c.i===b.goal)&&c.i!==src.i)
  .sort((a,c)=>danger(a)-danger(c))[0]
 if(landing)return {ally,landing}
}
// Several replacements can faint on the same tile. A portrait identifies
// one of them. A bare tile (including older replay commands) uses party order.
export function reviveTarget(b,u,t,uid){
 if(!canLand(b,t))return
 return b.units.find(v=>(uid==null||v.uid===uid)&&!v.hp&&!v.reserve&&!v.left&&v.side===u.side&&v.i===t.i)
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
const immovable=v=>v.boss||!!v.status?.ingrain
function shiftSpace(b,u,src){return near(b,src).find(c=>valid(c)&&!(b.goalHP&&c.i===b.goal)&&!occupant(b,c,u)&&!footprint(b,u,src).includes(c))}
export const tooLate=(b,m)=>!!m?.delay&&b.time+(moveInWeather(m,b.weather).delay||0)>=finalTick(b)
// A song limits new, direct attacks only. Keep area effects, scripted
// objectives and charges already committed to a tile independent of it.
function drawnAway(b,u,m,t,src){
 if(!(m.p>0)||m.shape!=='single'||m.effect==='chain'||u.boss||u.escort||b.lesson!=null||b.tutorial)return false
 if(b.goalHP&&t.i===b.goal||conducts(m)&&wet(t))return false
 if(!b.units.some(v=>v.side!==u.side&&v.status.sirenSong&&v.hp&&!v.reserve))return false
 const target=occupant(b,t,u)
 if(target?.escort||target?.status.sirenSong)return false
 return foes(b,u).some(v=>v.status.sirenSong&&gap(b,u,v,src)<=3&&(!v.status.veil||gap(b,u,v,src)<=2)&&
  attackFrom(b,u,m,where(b,v),src))
}
const smokeTarget=(u,v)=>v.side!==u.side&&!v.status.protect&&!v.decoy&&(v.status.slowSmoke||0)<2
export function validTarget(b,u,m,t,src=where(b,u),checkUnit=true){
 if(tooLate(b,m)||m.target==='wild'&&blockedCatch(b))return false
 const p=attackFrom(b,u,m,t,src)
 if(!p)return false
 const d=dist(p,t),self=t.i===src.i
 if(self&&m.r>0&&m.effect!=='slowSmoke'&&['tile','enemy','empty','wild','pokemon'].includes(m.target))return false
 if(m.effect==='struggle'&&!actions(u,b).includes(struggle))return false
 if(m.effect==='wish')return !blockedMove(u,m)&&valid(t)&&!(b.goalHP&&t.i===b.goal)&&!b.wishes?.some(w=>w.i===t.i)
 if(blockedMove(u,m)&&m.effect!=='copy')return false
 if(m.effect==='baton'&&!pivotOptions(b,u,m).length)return false
 if(m.target==='field')return self
 if(drawnAway(b,u,m,t,src))return false
 if(m.item){
  if(m.name==='Eject Button'&&(u.status.bind||u.status.snare)&&d>1)return false
  if(m.name==='Slow Smoke')return valid(t)&&affected(b,u,m,t,src).length>0
 }
 if(!checkUnit)return true
 const v=self?u:occupant(b,t,u)
 if(m.name==='Fluffy Tail')return !!(v?.wild&&!v.boss&&v.side!==u.side&&!v.status.fluffyTail&&!v.status.protect&&!v.decoy&&(!v.status.veil||d<=2))
 if(m.effect==='copy')return canCopy(u,v)&&(v.side===u.side||!v.status.veil||d<=2)
 if(m.target==='tile')return !v?.status.veil||v.side===u.side||d<=2
 if(m.target==='ally'){
  if(v?.side!==u.side||m.effect==='help'&&v===u)return false
  if(m.effect==='shift')return v!==u&&!immovable(v)&&!!shiftSpace(b,u,src)
  if(m.item){
   if(Object.hasOwn(vitamins,m.name))return stageOf(v,changes[m.effect].stat)<stageLimit
   if(m.name==='Winged Boots'||m.name==='Siren Song')return self&&!u.status[m.effect]
   return canTreat(v,m.name)
  }
  return true
 }
 if(shiftsCover(m)&&movableCover(t)){
  return !v&&!u.boss&&valid(src)&&src.i!==b.goal&&t.i!==b.goal
 }
 // Dashes and other contact moves can strike an opposing beacon without
 // inventing a Pokémon on its tile or displacing the structure.
 if(m.target==='enemy'&&m.p>0&&b.goalHP&&t.i===b.goal&&b.goalSide!==u.side)return true
 if(m.target==='enemy')return !!v&&v.side!==u.side&&(!v.status.veil||d<=2)&&!(m.effect==='swap'&&!m.p&&(immovable(v)||u.boss))
 if(m.target==='wild')return v?.side!==u.side&&catchAllowed(b,v)
 if(m.target==='fallen')return !!reviveTarget(b,u,t)

 if(m.target==='empty')return (m.effect!=='ferry'||!!ferryPlan(b,u,t,null,src))&&!v&&valid(t)&&!(b.goalHP>0&&t.i===b.goal)&&(!u.boss||!['warp','ferry'].includes(m.effect))&&!(['vines','wall'].includes(m.effect)&&t.i===b.goal)
 return false
}
export function targets(b,u,m,src=where(b,u),strict=true){return b.tiles.filter(t=>validTarget(b,u,m,t,src,strict))}
// A whole group can share Flash Fire, Levitate or another immunity.
// Only offer a temporary way out once *every* surviving matchup is
// locked. A partner in storage with coverage, an imminent cast or
// ongoing damage may still break the tie without changing an action.
function mutualImmunity(b,u){
 if(!(b.round>=10)||!['duel','defeat','boss'].includes(b.objective)||b.casts?.length||b.wave)return false
 const left=b.units.filter(v=>v.hp&&!v.left)
 if(!left.some(v=>v.uid===u.uid)||!left.some(v=>!v.reserve&&v.side!==u.side))return false
 for(const v of left){
  if(v.npc||v.status.burn||v.status.poison||v.status.toxic||v.status.seed||v.status.bind)return false
  let attack=false
  for(const k of v.moves){
   const m=moves[k]
   if(!m||m.effect==='copy'&&left.some(w=>canCopy(v,w)))return false
   if(!(m.p>0))continue
   if(left.some(w=>w.side!==v.side&&effectiveness(m,w)))return false
   attack=true
  }
  if(!attack)return false
 }
 return true
}
export function actions(u,b){
 if(b&&needsStruggle(b,u))return [struggle]
 if(b&&u.locked&&u.moves.includes(u.locked)&&(u.disabled?.name===u.locked||b.round>=10&&foes(b,u).every(v=>!effectiveness(moves[u.locked],v))))return [struggle]
 if(b&&u.disabled&&u.moves.length===1&&u.moves[0]===u.disabled.name)return [struggle]
 const list=u.moves.map(k=>b?moveInWeather(moves[k],b.weather):moves[k])
 // Temporarily substitute one unusable attack, preserving status moves,
 // party data and the four-slot limit. Re-evaluate after every change.
 if(b&&mutualImmunity(b,u))list[list.findIndex(m=>m.p>0)]=struggle
 return list
}
const tacticalActions={
 'Eject Button':{target:'empty',effect:'warp'},
 'Slow Smoke':{target:'tile',shape:'cross',effect:'slowSmoke'},
 'Siren Song':{r:0,effect:'sirenSong'},
 'Winged Boots':{r:0,effect:'wingedBoots'},
 'Fluffy Tail':{target:'enemy',effect:'fluffyTail'}
}
export function itemMove(name){
 const ball=balls.includes(name)
 if(!ball&&!battleSupplies.includes(name))return
 return {name,type:'Normal',r:ball?5:3,c:0,p:0,item:true,target:ball?'wild':name==='Revive'?'fallen':'ally',shape:'single',
  ...tacticalActions[name],...(vitamins[name]?{effect:vitamins[name],stages:1}:{})}
}
export function blockedMove(u,m){
 if(!m||m.effect==='struggle')return ''
 if(u.status.fluffyTail&&['warp','ferry','swap'].includes(m.effect))return 'Fluffy Tail prevents movement.'
 if(m.item){
  if(m.name==='Eject Button'&&u.status.ingrain)return 'Ingrain prevents movement.'
  if(m.name==='Winged Boots'&&(u.held==='Float Stone'||u.status.wingedBoots))return 'Already moving an extra Step.'
  return ''
 }
 if(u.locked&&u.locked!==m.name)return 'Choice Scarf locks '+u.name+' into '+u.locked+' until recalled.'
 if(u.disabled?.name===m.name)return 'Cursed Body disabled this move for one turn.'
 if(m.effect==='protect'&&u.protectWait)return 'Protect and Detect need one turn to recover.'
 if(m.effect==='substitute'&&(u.decoy||u.hp<=Math.max(1,Math.floor(u.max/4))))return u.decoy?'Already behind a Substitute.':'Needs more than ¼ HP.'
 if(m.effect==='rest'&&innateBlock(u,'sleep'))return u.passive+' prevents sleep.'
 if(m.effect==='rest'&&u.hp===u.max&&!sick(u))return 'Already at full health.'
 if(u.status.ingrain&&['warp','dash','ferry','swap'].includes(m.effect))return 'Ingrain prevents movement.'
 return ''
}
// The tray, move guide and opponent comparison share the rule that blocks
// an action. Only show a missing energy count when all these checks pass.
export function actionRestriction(b,u,m){
 if(u.original&&m.effect==='copy')return 'Already transformed. Recall this Pokémon before choosing a different form.'
 const reason=blockedMove(u,m)
 if(reason)return reason
 if(m.effect==='baton'&&!pivotOptions(b,u,m).length){
  const partner=reserves(b,u)[0]
  return partner&&switchPlan(b,u,partner,true)?.reason||'You need a partner in reserve who hasn’t fainted.'
 }
 return ''
}
export const affordable=(u,m)=>m&&u.energy>=m.c&&!(m.effect==='copy'&&u.original)&&!blockedMove(u,m)

export function connected(b,t,conducts=wet){
 const set=new Set([t])
 for(const k of set)for(const j of near(b,k))if(conducts(j))set.add(j)
 return set
}
export function area(b,u,m,t,src=where(b,u)){
 if(m.effect==='haze')return alive(b).map(v=>v===u?src:where(b,v))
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
 if(conducts(m))for(const k of [...set])if(wet(k))for(const c of connected(b,k))set.add(c)
 return [...set]
}
// Keep the entire burst for terrain and overlays. Immunity follows the
// caster, including simulated positions and Transform, not the origin tile.
const quakeUser=(u,m,v)=>m.name==='Earthquake'&&(v===u||u.uid!=null&&v.uid===u.uid)
export function affected(b,u,m,t,src=where(b,u)){
 const cells=area(b,u,m,t,src)
 return alive(b).filter(v=>(m.effect!=='slowSmoke'||smokeTarget(u,v))&&!quakeUser(u,m,v)&&(m.shape!=='ring'&&m.name!=='Dig'||v!==u)&&(m.target!=='ally'||v.side===u.side)&&footprint(b,v,v===u?src:where(b,v)).some(c=>cells.includes(c)))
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
// Keep missing HP integral until division. Subtracting a fraction from 1
// can turn Pidgey's exact 58.5% at 51/124 HP into 58.49999999999999%.
const healthPoints=(v,hp)=>62*(v.max-hp)/v.max
const catchPercent=points=>clamp(Math.round(points),5,99)
function capturePoints(b,u,v,m,hp,ailment,field){
 const bonus=ballBonus(b,v,m.name)
 return speciesPoints(v)+healthPoints(v,hp)+(ailment?16:0)+bonus+
  (u.held==='Catching Charm'?12:0)+(field?5:0)-(v.luminous?6:0)
}
export function captureOdds(b,u,v,m){
 if(!catchAllowed(b,v))return 0
 return m.name==='Master Ball'?100:catchPercent(capturePoints(b,u,v,m,v.hp,sick(v)||stageOf(v,'speed')<0,captureField(b,v)))
}
export function catchGuide(b,u,v,m){
 if(!catchAllowed(b,v)||v.hp<1||v.reserve||!balls.includes(m?.name))return
 const ailments=Object.keys(v.status).filter(ailment),field=captureField(b,v)
 const speedDrop=stageOf(v,'speed')<0,assisted=ailments.length>0||speedDrop
 const calc=(hp,status=assisted)=>m.name==='Master Ball'?100:catchPercent(capturePoints(b,u,v,m,hp,status,field))
 const half=Math.max(1,Math.floor(v.max/2))
 const points=capturePoints(b,u,v,m,v.hp,assisted,field)
 const base=catchPercent(capturePoints(b,{},v,{name:'Poké Ball'},v.max,false,''))
 return {chance:captureOdds(b,u,v,m),points,base,field,ailments,speedDrop,bonus:ballBonus(b,v,m.name),whistle:u.held==='Catching Charm',
  species:speciesPoints(v),health:healthPoints(v,v.hp),
  half:v.hp>half&&half>1?{hp:half,chance:calc(half)}:null,last:v.hp>1?calc(1):null,
  withAilment:assisted?null:calc(v.hp,true)}
}
export function ballChoices(b,u,v){
 if(!catchAllowed(b,v)||v.hp<=0||v.reserve)return []
 return balls.filter(k=>b.bag[k]>0).map(name=>({
  name,chance:captureOdds(b,u,v,itemMove(name)),bonus:ballBonus(b,v,name),count:b.bag[name]
 })).sort((a,c)=>c.chance-a.chance||capsuleStyles[a.name].price-capsuleStyles[c.name].price)
}
export function statusGuard(b,v,src,passive){
 return alive(b).find(w=>w.uid!==v.uid&&w.side===v.side&&w.passive===passive&&gap(b,v,w,src)<=1)
}
export function allyGuard(b,v,src=where(b,v)){
 return statusGuard(b,v,src,'Friend Guard')||b.units.find(w=>w.held==='Buddy Barrier'&&w.status.guard&&
  w.hp&&!w.reserve&&w.side===v.side&&w.uid!==v.uid&&gap(b,v,w,src)===1)
}
function synergy(b,u,src){
 return friends(b,u).some(w=>w.bond>=35&&u.bond>=35&&gap(b,u,w,src)<=1)
}
const breaksScreens=m=>m.name==='Brick Break'||m.name==='Psychic Fangs'
export function effectiveness(m,v){
 if(m.effect==='struggle')return 1
 if(m.item||m.target==='ally'||m.target==='empty'&&!m.p)return 1
 if(blocksType(v,m))return 0
 if(m.type==='Ground'&&v.status?.grounded&&m.p>0)return affinity(m.type,v.types.filter(k=>k!=='Flying'))
 if(m.p<=0)return m.type==='Electric'&&v.types.includes('Ground')?0:1
 const mult=affinity(m.type,v.types)
 return fixedDamage(m)&&mult?1:mult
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
export function healingAmount(u,v,hp){
 return u?.held==='Rescue Hood'&&v&&v.uid!==u.uid&&v.side===u.side?Math.round(hp*1.25):hp
}
// Wish follows the tile. Its occupant at impact decides the Hood bonus.
export function wishText(u,hp){
 return hp+' HP'+(u.held==='Rescue Hood'?' ('+Math.round(hp*1.25)+' for teammates)':'')
}
// Only an inspection supplies a notes array. Keep each explanation next
// to the actual multiplier so a weather change or charge cannot drift.
export function forecast(b,u,m,v,src=where(b,u),charge=null,notes=null,cover=null){
 if(quakeUser(u,m,v))return {power:0,mult:0,reason:'Earthquake spares its user'}
 const dest=v===u?src:where(b,v)
 if(m.effect==='haze')return {power:0,mult:1}
 if(m.target==='wild')return {chance:captureOdds(b,u,v,m),power:0,mult:1}
 if(m.item)return {power:m.name==='Potion'?-Math.min(32,v.max-v.hp):m.name==='Full Restore'?v.hp-v.max:m.name==='Revive'?-Math.ceil(v.max/2):0,mult:1}
 const mult=effectiveness(m,v)
 if(v!==u&&m.target!=='ally'&&v.status.protect&&m.name!=='Feint')return {power:0,mult:0,reason:'Protected'}
 if(!mult)return {power:0,mult:0,reason:blocksType(v,m)||'No effect'}
 if(v!==u&&v.decoy&&m.target!=='ally'&&!m.p)return {power:0,mult:0,reason:'Substitute'}
 if(m.effect==='wish')return {power:0,mult:1,wish:healingAmount(u,v,Math.ceil(u.max/2))}
 if(m.effect==='rest')return {power:v.hp-v.max,mult:1}
 if(m.effect==='synthesis'){
  const clear=b.weather==='Clear'||u.held==='Utility Umbrella'&&['Sun','Rain'].includes(b.weather)
  const ratio=clear?.5:b.weather==='Sun'?2/3:.25
  return {power:Math.max(v.hp-v.max,-Math.max(1,Math.floor(v.max*ratio))),mult:1}
 }
 if(!m.p&&(ailment(m.effect)||statGroups[m.effect])){
  const source=immune(b,v,m.effect)
  if(source)return {power:0,mult:0,blockedBy:source,reason:source+' blocks '+(m.effect==='slow'?'Speed drop':isStat(m.effect)?conditionName(m.effect):m.effect)}
 }
 if(!m.p)return {power:0,mult:1}
 if(m.p<0){
  const base=u.level-m.p,heal=healingAmount(u,v,base)
  if(heal>base)notes?.push('Rescue Hood +25%')
  return {power:Math.max(v.hp-v.max,-heal),mult:1}
 }
 if(fixedDamage(m)){
  notes?.push('Fixed damage · Lv. '+u.level)
  return finishDamage(u,v,m,{power:u.level,mult,category:m.category},cover)
 }
 const origin=src
 const facingSide=v===u?'Front':flank(dest,v.dir,origin)
 const angle=v.passive==='Shell Armor'?'Front':facingSide
 if(facingSide!==angle)notes?.push(v.passive+' blocks '+facingSide.toLowerCase()+' bonus')
 const high=clamp(origin.h-dest.h,-2,3)
 let factor=(1+high*.07)*(angle==='Rear'?1.35:angle==='Flank'?1.15:1)
 const same=sameTypeBonus(u,m)
 if(same)factor*=1.18
 if(u.hp<=u.max/2&&({Blaze:'Fire',Torrent:'Water',Overgrow:'Grass',Swarm:'Bug'})[u.passive]===m.type){
  factor*=1.4;notes?.push(u.passive+' +40%')
 }
 const boost=empowers(u,m,mult,v)
 if(boost!==1){factor*=boost;notes?.push(u.passive+' +'+Math.round((boost-1)*100)+'%')}
 if(u.status.help){factor*=1.5;notes?.push('Helping Hand +50%')}
 // Only the net distance of a voluntary walk counts. A dash, a winding
 // path or movement on a previous turn cannot prime the charm.
 if(u.held==='Charging Charm'&&meleeAttack(m)&&
    dist(u.moved&&u.undo?b.tiles[u.undo[0]]:where(b,u),origin)>=3){
  factor*=1.2;notes?.push('Charging Charm +20%')
 }
 if(u.held==='Metronome'&&u.repeat?.name===m.name){
  const bonus=Math.min(.4,.2*u.repeat.count)
  factor*=1+bonus;notes?.push('Metronome +'+Math.round(100*bonus)+'%')
 }
 if(m.name==='Flail')factor*=1+1.5*(1-u.hp/u.max)
 const guts=u.passive==='Guts'&&m.category==='Physical'&&sick(u)
 if(guts){factor*=1.25;notes?.push('Guts +25%')}
 const weather=(u.held==='Utility Umbrella'||v.held==='Utility Umbrella')&&['Sun','Rain'].includes(b.weather)?1:weatherPower(b.weather,m.type)
 factor*=weather
 let defenseFactor=1
 const protection=dampens(v,m,mult)
 if(protection!==1){
  factor*=protection
  if(protection<1)defenseFactor*=protection
  notes?.push(v.passive+(protection>1?' +':' −')+Math.round(100*Math.abs(1-protection))+'%')
 }
 if((m.category==='Physical'?v.status.reflect:v.status.screen)&&!breaksScreens(m)){
  factor*=.5;defenseFactor*=.5;notes?.push((m.category==='Physical'?'Reflect':'Light Screen')+' −50%')
 }
 const shield=allyGuard(b,v,dest)
 if(shield){
  factor*=.8;defenseFactor*=.8;notes?.push((shield.passive==='Friend Guard'?'Friend Guard':'Buddy Barrier')+' −20%')
 }
 if(b.weather==='Sandstorm'&&v.passive==='Sand Veil'){factor*=.8;defenseFactor*=.8;notes?.push('Sand Veil −20%')}
 if(v.status.guard){factor*=.5;defenseFactor*=.5;notes?.push('Guard −50%')}
 if(v.escort&&travelerGuard(b,v,u,src)){factor*=.65;defenseFactor*=.65;if(cover)cover.escort=true;notes?.push('Protected by a partner −35%')}
 const intimidating=m.category==='Physical'&&!ignoreIntimidate(u)&&foes(b,u).find(w=>w.passive==='Intimidate'&&gap(b,u,w,src)<=1)
 if(intimidating){
  factor*=.87;defenseFactor*=.87;notes?.push('Intimidate −13%')
  if(cover)cover.intimidator=intimidating.uid
 }
 const friendship=synergy(b,u,src)
 if(friendship)factor*=1.10
 if(m.type==='Electric'&&!skyborn(v)&&(v===u?footprint(b,v,src).some(wet):groundedInWater(b,v))){factor*=1.15;notes?.push('Wet +15%')}
 const special=m.category==='Special'
 const offense=battleStat(u,special?'spAttack':'attack'),defense=battleStat(v,special?'spDefense':'defense')
 const gearBoost=!!(typeItems[u.held]===m.type||u.held==='Expert Belt'&&mult>1)
 if(gearBoost)factor*=1.15
 const base=(m.p*(1+u.level*.021)+offense*.46-defense*.5)*factor
 const power=Math.max(1,roundPower(base*mult))
 if(notes&&(ailment(m.effect)||statGroups[m.effect])&&power<v.hp){
  const source=immune(b,v,m.effect)
  if(source||v.passive==='Shield Dust')notes.push((source||'Shield Dust')+' blocks '+conditionName(m.effect))
 }
 return finishDamage(u,v,m,{power,mult,angle,high,same,gearBoost,weather,friendship,offense,defense,category:m.category},cover,base,defenseFactor)
}
function finishDamage(u,v,m,result,cover,base=result.power,defenseFactor=1){
 let {power,mult}=result
 if(v.decoy&&u!==v){
  const decoy=Math.min(power,v.decoy)
  if(cover)cover.prevented=Math.min(power,v.hp)
  return {power:0,mult,decoy,reason:'Substitute',category:m.category}
 }
 const stopped=power<v.hp?'':m.name==='False Swipe'?m.name:v.hp!==v.max?'':v.passive==='Sturdy'?'Sturdy':v.held==='Focus Sash'?'Focus Sash':''
 if(stopped)power=v.hp-1
 if(cover&&(defenseFactor<1||stopped)){
  // A counterfactual direct hit. Credit only HP that could actually be
  // lost, applying False Swipe and legendary phase limits to both cases.
  const cap=v.boss&&v.phase<3?v.hp-Math.floor(v.max*(v.phase===1?.66:.33)):v.hp-(m.name==='False Swipe'?1:0)
  const raw=Math.max(1,roundPower(base*mult/defenseFactor))
  cover.prevented=Math.max(0,Math.min(raw,cap)-Math.min(power,cap))
 }
 result.stopped=stopped
 result.power=power
 return result
}
function cancelCharge(b,v){
 if(!b.casts.some(c=>c.uid===v.uid))return
 b.casts=b.casts.filter(c=>c.uid!==v.uid)
 log(b,v.name+' lost its charge.');signal(b,v,'interrupt','Interrupted')
}
function harm(b,v,dmg,source='',impact){
 if(!v.hp||!dmg)return 0
 if(dmg<0&&v.held==='Big Root'&&['Drain','Leech Seed','Ingrain','Aqua Ring'].includes(source))dmg-=Math.ceil(-dmg*.3)
 const old=v.hp
 v.hp=clamp(v.hp-dmg,0,v.max)
 if(v.boss&&v.phase<3&&dmg>0&&source!=='Collapse')v.hp=Math.max(v.hp,Math.floor(v.max*(v.phase===1?.66:.33)))
 const lost=old-v.hp
 if(!v.hp)noteFaint(b,v)
 if(!v.hp&&v.assist)delete v.assist
 const awakened=dmg>0&&v.status.sleep
 if(dmg>0)delete v.status.sleep
 if(v.hp!==old){
  const amount=lost
  event(b,'hp',{uid:v.uid,i:v.i,amount,source,hp:v.hp,max:v.max,...impact})
  log(b,v.name+(dmg>0?' lost ':' recovered ')+Math.abs(amount)+' HP'+(source?' · '+source:'')+(/[.!?…]$/.test(source)?'':'.'))
 }
 if(awakened&&v.hp)recovery(b,v,'sleep',impact?.move||source||'Damage')
 if(!v.hp){clearTransient(v);revert(v);clearStats(v);delete v.status.recharge;cancelCharge(b,v);log(b,v.name+' fainted.');event(b,'faint',{uid:v.uid,i:v.i})}
 else if(v.boss&&v.phase<3&&v.hp<=v.max*(v.phase===1?.66:.33)){
  v.phase++
  const late=v.phase===3,k=!late&&b.firstEdict||b.edict,rule=bosses[k]||bosses.mirror
  const weather=k==='tide'&&late?'Snow':k==='mirror'&&late?'Sun':k==='seed'&&late?'Sun':rule[3]
  // Each threshold adds one stage, even if the last surge is still active.
  stageChange(b,v,'attackUp',1);stageChange(b,v,'spAttackUp',1)
  if(k==='echo'){b.night=!b.night;v.status.veil=2;v.energy=v.cap}
  if(k==='storm')stageChange(b,v,'haste',1)
  if(k==='seed'||k==='frost'){stageChange(b,v,'defenseUp',1);stageChange(b,v,'spDefenseUp',1)}
  const zone=phaseTiles(b,v,k,late),cells=zone.map(t=>t.i),hit=new Set()
  const warning=phaseMessage(b,v.phase,cells.length)
  log(b,warning)
  event(b,'label',{i:v.i,text:rule[1]+' · '+v.phase})
  for(const t of zone){
   if(k==='seed'){
    t.prop='vines';t.duration=3
   }else if(k==='frost'||k==='tide'&&late){
    t.thaw=t.kind;t.kind='ice';t.ice=3;delete t.burn
   }else if(k==='flare'||k==='ash'||k==='mirror'&&late){
    removeCover(t);t.burn=3
    if(k==='ash'){t.h=Math.max(t.h-1,0);if(late&&t.i%3===1)t.kind='lava'}
   }else if(k==='quake'){
    removeCover(t);t.h=Math.max(0,t.h-1);if(!t.h)flood(t)
   }else if(k==='storm'){
    const rival=occupant(b,t)
    if(rival&&!rival.side&&!hit.has(rival.uid)){hit.add(rival.uid);harm(b,rival,10,'Crosswind')}
   }else if(k!=='echo')flood(t)
  }
  event(b,'cast',{uid:v.uid,i:v.i,to:v.i,name:rule[1],element:v.types[0],cells,phase:v.phase,warning,edict:k})
  const m=onField(b,v.side).length<fieldCap(b,v.side)&&spawn(b,rule[4],v.side,where(b,v).x-1,where(b,v).z,{npc:true,wild:false})
  if(m){
   log(b,m.name+' came to help '+v.name+'!')
   event(b,'arrive',{uid:m.uid,i:m.i})
  }
  changeWeather(b,weather)
 }
 if(lost>0&&v.hp)triggerBerry(b,v,'hp')
 return lost
}

// Terrain applies once per unit, regardless of the number of covered squares.
export function exposure(b,v,src=where(b,v),time=b.time){
 const body=footprint(b,v,src)
 const soaked=!skyborn(v)&&body.some(wet)
 if(skyborn(v)||v.passive==='Magic Guard'||v.held==='Heavy-Duty Boots')return {scorch:0,poison:false,wet:soaked,heal:0}
 const rounds=time>=b.nextRound?1+Math.floor((time-b.nextRound)/105):0
 return {
  scorch:body.some(p=>p.burn>rounds&&(!rounds||b.weather!=='Rain')||p.kind==='lava')&&!v.types.includes('Fire')?Math.ceil(v.max*.12):0,
  poison:!v.status.fullHeal&&body.some(p=>p.cloud>rounds)&&!v.types.includes('Poison')&&!v.types.includes('Steel'),
  wet:soaked,heal:0
 }
}
function hazard(b,v){
 if(!v.hp)return
 const e=exposure(b,v)
 if(e.scorch)harm(b,v,e.scorch,'Scorch')
 if(!v.hp)return
 if(e.poison&&!v.status.toxic&&!triggerBerry(b,v,{status:'poison'})){
  const fresh=!v.status.poison
  v.status.poison=Math.max(v.status.poison||0,2)
  signal(b,v,'expose',fresh?'Poisoned · Cloud':'Poison cloud',{key:'poison'})
  if(fresh)log(b,v.name+' was poisoned by a cloud.')
 }
 if(e.wet&&v.status.burn){
  delete v.status.burn
  recovery(b,v,'burn','Water')
 }
}
// Use the same hazard handling for a movement forecast. Work on a copy so
// checking a destination cannot consume a held item, roll or turn.
export function projectLanding(b,u,t){
 const field=structuredClone({...b,log:[],events:[]}),arriving=unit(field,u.uid)
 const penalty=pursuitCost(field,arriving,t)
 arriving.i=t.i;arriving.reserve=false
 if(penalty){delete arriving.status.pursuit;harm(field,arriving,penalty,'Pursuit')}
 if(arriving.hp)hazard(field,arriving)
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
 if((m.type==='Poison'&&m.p&&e!=='smog')||e==='cloud')t.cloud=3
}
function clearCondition(v,key){
 delete v.status[key]
 if(key==='seed')delete v.seededBy
 if(key==='pursuit')delete v.pursuit
}
function cleanse(v,b,reason){
 for(const key of Object.keys(v.status))if(ailment(key)){
  clearCondition(v,key)
  if(b)recovery(b,v,key,reason)
 }
}
function immune(b,v,s){
 if(v.status.fullHeal&&ailment(s))return 'Full Heal'
 return innateBlock(v,s)||(v.status.alert&&(s==='sleep'||s==='flinch')?'Alert':
  s==='burn'&&groundedInWater(b,v)?'Water':'')
}
function stageChange(b,v,key,count){
 const {stat,up}=changes[key],before=stageOf(v,stat)
 const applied=changeStat(v,key,count),now=stageOf(v,stat)
 const capped=before+(up?count:-count)!==now
 const short=stageLabel(stat,now,true)+(capped?' limit':'')
 signal(b,v,now?'status':'clear',short,{key:stageToken(stat,now)||key,stage:now,...(capped?{capped:stat}:{})})
 log(b,v.name+' · '+statLabels[stat]+' '+signedStage(before)+' → '+signedStage(now)+(capped?' (limit)':'')+'.')
 return applied
}
function applyStats(b,u,v,effect,count){
 for(const key of statGroups[effect]){
  const blocked=u!==v&&immune(b,v,key)
  if(blocked){signal(b,v,'ability',blocked);continue}
  if(stageChange(b,v,key,count)&&!changes[key].up&&v.passive==='Competitive'&&v.side!==u.side){
   signal(b,v,'ability','Competitive')
   stageChange(b,v,'spAttackUp',2)
  }
 }
}
function resetStages(b,v,name){
 if(!v.stages)return false
 log(b,name+' cleared '+v.name+'’s stat stages ('+currentStages(v)+').')
 clearStats(v)
 signal(b,v,'clear','Stats reset')
 return true
}
function condition(b,u,v,e,duration,immediate=true,mirror=true){
 if(!v.hp||immune(b,v,e)||e==='poison'&&v.status.toxic)return false
 if(ailment(e)&&triggerBerry(b,v,{status:e}))return false
 if(e==='toxic')delete v.status.poison
 v.status[e]=Math.max(v.status[e]||0,duration+Number(v===u&&immediate))
 if(e==='flinch'||e==='sleep')cancelCharge(b,v)
 if(e==='seed')v.seededBy=u.uid
 signal(b,v,'status',shortCondition(e),{key:e})
 if(mirror&&v!==u&&v.passive==='Synchronize'&&['burn','paralysis','poison','toxic'].includes(e)&&u.hp&&!u.decoy){
  if(condition(b,u,u,e,duration,immediate,false))signal(b,v,'ability','Synchronize')
 }
 return true
}
function contactEffects(b,u,v,m,close,immediate){
 if(!u.hp||u===v||m.category!=='Physical'||!close)return
 function inflict(source,target,key){
  const before=target.status[key]||0,turns=2
  if(!condition(b,u,target,key,turns,immediate))return
  signal(b,source,'ability',source.passive)
  // Several neighbors can react to one hit. Record only an actual change.
  if(target.status[key]<=before)return
  const verb={poison:'poisoned',burn:'burned',paralysis:'paralyzed'}[key]
  log(b,source.name+'’s '+source.passive+' '+verb+' '+target.name+' for '+turns+' turns.')
 }
 const react=contactStatus(v.passive)
 if(react&&!u.decoy&&u.passive!=='Shield Dust')inflict(v,u,react)
 if(v.passive==='Cursed Body'&&u.moves.includes(m.name)){
  const duration=immediate?2:1
  if(u.disabled?.name!==m.name||u.disabled.duration<duration)log(b,v.name+'’s Cursed Body disabled '+u.name+'’s '+m.name+' for 1 turn.')
  u.disabled={name:m.name,duration}
  signal(b,u,'ability','Disabled · '+m.name)
 }
 if(u.passive==='Poison Touch'&&v.passive!=='Shield Dust')inflict(u,v,'poison')
}
function status(b,u,v,m,immediate,lost=0){
 if(!v.hp)return
 const e=m.effect
 if(e==='rest'){
  cleanse(v,b,m.name)
  delete v.status.alert
  if(v.status.fullHeal||triggerBerry(b,v,{status:'sleep'}))return
  v.status.sleep=3
  signal(b,v,'status','Rest · Asleep',{key:'sleep'})
  return
 }
 if(e==='substitute'){
  const hp=Math.max(1,Math.floor(v.max/4))
  harm(b,v,hp,'Substitute')
  v.decoy=hp
  signal(b,v,'guard','Substitute · '+hp+' HP')
  return
 }
 if(e==='protect')u.protectWait=2
 if(e==='cleanse')cleanse(v,b,m.name)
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
 if(m.target!=='ally'&&m.target!=='empty'&&e==='interrupt')cancelCharge(b,v)
 if(m.p>0&&v!==u&&v.passive==='Shield Dust'&&(ailment(e)||statGroups[e]||['Fire Spin','Whirlpool'].includes(m.name))){
  signal(b,v,'ability','Shield Dust')
  return
 }
 if(e==='smog'&&lost>0)return resetStages(b,v,m.name)
 if(statGroups[e]){
  if(stageApplies(b,u,v,m))applyStats(b,u,v,e,stageAmount(m,b.weather))
  return
 }
 if(m.name==='Fire Spin'||m.name==='Whirlpool')condition(b,u,v,'bind',2,immediate)
 if(e==='help'){
  v.status.help=1
  signal(b,v,'status','Next attack +50%',{key:e})
 }else if(ailment(e)||['reflect','screen','aquaRing','ingrain','protect'].includes(e)){
  if(condition(b,u,v,e,m.arg,immediate)&&e==='pursuit')v.pursuit={uid:u.uid,hit:Math.max(1,Math.ceil(lost/2))}
 }
}
// A launch forecast advances only the user’s known end-of-turn changes.
export function launchStats(u,m){
 if(!m.delay||!Object.values(u.status).includes(1))return u
 const caster={...u,status:{...u.status}}
 tickStatus(caster)
 return caster
}
export function beaconHit(b,u,m,shield=beaconGuard(b)){
 const base=fixedDamage(m)?u.level:m.p+Math.round(battleStat(u,m.category==='Special'?'spAttack':'attack')*.5)
 const same=!!b.barrier&&sameTypeBonus(u,m)
 const mult=barrierUp(b)?affinity(m.type,[b.barrier]):1
 const type=fixedDamage(m)&&mult?1:mult
 const sky=b.barrier?weatherPower(b.weather,m.type):1
 const amount=roundPower(base*type*sky*(same?1.18:1))
 const power=m.p>0?Math.min(layerHP(b),shield?Math.ceil(amount*.5):amount):0
 return {power,type,sky,same,breaks:power>0&&power===layerHP(b)}
}
function beacon(b,u,m,shield){
 if(!b.goalHP)return
 const {power,type,breaks}=beaconHit(b,u,m,shield)
 if(shield)noteProtection(b,shield.side,beaconHit(b,u,m,null).power-power,true)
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
export {medicines}
function canTreat(v,name){
 if(name==='Revive')return v.hp===0
 if(!v.hp)return false
 if(name==='Potion')return v.hp<v.max
 if(name==='Full Restore')return v.hp<v.max||sick(v)
 if(name==='Ether')return v.energy<v.cap||sick(v)
 if(name==='Full Heal')return sick(v)||!v.reserve&&!v.status.fullHeal
 return false
}
function restoreEnergy(b,v,amount,name){
 const before=v.energy
 v.energy=Math.min(v.cap,v.energy+amount)
 if(b&&v.energy>before)signal(b,v,'energy','+'+(v.energy-before)+' EP · '+name)
}
export const reviveEnergy=v=>Math.ceil(v.cap/2)
function treat(b,v,name,inBall){
 if(inBall)v.treated=true
 if(name==='Revive'){
  v.hp=Math.ceil(v.max/2);v.energy=reviveEnergy(v)
  v.at=b.time+65;v.status={};v.moved=false;delete v.undo;delete v.spotted;delete v.replaced
  if(inBall){v.reserve=true;v.restAt=b.time}
  else event(b,'arrive',{uid:v.uid,i:v.i})
 }else if(name==='Full Heal'){
  cleanse(v,inBall?null:b,name)
  if(!inBall){
   v.status.fullHeal=1
   signal(b,v,'status','Full Heal',{key:'fullHeal'})
  }
 }else if(name==='Ether'){restoreEnergy(inBall?null:b,v,5,name);cleanse(v,inBall?null:b,name)}
 else{
  const heal=name==='Full Restore'?v.max:32
  if(inBall)v.hp=Math.min(v.hp+heal,v.max)
  else harm(b,v,-heal,name)
  if(name==='Full Restore')cleanse(v,inBall?null:b,name)
 }
}
// Pick the partner first. Range, line of sight and a free field slot
// determine where it recovers, never whether it can receive a Revive.
export function medicinePlan(b,uid,name){
 const u=active(b),v=unit(b,uid)
 if(!b.fieldLimit||b.end||b.replacement||b.lesson!=null||b.practice||!u?.hp||u.status.recharge||u.reserve||u.side||!teamMember(u))return
 if(!v||v.left||v.wild||v.side||!teamMember(v)||!(b.bag[name]>0)||!canTreat(v,name))return
 if(!v.reserve&&name!=='Revive')return
 const landing=name==='Revive'&&!v.reserve&&hasFieldSpace(b,0)&&
  validTarget(b,u,itemMove(name),where(b,v))?v.i:null
 const after={...v,status:{...v.status}}
 treat(b,after,name,true)
 const cleared=Object.keys(v.status).filter(k=>!(k in after.status)&&ailment(k))
 return {name,landing,hp:after.hp,energy:after.energy,cleared,ticks:speedDelay(b,u),alarm:routeAlarm(b,u,[u.i])}
}
export function useReserveMedicine(b,uid,name){
 const plan=medicinePlan(b,uid,name)
 if(!plan)return false
 if(plan.landing!=null)return act(b,itemMove(name),plan.landing,uid)
 const u=active(b),v=unit(b,uid)
 b.bag[name]--
 // A reserve's last position can now be occupied by a different Pokémon.
 // Cue the acting partner instead of playing a field heal on a stale tile.
 event(b,'cast',{uid:u.uid,i:u.i,to:u.i,name,element:'Fairy',cells:[u.i],recipient:uid,inBall:true})
 const ep=name==='Revive'?plan.energy+' / '+v.cap+' EP':plan.energy>v.energy?'+'+(plan.energy-v.energy)+' EP':''
 const result=[plan.hp>v.hp?'+'+(plan.hp-v.hp)+' HP':'',ep,...plan.cleared.map(k=>k+' cured')].filter(Boolean)
 log(b,u.name+' used '+name+' on '+v.name+' · '+result.join(' · ')+'.')
 treat(b,v,name,true)
 if(name==='Revive'){
  // Close previous replacement requests before finish() checks the field.
  // These partners remain available for Revive on their original tiles.
  for(const down of fallenMembers(b,0))down.replaced=true
  log(b,v.name+' recovers in its Poké Ball.')
 }
 finish(b,u)
 return true
}
function applyItem(b,u,m,t,uid){
 const v=m.target==='fallen'?reviveTarget(b,u,t,uid):occupant(b,t)
 if(!b.practice)b.bag[m.name]--
 if(Object.hasOwn(tactics,m.name)){
  const cells=area(b,u,m,t)
  log(b,u.name+' used '+m.name+'.')
  const targets=affected(b,u,m,t)
  event(b,'cast',{uid:u.uid,i:u.i,to:t.i,name:m.name,element:'Normal',cells:cells.map(c=>c.i),recipients:targets.map(x=>x.uid)})
  if(m.name==='Eject Button'){
   const penalty=pursuitCost(b,u,t)
   event(b,'walk',{uid:u.uid,path:[u.i,t.i],style:'warp'})
   u.i=t.i
   if(penalty){clearCondition(u,'pursuit');harm(b,u,penalty,'Pursuit')}
   hazard(b,u)
   return
  }
  for(const target of targets){
   // The user's own activation ticks once when this action finishes.
   target.status[m.effect]=m.name==='Winged Boots'?4:m.name==='Slow Smoke'?2:1
   signal(b,target,'status',m.name,{key:m.effect})
  }
  return
 }
 if(balls.includes(m.name)){
  const success=roll(b)*100<captureOdds(b,u,v,m)
  event(b,'capture',{uid:u.uid,i:u.i,to:t.i,name:m.name,element:'toss',target:v.uid,success,
   asleep:!!v.status.sleep,flinched:!!v.status.flinch,paralyzed:!!v.status.paralysis,hurt:v.hp<=v.max*.35,style:v.style,shiny:!!v.luminous})
  if(success){
   noticeWild(b,u,v,'caught')
   v.caughtRound=b.round;v.caughtUnhurt=v.hp===v.max
   v.hp=0;revert(v);clearStats(v);delete v.status.recharge;v.left=true;v.captured=true;v.caughtIn=m.name;cancelCharge(b,v)
   b.captured.push(v.uid);log(b,'Caught '+v.name+' in '+(m.name==='Ultra Ball'?'an ':'a ')+m.name+'!');event(b,'label',{i:t.i,text:'Caught!'})
  }else{noticeWild(b,u,v,'throw');log(b,v.name+' broke free of the '+m.name+'.');event(b,'label',{i:t.i,text:'Broke free'})}
  return
 }
 log(b,u.name+' used '+m.name+' on '+v.name+'.')
 const returnsToBall=m.name==='Revive'&&teamMember(v)&&!hasFieldSpace(b,v.side)
 event(b,'cast',{uid:u.uid,i:u.i,to:t.i,name:m.name,element:'Fairy',cells:[t.i],recipient:v.uid,inBall:returnsToBall})
 if(Object.hasOwn(vitamins,m.name)){stageChange(b,v,m.effect,1);return}
 treat(b,v,m.name,returnsToBall)
 if(returnsToBall)log(b,v.name+' recovers in its Poké Ball.')
}

function takeBite(b,u,v){
 const berry=v.held
 if(!isBerry(berry)||v===u||!u.hp)return
 v.held='';v.berryUsed=berry
 let effect=''
 if(berry==='Sitrus Berry'){
  const before=u.hp
  harm(b,u,-Math.max(1,Math.floor(u.max/4)),berry)
  effect='+'+(u.hp-before)+' HP'
 }else if(berry==='Lum Berry'){
  cleanse(u,b,berry)
  effect='Cleansed'
 }else{
  const before=u.energy
  restoreEnergy(b,u,3,berry)
  effect='+'+(u.energy-before)+' EP'
 }
 event(b,'berry',{uid:u.uid,i:u.i,name:berry,effect,hp:u.hp,takenFrom:v.uid})
 log(b,u.name+' ate '+v.name+'’s '+berry+'.')
}
function absorb(b,v,ability){
 if(ability==='Volt Absorb'||ability==='Water Absorb'||ability==='Dry Skin'){
  harm(b,v,-Math.max(1,Math.floor(v.max/4)),ability)
 }else if(ability==='Lightning Rod'){
  applyStats(b,v,v,'spAttackUp',1)
 }else if(ability==='Flash Fire')v.flash=true
 else return false
 signal(b,v,'ability',ability)
 log(b,v.name+' · '+ability+'.')
 return true
}
function carryOutPivot(b,u,m,passenger){
 if(!u.hp||!switchingMove(m))return
 const incoming=pivotTarget(b,u,m,passenger)
 if(!incoming)return
 const plan=switchPlan(b,u,incoming,true)
 exchange(b,u,incoming,plan,m.effect==='baton')
 log(b,incoming.name+' takes over in '+plan.ticks+' ticks.')
}
function resolve(b,u,m,t,passenger,charge,reports){
 if(!u.hp||t.kind==='void')return
 const src=where(b,u)
 if(m.item){applyItem(b,u,m,t,passenger);return}
 // A saved charge can now be an instant move. Its user already ended
 // the launch turn, so a self effect needs no extra turn to survive it.
 const immediate=!m.delay&&charge?.at==null
 const setup=startAssist(b,u,m)
 const cells=area(b,u,m,t)
 // A single impact is simultaneous. A partner knocked out or shoved by
 // this hit still shields the beacon. Later hits check the new position.
 const hitsBeacon=b.goalHP&&m.p>0&&cells.some(c=>c.i===b.goal)
 const shield=hitsBeacon&&beaconGuard(b)
 const struck=m.effect==='weather'||m.effect==='wish'||m.effect==='haze'?[]:affected(b,u,m,t).map(v=>{
  const cover={},notes=[],hit=forecast(b,u,m,v,src,charge,notes,cover)
  recordImpact(b,u,m,v,hit,cover,connected)
  if(reports)reports.set(v.uid,{hit,notes})
  return [v,hit,cover,notes]
 })
 event(b,'cast',{uid:u.uid,i:src.i,to:t.i,name:m.name,element:m.type,cells:cells.map(t=>t.i),delayed:!immediate})
 if(!immediate&&m.p>0&&!struck.length&&!hitsBeacon){
  event(b,'label',{i:t.i,kind:'evade',text:'Missed · Clear tile'})
  log(b,m.name+' missed. The target area was clear.')
 }
 log(b,u.name+' used '+m.name+'.')
 if(m.effect==='haze'){
  let cleared=false
  for(const v of alive(b))if(resetStages(b,v,m.name))cleared=true
  if(!cleared)log(b,'No stat stages to clear.')
  return
 }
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
 if(m.effect==='wish'){
  const wish={uid:u.uid,i:t.i,at:b.time+50,hp:Math.ceil(u.max/2)}
  ;(b.wishes??=[]).push(wish)
  event(b,'label',{i:t.i,kind:'heal',text:'Wish · +'+wishText(u,wish.hp)+' in 50'})
  log(b,'Wish will heal the occupant of this tile in 50 ticks.')
  return
 }
 if(m.effect==='weather')changeWeather(b,m.arg)
 if(['warp','ferry','dash'].includes(m.effect)&&!u.boss&&!u.status.fluffyTail&&!charge?.stayPut){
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
 let drained=0,pivotHit=false,helmet=false
 for(const [v,{power,mult,reason,stopped,gearBoost,decoy},cover,notes] of struck){
  if(cover.prevented&&u.side!==v.side)noteProtection(b,v.side,cover.prevented,cover.escort)
  if(v===u&&m.p>0&&m.shape==='ring')continue
  if(decoy){
   if(v.side!==u.side)pivotHit=true
   v.decoy-=decoy
   if(!v.decoy)delete v.decoy
   signal(b,v,'block',v.decoy?'Substitute −'+decoy:'Substitute broke')
   log(b,v.name+'’s Substitute took '+decoy+' damage.'+(v.decoy?'':' It broke.'))
   continue
  }
  if((m.p>0&&power===0)||!mult){
   if(absorb(b,v,reason))continue
   signal(b,v,'block',stopped?'1 HP left':reason||'No effect',{stopped,reason});continue
  }
  if(m.name==='Feint')delete v.status.protect
  if(breaksScreens(m)&&(v.status.reflect||v.status.screen)){
   delete v.status.reflect;delete v.status.screen
   signal(b,v,'clear','Screen shattered')
  }
  if(m.effect==='berry')takeBite(b,u,v)
  if(stopped==='Focus Sash'){
   v.sashUsed=true
   v.held=''
   log(b,v.name+' held on with its Focus Sash.')
   signal(b,v,'item','Focus Sash')
  }
  const lost=harm(b,v,power,mult>1?'Super effective!':mult<1?'Not very effective…':stopped||'',{
    move:m.name,by:u.uid,mult,stopped,notes,prevented:cover.prevented,assist:cover.assist,intimidator:cover.intimidator,gear:gearBoost?u.held:''
   })
  if(lost>0&&v.wild)noticeWild(b,u,v,m.type==='Electric'?'spark':'hit')
  noteStrike(b,u,m,v,lost,cover)
  if(v.side!==u.side&&power>0)drained+=Math.max(0,lost)
  if(b.pairDrill&&lost>0&&!u.side&&m.category==='Physical'&&stageOf(v,'defense')<0&&
     u.assist?.move==='Tail Whip'&&u.assist.targets.includes(v.uid))b.pairHit=true
  if(lost>0){
   const close=gap(b,u,v)<=1
   if(v.held==='Rocky Helmet'&&v.side!==u.side&&m.category==='Physical'&&close)helmet=true
   contactEffects(b,u,v,m,close,immediate)
  }
  status(b,u,v,m,immediate,lost)
 }
 if(helmet&&u.passive!=='Magic Guard')harm(b,u,Math.ceil(u.max/10),'Rocky Helmet')
 if(hitsBeacon)beacon(b,u,m,shield)
 if(m.p>0){
  delete u.status.help
  if(u.status.confusion&&u.passive!=='Magic Guard')harm(b,u,Math.ceil(u.max/8),'Confusion')
 }
 if(drained&&m.effect==='recoil'&&u.passive!=='Magic Guard')harm(b,u,Math.ceil(drained/4),'Recoil')
 if(u.held==='Metronome'&&m.p>0)u.repeat={name:m.name,count:u.repeat?.name===m.name?Math.min(2,u.repeat.count+1):1}
 else delete u.repeat
 if(u.held==='Choice Scarf'&&u.hp&&m.p>0&&m.effect!=='struggle'&&u.moves.includes(m.name))u.locked=m.name
 if(m.effect==='struggle')harm(b,u,Math.ceil(u.max/4),'Recoil')
 if(m.p>0)for(const c of cells)alter(b,u,m,c,t)
 else if(m.target==='empty')alter(b,u,m,t,t)
 // Only one boost per move. Misses, allies, immunities and scenery give none.
 if(drained&&b.tutorial==='relay'&&!u.side&&b.coach?.swapped)b.relayHit=true
 if(drained&&m.afterHit&&u.hp&&stageApplies(b,u,u,m))applyStats(b,u,u,m.afterHit,stageAmount(m,b.weather))
 if(drained&&u.held==='Shell Bell')harm(b,u,-Math.ceil(drained/8),'Shell Bell')
 if(drained&&m.effect==='drain')harm(b,u,-Math.ceil(drained*.5),'Drain')
 finishAssist(b,u,m,setup)
 if(m.effect==='baton'||m.effect==='pivot'&&(drained||pivotHit))carryOutPivot(b,u,m,passenger)
 if(m.recharge&&u.hp){
  u.status.recharge=1
  log(b,u.name+' must recharge next turn.')
  signal(b,u,'recharge','Recharge next turn')
 }
}
// A delayed dash must remember the movement restriction on its launch
// turn, even if Fluffy Tail wears off before the attack lands.
function launchState(u,m){
 return {full:u.energy===u.cap,momentum:!!u.moved,first:u.turns<=1,
  ...(m.effect==='dash'&&u.status.fluffyTail?{stayPut:true}:{})}
}
// Project just the impact. Never run the turn queue or spend a capture roll
// during planning. Charged attacks are conditional on the same board at impact.
export function projectImpact(b,u,m,t,passenger,receipt=null,reports=null){
 m=moveInWeather(m?.item?itemMove(m.name):m,b.weather)
 if(!u?.hp||!m||!validTarget(b,u,m,t)||m.target==='wild'||m.item&&!b.bag[m.name])return
 if(m.target==='fallen'&&passenger!=null&&!reviveTarget(b,u,t,passenger))return
 if(switchingMove(m)&&passenger!=null&&!pivotTarget(b,u,m,passenger))return false
 if(m.effect==='ferry'&&!ferryPlan(b,u,t,passenger))return
 const copy=structuredClone({...b,log:[],events:[]})
 const actor=unit(copy,u.uid),aim=copy.tiles[t.i]
 if(t.i!==u.i)actor.dir=facing(where(copy,actor),aim)
 const charge=launchState(u,m)
 if(!m.delay)resolve(copy,actor,m,aim,passenger,charge,reports)
 spendEnergy(copy,actor,m)
 // A delayed move pays now. A later impact can change the weather, energy
 // or status of the caster but cannot move this scheduled recovery.
 if(receipt&&switchingMove(m)){
  const incoming=copy.units.find(v=>v.side===actor.side&&!v.reserve&&unit(b,v.uid)?.reserve)
  if(incoming){
   const before=unit(b,incoming.uid)
   const delay=incoming.at-b.time
   const ticks=timeline(copy,64,incoming.uid).find(e=>e.uid===incoming.uid)?.tick??delay
   const start=projectStart(copy,incoming)
   receipt.pivot={uid:incoming.uid,at:incoming.i,ticks,delay,hp:start.hp,energy:start.energy,prior:before.hp,pass:m.effect==='baton'&&!!actor.reserve}
   receipt.ticks=ticks;receipt.ep=actor.energy
  }
 }
 if(receipt&&actor.hp&&!receipt.pivot){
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
  tickStatus(actor)
  resolve(copy,actor,m,aim,passenger,charge,reports)
 }
 return copy
}
export function act(b,m,i,passenger){
 m=moveInWeather(m?.item?itemMove(m.name):m,b.weather)
 const u=active(b),t=b.tiles[i]
 if(!u||!u.hp||b.end||b.replacement||u.status.recharge||!affordable(u,m)||!validTarget(b,u,m,t)||m.item&&!b.bag[m.name])return false
 if(m.target==='fallen'&&passenger!=null&&!reviveTarget(b,u,t,passenger))return false
 if(!m.item&&!actions(u,b).some(a=>a.name===m.name))return false
 if(switchingMove(m)&&passenger!=null&&!pivotTarget(b,u,m,passenger))return false
 if(m.effect==='ferry'&&!ferryPlan(b,u,t,passenger))return false
 if(t.i!==u.i)u.dir=facing(where(b,u),t)
 if(m.delay){
  b.casts.push({uid:u.uid,name:m.name,i,at:b.time+m.delay,...launchState(u,m)})
  log(b,u.name+' is charging '+m.name+' for '+m.delay+' ticks.')
  signal(b,u,'charge','Charging',{move:m.name,delay:m.delay})
 }else resolve(b,u,m,t,passenger)
 spendEnergy(b,u,m)
 finish(b,u,m.name==='Quick Attack',m)
 return true
}
export const feeding=(b,u)=>u.wild&&b.tutorial==='catch'&&u.hp===u.max&&b.bag['Poké Ball']===12
export const waitGain=(b,u)=>foes(b,u).some(v=>v.passive==='Pressure'&&gap(b,u,v)===1)?1:2
export function wait(b,guard=true,dir,choice){
 if(b.end||b.replacement||active(b).status.recharge)return false
 const u=active(b),before=u.energy
 if(dir!=null)u.dir=dir
 if(guard)u.status.guard=1
 else u.energy=Math.min(u.cap,u.energy+waitGain(b,u))
 if(!guard&&feeding(b,u)){
  event(b,'forage',{uid:u.uid,i:u.i})
  log(b,u.name+' pecks at one of Oak’s berries.')
 }else if(u.side&&u.wild&&(b.mode==='Expedition'||b.tutorial==='catch'||b.tutorial==='catch2')){
  const ward=choice?.intent==='protect'&&unit(b,choice.ward)
  const intent=ward?'Covering '+ward.name:choice?.intent==='retreat'?'Retreat':choice?.intent==='defend'?'Defending home':''
  const gain=u.energy-before
  const action=guard?'Guard':gain?'+'+gain+' EP':'Wait'
  event(b,'instinct',{uid:u.uid,i:u.i,guard,text:intent?intent+' · '+action:action})
  const why=ward?' stays beside '+ward.name+' and':choice?.intent==='defend'?' holds its ground and':choice?.intent==='retreat'?' backs away and':''
  log(b,u.name+why+(guard?' guards the '+fronts[u.dir].toLowerCase()+'.':gain?' recovers '+gain+' EP.':' waits.'))
 }else{
  const gain=u.energy-before
  event(b,'posture',{uid:u.uid,i:u.i,guard,text:guard?'Guard':gain?'+'+gain+' EP':'Wait'})
  log(b,u.name+(guard?' guards the '+fronts[u.dir].toLowerCase()+'.':gain?' recovers '+gain+' EP.':' waits.'))
 }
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
function tickStatus(u,b){
 if(u.assist)delete u.assist
 if(u.protectWait&&!--u.protectWait)delete u.protectWait
 if(u.disabled){
  if(u.disabled.duration===1)delete u.disabled
  else u.disabled={...u.disabled,duration:u.disabled.duration-1}
 }
 for(const key in u.status)if(key!=='help'&&key!=='guard'&&key!=='sirenSong'&&key!=='fullHeal'&&key!=='recharge'&&--u.status[key]<=0){
  clearCondition(u,key)
  if(b&&u.hp&&key!=='alert')recovery(b,u,key,'')
 }
 u.moved=false;delete u.undo;delete u.spotted
}
export const queuedMove=c=>moves[c.name]
// A charge has already spent EP, chosen a tile and saved its momentum.
// Resolve only this impact. Other events and intervening turns stay unknown.
export function projectCharge(b,charge,guard=null){
 if(!charge||!unit(b,charge.uid)?.hp||!queuedMove(charge)||b.tiles[charge.i]?.kind==='void')return
 const copy=structuredClone({...b,log:[],events:[],casts:b.casts.filter(c=>c!==charge)})
 const caster=unit(copy,charge.uid),move=queuedMove(charge)
 copy.time=charge.at
 let angle
 if(guard){
  const defender=unit(copy,guard.uid)
  defender.dir=guard.dir;defender.status.guard=1
  tickStatus(defender)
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
 tickStatus(caster)
 field.casts.sort((a,c)=>a.at-c.at)
 field.casts.push({uid:u.uid,name:m.name,i:t.i,at,prospective:true,...launchState(u,m)})
 while(field.casts.length&&!field.casts[0].prospective){
  const c=field.casts[0]
  const result=projectCharge(field,c)
  if(!result){field.casts.shift();continue}
  field=result.after
  if(field.casts.some(o=>o.prospective))continue
  const hit=unit(field,u.uid)
  return {uid:c.uid,name:c.name,tick:c.at-b.time,
   cause:!hit.hp?'knockout':hit.i!==u.i?'displacement':hit.status.sleep?'sleep':hit.status.flinch?'flinch':'interruption'}
 }
}
export function projectGuard(b,u,dir,charge){
 const {after,angle}=projectCharge(b,charge,{uid:u.uid,dir})
 const berry=after.events.find(e=>e.type==='berry'&&e.uid===u.uid)?.name
 return {angle,damage:u.hp-unit(after,u.uid).hp,...(berry?{berry}:{})}
}
function finish(b,u,quick,move){
 // A trainer can commit to healing for two turns before reconsidering
 // a counterattack. Passive heals and items never limit player actions.
 if(move?.p<0&&u.hp)u.healChain=Math.min(2,(u.healChain||0)+1)
 else delete u.healChain
 if(routeAlarm(b,u,[u.i]))soundAlarm(b)
 u.at=b.time+speedDelay(b,u,quick)
 tickStatus(u,b)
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
export const stormHit=u=>['Lightning Rod','Volt Absorb'].includes(u.passive)?'charge':u.types.includes('Ground')||u.passive==='Magic Guard'?0:12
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
function strike(b,cells){
 for(const u of alive(b))if(footprint(b,u).some(p=>cells.includes(p))){
  const hit=stormHit(u)
  if(hit==='charge')absorb(b,u,u.passive)
  else if(hit)harm(b,u,hit,'Lightning')
  else signal(b,u,'block','Lightning · Immune',{reason:u.passive==='Magic Guard'?'Magic Guard':'Ground'})
 }
}
export const sandImmune=u=>u.types.some(t=>['Steel','Rock','Ground'].includes(t))||['Magic Guard','Sand Veil'].includes(u.passive)
function applySandstorm(b){
 for(const u of alive(b))if(!sandImmune(u))harm(b,u,4,'Sandstorm')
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
   strike(b,cells)
  }
  announceLightning(b)
 }else b.lightning=null
 if(b.weather==='Sandstorm')applySandstorm(b)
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
// Rescue, research and escort fields can have opponents without a
// Trainer. Keep those distinct from both duels and catchable Pokémon.
export const missionField=b=>!b.wild&&b.objective!=='duel'&&['Request','Story'].includes(b.mode)
export function opponentIntro(b,names){
 if(b.wild)return 'Wild '+names+' appeared!'
 if(legendaryName(b))return names+' appeared!'
 if(missionField(b))return names+' took the field!'
 return 'The opposing Trainer sent out '+names+'!'
}
function legendaryName(q){
 if(q.objective==='boss'&&(q.mode==='Legendary'||q.trial)&&bosses[q.edict])return species[bosses[q.edict][0]].name
}
export function legendaryAdvice(q){
 const name=legendaryName(q)
 if(!name||q.trial?.done)return ''
 return q.firstEdict||q.trial?.previous?'Win this battle and '+name+' will join you without a Poké Ball.':
  'Poké Balls won’t work here. Defeat '+name+' in both encounters to earn its trust.'
}
export function goalTitle(q){
 const name=legendaryName(q)
 if(name){
  return q.trial?.done?'Defeated '+name:'Earn '+name+'’s '+(q.firstEdict||q.trial?.previous?'trust':'respect')
 }
 if(q.objective==='escape')return 'Reach the exit by round '+roundLimit(q)
 if(q.pairDrill)return 'Follow Tail Whip with a physical attack'
 if(q.tutorial==='duel')return 'Bring your rival down to half HP'
 if(q.tutorial==='relay')return q.coach?.swapped?'Land a hit after switching':'Switch, then land a hit'
 if(q.objective==='defeat'&&q.wild===false)return 'Defeat the opposing team'
 if(q.barrier)return barrierUp(q)?'Break the '+q.barrier+' barrier':beaconGuard(q)?'Hit the guarded beacon':'Destroy the exposed beacon'
 const id=q.rescue?.id||q.traveler||(q.objective==='escort'&&q.units?travelPartner(q)?.id:0)
 if(q.objective==='rescue'&&id)return q.rescue?.uid?'Protect '+species[id].name+' until it reaches the blue flag':'Free '+species[id].name
 if(q.objective==='escort'&&id)return 'Guide '+species[id].name+' to the flag'
 return objectives[q.objective]
}
export function goalHelp(q){
 const plan=taskRules(q)
 const intro=q.community&&q.objective==='boss'?'The first defender leads a three-phase battle.':
  q.mode==='Legendary'&&legendaryName(q)?legendaryAdvice(q):''
 const shield=q.barrier&&beaconGuard(q)
 const guard=shield?shield.name+' is guarding the beacon. Move it away or knock it out to end the protection.':''
 return [intro,taskText(plan),guard].filter(Boolean).join(' ')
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
 const enemies=alive(b).filter(v=>v.side===1)
 const goal=b.tiles[b.goal],obj=b.objective
 let win=false,loss=''
 if(!players.length&&!b.replacement)loss='All your Pokémon fainted.'
 else if(b.pairDrill&&b.pairHit)win=true
 else if(b.tutorial==='duel'&&players[0].hp*2<=players[0].max)loss='Your partner reached half HP first.'
 else if(b.tutorial==='duel'&&(!enemies.length||enemies[0].hp*2<=enemies[0].max))win=true
 else if(obj==='capture'){
  if(b.captured.includes(b.mark))win=true
  else if(!unit(b,b.mark)?.hp)loss='The marked Pokémon fainted.'
  else if(!balls.some(k=>b.bag[k]>0))loss='There are no Poké Balls left.'
 }else if(escorting(b)){
  const v=travelPartner(b)
  if(!v?.hp)loss=b.rescue?species[b.rescue.id].name+' fainted on the way home.':'The Pokémon you were escorting fainted.'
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
 else if((obj==='defeat'||obj==='duel')&&!enemies.length||b.tutorial==='relay'&&b.relayHit)win=true
 else if(obj==='boss'&&!unit(b,b.mark)?.hp)win=true
 else if(obj==='control'&&b.progress>=3||obj==='siege'&&!b.goalHP)win=true
 else if(timed(b)&&b.round>5)win=true
 if(!win&&!loss&&b.round>roundLimit(b))loss=b.community?'The challenge ran out of rounds.':'The battle ended after 48 rounds.'
 if(win||loss){
  delete b.replacement
  clearFieldStats(b)
  b.end=win?'win':'loss'
  b.reason=loss||(b.pairHit?'Coordinated attack landed':b.tutorial==='duel'?'Your rival reached half HP first':b.tutorial==='relay'&&b.relayHit?'Switched and landed a hit':b.rescue?.uid?species[b.rescue.id].name+' brought home':obj==='defeat'?goalTitle(b):objectives[obj])
  log(b,win?'Victory!':loss)
 }
}
function shedSkin(u,b){
 if(u.passive!=='Shed Skin'||u.turns%3!==0)return
 const first=Object.keys(u.status).find(ailment)
 if(!first)return
 clearCondition(u,first)
 if(b)recovery(b,u,first,'Shed Skin')
}
// The first appearance gets a grace turn on ground hazards. Returning
// partners keep their turn count and any lingering status conditions.
function startTurn(b,u){
 b.cur=u.uid;u.turns++
 delete u.status.guard;delete u.status.protect;delete u.status.sirenSong;delete u.status.fullHeal
 shedSkin(u,b)
 if(u.passive!=='Magic Guard'){
  if(u.status.burn)harm(b,u,burnDamage(u),'Burn')
  if(u.status.toxic)harm(b,u,toxicDamage(u),'Toxic')
  else if(u.status.poison)harm(b,u,poisonDamage(u),'Poison')
  if(u.status.bind)harm(b,u,Math.ceil(u.max/16),'Trapped')
  if(u.status.seed){
   const lost=harm(b,u,Math.ceil(u.max/8),'Leech Seed')
   const source=unit(b,u.seededBy)
   if(lost&&source?.hp&&!source.reserve)harm(b,source,-lost,'Leech Seed')
  }
  if(drySkin(b,u)&&b.weather==='Sun')harm(b,u,Math.ceil(u.max/8),'Dry Skin')
 }
 if(u.turns>1)hazard(b,u)
 if(!u.hp)return
 const pressure=foes(b,u).some(v=>v.passive==='Pressure'&&gap(b,u,v)===1)
 if(u.held==='Leftovers')harm(b,u,-Math.max(1,Math.floor(u.max/16)),'Leftovers')
 if(u.status.aquaRing)harm(b,u,-Math.max(1,Math.floor(u.max/16)),'Aqua Ring')
 if(u.status.ingrain)harm(b,u,-Math.max(1,Math.floor(u.max/8)),'Ingrain')
 if(drySkin(b,u)&&b.weather==='Rain')harm(b,u,-Math.max(1,Math.floor(u.max/8)),'Dry Skin')
 const natural=b.fieldLimit&&teamMember(u)&&!u.wild&&!u.boss?0:2
 u.energy=Math.min(u.cap,u.energy+Math.max(0,natural-Number(pressure)))
}
// Project only the known tile and clock, never other combatants' next
// choices. A Wish is tied to a tile, even when a reserve enters it.
// Call only on isolated forecast fields. Each heal can land just once.
function forecastClock(copy,time){
 copy.time=time
 for(const wish of copy.wishes||[])if(wish.hp&&wish.at<=time){
  const target=occupant(copy,copy.tiles[wish.i])
  if(target)harm(copy,target,-healingAmount(unit(copy,wish.uid),target,wish.hp),'Wish')
  wish.hp=0
 }
}
export function projectStart(b,v){
 const field=structuredClone({...b,events:[],log:[]}),u=unit(field,v.uid)
 forecastClock(field,Math.max(b.time,u.at))
 const wish=u.hp-v.hp
 startTurn(field,u)
 const berry=field.events.find(e=>e.type==='berry'&&e.uid===v.uid)
 return {hp:u.hp,energy:u.energy,status:u.status,berry,...(wish?{wish}:{})}
}
// Conditional survival at the next activation. Movement hazards happen
// immediately, but a status with only one turn left expires on commit.
// Keep all HP, Berry, wake and terrain rules in the real turn-start code.
export function afterRecovery(b,u,ticks,alreadyTicked=false,skip){
 // A projected landing can have the same uid as the partner still
 // standing at the origin, but different HP, status, tile and held item.
 const units=b.units.map(v=>v.uid===u.uid?u:v)
 const field=structuredClone({...b,units,events:[],log:[]}),v=unit(field,u.uid)
 if(!alreadyTicked){tickStatus(v)}
 if(skip){
  forecastClock(field,b.time+skip)
  startTurn(field,v)
  if(v.hp)skipActivation(field,v)
 }
 forecastClock(field,b.time+ticks)
 if(v.hp)startTurn(field,v)
 return {hp:v.hp,status:v.status,held:v.held}
}
function next(b){
 for(let safe=0;safe<256;safe++){
  const queue=alive(b).sort((v,w)=>v.at-w.at||v.uid-w.uid)
  const u=queue[0]
  if(!u){check(b);return}
  const c=b.casts.sort((a,d)=>a.at-d.at)[0]
  const wish=b.wishes?.[0]
  if(wish&&wish.at<=u.at&&wish.at<=b.nextRound&&(!c||wish.at<=c.at)){
   advance(b,wish.at);b.wishes.shift()
   const target=occupant(b,b.tiles[wish.i])
   if(target){
    event(b,'cast',{uid:wish.uid,i:wish.i,to:wish.i,cells:[wish.i],name:'Wish',element:'Normal'})
    harm(b,target,-healingAmount(unit(b,wish.uid),target,wish.hp),'Wish')
    signal(b,target,'heal','Wish')
   }else{
    log(b,'Wish landed on an empty tile.')
    event(b,'label',{i:wish.i,text:'Wish · empty tile',kind:'evade'})
   }
   if(!b.wishes.length)delete b.wishes
   continue
  }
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
   const causes=['recharge','sleep','flinch'].filter(k=>u.status[k])
   signal(b,u,'skip',reason,{causes})
   log(b,u.name+' is '+reason.toLowerCase()+'.')
   skipActivation(b,u,true)
   continue
  }
  return
 }
 throw Error('Turn queue stalled')
}

