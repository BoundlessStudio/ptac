// One optional attacking plan for the late rival and the whole League.
// Evaluate range, damage category, cost and weaknesses using public lineups.
// Existing status and support choices stay equipped until the player opts in.
import {fixedDamage,sameTypeBonus,moves} from '../rules.js'
import {getLearn,species,derive} from '../roster.js'
import {effectiveness} from '../combat.js'
import {elite} from './leaders.js'
const foes=elite.flatMap(e=>e.enemy.map(id=>species[id]))
export function leagueMoves(m){
 if(m.id===132)return m.moves.slice()
 const known=getLearn(m).map(k=>moves[k]).filter(a=>a?.p>0&&a.target!=='ally'&&a.name!=='False Swipe'&&a.r>0)
 const trained=derive(m)
 const score=a=>{
  const harm=fixedDamage(a)?m.level:a.p*(1+.021*m.level)+.46*(a.category==='Physical'?trained.attack:trained.spAttack)
  const cover=foes.reduce((n,v)=>n+Math.sqrt(effectiveness(a,v)),0)/foes.length
  return harm*(1+.14*Math.min(a.r,5))*(sameTypeBonus(species[m.id],a)?1.23:1)*cover*
   (['cross','burst','line'].includes(a.shape)?1.26:1)/(1+.1*a.c+.03*(a.delay||0)+(a.recharge?.65:0))
 }
 const scores=new Map(known.map(a=>[a,score(a)]))
 const best=known.toSorted((a,b)=>scores.get(b)-scores.get(a))
 const kit=[]
 const add=a=>a&&!kit.includes(a.name)&&kit.push(a.name)
 add(best[0])
 add(best.find(a=>['Ice','Rock','Electric'].includes(a.type)))
 add(best.find(a=>a.c<=2))
 for(const a of best)if(kit.every(k=>moves[k].type!==a.type))add(a)
 const plan=[...new Set([...kit,...best.map(a=>a.name),...m.moves])].slice(0,4)
 // Don't crowd out a strong move of the partner’s other type with a
 // second attack of the same type. Keep at least one low-cost choice
 // and the Ice, Rock or Electric coverage reserved for Lance.
 const other=best.find(a=>sameTypeBonus(species[m.id],a)&&a.p>=16&&a.r>=2&&!a.delay&&!a.recharge&&
  plan.every(k=>moves[k].type!==a.type))
 if(other){
  const repeat=plan.findLastIndex((k,i)=>plan.some((x,j)=>j<i&&moves[x].type===moves[k].type)&&
   (other.c<=2||plan.some((x,j)=>j!==i&&moves[x].c<=2)))
  if(repeat>=0)plan[repeat]=other.name
 }
 return plan
}

// Keep every retained move in its original slot. Never overwrite a pending
// individual change. Apply through the same checked party draft as the
// ordinary Move Reminder and preserve the saved four on cancellation.
export function indigoPlans(c,d){
 if(c.league||d.team||(!d.summit&&!d.entry)||!d.draft)return []
 return d.order.flatMap(index=>{
  const m=c.box[index]
  if(m.condition===0||m.id===132||d.draft.has(index))return []
  const selected=leagueMoves(m),fresh=selected.filter(k=>!m.moves.includes(k))
  if(!fresh.length)return []
  const kit=m.moves.map(k=>selected.includes(k)?k:fresh.shift())
  return [{index,m,next:{...m,moves:kit}}]
 })
}
