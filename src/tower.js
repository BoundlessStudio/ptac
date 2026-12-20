import {freeSpaces,setCatchLimit,rewardSpace} from './capacity.js'
// One run owns everything on the ascent. Only the entry ledger, best floor
// and the single prize cross into the campaign. Never advance the wild seed.
import {battlefields} from './boards.js'
import {party,record,register,contract} from './campaign.js'
import {completeDex,guardians} from './collection.js'
import {createMon,derive,getLearn,species,trainerGear,wildMon} from './roster.js'
import {mixSeed,rollShiny,shinyDenominator} from './wild-odds.js'
import {rng} from './rules.js'

export const towerLevel=25,towerCost=50,towerPurse=600
export const towerStock={Potion:2,Revive:1,Ether:1,'Full Restore':1}
export const towerFloors=[
 // The opening stretch faces two opponents at a time. Each guardian occupies slot one.
 {map:0, objective:'defeat',weather:'Clear',level:14,count:2,pool:[20,17,47,12,22,30,33,70]},
 {map:6, objective:'control',weather:'Rain',level:14,count:2,pool:[8,61,86,116,90,72,54,119]},
 {map:11,objective:'guard',weather:'Clear',level:15,count:2,pool:[75,51,95,105,111,28,138,140]},
 {map:19,objective:'boss',weather:'Snow',level:16,count:2,pool:[122,36,35,96,64],guardian:151,edict:'echo'},
 {map:27,objective:'block',weather:'Snow',level:16,count:2,pool:[124,87,131,91,86,134]},
 {map:21,objective:'siege',weather:'Sun',level:17,count:2,pool:[126,59,6,68,78,38,136,107]},
 {map:18,objective:'duel',weather:'Clear',level:18,count:2,pool:[94,89,65,97,49,24,93,103]},
 {map:34,objective:'boss',weather:'Clear',level:18,count:2,pool:[142,101,26,82,125,22],guardian:145,edict:'storm'},
 {map:31,objective:'escort',weather:'Clear',level:19,count:3,pool:[130,123,149,18,142,85,42,83]},
 {map:29,objective:'control',weather:'Rain',level:20,count:3,pool:[9,131,121,134,124,91,80,62,73]},
 {map:37,objective:'duel',weather:'Clear',level:21,count:3,pool:[149,3,6,9,143,113,65,68,135]},
 {map:39,objective:'boss',weather:'Snow',level:22,count:3,pool:[94,65,149,121,103,97,122],guardian:150,edict:'mirror'}
]
const available=id=>!!species[id]&&!guardians.includes(id)
// Give every draw a mix of types, a way to heal and a sturdy front line.
export const rentalPools=[
 [36,45,73,113,65], [31,34,68,76,95,112,115,143],
 [6,38,59,78,85,126,136,142], [9,62,80,87,91,121,130,131,134,139,141],
 [3,26,71,82,101,103,125,135], [12,18,47,55,89,94,97,107,123,127,149]
]
// Selected Tower defenders need an answer to Levitate and the three
// absorbing abilities. Recruits keep the moves while climbing.
const coverage={
 8:['Surf','Icy Wind','Whirlpool','Bubble'],
 9:['Hydro Pump','Surf','Water Gun','Ice Beam'],
 28:['Fault line','Smack Down','Mud Shot','Slash'],
 34:['Earthquake','Mud Shot','Poison Tail','Brick Break'],
 38:['Fire Spin','Sunny Day','Snarl','Ember'],
 55:['Water Pulse','Water Gun','Whirlpool','Confusion'],
 78:['Ember','Flame Wheel','Mystical Fire','Stomp'],
 90:['Water Gun','Ferry','Surf','Icy Wind'],
 93:['Shadow Ball','Acid Spray','Shadow Sneak','Will-O-Wisp'],
 101:['Thunder','Volt Switch','Swift','Thunder Shock'],
 111:['Horn Attack','Rock Wall','Smack Down','Mud Shot'],
 116:['Water Gun','Surf','Icy Wind','Whirlpool'],
 126:['Flamethrower','Ember','Thunder Punch','Fire Punch'],
 134:['Ferry','Hydro Pump','Icy Wind','Bubble'],
 136:['Flame Charge','Bite','Sunny Day','Fire Fang']
}
export const loanMoves={
 ...coverage,
 135:['Thunderbolt','Shadow Ball','Trailblaze','Quick Attack'],
 94:['Shadow Sneak','Shadow Ball','Hypnosis','Thunderbolt'],
 131:['Ferry','Surf','Ice Beam','Disarming Voice'],
 6:['Flamethrower','Fly','Slash','Fire Fang'],
 113:['Soft-Boiled','Swift','Sing','Disarming Voice'],
 68:['Rock Smash','Seismic Toss','Ice Punch','Karate Chop'],
 143:['Rest','Body Slam','Ice Punch','Tackle']
}
const draw=(pool,random)=>pool[Math.floor(random()*pool.length)]
function sample(pool,n,random){
 const rest=pool.filter(available)
 return Array.from({length:n},()=>rest.splice(Math.floor(random()*rest.length),1)[0])
}
function floorSeed(run,n,salt){
 return mixSeed(run.seed^Math.imul(n+1,0x9e3779b9)^salt)
}
export function towerStage(run,n=run.n){
 const {map,objective,weather,level,count,pool,guardian,edict}=towerFloors[n]
 const foes=sample(pool,count-Number(!!guardian),rng(floorSeed(run,n,0xb9e32d91)))
 if(guardian)foes.unshift(guardian)
 return {title:'Floor '+(n+1)+' · '+battlefields[map].name,map,objective,weather,level,foes,edict,
  difficulty:n<3?'Relaxed':n<8?'Standard':'Expert',seed:floorSeed(run,n,0x27dd0d21)}
}
export const towerFee=c=>c.towerEntry?towerCost:0
export const towerSeed=(c,attempt)=>mixSeed(c.seed^Math.imul(attempt,0xa5b35705)^0x18da47ce)
export function towerDraft(c){
 const attempt=(c.towerEntry?.id||0)+1
 const seed=towerSeed(c,attempt)
 return {kind:'tower',format:2,phase:'draft',n:0,limit:towerFloors.length,attempt,seed,charm:completeDex(c),
  squad:[],pack:{...towerStock},locker:[],gifts:[]}
}
// The pair (floor, slot) identifies an individual, even for identical species.
// The entire opposing party can be reconstructed without copying field effects.
function trained(m,floor,slot){
 return {...m,level:towerLevel,bond:50,condition:1,held:'',skills:m.id===113?[0,2,4,6]:[1,2,5,7],floor,slot}
}
export function rentalsFor(run){
 const random=rng(mixSeed(run.seed^0x3a1ec8d1))
 const ids=sample(rentalPools.map(pool=>draw(pool,random)),6,random)
 return ids.map((id,i)=>{
  const m=wildMon(id,towerLevel,random())
  if(loanMoves[id])m.moves=loanMoves[id].slice()
  return trained(m,0,i)
 })
}
export function opponentsAt(run,n=run.n){
 const stage=towerStage(run,n)
 return stage.foes.map((id,i)=>{
  const seed=floorSeed(run,n,Math.imul(i+1,0x1b873593))
  const shiny=available(id)&&rollShiny(shinyDenominator(id),rng(mixSeed(seed^0x382d174a)),run.charm?rng(mixSeed(seed^0x7954ad8b)):null)
  const m=wildMon(id,stage.level,rng(mixSeed(seed))(),shiny)
  // Floor 8 already has lightning strikes. Give the guardian speed control
  // instead of stacking two instant area attacks with the storm.
  if(stage.edict==='storm'&&id===145)m.moves=['Storm Call','Thunder Wave','Thunder Shock','Drill Peck']
  if(id===143||coverage[id])m.moves=loanMoves[id].slice()
  if(stage.difficulty==='Expert')m.held=trainerGear(m,['Muscle Band','Eviolite','Choice Scarf'][i%3])
  return m
 })
}
export function pickRental(run,slot){
 if(run.phase!=='draft'||!Number.isInteger(slot)||slot<0||slot>5)return false
 const i=run.squad.findIndex(m=>m.slot===slot)
 if(i>=0)run.squad.splice(i,1)
 else if(run.squad.length<2)run.squad.push(rentalsFor(run)[slot])
 else return false
 return true
}
export function beginTower(c,run){
 if(!c.ending||c.league||!run)return false
 const draft=towerDraft(c)
 if(c.towerEntry?.closed===false||run.phase!=='preview'||run.attempt!==draft.attempt||run.seed!==draft.seed||run.squad.length!==2||c.coins<towerFee(c))return false
 for(const m of run.squad)if(!pickRental(draft,m.slot))return false
 if(draft.squad.length!==2)return false
 c.coins-=towerFee(c)
 c.towerEntry={id:draft.attempt,cleared:0,closed:false}
 Object.assign(run,draft,{phase:'ready'})
 return true
}
export function activeTower(c,run){
 const entry=c.towerEntry
 return !!c.ending&&!c.league&&!!entry&&!entry.closed&&run?.kind==='tower'&&run.format===2&&entry.id===run.attempt&&entry.cleared===run.n&&run.seed===towerSeed(c,entry.id)
}
export function leaveTower(c,run){
 if(!activeTower(c,run))return false
 c.towerEntry.closed=true
 return true
}
export function swapTower(run,a,b){
 if(!['ready','preview'].includes(run.phase)||!Number.isInteger(a)||!Number.isInteger(b)||a===b)return false
 const team=run.squad
 if(!team[a]?.condition||!team[b]?.condition)return false
 const temp=team[a]
 team[a]=team[b];team[b]=temp
 return true
}
export const supplyFloors=[3,6,9]
export function suppliesAt(run,floor=run.n){
 if(!supplyFloors.includes(floor))return []
 const random=rng(floorSeed(run,floor-1,0x56fb119d))
 return [draw(['Shell Bell','Leftovers'],random),draw(['Focus Sash','Sitrus Berry','Lum Berry'],random),'Revive']
}
export function takeSupply(run,index){
 if(run.phase!=='supply'||!Number.isInteger(index)||run.gifts.length!==supplyFloors.indexOf(run.n))return false
 const item=suppliesAt(run)[index]
 if(!item)return false
 run.gifts.push(item)
 if(item==='Revive')run.pack.Revive++
 else run.locker.push(item)
 delete run.choice
 run.phase='ready'
 return true
}
export function towerEquip(run,index,slot){
 if(run.phase!=='ready'||!Number.isInteger(index)||!Number.isInteger(slot))return false
 const m=run.squad[index],item=slot===-1?'':run.locker[slot]
 if(!m||item===undefined||item===m.held)return false
 if(slot!==-1)run.locker.splice(slot,1)
 if(m.held)run.locker.push(m.held)
 m.held=item
 return true
}
export function campHeal(run,index,item){
 if(run.kind!=='tower'||run.phase!=='ready'||!run.n||!Number.isInteger(index)||!(run.pack[item]>0))return false
 const m=run.squad[index]
 if(!m||m.condition==null||m.condition>=1)return false
 if(item==='Revive'&&m.condition===0)m.condition=.5
 else if(item==='Full Restore'&&m.condition>0)m.condition=1
 else if(item==='Potion'&&m.condition>0)m.condition=Math.min(1,m.condition+32/derive(m).max)
 else return false
 run.pack[item]--
 return true
}
export function towerVictory(c,b,run){
 // b.reward guards a settled field. The ledger also guards a second copy
 // of the same battle and an abandoned run from a previous attempt.
 if(!activeTower(c,run)||run.phase!=='ready')return {text:'This floor has already been settled.'}
 if(b.end!=='win'){
  leaveTower(c,run)
  return {text:'Tower run ended. Best floor · '+c.tower}
 }
 const next=structuredClone(run)
 next.n++
 next.pack={...b.bag}
 let index=0
 for(const m of next.squad){
  if(m.condition){
   const k=index++,v=b.units.find(u=>!u.side&&!u.npc&&u.index===k)
   m.condition=v?v.hp/v.max:0
   if(v&&v.held==='')m.held=''
  }
  if(next.n===8)m.condition=Math.min(1,m.condition+.5)
 }
 c.towerEntry.cleared=next.n
 c.tower=Math.max(c.tower,next.n)
 next.phase='recruit'
 const refund=next.n===4&&run.attempt>1
 if(refund)c.coins+=towerCost
 const text=refund?'Entry refunded · +'+towerCost+' ₽. ':next.n===8?'Everyone recovered 50% of max HP, including fainted Pokémon. ':
  next.n===next.limit?'All twelve floors cleared! Choose your final team before claiming a prize. ':''
 return {text:text+'You can recruit one opponent at full HP or skip.',next}
}
export function offersFor(run){
 if(run.phase!=='recruit')return []
 return opponentsAt(run,run.n-1).map((m,i)=>trained(m,run.n,i)).filter(m=>available(m.id))
}
export function originalMember(run,m){
 if(!m||!available(m.id)||!Number.isInteger(m.floor)||m.floor<0||m.floor>Math.min(run.n,towerFloors.length)||!Number.isInteger(m.slot))return
 if(!m.floor)return rentalsFor(run)[m.slot]
 const rival=opponentsAt(run,m.floor-1)[m.slot]
 if(rival&&available(rival.id))return trained(rival,m.floor,m.slot)
}
export function recruitTower(run,slot,replace){
 if(run.phase!=='recruit'||!Number.isInteger(slot))return false
 if(slot!==-1){
  const m=offersFor(run).find(v=>v.slot===slot)
  if(!m||run.squad.some(v=>v.floor===run.n))return false
  if(run.squad.length===6){
   if(!Number.isInteger(replace)||!run.squad[replace])return false
   const old=run.squad[replace]
   if(old.held)run.locker.push(old.held)
   run.squad[replace]=m
  }else if(run.squad.length<6&&replace==null)run.squad.push(m)
  else return false
 }else if(replace!=null)return false
 delete run.choice;delete run.replace;delete run.comparing
 run.phase=run.n===run.limit?'prize':supplyFloors.includes(run.n)?'supply':'ready'
 return true
}
export function canKeep(run,m){
 if(run.phase!=='prize'||run.n!==towerFloors.length||!m?.floor||!run.squad.includes(m))return false
 const rival=originalMember(run,m)
 return rival?.id===m.id&&rival.luminous===m.luminous
}
export function campaignPartner(c,run,index){
 const m=run.squad[index]
 if(!Number.isInteger(index)||!canKeep(run,m))return
 const level=Math.round(party(c).reduce((n,v)=>n+v.level,0)/c.order.length)
 // Rebuild from the original encounter. No borrowed moves, boosts, damage,
 // training, held items or Tower metadata go into a campaign partner.
 const original=opponentsAt(run,m.floor-1)[m.slot]
 const partner=createMon(original.id,level,0,original.luminous)
 partner.iv=original.iv.slice()
 partner.nature=original.nature
 const legal=getLearn(partner)
 partner.moves=[...new Set([...original.moves.filter(k=>legal.includes(k)),...legal])].slice(0,4)
 partner.met={day:c.day,map:towerFloors[m.floor-1].map,level,ball:'',tower:m.floor}
 return partner
}
// A suspended expedition or pending one-time prize owns its last space.
export function roomForPrize(c,resume){
 let held=0
 if(resume?.b&&!resume.b.reward&&!resume.ctx?.replay){
  held=Math.max(resume.b.captured.length,rewardSpace(contract(c,resume.ctx)))
 }
 return freeSpaces(c)>held
}
export function claimTower(c,run,index,resume){
 if(!activeTower(c,run)||run.phase!=='prize'||run.n!==towerFloors.length||!Number.isInteger(index))return
 let text
 if(index===-1){
  c.coins+=towerPurse
  text='Battle Tower cleared! +'+towerPurse+' ₽'
 }else{
  const m=campaignPartner(c,run,index)
  if(!m||!roomForPrize(c,resume))return
  const position=c.box.length,inParty=c.order.length<6
  c.box.push(m)
  if(resume?.ctx?.expedition)setCatchLimit(c,resume.b)
  if(inParty)c.order.push(position)
  register(c,m.id)
  text='Battle Tower cleared! '+(m.luminous?'Shiny ':'')+species[m.id].name+' joined at Lv. '+m.level+' · '+(inParty?'Party':'PC Storage')
 }
 leaveTower(c,run)
 delete run.choice
 run.phase='claimed'
 record(c,text)
 return text
}
