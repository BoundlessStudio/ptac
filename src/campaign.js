import {clearFieldStats} from './battle-stats.js'
import {labMove} from './kanto/plot.js'
import {noteFeats} from './kanto/milestones.js'
import {noteSurvey,harborSpecies,safariLoan,discoveriesAt,discoveries,found} from './kanto/discoveries.js'
import {noteHabitat} from './kanto/family-study.js'
import {freeSpaces,rewardSpace,boxFull,setCatchLimit,canBringBalls} from './capacity.js'
import {capFor,goalOptions,missionAt,unmet,worldOpen,pendingChoice,standing} from './kanto/progress.js'
import {travelPlan,setPlace} from './kanto/travel.js'
import {lineup,missionSeed} from './kanto/lineup.js'
import {trainerStyle} from './kanto/opponents.js'
import {availablePool,wildOpen,expeditionLevels,matchesHabitatRange} from './kanto/populations.js'
import {whereabouts,homeTown,landmarks,placeEnding} from './kanto/atlas.js'
import {ballCount,localBallLoan} from './balls.js'
import {price,party,add,bagCeiling,carryHealth,healTeam,healAtCentre,fitCount} from './kanto/care.js'
import {rewardMission,recruit} from './kanto/rewards.js'
import {leagueFight,leagueMatch,settleLeague} from './kanto/league.js'
export {party,add,price,healAtCentre} from './kanto/care.js'
export {register,decide,claimPartner} from './kanto/rewards.js'
import {spentHeld,spentHolders} from './berries.js'
import {completeDex,recordSightings} from './collection.js'
import {freshSeed,mixSeed,trailSeed,rareTrail,rareSlotChance,shinyDenominator,rollShiny} from './wild-odds.js'
import {planTrail,resolveTrail} from './trails.js'
import {rematchCourt} from './kanto/arenas.js'
import {regions,board,battlefields} from './boards.js'
import {createMon,levelUp,species,costForLevel,getLearn,skillPoints} from './roster.js'
import {skies,rng,choose} from './rules.js'
import {battle,unit,active,fieldSize} from './combat.js'
import {storyline,requests,guardianPhases,complete,catalogByKey} from './story.js'
export const newCampaign=(seed=freshSeed(),starter=1)=>({
 box:[{...createMon(starter,5,11),bond:25}],order:[0],coins:300,
 bag:{'Poké Ball':10,'Great Ball':2,Potion:5,'Full Restore':1,Ether:1,Revive:2},
 seen:[starter],caught:[starter],badges:[],done:[],side:[],flags:{},picks:{},region:0,rank:1,day:1,hour:9,
 bond:{Research:0,Rescue:0,League:0},heat:0,seed:seed>>>0,log:[],tower:0,arenas:0,visits:[0],wins:0,losses:0,expeditions:0,
 place:'pallet',lastCenter:'pallet',visited:['pallet'],opened:[],techniques:[],keyItems:[],tms:[],skipped:[]
})
export const night=c=>c.hour<6||c.hour>=18
export const record=(c,msg)=>{c.log.unshift('Day '+c.day+' · '+msg);if(c.log.length>100)c.log.length=100}
export function climate(c,r=c.region,place=c.place){
 const result=choose([regions[r].weather,'Clear',regions[r].weather,choose(skies,r+c.day),'Sun',regions[r].weather,'Rain','Clear'],Math.floor(c.hour/4)+c.day*3+r)
 // The coast receives showers on days when the neighboring islands
 // have snowfall. Deliberate weather moves still work on any field.
 if(['r19','r20'].includes(place)&&r===1){
  if(result==='Snow')return 'Rain'
  if(result==='Sandstorm')return 'Thunder'
 }
 return result
}
export function advance(c,h){
 delete c.hunt
 const hh=c.hour+h;c.day+=Math.floor(hh/24);c.hour=hh%24
 c.seed=(Math.imul(c.seed,1664525)+1013904223)>>>0
}
export const restHours=(c,dusk=false)=>((dusk?19:7)-c.hour+24)%24||24
// The next occurrence of the requested time can be later today or a full
// day away. Use the same calculation in the preview and when resting.
export function restPlan(c,dusk=false){
 const hours=restHours(c,dusk),wake=c.hour+hours
 return {day:c.day,hour:c.hour,dusk,hours,wakeDay:c.day+Math.floor(wake/24),wakeHour:wake%24}
}
export function heal(c,dusk=false){
 if(c.league||!whereabouts(c).center)return false
 healAtCentre(c)
 advance(c,restHours(c,dusk))
 record(c,'Rested in '+whereabouts(c).name+'.')
 return true
}
const population=(c,p)=>{
 const list=availablePool(c,p)
 return {list,regular:list.filter(id=>species[id].rarity<2),rare:list.filter(id=>species[id].rarity===2)}
}
export const roamer=c=>choose(population(c,whereabouts(c)).rare,c.day*6+Math.floor(c.hour/4)+c.region)
// Skipping instruction doesn't give away a partner. Oak can escort a
// short-handed trainer back to each missed catch once, from Viridian.
// The save stays in town. A route visit never consumes the booked hunt.
export function missedCatch(c){
 if(c.place!=='viridian'||!worldOpen(c)||c.box.length>=3||c.league||c.puzzle||pendingChoice(c))return
 return [catalogByKey.catch,catalogByKey.catch2].find(q=>c.skipped.includes(q.n))
}
export const need=(c,q)=>{
 if(!q)return 'Choose a destination.'
 if(q.league!=null)return c.league?.n===q.league?'':'This match is over.'
 if(rewardSpace(q)>freeSpaces(c))return boxFull
 if(q.routeCatch!==undefined){
  const opening=missedCatch(c)
  if(!opening||opening.n!==q.n||!(opening.tracks||opening.enemy).includes(q.routeCatch))return 'This catch is no longer available.'
  return fitCount(c)?'':'Heal your party at the Pokémon Center.'
 }
 if(c.league)return 'Finish the League challenge.'
 if(pendingChoice(c))return 'Make your decision before leaving.'
 const lock=q.key?unmet(c,q):''
 if(lock)return lock
 if(q.place&&q.place!==c.place)return 'Travel to '+placeEnding(landmarks[q.place])
 if(!fitCount(c))return 'Heal your party at a Pokémon Center.'
 return ''
}
export function travel(c,to,how='walk'){
 if(pendingChoice(c)||!worldOpen(c)||c.league)return false
 const plan=travelPlan(c,to,how)
 if(!plan.to||plan.blocked||plan.puzzle)return false
 delete c.puzzle
 setPlace(c,plan.to,plan.steps.at(-2)??c.place)
 advance(c,plan.hours)
 record(c,({fly:'Flew to ',teleport:'Teleported to ',dig:'Dug out to '}[plan.how]||'Arrived at ')+whereabouts(c).name+'.')
 return true
}
export function chapterFor(c,n){
 const q=n==null?goalOptions(c)[0]:storyline[n]
 return q?.league!=null?q:missionAt(c,q)
}
export function advanceLesson(c,q){
 const to={duel:'r1',catch:'meadow',catch2:'meadow',relay:'viridian'}[q.tutorial]
 if(!to)return
 setPlace(c,to)
 healTeam(c.box)
 delete c.grassPick
}
export function skipLesson(c,key){
 const q=catalogByKey[key]
 if(!q?.tutorial||q.side||q!==goalOptions(c)[0]||unmet(c,q))return false
 c.done.push(q.n);c.skipped.push(q.n)
 advanceLesson(c,q)
 record(c,'Skipped '+q.title+'.')
 return true
}
// Use the same travel, healing and missed-catch records as individual skips.
export function skipToViridian(c){
 if(worldOpen(c))return false
 while(!worldOpen(c)){
  const key=goalOptions(c)[0]?.tutorial
  if(!key||!skipLesson(c,key))return false
 }
 c.cityStep=5
 return true
}
function drawGroup(c,options={}){
 const p=whereabouts(c),r=c.region,src=population(c,p),rand=rng(mixSeed(trailSeed(c)^0x51c7a0f3))
 if(!src.regular.length||!src.rare.length)return
 const pick=a=>a[Math.floor(rand()*a.length)]
 const levels=options.level?{level:options.level}:expeditionLevels(c,p)
 const enemy=[],size=2+Math.floor(rand()*Math.min(2,c.order.length))
 const rare=options.rare??rareTrail(c),chance=rareSlotChance(r,size)
 if(rare)enemy.push(roamer(c))
 for(let i=enemy.length;i<size;i++){
  // Pick rarity before applying the missing-entry and night preferences.
  // A nearly finished Pokédex must not turn every group into rare species.
  const band=rand()<chance?src.rare:src.regular
  const available=band.filter(id=>!enemy.includes(id))
  const choices=available.length?available:src.list.filter(id=>!enemy.includes(id))
  const hidden=choices.filter(i=>!c.caught.includes(i))
  const pool=night(c)?choices.filter(i=>species[i].types.some(t=>['Ghost','Poison','Psychic','Ice'].includes(t))):[]
  const roll=rand()
  // The harbor shift only biases an ordinary resident within the selected
  // band. Still spend precisely one pick, even with just one candidate.
  const tide=p.id==='vermilion'&&roll>=.58&&choices.includes(harborSpecies(c))
  enemy.push(pick(tide?[harborSpecies(c)]:hidden.length&&roll<.42?hidden:pool.length&&roll<.76?pool:choices))
 }
 const map=options.map??p.map
 return {key:trailSeed(c),place:c.place,region:r,map,...levels,enemy,rare}
}
// Only the atlas books an outing. Pure previews and simulations spend no
// draws or time. Party changes cannot shift the map, level or population.
function booked(c){
 const h=c.hunt
 if(!h||h.key!==trailSeed(c)||h.region!==c.region||h.place!==c.place)return
 // Keep previously revealed individuals exactly as scouted. Upgrade only
 // the levels of an older, unconfirmed booking, keeping its original group.
 if(h.revealed)return h
 if(!h.enemy.every(id=>wildOpen(c,id)))return
 const place=whereabouts(c)
 if(matchesHabitatRange(place,h))return h
 const updated={...h}
 delete updated.wildRange
 return Object.assign(updated,expeditionLevels(c,place))
}
export function prepareExpedition(c){
 c.hunt=booked(c)||drawGroup(c)
 return expedition(c)
}
// Introduce wild hunts with a little more space for the party to
// approach. This never changes encounter, trait, capture or palette rolls.
export const firstHuntTip='Wild Pokémon can move and attack right away. Let one come to you, weaken it, then throw. Choose Run after a catch to take it home.'
export const firstBattleTip='Wild Pokémon can move and attack right away. Let one come close so your partners can face it together.'
export const firstOuting=c=>c.place==='viridian'&&!c.expeditions&&!c.badges.length&&worldOpen(c)
export function expedition(c,options){
 const h=!options&&booked(c)||drawGroup(c,options)
 if(!h)return
 const {region,map,level,rare,place}=h,enemy=h.enemy.slice()
 const q={title:(rare?'Rare trail · ':'Wilds · ')+landmarks[place].name,place,region,map,objective:'defeat',wild:true,level,enemy,rare,weather:climate(c),supplies:standing(c,'Research')>0?2:0,
  details:rare?'Tracks lead to a wandering '+species[enemy[0]].name+'.':'Follow the fresh tracks into the wild.'}
 if(h.wildRange)q.wildRange=h.wildRange.slice()
 // Emergency loans stay on this outing. Resting never adds sellable stock.
 const loan=safariLoan(c,place)
 if(loan)q.netLoan=loan
 if(place==='moon'&&!found(c,'lantern'))q.duskLoan=1
 const local=discoveriesAt(place).find(k=>discoveries[k].goal&&!found(c,k)&&!c.observations?.includes(k))
 if(local)q.setup=discoveries[local].title+' · '+discoveries[local].goal+(local==='buoy'?' Now featuring '+species[harborSpecies(c)].name+'.':'')
 if(!q.supplies&&!localBallLoan(q)&&c.coins<price(c,'Poké Ball')&&ballCount(c.bag)===(c.bag['Master Ball']||0))q.emergency=3
 if(firstOuting(c))q.setup=canBringBalls(c,q)?firstHuntTip:firstBattleTip
 if(h.revealed){
  q.locked=true;q.charm=h.charm
  if(h.revealed!==enemy.at(-1)){
   q.replaced=enemy.at(-1);enemy[enemy.length-1]=h.revealed
  }
 }
 return planTrail(c,q)
}
// Formation shows colors. From this point through retries, discard and
// reload a new pin may mark a target, but cannot replace an individual.
export function revealExpedition(c,q){
 if(!q?.wild||q.place!==c.place||booked(c)?.revealed)return
 const {region,map,level,rare}=q,enemy=q.enemy.slice()
 if(q.replaced)enemy[enemy.length-1]=q.replaced
 c.hunt={key:trailSeed(c),place:c.place,region,map,level,rare,enemy,revealed:q.enemy.at(-1),charm:completeDex(c)}
 if(q.wildRange)c.hunt.wildRange=q.wildRange.slice()
}
export function contract(c,ctx){
 // An expedition has no scripted rewards or tutorial flags. Never load a
 // field trip as a hunt (or vice versa) and settle it against the wrong bag.
 const h=ctx.expedition
 if(h&&(h.routeCatch!==undefined||h.tutorial!==undefined||h.key!==undefined||h.league!=null))return
 if(ctx.routeCatch!==undefined){
  if(h||ctx.side!=null||ctx.league!=null||ctx.kind!=null)return
  const q=storyline[ctx.main]
  if(!q?.wild||!['catch','catch2'].includes(q.key)||!(q.tracks||q.enemy).includes(ctx.routeCatch)||ctx.replay)return
  const details='There’s '+species[ctx.routeCatch].name+' in the grass. I brought extra Poké Balls. Make the catch and we’ll take your new friend back to Viridian City.'
  return {...q,routeCatch:ctx.routeCatch,enemy:[ctx.routeCatch],closing:'',details,talk:[[0,details]]}
 }
 return ctx.league!=null?leagueFight(c,ctx):ctx.main!=null?chapterFor(c,ctx.main):ctx.side!=null?missionAt(c,requests[ctx.side]):ctx.expedition
}
export const guestFor=(c,q)=>q.ally||(standing(c,'Rescue')>=3&&q.objective==='rescue'?83:null)
export {missionSeed}
export function opponentsFor(c,ctx,q=contract(c,ctx)){
 return lineup(c,ctx,q)
}
// A formation can share a terrain layout with a distant Kanto stop.
// Show where this encounter actually takes place, everywhere it appears.
export function encounterName(q){
 if(q.league!=null)return q.league===4?'Champion’s Court':'Indigo Plateau · '+q.title
 if(q.map>=40||q.tutorial==='duel')return battlefields[q.map].name
 return landmarks[q.place]?.name||battlefields[q.map].name
}
// Lend just enough partners to demonstrate a real recall and send-out.
// These slots live only in the field formation, never in the party or PC.
export function practiceLoans(c){
 const count=Math.max(0,3-c.order.length)
 return [16,19].filter(id=>!c.order.some(i=>c.box[i].id===id)).slice(0,count)
}
// Oak's lesson intro and the field use the same temporary move list.
export const catchPracticePartner=m=>m.id===25||getLearn(m).includes('False Swipe')?
 {...m,moves:['False Swipe',...m.moves.filter(k=>k!=='False Swipe')].slice(0,4)}:m
