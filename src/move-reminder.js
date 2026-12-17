// A briefing can point out moves the player's Pokémon already know.
// Rank attacks using information available before the battle. Avoid the
// opponent's hidden stats, random traits, terrain, and assumed hit points.
import {getLearn,derive,species} from './roster.js'
import {moves,typeItems,moveInWeather} from './rules.js'
import {effectiveness,weatherPower} from './combat.js'
import {setOrder} from './matchups.js'

const attack=a=>a?.p>0&&a.target!=='ally'
function usefulness(m,a,foes,weather,stats){
 const data=species[m.id],same=data.types.includes(a.type)
 const force=a.p*(1+m.level*.021)+.46*(a.category==='Physical'?stats.attack:stats.spAttack)
 const power=force*weatherPower(weather,a.type)*(same?1.18:1)
 const values=foes.map(v=>{
  const mult=effectiveness(a,species[v.id])
  const held=typeItems[m.held]===a.type||m.held==='Expert Belt'&&mult>1
  return {mult,value:mult*power*(held?1.15:1)}
 })
 return {move:a,values,same}
}

// Favor an efficient attack with an advantage the current four lack.
// A stronger move of the same type must also earn the recommendation.
export function recallTip(m,foes,weather='Clear'){
 if(!m||!foes.length)return
 const stats=derive(m)
 const ready=m.moves.map(k=>moves[k]).filter(attack).map(a=>usefulness(m,a,foes,weather,stats))
 const current=foes.map((_,i)=>Math.max(0,...ready.map(o=>o.values[i].value)))
 const options=[]
 for(const k of getLearn(m)){
  const a=moveInWeather(moves[k],weather)
  if(k==='False Swipe'||m.moves.includes(k)||!attack(a)||a.c>stats.cap)continue
  const entry=usefulness(m,a,foes,weather,stats)
  const hits=[]
  let score=0,extra=0
  for(const [i,{value,mult}] of entry.values.entries()){
   if(mult<=1)continue
   const gain=value-current[i]
   if(gain<Math.max(3,.13*current[i]))continue
   if(!ready.some(o=>o.values[i].mult>=mult))extra++
   hits.push(foes[i])
   const risky=a.target==='tile'&&['cross','burst','cone','line','ring'].includes(a.shape)
   score+=gain/(1+.12*a.c+.022*a.delay+(a.recharge?1:0)+(risky?.32:0)+.19*Math.max(0,4-a.r))
  }
  if(hits.length)options.push({move:a,hits,extra,same:entry.same,score:score+extra*9})
 }
 return options.sort((a,b)=>b.score-a.score||a.move.c-b.move.c)[0]
}

// A capture tip is separate from the usual super-effective attack.
// Restrict it to catchable targets that a Normal move can actually hit.
export function catchTips(c,foes){
 const move=moves['False Swipe']
 const hits=foes.filter(v=>v.wild&&!v.wisp&&effectiveness(move,species[v.id])>0)
 if(!hits.length)return []
 return c.order.flatMap(index=>{
  const m=c.box[index]
  if(m.moves.includes(move.name)||!getLearn(m).includes(move.name))return []
  return [{m,index,move,hits,catching:true}]
 })
}
export function teamTips(c,foes,weather){
 return c.order.flatMap(index=>{
  const m=c.box[index],tip=recallTip(m,foes,weather)
  return tip?[{...tip,index,m}]:[]
 }).sort((a,b)=>b.score-a.score)
}

// All four slots are selectable. Initially highlight a redundant attack
// when possible, keeping an inexpensive fallback and support moves.
export function initialSlot(m,move,foes){
 const kit=m.moves.map(k=>moves[k])
 const scores=kit.map((a,i)=>{
  if(!attack(a))return {i,value:1e5}
  const others=[...kit.filter((_,j)=>j!==i),move].filter(a=>attack(a)&&a.name!=='False Swipe')
  const soleCheap=a.c===1&&others.every(o=>o.c>1)
  const unique=foes.some(v=>others.every(o=>effectiveness(o,species[v.id])<effectiveness(a,species[v.id])))
  const duplicate=others.some(o=>o.type===a.type)
  const quick=a.c<=2&&!a.delay&&a.r>=3
  const reach=quick&&!others.some(o=>o.c<=2&&!o.delay&&o.r>=3)
  const same=species[m.id].types.includes(a.type)
  return {i,value:(others.length?0:1e6)+(soleCheap?200:0)+(unique?90:0)+(duplicate?0:35)+(reach?65:0)+(same?18:0)+a.p+.8*a.r-a.c}
 })
 return scores.sort((a,b)=>a.value-b.value||b.i-a.i)[0].i
}

export function recallMove(m,slot,k){
 if(!m||!Number.isInteger(slot)||!m.moves[slot]||m.moves.includes(k)||!getLearn(m).includes(k))return
 const next=m.moves.slice()
 next[slot]=k
 return {...m,moves:next}
}

export function applyLineup(c,d){
 if(!d||!Array.isArray(d.order)||!d.draft)return false
 const staged=[]
 for(const [index,next] of d.draft){
  const m=c.box[index]
  if(!m||!c.order.includes(index)||m.id!==next.id||next.moves.length!==4||new Set(next.moves).size!==4||
    !next.moves.every(k=>m.moves.includes(k)||getLearn(m).includes(k)))return false
  staged.push([m,next.moves.slice()])
 }
 if(!setOrder(c,d.order))return false
 for(const [m,kit] of staged)m.moves=kit
 return true
}

