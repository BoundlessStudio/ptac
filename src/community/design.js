import {communityOpen,leagueHint,playerName} from './access.js'
import {board,battlefields,valid,near,closest,wet,regions} from '../boards.js'
import {createMon,derive,species,maxLevel} from '../roster.js'
import {moves,affinity} from '../rules.js'
import {legalMovePool} from '../kanto/care.js'
import {needsMark} from '../workshop.js'
import {terrain,architecture,goals,specialties,natures,itemNames,weather} from './tables.js'

export const formats=['Duel','Gym','Puzzle','Scenario','Rental','Boss','Mirror']
export const strategies=['Balanced','Aggressive','Defensive','Control','Combination','Adaptive']
export const supplies=['Held only','No items','Medicine','Medicine only']
export const props=['','tree','rock','wall','vines']
export const outlines=['Crest','Diamond','Star','Coin','Bloom','Bolt']
export const symbols=['Bolt','Leaf','Wave','Flame','Crown','Star','Moon','Sun','Peak']
export const colors=['Azure','Jade','Amber','Ruby','Violet','Marine','Orchid','Indigo']
export const gems=['Pearl','Sapphire','Emerald','Ruby','Topaz','Amethyst']
export const trims=['Gold','Silver','Copper','Midnight']
export const paints={Azure:'#2588d9',Jade:'#14976e',Amber:'#e6a534',Ruby:'#d44752',Violet:'#8556c8',Marine:'#147789',Orchid:'#d24d94',Indigo:'#4858bc',Pearl:'#fff8e5',Sapphire:'#42b4ff',Emerald:'#56f6aa',Topaz:'#ffce48',Amethyst:'#df9afa',Gold:'#ffce66',Silver:'#e3efff',Copper:'#f59a63',Midnight:'#162945'}
export const defaultBadge=()=>({name:'Horizon',shape:'Crest',symbol:'Star',color:'Azure',gem:'Pearl',border:'Gold'})
export const badgeOptions={shape:outlines,symbol:symbols,color:colors,gem:gems,border:trims}
export const requireRule=(p,reason='This Challenge Card is incomplete or damaged.')=>{if(!p)throw Error(reason)}
export const int=(n,low,high)=>Number.isSafeInteger(n)&&n>=low&&n<=high
export const isText=(s,max,optional=false)=>typeof s==='string'&&(optional||!!s.trim())&&[...s].length<=max&&!/[<>\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069\ud800-\udfff]/u.test(s)
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k))
const row=(a,min,max)=>Array.isArray(a)&&a.length>=min&&a.length<=max&&Array.from(a).every(x=>x!=null)
const distinct=a=>a.length===new Set(a).size
export function badgeOK(b){
 return exact(b,['name',...Object.keys(badgeOptions)])&&isText(b.name,20)&&Object.entries(badgeOptions).every(([k,v])=>v.includes(b[k]))
}
// Copy only battle traits. Never serialize a campaign record, nickname, catch
// metadata, conditions, inventory, Pokémon Center or Trainer save identifier.
export function companion(m){
 const {id,level,nature,iv,moves,skills,bond,held,luminous}=m
 return {id,level,nature,iv:iv.slice(),moves:moves.slice(),skills:skills.slice(),bond,held:held||'',luminous:!!luminous}
}
export function rental(id,level=50){
 const m=createMon(id,level)
 return companion(m)
}
export const loaners=(ids=[25,9,6,3,94,143])=>ids.map(id=>rental(id))
export const legalMoves=m=>[...legalMovePool(m)]
export function legalPartner(m){
 if(!exact(m,['id','level','nature','iv','moves','skills','bond','held','luminous'])||!int(m.id,1,151)||!int(m.level,1,maxLevel)||
  !int(m.bond,0,100)||!natures.includes(m.nature)||!itemNames.includes(m.held)||typeof m.luminous!=='boolean'||
  !row(m.iv,6,6)||!m.iv.every(n=>int(n,0,3))||!row(m.skills,0,Math.min(4,Math.floor(m.level/4)))||
  !m.skills.every((n,i)=>int(n,i*2,i*2+1))||!row(m.moves,1,4)||!distinct(m.moves))return false
 const allowed=legalMoves(m)
 return m.moves.every(k=>allowed.includes(k))
}
export const teamOK=team=>row(team,1,6)&&team.every(legalPartner)
export const requireWin=c=>!!c.allies||c.format==='Mirror'||c.format==='Puzzle'
export const fixedParty=c=>c.format==='Mirror'?c.team:c.allies
export function fromTemplate(id){
 const b=board(id)
 return {...b,starts:[[],[]]}
}
export function newChallenge(c,portrait=1){
 requireRule(communityOpen(c),leagueHint)
 const author=playerName(c),team=c.order.map(i=>companion(c.box[i]))
 return {version:2,revision:1,name:'Indigo friendly',author,portrait,format:'Duel',specialty:'Open',badge:defaultBadge(),
  opening:'Let’s see how our teams work together!',victory:'You earned that win. Well played!',loss:'Try a new formation and challenge me again.',
  weather:'Clear',night:false,map:fromTemplate(0),objective:'duel',
  active:2,levels:'Level 50',items:'Held only',blind:false,limit:24,strategy:'Balanced',team,allies:null}
}
export function applyFormat(c,format){
 requireRule(formats.includes(format))
 c.format=format
 const name=({Gym:'Horizon Gym',Puzzle:'One more turn',Boss:'Indigo showdown',Scenario:'Hold the crossing',Mirror:'Across the glass',Rental:'Rental invitational',Duel:'Indigo friendly'})[format]
 c.name=name
 c.allies=['Puzzle','Rental'].includes(format)?c.allies||loaners([25,1,143]):null
 c.objective=({Boss:'boss',Puzzle:'control',Scenario:'guard'})[format]||'duel'
 c.limit=({Puzzle:10,Scenario:5})[format]||24
 resetGoal(c)
 return c
}
export function resetGoal(c){
 const b=c.map
 delete b.goal
 if(!needsMark(c.objective))return
 const x=c.objective==='control'?5:['guard','block'].includes(c.objective)?1:9
 const spot=closest(b,x,3,t=>valid(t)&&!wet(t)&&t.kind!=='lava'&&!b.starts.flat().includes(t.i))
 if(spot)b.goal=spot.i
}
export function fieldCheck(b){
 const keys=['id','name','region','feature','tiles','w','h','starts',...(b&&Object.hasOwn(b,'goal')?['goal']:[])]
 requireRule(exact(b,keys)&&int(b.id,0,battlefields.length-1)&&int(b.region,0,regions.length-1)&&isText(b.name,36)&&architecture.includes(b.feature)&&b.w===11&&b.h===8&&row(b.tiles,88,88),'Choose a valid 11 × 8 field.')
 requireRule(b.tiles.every((t,i)=>exact(t,['i','x','z','h','kind','prop'])&&t.i===i&&t.x===i%11&&t.z===Math.floor(i/11)&&int(t.h,0,6)&&terrain.includes(t.kind)&&props.includes(t.prop)),'Invalid terrain, elevation or prop.')
 requireRule(row(b.starts,2,2)&&b.starts.every(a=>row(a,0,6)),'Use at most six starting tiles per team.')
 const marks=b.starts.flat()
 if(Object.hasOwn(b,'goal'))marks.push(b.goal)
 requireRule(distinct(marks)&&marks.every(i=>int(i,0,87)&&valid(b.tiles[i])&&b.tiles[i].kind!=='lava'),'Choose separate, safe starting and objective tiles.')
}
export function validate(c){
 requireRule(c?.version===2,'Unsupported Challenge Card version. Create a new card with the current combat rules.')
 requireRule(exact(c,['version','revision','name','author','portrait','format','specialty','badge','opening','victory','loss','weather','night','map','objective','active','levels','items','blind','limit','strategy','team','allies']),'Unrecognized or missing challenge data.')
 requireRule(int(c.revision,1,255)&&isText(c.name,28)&&isText(c.author,14)&&int(c.portrait,0,23)&&specialties.includes(c.specialty)&&badgeOK(c.badge),'Check the Trainer, challenge or Badge name.')
 requireRule(['opening','victory','loss'].every(k=>isText(c[k],100,true)),'Each line of dialogue can have up to 100 characters. Use plain text.')
 requireRule(weather.includes(c.weather)&&typeof c.night==='boolean'&&typeof c.blind==='boolean'&&formats.includes(c.format)&&strategies.includes(c.strategy)&&[2,3].includes(c.active)&&supplies.includes(c.items)&&['Level 50','Original'].includes(c.levels)&&goals.includes(c.objective),'Invalid challenge rules.')
 requireRule(int(c.limit,1,48),'Choose a turn limit from 1 to 48 rounds.')
 requireRule(!['guard','survive','block'].includes(c.objective)||c.limit>=5,'A defense needs at least five rounds.')
 requireRule(c.objective!=='control'||c.limit>=3,'The banner takes three rounds to hold.')
 requireRule(c.objective!=='escape'||c.limit<=5,'The escape route collapses after five rounds.')
 requireRule(c.format!=='Boss'||c.objective==='boss','A Boss match needs a marked boss.')
 requireRule(c.format!=='Mirror'||c.allies===null,'A mirror copies the opposing team.')
 requireRule(!['Puzzle','Rental'].includes(c.format)||!!c.allies,'Supply the challenger’s team for this format.')
 requireRule(teamOK(c.team)&&(c.allies===null||teamOK(c.allies)),'Each team needs one to six Pokémon with legal moves, stats, training and held items.')
 fieldCheck(c.map)
 requireRule(!needsMark(c.objective)||c.map.goal!=null,'Mark the objective with the Goal brush.')
 return c
}
export function prepared(c,team){
 return team.map(mon=>({...companion(mon),xp:0,level:c.levels==='Original'?mon.level:50,
  held:['No items','Medicine only'].includes(c.items)?'':mon.held}))
}
// A conservative walkability pass includes rivers and outdoor stairs. A
// custom game cannot require a specific flight ability from a visiting team.
export function network(b,start,jump=1,blocked=-1){
 const cells=new Set([start])
 for(const i of cells)for(const t of near(b,b.tiles[i])){
  if(!valid(t)||t.i===blocked||cells.has(t.i)||t.kind==='lava'||Math.abs(b.tiles[i].h-t.h)>jump)continue
  cells.add(t.i)
 }
 return cells
}
export function deployment(c,party){
 validate(c)
 const team=fixedParty(c)||party
 requireRule(teamOK(team),'Choose a valid attacking team.')
 const map=structuredClone(c.map)
 const needs=needsMark(c.objective)
 if(!needs)delete map.goal
 const spots=new Set([...map.starts.flat(),map.goal])
 const amount=[Math.min(c.active,team.length),Math.min(c.active,c.team.length)]
 const directions=[[3,4],[3,2],[3,6],[1,4],[1,6],[3,1]]
 const opposing=[[9,3],[7,1],[7,4],[8,4],[7,6],[9,2]]
 for(const s of [0,1]){
  while(map.starts[s].length<amount[s]){
   const [x,z]=(s?opposing:directions)[map.starts[s].length]
   const pick=closest(map,x,z,t=>valid(t)&&!spots.has(t.i)&&t.kind!=='lava')
   requireRule(pick,'Leave room for both active teams.')
   map.starts[s].push(pick.i);spots.add(pick.i)
  }
 }
 const starts=map.starts.flatMap((r,i)=>r.slice(0,amount[i]))
 const safe=t=>valid(t)&&t.kind!=='lava'&&t.i!==map.goal
 requireRule(map.tiles.filter(safe).length>=starts.length+(c.objective==='escort'?1:0)+1,'Leave space for movement after deployment.')
 const beacon=['guard','siege'].includes(c.objective)
 const area=network(map,starts[0],1,beacon?map.goal:-1)
 requireRule(starts.every(i=>area.has(i)),'The teams cannot meet. Join the starting tiles with a safe path and steps one level high.')
 requireRule(!needs||(beacon?near(map,map.tiles[map.goal]).some(t=>area.has(t.i)):area.has(map.goal)),'The objective is unreachable. Check slopes, bridges and barriers.')
 for(const start of starts)requireRule(near(map,map.tiles[start]).some(t=>area.has(t.i)&&Math.abs(map.tiles[start].h-t.h)<=1),'A starting tile is trapped.')
 if(c.objective==='escort'){
  const escort=closest(map,1,4,t=>safe(t)&&!starts.includes(t.i))
  requireRule(escort&&area.has(escort.i),'The Pokémon you’re escorting would be stranded.')
 }
 // The win condition determines whether damage is required. For an open
 // team, run this again against the visitor's selected partners at entry.
 const [friends,enemies]=[prepared(c,team),prepared(c,c.team)]
 const damaging=(a,v)=>a.moves.some(k=>k==='Transform'||moves[k].p>0&&(!v||affinity(moves[k].type,species[v.id].types)>0))
 if(['duel','defeat','boss'].includes(c.objective)){
  for(const enemy of c.objective==='boss'?enemies.slice(0,1):enemies)
   requireRule(friends.some(u=>damaging(u,enemy)),'A defender is immune to every attack. Bring another move type.')
  requireRule(enemies.some(u=>damaging(u)),'The defending team needs a damaging move.')
 }
 if(c.objective==='siege')requireRule(friends.some(u=>damaging(u)),'Bring a damaging move to break the beacon.')
 if(c.objective==='escape'){
  const best=Math.max(...friends.map(m=>derive(m).steps))
  requireRule(area.has(map.goal)&&map.starts[0].slice(0,amount[0]).some(i=>Math.abs(map.tiles[i].x-map.tiles[map.goal].x)+Math.abs(map.tiles[i].z-map.tiles[map.goal].z)<=c.limit*best*3),'The exit is too distant for this turn limit.')
 }
 return map
}