// A trainer who skipped BOTH catches has no one to cover a throw.
// Oak lends the relay partner in Viridian until the first real catch
// or Badge. It never takes a box slot or determines the encounter.
export const fieldLoan=(c,ctx)=>!!(ctx?.expedition&&c.box.length===1&&!c.badges.length&&missedCatch(c))
export function fieldTeam(c,ctx,q){
 if(ctx.league!=null)return c.league.squad
 const team=party(c)
 if(fieldLoan(c,ctx))team.push({...createMon(16,7),nickname:'Oak’s Pidgey'})
 if(q.tutorial==='relay')for(const id of practiceLoans(c)){
  team.push({...createMon(id,4),nickname:'Oak’s '+species[id].name})
 }
 return team
}
export function battleBriefing(q,stages=q){
 return (q.details||q.talk?.[0][1]||'')+(q.branch?' · '+q.branch:'')+(q.edict?' '+guardianPhases(stages).join(' '):'')
}
export function encounter(c,ctx,difficulty='Standard'){
 const q=contract(c,ctx)
 if(!q)throw Error('Missing mission')
 const script=ctx.main!=null,roaming=!!ctx.expedition
 const seed=mixSeed(missionSeed(c,ctx,q)^0x90a69a2d)
 if(ctx.league!=null&&!leagueMatch(c,ctx))throw Error('That League match is no longer current.')
 let team=fieldTeam(c,ctx,q)
 const foe=opponentsFor(c,ctx,q)
 let bag={...ctx.league!=null?c.league.pack:c.bag}
 if(q.tutorial==='duel'){
  team=[{...team[0],moves:[labMove(team[0].id)]}]
  bag={}
 }else if(q.tutorial&&q.wild){
  // Oak lends Pikachu a practice move in both capture lessons. The
  // underlying partner and its regular Move Reminder stay untouched.
  team=team.map(catchPracticePartner)
  bag={'Poké Ball':12,Potion:4}
 }
 if(q.emergency)bag['Poké Ball']=q.emergency
 if(q.supplies)bag['Great Ball']=Math.min(bagCeiling,(bag['Great Ball']||0)+q.supplies)
 const loan=localBallLoan(q)
 if(loan)bag[loan.name]=Math.min(bagCeiling,(bag[loan.name]||0)+loan.count)
 const arena=q.rematch!=null?rematchCourt(board(q.map),q.rematch):q.map
 const b=battle({team,campaign:true,wildStarts:roaming&&firstOuting(c)?[42,20,75]:null,gym:q.gym,fieldLimit:q.fieldLimit||fieldSize(q.level),enemy:foe,map:arena,difficulty,seed,level:q.level,weather:q.weather||(q.n===0&&script?'Clear':climate(c,q.region,q.place)),
  mode:ctx.league!=null?'League':script?'Story':roaming?'Expedition':q.edict?'Legendary':'Request',label:q.title,bag,
  objective:q.objective,wild:!!q.wild,traveler:q.traveler,barrier:q.barrier,edict:q.edict,firstEdict:!q.trial?.done&&q.trial?.previous,night:night(c),ally:guestFor(c,q),
  tutorial:q.tutorial,desc:battleBriefing(q)})
 b.journeyKey=missionSeed(c,ctx,q)
 b.name=encounterName(q)
 b.place=q.place
 b.region=q.region
 const style=trainerStyle(c,q)
 if(style)b.trainerStyle=style
 if(!ctx.replay)setCatchLimit(c,b)
 if(roaming&&q.trail){
  const target=b.units.find(v=>v.wild&&v.id===q.trail)
  if(target)b.trailUid=target.uid
 }
 return b
}
export const openField=(c,difficulty)=>encounter(c,{main:0},difficulty)
export function captureMessage(c,b,ctx,id){
 if(!ctx||ctx.replay||!contract(c,ctx))return 'Practice catch · Stays in this battle'
 if(b.captured.length>=freeSpaces(c))return boxFull
 const known=c.caught.includes(id)?'Already in your Pokédex':b.captured.some(uid=>unit(b,uid)?.id===id)?'Already caught this battle':'New Pokédex entry'
 const goesTo=c.order.length+b.captured.length>=6?'Will go to storage':'Will join your party'
 return known+' · '+goesTo+(ctx.expedition?' on victory or Run':' on victory')
}
function spentBag(c,b,q){
 const bag={...b.bag}
 // Expiring loan balls are spent before the trainer’s own supply.
 if(q.emergency)bag['Poké Ball']=0
 const loan=localBallLoan(q)
 if(loan){
  if(c.bag[loan.name]===undefined)delete bag[loan.name]
  else bag[loan.name]=Math.min(c.bag[loan.name],bag[loan.name]||0)
 }
 if(q.supplies)bag['Great Ball']=Math.min(c.bag['Great Ball']||0,bag['Great Ball']||0)
 return bag
}
function recruitedPartner(v){
 const m=createMon(v.id,v.level,v.uid,!!v.luminous)
 m.nature=v.nature;m.iv=[...v.iv]
 return m
}
function keepCatches(c,b,q,r){
 for(const uid of b.captured){
  const v=unit(b,uid),m=recruitedPartner(v)
  // A strong catch in an open area can't bypass the Badge limit. Keep its
  // original level in the met record, and equip only moves it can use now.
  if(q.wildRange)m.level=Math.min(m.level,capFor(c))
  // Recover a transformed partner’s real identity at the moment of capture.
  const known=getLearn(m)
  if(m.id!==132)m.moves=[...new Set([...(v.original?.moves||v.moves),...m.moves])].filter(k=>known.includes(k)).slice(0,4)
  m.met={day:c.day,place:q.place,map:q.map,level:v.level,ball:v.caughtIn||''}
  recruit(c,m,r)
 }
}
const emptyReward=()=>({coins:0,xp:0,names:[],gained:[],learned:[],extras:[],growth:[],arrivals:[]})
export function canRun(b,ctx){
 if(!ctx?.expedition||ctx.main!=null||ctx.side!=null||ctx.kind||!b||b.end||b.replacement||b.reward||!b.wild||b.practice||b.objective!=='defeat'||b.mode!=='Expedition')return false
 const u=active(b)
 return !!u?.hp&&!u.side&&!u.npc&&!u.reserve
}
export function returnPlan(c,b,ctx){
 if(!canRun(b,ctx)||b.captured.length>freeSpaces(c)||b.journeyKey!==trailSeed(c))return
 const bag=spentBag(c,b,ctx.expedition)
 const spent=Object.entries(c.bag).map(([k,n])=>[k,n-(bag[k]||0)]).filter(([,n])=>n>0)
 for(const v of spentHolders(b,party(c))){
  const item=spentHeld(v)
  const prior=spent.find(row=>row[0]===item)
  if(prior)prior[1]++
  else spent.push([item,1])
 }
 const caught=b.captured.map(uid=>unit(b,uid))
 const fainted=b.units.filter(v=>!v.side&&!v.npc&&!v.hp&&v.index!=null).length
 const hour=c.hour+1
 const exit=c.entrance&&b.place===c.place&&ctx.expedition.place===c.place&&travelPlan(c,c.entrance,'dig').to
 return {bag,spent,caught,fainted,day:c.day+Math.floor(hour/24),hour:hour%24,...(exit?{exit}:{})}
}
// Commit the return and its report together. A completed return cannot
// be paid or played again after a refresh, even when no catch was made.
export function leaveWild(c,b,ctx,method='run'){
 const plan=returnPlan(c,b,ctx)
 const dig=method==='dig'
 if(!plan||(dig?!plan.exit:method!=='run'))return false
 const r=emptyReward()
 recordSightings(c,b)
 c.bag=plan.bag
 carryHealth(b,party(c))
 keepCatches(c,b,ctx.expedition,r)
 // A catch closes its own trail. Only a completed hunt can earn new clues.
 resolveTrail(c,b,null,plan.caught.map(v=>v.id))
 noteSurvey(c,b,ctx.expedition,r)
 noteFeats(c,b,ctx.expedition,r)
 c.expeditions++;advance(c,1)
 if(dig){setPlace(c,plan.exit);delete c.destination}
 clearFieldStats(b)
 b.end='escaped';b.reward=r;b.reason='Got away safely!'
 const how=dig?'Dug out to '+whereabouts(c).name:'Returned to the trail'
 r.text=how+' after one hour. No prize money, EXP or trail clues.'
 const note=b.label+' · '+(dig?how:'Ran safely')+'.'+(r.names.length?' Caught '+r.names.join(', ')+'.':'')
 record(c,note)
 b.log.unshift(note);b.log.length=Math.min(160,b.log.length)
 return true
}
function blackout(c,r){
 const cost=Math.floor(c.coins/10)
 c.coins-=cost
 advance(c,24-c.hour+7)
 setPlace(c,homeTown(c).id)
 healTeam(c.box)
 r.blackout=cost
 r.text='You returned to '+whereabouts(c).name+' the next morning. Your team recovered. You lost '+cost+' ₽ (10% of your money).'
 record(c,r.text)
}
function grow(c,b,q,r,factor){
 r.xp=Math.ceil(costForLevel(q.level+1)*factor)
 const cap=capFor(c)
 for(const [i,m] of party(c).entries()){
  const u=b.units.find(v=>!v.side&&v.index===i&&!v.npc)
  if(!u||!u.hp)continue
  const xp=r.xp+Math.max(0,q.level-m.level)*12
  const before=m.level,unlocked=getLearn(m),points=skillPoints(m),startXP=m.xp
  const n=levelUp(m,xp,cap)
  const learned=getLearn(m).filter(k=>!unlocked.includes(k))
  const earned=m.level===cap?Array.from({length:n},(_,j)=>costForLevel(before+j)).reduce((sum,a)=>sum+a,0)-startXP:xp
  r.growth.push({index:c.order[i],from:before,xp:Math.max(0,earned),choices:skillPoints(m)-points,moves:learned})
  if(n){
   r.gained.push((m.nickname||species[m.id].name)+' '+m.level)
   for(const k of learned)if(!r.learned.includes(k))r.learned.push(k)
  }
 }
}
function legendary(c,b,q,r){
 const id=q.enemy[0],name=species[id].name
 if(!q.trial.previous){
  add(c,q.trial.gift)
  r.respect=name
  r.extras.push(q.trial.gift)
  r.text=name+' respects you. '+(!c.ending?'After the League, return to win':'Win')+' “'+q.trial.next+'” to earn its trust.'
 }else{
  const m=recruitedPartner(unit(b,b.mark))
  m.luminous=rollShiny(shinyDenominator(id),rng(mixSeed(b.journeyKey^0x27d4eb2f)),completeDex(c)?rng(mixSeed(b.journeyKey^0x63e13597)):null)
  m.met={day:c.day,place:q.place,map:q.map,level:m.level,ball:'',guardian:true}
  recruit(c,m,r);r.guardian=name
  r.text=name+' trusts you and has joined you.'
 }
}
export function settle(c,b,ctx){
 if(b.reward)return b.reward
 if(!b.end)throw Error('Battle is still in progress')
 const r=b.reward=emptyReward()
 const q=contract(c,ctx)
 if(!q||ctx.replay||need(c,q)||b.journeyKey!==missionSeed(c,ctx,q))return r
 if(b.end==='win'&&(b.captured.length>freeSpaces(c)||q.tutorial&&q.wild&&(b.captured.length!==1||b.captured[0]!==b.mark)))return r
 const script=ctx.main!=null,optional=ctx.side!=null,roaming=!!ctx.expedition
 if(q.routeCatch!==undefined){
  const target=unit(b,b.mark)
  if(b.end==='win'&&target?.id===q.routeCatch&&b.tutorial===q.key&&b.captured.length===1&&b.captured[0]===target.uid){
   keepCatches(c,b,q,r)
   if(q.tracks)c.meadowPick=target.id
   c.skipped=c.skipped.filter(n=>n!==q.n)
   r.text=species[target.id].name+' joined you on Route 1. Oak brought you back to Viridian City.'
   record(c,r.text)
  }else r.text='Oak still has practice supplies. You can try the catch again in Viridian City.'
  return r
 }
 if((script||optional)&&complete(c,q))return r
 if(ctx.league!=null&&!leagueMatch(c,ctx))return r
 recordSightings(c,b)
 noteFeats(c,b,q,r)
 if(ctx.league!=null){
  settleLeague(c,b,ctx,r)
  advance(c,2);record(c,b.label+' · '+r.text)
  return r
 }
 const lesson=q.tutorial&&!q.side
 if(!lesson){
  c.bag=spentBag(c,b,q)
  carryHealth(b,party(c))
 }
 const victory=b.end==='win'
 if(!victory){
  if(lesson){
   healTeam(c.box)
   if(q.tutorial!=='duel'){
    r.text='Oak has healed your partners and refilled your practice supplies. Try again or skip this lesson.'
    return r
   }
   r.text='Oak heals both partners. You can take what you learned onto Route 1.'
  }else{
   c.losses++
   if(roaming)c.expeditions++
   blackout(c,r)
   return r
  }
 }
 if(q.tracks)c.meadowPick=unit(b,b.mark).id
 if(script)c.done.push(ctx.main)
 if(optional)c.side.push(ctx.side)
 if(roaming)c.expeditions++
 if(c.focus===q.key){
  if(q.coach!=null)c.focus='gym'+q.coach
  else delete c.focus
 }
 if(victory){
  r.coins=lesson?30:(q.gym||q.edict?150:roaming?35:65)+b.level*3
  c.coins=Math.min(bagCeiling,c.coins+r.coins);c.wins++;c.rank=1+Math.floor(c.wins/2)
  if(q.tutorial==='relay'&&practiceLoans(c).length){
   r.text='Thanks for looking after '+practiceLoans(c).map(id=>species[id].name).join(' and ')+'! Come see me in Viridian if you want to go back for a catch.'
  }
  if(script||optional)rewardMission(c,q,r)
  grow(c,b,q,r,lesson?.6:script?1.5:optional?1:.55)
  keepCatches(c,b,q,r)
  if(roaming){noteHabitat(c,q,r);noteSurvey(c,b,q,r)}
  if(q.trial&&!q.trial.joined)legendary(c,b,q,r)
  const trailMessage=resolveTrail(c,b,ctx.expedition,b.captured.map(uid=>unit(b,uid).id))
  if(trailMessage)r.extras.push(trailMessage)
 }
 if(lesson)advanceLesson(c,q)
 advance(c,lesson?1:roaming?2:3)
 record(c,b.label+' cleared.'+(r.respect?' Earned '+r.respect+'’s respect and received '+q.trial.gift+'.':'')+(r.names.length?' Joined by '+r.names.join(', ')+'.':''))
 return r
}
