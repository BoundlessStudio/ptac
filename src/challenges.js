import {battleSupplies} from './rules.js'
import {spendHeldItems} from './berries.js'
import {riverMap,riverOrder} from './lesson.js'
import {loanMoves as rentalMoves,towerDraft,towerStage,opponentsAt,towerVictory} from './tower.js'
import {grant} from './kanto/rewards.js'
import {worldOpen,pendingChoice} from './kanto/progress.js'
import {localPool,whereabouts} from './kanto/atlas.js'
import {fieldSize,battle} from './combat.js'
import {cast,bosses} from './story.js'
import {ids,createMon,trainerGear} from './roster.js'
import {party,record} from './campaign.js'
import {rng,choose} from './rules.js'
export const difficulties=['Relaxed','Standard','Expert']
export const skirmishLevels=[1,5,10,15,20,25,30,35,40,45,50,55]
export const modes={
 campaign:['BookOpen','Kanto journey','Explore the region, collect eight Badges and challenge the League.'],
 skirmish:['Swords','Skirmish','Choose both teams, weather and victory conditions.'],
 tournament:['Trophy','League tournament','Four rounds. The first title earns League reputation. Open titles pay 200 ₽.'],
 wild:['Compass','Wild expeditions','Win or use Run to keep your catches.'],
 tower:['Castle','Battle Tower','Draft two rentals and recruit rivals across twelve floors. Face a boss every fourth floor.'],
 editor:['Brush','Battlefield editor','Sculpt terrain, set starting tiles and test your own scenario.'],
 sandbox:['FlaskConical','Sandbox','All 151 partners, unlimited items and energy, and optional control of both sides.']
}
export function modeBlock(c,kind){
 if(kind==='campaign')return ''
 if(c.league)return 'Finish or leave the League challenge first.'
 if(kind==='tower'&&!c.ending)return 'Become Champion to enter.'
 if(['wild','tournament'].includes(kind)&&!worldOpen(c))return 'Complete Oak’s Route 1 lessons.'
 if(kind==='wild'&&(c.puzzle||pendingChoice(c)))return 'Finish your current stop on the map first.'
 if(kind==='wild'&&!localPool(whereabouts(c)).length)return 'Visit a wild habitat on the map.'
 return ''
}

export const chooseIds=(n,seed)=>{const rand=rng(seed),pool=ids.slice();return Array.from({length:n},()=>pool.splice(Math.floor(rand()*pool.length),1)[0])}
const rentals=[9,25,131,6,113,68]
function rentalPartner(id,j){
 const m=createMon(id,25,j*19+15)
 if(rentalMoves[id])m.moves=[...rentalMoves[id]]
 return {...m,bond:50,held:'Choice Scarf',skills:id===113?[0,2,4,6]:[1,2,5,7],condition:1}
}
export function setup(kind,difficulty='Standard',map=0){
 const sandbox=kind==='sandbox'
 return {kind,map,objective:sandbox?'defeat':'duel',weather:'Clear',night:false,level:25,difficulty,wild:sandbox,manual:sandbox,
 teams:sandbox?[[9,25,131,6],[3,95,143,94]]:[[25,6,9],[143,94,95]],custom:{},seed:2187}
}
export const riverSetup=()=>({...setup('sandbox'),lesson:true,teams:[[9,25,131,6],[3,143,55,94]]})
function scale(m,level){
 const partner={...structuredClone(m),level,xp:0,condition:1}
 delete partner.fieldAilments
 return partner
}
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
 const field=battle({map,fieldLimit:sandbox||opts.edit?0:fieldSize(opts.level),lessonOrder:opts.lesson?riverOrder:null,label:opts.lesson?'Route 1 crossing':undefined,team:roster(opts,0),enemy:roster(opts,1),level:opts.level,objective:opts.objective,edict,
  weather:opts.weather,night:opts.night,seed:opts.seed,difficulty:opts.difficulty,mode:opts.edit?'Editor test':modes[opts.kind][1],
  wild:opts.wild||opts.objective==='capture',manual:sandbox&&opts.manual,practice:sandbox,goal:map?.goal,
  desc:sandbox?'The flask opens sandbox controls. Practice items and energy replenish automatically.':opts.edit?'Custom battlefield. Leave the test to keep editing.':'Custom skirmish. Campaign inventory and experience stay separate.'})
 if(sandbox&&!opts.lesson)for(const name of battleSupplies)field.bag[name]??=1
 return field
}
const circuits=[
 [14,1,'Clear',[12,70,114,2]], [1,8,'Rain',[55,82,131,135,9]],
 [10,22,'Sun',[78,103,38,6,59]], [23,38,'Clear',[143,65,94,149,113,25]]
]
const invitational=[
 [20,8,'Snow',[87,91,80,124,131]],[21,11,'Sandstorm',[95,107,106,68,76]],
 [22,18,'Clear',[94,42,105,93,24]],[23,32,'Thunder',[130,142,148,6,125,149]]
]
export function newRun(c,kind,rental=false,invite=false){
 if(kind==='tower')return towerDraft(c)
 if(invite&&(kind!=='tournament'||c.commitment!=='League'))return
 const squad=rental?rentals.map(rentalPartner):party(c).map(m=>scale(m,25))
 if(invite)for(const m of squad)m.level=40
 return {kind,...(invite?{invite:true}:{}),n:0,title:c.arenas+1,rental,squad,pack:{Potion:4,Revive:2,Ether:2,'Full Restore':2},record:0,recoveries:2,limit:circuits.length}
}
export function leadPartner(run,index){
 if(run?.kind!=='tournament')return false
 if(!Number.isInteger(index)||index<1||!run?.squad[index]||run.squad[index].condition===0)return false
 run.squad.unshift(run.squad.splice(index,1)[0])
 return true
}
export function stageFor(run){
 if(run.kind==='tower')return towerStage(run)
 const n=run.n,[speaker,map,weather,foes]=(run.invite?invitational:circuits)[n]
 if(run.invite)return {title:'Invitational · '+cast[speaker][0],map,speaker,level:37+n*2,weather,foes,objective:'duel',difficulty:'Expert'}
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
  if(round.difficulty==='Expert')m.held=trainerGear(m,choose(['Muscle Band','Eviolite','Choice Scarf'],i))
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
 if(run.kind!=='tournament'||run.invite&&c.commitment!=='League'||modeBlock(c,run.kind)||run.title!==c.arenas+1){
  out.text='This tournament is closed.'
  return out
 }
 if(b.end!=='win'){out.text='Knocked out of the tournament.';return out}
 spendHeldItems(b,run.squad.filter(m=>m.condition!==0))
 run.n++;run.rested=false
 if(run.n>=run.limit){
  c.arenas++
  const purse=run.invite?350:200
  c.coins=Math.min(100_000_000,c.coins+purse)
  if(c.arenas===1){
   out.extras=[]
   grant(c,'League',3,out)
  }
  out.text=(run.invite?'Invitational':'Tournament')+' champion! +'+purse+' ₽'
  record(c,out.text)
 }else{
  out.text='Your party is fully rested for the next round.'
  out.next=run
 }
 return out
}

