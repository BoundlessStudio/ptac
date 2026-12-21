import {landmarks,adjacent,whereabouts,homeTown,towns,places,flyRule} from './atlas.js'
import {localFor} from './requests.js'
import {complete,catalogByKey,passes} from '../story.js'
import {guideFor,travelHint,teachers} from '../traversal.js'

export const worldOpen=c=>complete(c,'relay')
export const honor=(c,id)=>towns.includes(id)&&localFor(id).every(q=>complete(c,q))
export const exclusive={anglers:'cerulean',ferry:'vermilion',reserve:'fuchsia',research:'pallet'}
export function leagueHint(c){
 if(c.badges.length<8)return 'Earn all eight Badges.'
 if(complete(c,'summit'))return ''
 if(!c.opened.includes('victory')&&!guideFor(c,'strength'))return travelHint(c,'strength')
 if(complete(c,'gate'))return 'Meet your rival on Victory Road.'
 return (c.visited.includes('r23')?'':'Show all eight Badges on Route 23. ')+'Challenge the Hiker on Victory Road.'
}
export function access(c,id){
 const p=landmarks[id]
 if(!p)return 'Unknown location.'
 if(!worldOpen(c)&&!c.visited.includes(id))return 'Continue Oak’s Route 1 lessons.'
 if(c.league&&id!=='indigo')return 'Finish or leave the League challenge first.'
 if(id==='seafoam'&&!guideFor(c,'swim'))return travelHint(c,'swim')
 if(id==='victory'&&c.badges.length!==8)return 'Earn all eight Badges.'
 if(id==='indigo')return leagueHint(c)
 const k=p.gate
 if(!k)return ''
 if(k==='badges')return c.badges.length===8?'':'Earn all eight Badges.'
 if(k==='champion')return c.ending?'':'Become Champion.'
 if(exclusive[k])return honor(c,exclusive[k])?'':'Earn local recognition in '+landmarks[exclusive[k]].name+'.'
 if(passes[k])return (c.opened.includes(id)||guideFor(c,k))?'':travelHint(c,k)
 return 'Passage closed.'
}
export const fieldPuzzle=(c,p)=>p&&!c.opened.includes(p.id)&&['cut','strength','flash'].includes(p.gate)?p.gate:''
export const requiredMove=(c,p)=>p?.id==='seafoam'&&!guideFor(c,'swim')?'swim':p?.gate
export function gateFor(c,p){
 const gate=requiredMove(c,p)
 return teachers[gate]&&!c.techniques.includes(gate)?catalogByKey[teachers[gate]]:null
}
export function roadOpen(c,r){
 return !r.gate||(r.gate==='flute'?complete(c,'flute'):!!c.discoveries?.includes(r.gate))
}
// First visits reveal each stop before continuing. Returning along a road
// already explored traverses all known stops with a single confirmation.
export function trailTo(c,id){
 const blocked=access(c,id)
 if(blocked)return {blocked,steps:[]}
 const queue=[[c.place]],seen=new Set([c.place])
 for(const path of queue){
  const at=path.at(-1)
  if(at===id)return {steps:path.slice(1)}
  if(path.length>1&&fieldPuzzle(c,landmarks[at])&&!c.visited.includes(at))continue
  for(const edge of adjacent(at)){
   const to=edge.to
   if(seen.has(to)||!roadOpen(c,edge)||access(c,to))continue
   if(at==='victory'&&!complete(c,'summit')&&to==='indigo')continue
   seen.add(to)
   queue.push([...path,to])
  }
 }
 if(['seafoam','r19','r20','r21'].includes(id)&&!guideFor(c,'swim'))return {blocked:travelHint(c,'swim'),steps:[]}
 return {blocked:'Open the connecting path first.',steps:[]}
}
// Ferries sail at 00, 06, 12 and 18. Waiting is part of the quoted trip,
// including a crossing in the middle of a longer, already visited route.
export const ferryWait=hour=>(6-hour%6)%6
function flightBlock(c){
 if(c.league)return 'Finish or leave the League challenge first.'
 if(c.puzzle)return 'Return to the map before using Fly.'
 const here=whereabouts(c)
 if(here.cave||here.indoor)return 'Go outside to use Fly.'
 return guideFor(c,'fly')?'':travelHint(c,'fly')
}
const landing=(c,p)=>p.kind==='town'&&p.center&&p.id!==c.place&&c.visited.includes(p.id)
export function flyStops(c){
 return flightBlock(c)?[]:places.filter(p=>landing(c,p))
}
export function travelPlan(c,id,how='walk'){
 const dest=landmarks[id]
 if(!dest||id===c.place)return {steps:[],blocked:id===c.place?'You are here.':'Unknown destination.'}
 if(!c.league&&how==='dig'&&whereabouts(c).cave&&c.entrance===id&&guideFor(c,'burrow'))
  return {steps:[id],to:id,how,hours:1}
 if(!c.league&&how==='teleport'&&id===homeTown(c).id&&guideFor(c,'phase'))
  return {steps:[id],to:id,how,hours:1}
 if(how==='fly'){
  const blocked=flightBlock(c)
  if(blocked)return {steps:[],blocked}
  if(!landing(c,dest))return {steps:[],blocked:flyRule}
  return {steps:[id],to:id,how,hours:1}
 }
 if(how!=='walk')return {steps:[],blocked:how==='dig'?'Dig returns to the cave entrance.':how==='teleport'?'Teleport returns to the last Pokémon Center.':'Unknown travel method.'}
 const {steps,blocked}=trailTo(c,id)
 if(blocked)return {steps,blocked}
 const stop=steps.findIndex(s=>!c.visited.includes(s))
 const hops=stop<0?steps:steps.slice(0,stop+1)
 const to=hops.at(-1),p=landmarks[to]
 let hours=hops.length
 const sailings=[]
 for(let i=0;i<hops.length;i++){
  const from=i?hops[i-1]:c.place
  if((from==='vermilion'||hops[i]==='vermilion')&&adjacent(from).some(r=>r.to===hops[i]&&r.method==='ferry')){
   const arrival=c.hour+hours-hops.length+i,wait=ferryWait(arrival)
   sailings.push({from,wait,hour:(arrival+wait)%24})
   hours+=wait
  }
 }
 return {steps:hops,to,how:'walk',hours,puzzle:fieldPuzzle(c,p),rest:steps.length-hops.length,...(sailings.length?{sailings}:{})}
}
export function setPlace(c,id,from=c.place){
 const p=landmarks[id]
 if(!p)return false
 if(p.cave&&id!==c.place){
  // A walk through several known stops exits at the mouth of the cave.
  const exits=adjacent(id).filter(r=>roadOpen(c,r)).map(r=>r.to).filter(k=>c.visited.includes(k))
  c.entrance=exits.includes(from)?from:exits[0]
 }
 else if(!p.cave)delete c.entrance
 if(id!==c.place)delete c.hunt
 c.place=id;c.region=p.region
 if(!c.visits.includes(p.region))c.visits.push(p.region)
 if(!c.visited.includes(id))c.visited.push(id)
 if(p.center)c.lastCenter=id
 return true
}
export const puzzles={
 grove:{gate:'cut',title:'The tangled path',hint:'Select the small tree in the gap, then use Cut.',rows:['##.##','##.##','##T##','##.##','##@##'],answer:12},
 rock:{gate:'flash',title:'Light the tunnel',hint:'Use Flash, then follow the three glints in order.',rows:['##.##','#..##','#.###','#..##','##@##'],path:[16,11,6]},
 seafoam:{gate:'strength',title:'Stop the current',hint:'Push the stone into the whirlpool. Choose a direction to push.',rows:['#####','#..O#','#.B.#','#.@.#','#####'],rock:12,hole:8},
 victory:{gate:'strength',title:'Unlock the pass',hint:'Each arrow moves the boulder one square. Push it onto the pressure plate.',rows:['#####','#..O#','#B.##','#.@.#','#####'],rock:11,hole:8}
}
export function startPuzzle(c,id){
 if(!puzzles[id]||travelPlan(c,id).puzzle!==puzzles[id].gate)return false
 c.puzzle={id,rock:puzzles[id].rock??-1,lit:false,step:0}
 return true
}
export function puzzleMove(c,action){
 const state=c.puzzle,p=puzzles[state?.id]
 if(!p||travelPlan(c,state.id).puzzle!==p.gate)return false
 let cleared=false
 if(p.gate==='cut'){
  if(+action===p.answer){state.step=1;return 'selected'}
  cleared=action==='cut'&&state.step===1
 }else if(p.gate==='flash'){
  if(action==='light'){state.lit=true;return 'lit'}
  if(!state.lit||+action!==p.path[state.step])return false
  state.step++;cleared=state.step===p.path.length
  if(!cleared)return 'next'
 }else{
  const delta={left:-1,right:1,up:-5,down:5}[action]
  if(!Number.isInteger(delta))return false
  const next=state.rock+delta
  if(!'.O@B'.includes(p.rows.join('')[next]||'#'))return false
  state.rock=next;cleared=next===p.hole
  if(!cleared)return 'moved'
 }
 if(!cleared)return false
 c.opened.push(state.id);delete c.puzzle
 return 'open'
}
