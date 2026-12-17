import {rememberTeam} from './trainer.js'
import {berrySpending,spendBerries} from './berries.js'
import {completeDex,recordSightings,guardianTrial} from './collection.js'
import {freshSeed,mixSeed,trailSeed,rareTrail,rareSlotChance,shinyDenominator,rollShiny} from './wild-odds.js'
import {planTrail,resolveTrail} from './trails.js'
import {regions,battlefields} from './boards.js'
import {createMon,wildMon,derive,levelUp,species,ids,costForLevel,getLearn,skillPoints} from './roster.js'
import {openingTeam} from './catalog.js'
import {clamp,skies,rng,choose,items} from './rules.js'
import {battle,alive,unit,active,fieldSize} from './combat.js'
import {storyline,requests,populations,trailGifts,choices,crests,guardianPhases,ending} from './story.js'
import {guideFor,travelHint} from './traversal.js'
export const newCampaign=(seed=freshSeed())=>({
 moveEdition:1,box:openingTeam.map((id,j)=>createMon(id,5,11+j*31)),order:[0,1,2,3],coins:160,
 bag:{'Poké Ball':10,'Great Ball':3,'Ultra Ball':1,Potion:6,'Full Restore':2,Ether:3,Revive:2,'Amber bell':1,'Sailcloth':1},
 seen:[...openingTeam],caught:[...openingTeam],badges:[],done:[],side:[],flags:{},region:0,rank:1,day:1,hour:9,
 bond:{Crown:0,Commons:0,Keepers:0},seed:seed>>>0,log:[],tower:0,arenas:0,visits:[0],wins:0,losses:0,expeditions:0
})
export const party=c=>c.order.map(i=>c.box[i])
export const lastRegion=c=>Math.min(7,c.badges.length)
export const night=c=>c.hour<6||c.hour>=18
export const record=(c,msg)=>{c.log.unshift('Day '+c.day+' · '+msg);if(c.log.length>100)c.log.length=100}
export const add=(c,k,n=1)=>c.bag[k]=(c.bag[k]||0)+n
export const price=(c,k)=>Math.ceil(items[k][1]*(c.bond.Crown>=3?.8:1))
export const climate=(c,r=c.region)=>choose([regions[r].weather,'Clear',regions[r].weather,choose(skies,r+c.day),'Sun',regions[r].weather,'Rain','Clear'],Math.floor(c.hour/4)+c.day*3+r)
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
// A Centre visit can heal every partner without rolling the weather, moving
// a roaming Pokémon, changing a trail, or advancing the encounter seed.
export function healAtCentre(c){
 let count=0
 for(const m of c.box){
  if(m.condition<1)count++
  delete m.condition
 }
 return count
}
export function heal(c,dusk=false){
 healAtCentre(c)
 advance(c,restHours(c,dusk))
 if(!c.bag['Poké Ball'])add(c,'Poké Ball',3)
 record(c,'Rested in '+regions[c.region].town+'.')
}
// The rotating visitor leads rare trails only. Ordinary expeditions
// draw their own leader from the local population.
const habitats=populations.map(list=>({
 regular:list.filter(id=>species[id].rarity<2),
 rare:list.filter(id=>species[id].rarity===2)
}))
export const roamer=(c,r=c.region)=>choose(habitats[r].rare,c.day*6+Math.floor(c.hour/4)+r)
export const need=(c,q)=>{
 if(!q)return 'No quest'
 if(q.region>lastRegion(c))return 'Win the '+crests[q.region-1]+' badge'
 if(q.edict&&!c.badges.includes(q.region))return 'Win the '+crests[q.region]+' badge'
 if(q.gate&&!guideFor(c,q.gate))return travelHint(c,q.gate)
 return ''
}
export function travel(c,to,direct=false){
 if(!regions[to]||to>lastRegion(c)||to===c.region)return
 const old=c.region
 if(!c.visits.includes(to))c.visits.push(to)
 c.region=to
 const fast=guideFor(c,'fly')
 const hops=Math.max(1,Math.abs(to-old))
 advance(c,fast?1:direct?2:hops*2)
 record(c,(fast?'Flew to ':'Arrived at ')+regions[c.region].town+'.')
 return !fast&&rareTrail(c)
}
export function decide(c,k,faction){
 if(!c.done.includes(k)||c.flags[k]||!choices[k]?.[2].some(a=>a[0]===faction))return false
 c.flags[k]=faction;c.bond[faction]+=2
 const line=choices[k][2].find(a=>a[0]===faction)[1]
 record(c,line+' · '+faction+' +2')
 return true
}
// Later contracts remember who received the keys, who escaped, and where the islands landed.
const branches={
 2:{Crown:[5,'A signed passage',58],Keepers:[7,'A hidden channel',54],Commons:[5,'The millers’ boat',39]},
 7:{Crown:[13,'The quartermaster’s shortcut',77],Commons:[11,'One pilot’s debt',61],Keepers:[12,'Tracks in the dark',86]},
 11:{Crown:[18,'The royal archivist',64],Commons:[17,'Assembly in the fen',67],Keepers:[15,'The unmarked shelf',49]},
 15:{Crown:[22,'Two nights of grace',58],Commons:[21,'The open hearing',113],Keepers:[20,'The redacted list',93]},
 19:{Crown:[28,'An envoy from the hospital',113],Commons:[25,'The night shift',68],Keepers:[26,'The cathedral spring',9]},
 23:{Crown:[32,'The stolen blueprints',135],Commons:[31,'Bread for the pilots',59],Keepers:[30,'The caravan road',18]},
 27:{Crown:[37,'The new ward',143],Commons:[35,'Delta crossing',131],Keepers:[36,'Beyond the reef',130]},
 30:{Crown:[39,'The regent’s oath',149],Commons:[39,'Eight witnesses',113],Keepers:[39,'Breaking the gates',3]}
}
export function chapterFor(c,n=c.done.length){
 const q=storyline[n]
 if(!q)return
 const key=[4,8,12,16,20,24,28,31].includes(n)?n===4?2:n-1:null
 const branch=branches[key]?.[c.flags[key]]
 return guardianTrial(c,branch?{...q,map:branch[0],branch:branch[1],ally:branch[2]}:q)
}
function drawGroup(c,options={}){
 const r=c.region,src=habitats[r],rand=rng(mixSeed(trailSeed(c)^0x51c7a0f3))
 const pick=a=>a[Math.floor(rand()*a.length)]
 const level=options.level||clamp(Math.round(party(c).reduce((n,m)=>n+m.level,0)/c.order.length)-1,3,55)
 const enemy=[],size=2+Math.floor(rand()*Math.min(2,c.order.length))
 const rare=options.rare??rareTrail(c),chance=rareSlotChance(r,size)
 if(rare)enemy.push(roamer(c))
 for(let i=enemy.length;i<size;i++){
  // Pick rarity before applying the missing-entry and night preferences.
  // A nearly finished Pokédex must not turn every group into rare species.
  const band=rand()<chance?src.rare:src.regular
  const choices=band.filter(id=>!enemy.includes(id))
  const hidden=choices.filter(i=>!c.caught.includes(i))
  const pool=night(c)?choices.filter(i=>species[i].types.some(t=>['Ghost','Poison','Psychic','Ice'].includes(t))):[]
  const roll=rand()
  enemy.push(pick(hidden.length&&roll<.42?hidden:pool.length&&roll<.76?pool:choices))
 }
 const map=options.map??(r*5+Math.floor(rand()*5))
 return {key:trailSeed(c),region:r,map,level,enemy,rare}
}
// Only the atlas books an outing. Pure previews and simulations spend no
// draws or time. Party changes cannot shift the map, level or population.
const booked=c=>c.hunt?.key===trailSeed(c)&&c.hunt.region===c.region
export function prepareExpedition(c){
 if(!booked(c))c.hunt=drawGroup(c)
 return expedition(c)
}
export function expedition(c,options){
 const h=!options&&booked(c)?c.hunt:drawGroup(c,options)
 const {region,map,level,rare}=h,enemy=h.enemy.slice()
 const q={title:(rare?'Rare trail · ':'Wilds · ')+battlefields[map].name,region,map,objective:'defeat',wild:true,level,enemy,rare,weather:climate(c),supplies:c.bond.Keepers>=3?2:0,
  details:rare?'Tracks lead to a wandering '+species[enemy[0]].name+'.':'Follow the fresh tracks into the wild.'}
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
 if(!q||booked(c)&&c.hunt.revealed)return
 const {region,map,level,rare}=q,enemy=q.enemy.slice()
 if(q.replaced)enemy[enemy.length-1]=q.replaced
 c.hunt={key:trailSeed(c),region,map,level,rare,enemy,revealed:q.enemy.at(-1),charm:completeDex(c)}
}
export const contract=(c,ctx)=>ctx.main!=null?chapterFor(c,ctx.main):ctx.side!=null?guardianTrial(c,requests[ctx.side]):ctx.expedition
export const guestFor=(c,q)=>q.ally||(c.bond.Commons>=3&&q.objective==='rescue'?83:null)
const encounterKey=(c,ctx,q)=>ctx.expedition?trailSeed(c):mixSeed(c.seed^(ctx.main!=null?0x3ac415f9:0xf61424e3)^q.n)
// A few trainers demonstrate the new timings with moves their Pokémon
// have actually learned. Preserve signatures, inexpensive attacks, the
// Tower draft and all wild encounter rolls.
const trainerMoves={6:[2,'Blast Burn'],9:[3,'Skull Bash'],83:[1,'Sky Attack'],84:[3,'Sky Attack'],130:[2,'Hyper Beam'],137:[2,'Hyper Beam'],143:[2,'Giga Impact']}
// Leave Thunder to Zapdos. Electrode exposes itself after Hyper Beam,
// while Magneton can soften a target for either special attack.
const guardianMoves={current:{101:[0,'Hyper Beam'],82:[1,'Metal Sound']}}
export function opponentsFor(c,ctx,q=contract(c,ctx)){
 const roaming=!!ctx.expedition
 const opening=roaming?null:q.openingMoves||guardianMoves[q.edict]
 // A battle, its opponents and their colors use separate streams. Reopening
 // the briefing or retrying the same field replays the same encounter.
 const key=encounterKey(c,ctx,q)
 const rand=rng(mixSeed(key^0xb6538073))
 const palette=rng(mixSeed(key^0x27d4eb2f))
 const charm=q.charm??completeDex(c)
 const bonus=charm?rng(mixSeed(key^0x63e13597)):null
 return q.enemy.map((id,j)=>{
  // Keep every natural roll unchanged. A tracked substitution has its
  // own stable traits and palette, independent of the Pokémon it replaced.
  const identity=mixSeed(key^Math.imul(id,0x632be5ab)^Math.imul(j+1,0x78d4f267))
  const sub=q.replaced&&j===q.enemy.length-1
  const traits=sub?rng(mixSeed(identity^0xb6538073)):rand
  const lv=ctx.main===0?3:clamp(q.level+(q.gym&&j===q.enemy.length-1?1:0)+(roaming?Math.floor(traits()*4)-1:0),1,55)
  const shiny=!!q.wild&&rollShiny(shinyDenominator(id,!!q.rare&&j===0,q.eventSpecies===id),
   sub?rng(mixSeed(identity^0x27d4eb2f)):palette,sub&&charm?rng(mixSeed(identity^0x63e13597)):bonus)
  const m=ctx.main===0?createMon(id,lv,j*31+101,shiny):
   q.wild||q.edict&&j===0?wildMon(id,lv,traits(),shiny,roaming?mixSeed(identity^0xd83a7fa9)/4294967296:null):createMon(id,lv,Math.floor(rand()*9999))
  if(q.gym){m.held=choose(['Fang bead','Iron band','Dawn ribbon','Amber bell'],j);m.skills=lv>=12?[0,3,4]:[0]}
  const preset=opening?.[id]||(!q.wild&&!roaming&&!q.edict&&trainerMoves[id])
  if(preset){
   const [slot,name]=preset
   if(getLearn(m).includes(name)&&!m.moves.includes(name))m.moves[slot]=name
  }
  return m
 })
}
export function encounter(c,ctx,difficulty='Standard'){
 const q=contract(c,ctx)
 if(!q)throw Error('Missing mission')
 const script=ctx.main!=null,roaming=!!ctx.expedition
 const seed=mixSeed(encounterKey(c,ctx,q)^0x90a69a2d)
 const team=party(c),foe=opponentsFor(c,ctx,q)
 const bag={...c.bag}
 if(q.supplies)bag['Great Ball']=(bag['Great Ball']||0)+q.supplies
 const b=battle({team,gym:q.gym,fieldLimit:fieldSize(q.level),enemy:foe,map:q.map,difficulty,seed,level:q.level,weather:q.weather||(q.n===0&&script?'Clear':climate(c,q.region)),
  mode:script?'Story':roaming?'Expedition':q.edict?'Sanctuary':'Request',label:ctx.main===0?battlefields[0].name:q.title,bag,
  objective:q.objective,wild:!!q.wild,traveler:q.traveler,barrier:q.barrier,edict:q.edict,night:night(c),ally:guestFor(c,q),
  desc:ctx.main===0?'The river has started running uphill. A wounded courier needs a path across Sunbrook Bridge. Clear the crossing by defeating or catching the wild Pokémon.':(q.details||q.talk?.[0][1]||'')+(q.branch?' · '+q.branch:'')+(q.edict?' '+guardianPhases(q).join(' '):'')})
 if(q.trial?.previous&&!q.trial.done)b.firstEdict=q.trial.previous
 if(roaming&&q.trail){
  const target=b.units.find(v=>v.wild&&v.id===q.trail)
  if(target)b.trailUid=target.uid
 }
 return b
}
export const openField=(c,difficulty)=>encounter(c,{main:0},difficulty)
export function captureMessage(c,b,ctx,id){
 if(!ctx||!contract(c,ctx))return 'Practice catch · Stays in this battle'
 const known=c.caught.includes(id)?'Already in your Pokédex':b.captured.some(uid=>unit(b,uid)?.id===id)?'Already caught this battle':'New Pokédex entry'
 const goesTo=c.order.length+b.captured.length>=6?'Will go to storage':'Will join your party'
 return known+' · '+goesTo+(ctx.expedition?' on victory or Run':' on victory')
}
export function register(c,id){
 if(!c.caught.includes(id))c.caught.push(id)
 if(!c.seen.includes(id))c.seen.push(id)
}
function recruit(c,m,r){
 r.arrivals.push({index:c.box.length,first:!c.caught.includes(m.id)})
 c.box.push(m);register(c,m.id)
 r.names.push((m.luminous?'✦ ':'')+species[m.id].name)
 if(c.order.length<6)c.order.push(c.box.length-1)
}
function spentBag(c,b,q){
 const bag={...b.bag}
 // Expiring loan balls are spent before the trainer’s own supply.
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
  // A suspended hunt can predate newer level-up lists. Keep the four
  // moves that partner arrived with. Never copy a temporary Transform.
  const known=getLearn(m)
  if(m.id!==132)m.moves=[...new Set([...(v.original?.moves||v.moves),...m.moves])].slice(0,4)
  const earlier=m.moves.filter(k=>!known.includes(k))
  if(earlier.length)m.legacy=earlier
  m.met={day:c.day,map:q.map,level:v.level,ball:v.caughtIn||''}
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
 if(!canRun(b,ctx))return
 const bag=spentBag(c,b,ctx.expedition)
 const spent=Object.entries(c.bag).map(([k,n])=>[k,n-(bag[k]||0)]).filter(([,n])=>n>0)
 for(const v of berrySpending(b,party(c))){
  const prior=spent.find(row=>row[0]===v.berryUsed)
  if(prior)prior[1]++
  else spent.push([v.berryUsed,1])
 }
 const caught=b.captured.map(uid=>unit(b,uid))
 const fainted=b.units.filter(v=>!v.side&&!v.npc&&!v.hp&&v.index!=null).length
 const hour=c.hour+1
 return {bag,spent,caught,fainted,day:c.day+Math.floor(hour/24),hour:hour%24}
}
// Commit the return and its report together. A completed return cannot
// be paid or played again after a refresh, even when no catch was made.
export function leaveWild(c,b,ctx){
 const plan=returnPlan(c,b,ctx)
 if(!plan)return false
 const r=emptyReward()
 recordSightings(c,b)
 c.bag=plan.bag
 spendBerries(b,party(c))
 for(const v of b.units){
  if(v.side||v.npc||v.index==null||!v.deployed)continue
  const m=c.box[c.order[v.index]]
  if(m)m.condition=Math.max(1,v.hp)/v.max
 }
 keepCatches(c,b,ctx.expedition,r)
 // A catch closes its own trail. Only a completed hunt can earn new clues.
 resolveTrail(c,b,null,plan.caught.map(v=>v.id))
 c.expeditions++;advance(c,1)
 b.end='escaped';b.reward=r;b.reason='Got away safely!'
 r.text='Returned to town after one hour. No prize money, EXP or trail clues.'
 const note=b.label+' · Ran safely.'+(r.names.length?' Caught '+r.names.join(', ')+'.':'')
 record(c,note)
 b.log.unshift(note);b.log.length=Math.min(160,b.log.length)
 return true
}
export function settle(c,b,ctx){
 if(b.reward)return b.reward
 if(!b.end)throw Error('Battle is still in progress')
 const r=b.reward=emptyReward()
 const q=contract(c,ctx)
 if(!q)return r
 recordSightings(c,b)
 if(b.end!=='win'){c.losses++;return r}
 const script=ctx.main!=null,optional=ctx.side!=null,roaming=!!ctx.expedition
 if(script&&c.done.includes(ctx.main)||optional&&c.side.includes(ctx.side))return r
 if(script)c.done.push(ctx.main)
 if(optional)c.side.push(ctx.side)
 if(roaming)c.expeditions++
 c.bag=spentBag(c,b,q)
 spendBerries(b,party(c))
 r.coins=(q.gym||q.edict?150:roaming?35:65)+b.level*3
 r.xp=Math.ceil(costForLevel(q.level+1)*(script?1:optional?.54:.37))
 c.coins+=r.coins;c.wins++;c.rank=1+Math.floor(c.wins/2)
 for(const [i,m] of party(c).entries()){
  const u=b.units.find(v=>!v.side&&v.index===i&&!v.npc)
  if(!u)continue
  const xp=r.xp+Math.max(0,q.level-m.level)*12
  const before=m.level,unlocked=getLearn(m),points=skillPoints(m),startXP=m.xp
  const n=levelUp(m,xp)
  const learned=getLearn(m).filter(k=>!unlocked.includes(k))
  const earned=m.level===55?Array.from({length:n},(_,j)=>costForLevel(before+j)).reduce((sum,a)=>sum+a,0)-startXP:xp
  r.growth.push({index:c.order[i],from:before,xp:Math.max(0,earned),choices:skillPoints(m)-points,moves:learned})
  m.condition=clamp(u.hp/u.max+.48,.5,1)
  if(n){
   const s=species[m.id]
   r.gained.push((m.nickname||s.name)+' '+m.level)
   for(const k of learned)if(!r.learned.includes(k))r.learned.push(k)
  }
 }
 keepCatches(c,b,q,r)
 if(q.trial&&!q.trial.joined){
  const id=q.enemy[0],name=species[id].name
  if(!q.trial.previous){
   add(c,q.trial.gift)
   r.respect=name
   r.extras.push(q.trial.gift)
   r.text=name+' respects you. Win “'+q.trial.next+'” to earn its trust.'
  }else{
   // The battle never previews a shiny that cannot yet join. Settle is
   // idempotent, so reloads and a replay of either victory give no reroll.
   const m=recruitedPartner(unit(b,b.mark))
   m.luminous=rollShiny(shinyDenominator(id),rng(mixSeed(encounterKey(c,ctx,q)^0x27d4eb2f)))
   m.met={day:c.day,map:q.map,level:m.level,ball:'',guardian:true}
   recruit(c,m,r);r.guardian=name
   r.text=name+' trusts you and has joined you.'
  }
 }
 const trailMessage=resolveTrail(c,b,ctx.expedition,b.captured.map(uid=>unit(b,uid).id))
 if(trailMessage)r.extras.push(trailMessage)
 if(q.gym){
  if(!c.badges.includes(q.region))c.badges.push(q.region)
  r.badge=crests[q.region]
  let gift=trailGifts[q.region];add(c,gift);r.extras.push(gift)
  healAtCentre(c)
 }
 if(optional){
  const faction=choose(['Commons','Keepers','Crown'],q.n)
  c.bond[faction]++;r.extras.push(faction+' +1')
  const gift=q.gate?trailGifts[q.region]:q.edict?'Ultra Ball':'Great Ball'
  add(c,gift);r.extras.push(gift)
 }
 if(script&&ctx.main===0){add(c,'Great Ball',2);r.extras.push('2 Great Balls')}
 advance(c,roaming?2:3)
 record(c,b.label+' cleared.'+(r.respect?' Earned '+r.respect+'’s respect and received '+q.trial.gift+'.':'')+(r.names.length?' Joined by '+r.names.join(', ')+'.':''))
 if(ctx.main===31){c.ending=ending(c);rememberTeam(c)}
 return r
}

