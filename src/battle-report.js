import {creditAttack} from './community/tactics.js'
import {moves} from './rules.js'
import {affinity,struggle} from './rules.js'
import {hasStage} from './battle-stats.js'
import {setupStats,supports} from './assists.js'
import {wet} from './boards.js'

// A pair of bounded totals survives long battles, recalls, revivals and
// suspension. Forecasts on live units never write to the report.
const side=()=>({damage:0,prevented:0,assists:0,faints:0,kos:0})
function tally(b,index){
 return (b.report??=[side(),side()])[index]
}
export function noteFaint(b,v){
 tally(b,v.side).faints++
}
export function noteProtection(b,index,hp,bodyguard){
 if(hp<=0)return
 const total=tally(b,index)
 total.prevented+=hp
 if(bodyguard)total.protected=true
}
export function assistedHit(b,u,m,v,network){
 const s=u.assist
 if(!s||v.side===u.side)return
 const move=moves[s.move]
 if(!move||!supports(move,m))return
 if(move.effect==='help'){
  if(!u.status.help)return
 }else if(move.effect==='weather'){
  if(b.weather!==move.arg)return
 }else if(setupStats[move.effect]){
  if(!s.targets?.includes(v.uid)||!hasStage(v,move.effect))return
 }else{
  const tile=b.tiles[v.i]
  if(!wet(tile)||![...network(b,tile)].some(cell=>s.cells.includes(cell.i)))return
 }
 return {ally:s.uid,setup:s.move}
}
export function noteStrike(b,u,m,v,lost,info){
 if(lost<=0||v.side===u.side)return
 if(b.community)creditAttack(b,u,v,lost,info)
 const result=tally(b,u.side)
 result.damage+=lost
 const ko=!v.hp
 const assisted=info.assist
 if(ko){
  result.kos++
  if(!u.side&&!u.npc&&!v.npc&&info.disadvantage)result.upset=true
 }
 if(!result.best||lost>result.best.hp||ko||assisted){
  const hit={user:u.uid,move:m.name,target:v.uid,hp:lost,round:b.round,ko,...assisted}
  if(!result.best||lost>result.best.hp)result.best=hit
  if(ko)result.last=hit
  if(assisted){result.assists++;result.combo=hit}
 }
}
export function recordImpact(b,u,m,v,hit,cover,network){
 if(m.p<=0||!hit.mult||v.side===u.side)return
 if(b.community)cover.effective=hit.mult>1
 cover.assist=assistedHit(b,u,m,v,network)
 // The defender's original types might disappear on faint (Transform).
 if(hit.power>=v.hp&&!u.side)cover.disadvantage=v.types.some(t=>affinity(t,u.types)>1)
}
export function reportValid(b,{num,plain,has,flags}){
 if(b.report===undefined)return true
 if(!Array.isArray(b.report)||b.report.length!==2)return false
 return b.report.every((t,i)=>{
  if(!plain(t)||!flags(t,['protected','upset'])||!['damage','prevented','assists','faints','kos'].every(k=>num(t[k])))return false
  const onTeam=(uid,index)=>b.units.some(v=>v.uid===uid&&v.side===index)
  return ['best','last','combo'].every(key=>{
   const hit=t[key]
   if(!hit)return hit===undefined
   // Struggle is a legal emergency attack without a learnset entry.
   const attack=hit.move===struggle.name?struggle:has(moves,hit.move)&&moves[hit.move]
   if(!plain(hit)||!onTeam(hit.user,i)||!onTeam(hit.target,1-i)||!attack||attack.p<=0||!num(hit.hp,1,t.damage)||!num(hit.round,1,b.round)||typeof hit.ko!=='boolean')return false
   if(key==='last'&&!hit.ko||key==='combo'&&!hit.ally)return false
   return hit.ally===undefined?hit.setup===undefined:hit.ally!==hit.user&&onTeam(hit.ally,i)&&has(moves,hit.setup)
  })
 })
}
