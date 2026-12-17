import {spendBerries} from './berries.js'
import {riverMap,riverOrder} from './lesson.js'
import {loanMoves as rentalMoves,towerDraft,towerStage,opponentsAt,towerVictory} from './tower.js'
import {battlefields} from './boards.js'
import {fieldSize,battle} from './combat.js'
import {cast,bosses} from './story.js'
import {ids,createMon} from './roster.js'
import {party,record} from './campaign.js'
import {rng,choose} from './rules.js'
export const difficulties=['Relaxed','Standard','Expert']
export const skirmishLevels=[1,5,10,15,20,25,30,35,40,45,50,55]
export const modes={
 campaign:['BookOpen','Story campaign','Eight kingdoms, eight badges and a river running uphill.'],
 skirmish:['Swords','Skirmish','Choose both teams, weather and victory conditions.'],
 tournament:['Trophy','Trainer tournament','Win four rounds against progressively stronger trainers.'],
 wild:['Compass','Wild expeditions','Win or use Run to keep your catches.'],
 tower:['Castle','Battle Tower','Draft two rentals and recruit rivals across twelve floors. A guardian awaits every fourth floor.'],
 editor:['Brush','Battlefield editor','Sculpt terrain, set starting tiles and test your own scenario.'],
 sandbox:['FlaskConical','Sandbox','All 151 partners, unlimited items and energy, and optional control of both sides.'],
 gym:['Medal','Gym rematch','A level-matched return to a cleared Gym.']
}
export const chooseIds=(n,seed)=>{const rand=rng(seed),pool=ids.slice();return Array.from({length:n},()=>pool.splice(Math.floor(rand()*pool.length),1)[0])}
const rentals=[9,25,131,6,113,68]
function rentalPartner(id,j){
 const m=createMon(id,25,j*19+15)
 if(rentalMoves[id])m.moves=[...rentalMoves[id]]
 return {...m,bond:50,held:'Dawn ribbon',skills:id===113?[0,2,4,6]:[1,2,5,7],condition:1}
}
export function setup(kind,difficulty='Standard',map=0){
 const sandbox=kind==='sandbox'
 return {kind,map,objective:sandbox?'defeat':'duel',weather:'Clear',night:false,level:25,difficulty,wild:sandbox,manual:sandbox,
 teams:sandbox?[[9,25,131,6],[3,95,143,94]]:[[25,6,9],[143,94,95]],custom:{},seed:2187}
}
export const riverSetup=()=>({...setup('sandbox'),lesson:true,teams:[[9,25,131,6],[3,143,55,94]]})
const scale=(m,level)=>({...structuredClone(m),level,xp:0,condition:1})
export function roster(opts,side){
 return opts.teams[side].map((id,j)=>{
  let m=opts.custom[side+'-'+j]||createMon(id,opts.level,opts.seed%107+j*32+side)
  return scale(m,opts.level)
 })
}
export function customBattle(opts){
 const sandbox=opts.kind==='sandbox'
 const map=opts.lesson?riverMap():opts.map
 const first=opts.teams[1][0]
 const edict=Object.keys(bosses).find(k=>bosses[k][0]===first)||'mirror'
 return battle({map,gym:opts.kind==='gym',fieldLimit:sandbox||opts.edit?0:fieldSize(opts.level),lessonOrder:opts.lesson?riverOrder:null,label:opts.lesson?'River lesson':undefined,team:roster(opts,0),enemy:roster(opts,1),level:opts.level,objective:opts.objective,edict,
  weather:opts.weather,night:opts.night,seed:opts.seed,difficulty:opts.difficulty,mode:opts.edit?'Editor test':modes[opts.kind][1],
  wild:opts.wild||opts.objective==='capture',manual:sandbox&&opts.manual,practice:sandbox,goal:map?.goal,
  desc:sandbox?'The flask opens sandbox controls. Practice items and energy replenish automatically.':opts.edit?'Custom battlefield. Leave the test to keep editing.':'Custom skirmish. Campaign inventory and experience stay separate.'})
}
const circuits=[
 [0,1,'Clear',[12,70,114,2]], [1,8,'Rain',[55,82,131,135,9]],
 [4,22,'Sun',[78,103,38,6,59]], [9,38,'Clear',[143,65,94,149,113,25]]
]
export function newRun(c,kind,rental=false){
 if(kind==='tower')return towerDraft(c)
 const squad=rental?rentals.map(rentalPartner):party(c).map(m=>scale(m,25))
 return {kind,n:0,rental,squad,pack:{Potion:4,Revive:2,Ether:2,'Full Restore':2},record:0,recoveries:2,limit:circuits.length}
}
export function leadPartner(run,index){
 if(run?.kind!=='tournament')return false
 if(!Number.isInteger(index)||index<1||!run?.squad[index]||run.squad[index].condition===0)return false
 run.squad.unshift(run.squad.splice(index,1)[0])
 return true
}
export function stageFor(run){
 if(run.kind==='tower')return towerStage(run)
 const n=run.n,[speaker,map,weather,foes]=circuits[n]
 const title=['Qualifiers','Quarterfinal','Semifinal','Final'][n]+' · '+cast[speaker][0]
 return {title,map,speaker,level:20+n*2,weather,foes,objective:'duel',difficulty:n===0?'Relaxed':n===1?'Standard':'Expert'}
}
export function runBattle(run){
 const tower=run.kind==='tower'
 if(tower&&!['ready','preview'].includes(run.phase))throw Error('Finish your Tower choices first.')
 const round=stageFor(run)
 const team=run.squad.filter(m=>m.condition!==0).map(m=>({...m}))
 const enemy=tower?opponentsAt(run):round.foes.map((id,i)=>{
  const m=createMon(id,round.level,34*id+i)
  if(round.difficulty==='Expert')m.held=choose(['Fang bead','Iron band','Dawn ribbon'],i)
  return m
 })
 return battle({map:round.map,fieldLimit:fieldSize(round.level),team,enemy,level:round.level,objective:round.objective,edict:round.edict,weather:round.weather,
  seed:round.seed??2486+run.n,difficulty:round.difficulty,mode:modes[run.kind][1],label:round.title,bag:tower?run.pack:{Potion:3,Revive:1,Ether:1},wild:false,
  desc:tower?'HP carries over. Recruit one opponent after a win. Supplies on floors 3, 6 and 9. Half recovery on floor 8.':'Both sides start each round fully rested. A defeat ends your run.'})
}
export function prizeFor(c,b,ctx){
 if(b.reward)return b.reward
 if(!b.end)return
 if(ctx.run?.kind==='tower')return b.reward=towerVictory(c,b,ctx.run)
 const out=b.reward={text:'Practice battles leave your party and bag unchanged.'}
 if(!ctx.run)return out
 const run=structuredClone(ctx.run)
 if(b.end!=='win'){out.text='Knocked out of the tournament.';return out}
 spendBerries(b,run.squad.filter(m=>m.condition!==0))
 run.n++;run.rested=false
 if(run.n>=run.limit){
  c.arenas++
  c.coins+=200
  out.text='Tournament champion! +200 ₽'
  record(c,out.text)
 }else{
  out.text='Your party is fully rested for the next round.'
  out.next=run
 }
 return out
}

