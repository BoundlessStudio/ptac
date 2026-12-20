// A briefing can point out moves the player's Pokémon already know.
// Rank attacks using information available before the battle. Avoid the
// opponent's hidden stats, random traits, terrain, and assumed hit points.
import {getLearn,derive,species} from './roster.js'
import {fixedDamage,sameTypeBonus,moves,typeItems,moveInWeather} from './rules.js'
import {effectiveness,weatherPower} from './combat.js'
import {setOrder} from './matchups.js'

const attack=a=>a?.p>0&&a.target!=='ally'
function usefulness(m,a,foes,weather,stats){
 const data=species[m.id],same=sameTypeBonus(data,a)
 const force=a.p*(1+m.level*.021)+.46*(a.category==='Physical'?stats.attack:stats.spAttack)
 const power=fixedDamage(a)?m.level:force*weatherPower(weather,a.type)*(same?1.18:1)
 const values=foes.map(v=>{
  const mult=effectiveness(a,species[v.id])
  const held=!fixedDamage(a)&&(typeItems[m.held]===a.type||m.held==='Expert Belt'&&mult>1)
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
   // Don't trade reach and several turns of energy for a modest gain
   // against a foe the current kit already hits super effectively.
   if(gain<current[i]/3&&ready.some(o=>o.values[i].mult>=mult&&
      o.move.category===a.category&&o.move.r>a.r&&o.move.c<a.c&&!o.move.delay&&!o.move.recharge&&
      o.values[i].value*a.c>=value*o.move.c))continue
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
 const hits=foes.filter(v=>v.wild&&effectiveness(move,species[v.id])>0)
 if(!hits.length)return []
 return c.order.flatMap(index=>{
  const m=c.box[index]
  if(m.moves.includes(move.name)||!getLearn(m).includes(move.name))return []
  return [{m,index,move,hits,catching:true}]
 })
}
export function teamTips(c,foes,weather){
 const boss=foes.find(v=>v.boss)
 const recommendations=targets=>c.order.flatMap(index=>{
  const m=c.box[index]
  if(m.condition===0)return []
  const tip=recallTip(m,targets,weather)
  return tip?[{...tip,index,m}]:[]
 }).sort((a,b)=>b.score-a.score)
 const all=recommendations(foes)
 if(!boss||foes.length===1)return all
 // Defeating the marked Pokémon ends the battle. Teach a move against
 // it before counters to its allies, even when those share a weakness.
 const direct=recommendations([boss]).map(t=>({...t,purpose:'Super effective against '+species[boss.id].name+' · wins the battle if it faints'}))
 return direct.concat(all.filter(t=>!direct.some(r=>r.index===t.index&&r.move.name===t.move.name)))
}

// A leader can also teach a field interaction. Surface one actionable
// example, including a non-damaging response to Cinnabar's sunlight.
// A beginner may already own ranged Ground coverage. The briefing
// and its Move Reminder must point to the same usable lesson.
export const gymLesson=q=>q.gymId??q.rematch??q.coach
export function gymFocus(leader,partners){
 if(leader===6)return moves['Rain Dance']
 if(leader!==2)return
 for(const key of ['Bulldoze','Mud Shot']){
  if(partners.some(m=>m.condition!==0&&getLearn(m).includes(key)))return moves[key]
 }
}
export function gymPlan(c,d){
 if(d.gymId!==2&&d.gymId!==6)return
 const move=gymFocus(d.gymId,d.order.map(i=>d.draft.get(i)||c.box[i]))
 if(!move||d.order.some(i=>{
  const m=d.draft.get(i)||c.box[i]
  return m.condition!==0&&m.moves.includes(move.name)
 }))return
 const index=d.order.find(i=>!d.draft.has(i)&&c.box[i].condition!==0&&getLearn(c.box[i]).includes(move.name))
 if(index==null)return
 const purpose=d.gymId===6?'Change '+(d.weather||'Sun')+' to Rain. Water +25%, Fire −30%.':move.name==='Mud Shot'?
  'Hit one Electric foe and lower its Speed. Base range is three tiles.':'Lower the Speed of Pokémon beside you. Keep allies out of the ring.'
 return {index,m:c.box[index],move,purpose,hits:[]}
}

// All four slots are selectable. Initially highlight a redundant attack
// when possible, keeping an inexpensive fallback and support moves.
export function initialSlot(m,move,foes){
 if(m.moves.length<4)return m.moves.length
 const kit=m.moves.map(k=>moves[k])
 // Keep a second attacking type when upgrading a two-attack kit.
 // Dropping Dark Pulse for Fire Blast can leave Flash Fire opponents
 // untouchable. Offer a support slot before the last coverage move.
 const hits=kit.filter(a=>attack(a)&&a.name!=='False Swipe')
 const keepPair=hits.length===2&&hits[0].type!==hits[1].type&&attack(move)&&
  move.name!=='False Swipe'&&hits.some(a=>a.type===move.type)
 const scores=kit.map((a,i)=>{
  if(!attack(a))return {i,value:1e5}
  const others=[...kit.filter((_,j)=>j!==i),move].filter(a=>attack(a)&&a.name!=='False Swipe')
  const soleCheap=a.c===1&&others.every(o=>o.c>1)
  const unique=foes.some(v=>others.every(o=>effectiveness(o,species[v.id])<effectiveness(a,species[v.id])))
  const duplicate=others.some(o=>o.type===a.type)
  const quick=a.c<=2&&!a.delay&&a.r>=3
  const reach=quick&&!others.some(o=>o.c<=2&&!o.delay&&o.r>=3)
  const same=sameTypeBonus(species[m.id],a)
  const preserve=keepPair&&(!duplicate||soleCheap)&&a.name!=='False Swipe'
  return {i,value:(preserve||!others.length?1e6:0)+(soleCheap?200:0)+(unique?90:0)+(duplicate?0:35)+(reach?65:0)+(same?18:0)+a.p+.8*a.r-a.c}
 })
 return scores.sort((a,b)=>a.value-b.value||b.i-a.i)[0].i
}

export function recallMove(m,slot,k){
 if(!m||!Number.isInteger(slot)||slot<0||slot>m.moves.length||slot>=4||m.moves.includes(k)||!getLearn(m).includes(k))return
 const next=m.moves.slice()
 next[slot]=k
 return {...m,moves:next}
}

export function applyLineup(c,d){
 if(!d||!Array.isArray(d.order)||!d.draft)return false
 const staged=[]
 for(const [index,next] of d.draft){
  const m=c.box[index]
  if(!m||!c.order.includes(index)||m.id!==next.id||!Array.isArray(next.moves)||next.moves.length<m.moves.length||next.moves.length>4||new Set(next.moves).size!==next.moves.length||
    !next.moves.every(k=>m.moves.includes(k)||getLearn(m).includes(k)))return false
  staged.push([m,next.moves.slice()])
 }
 if(!setOrder(c,d.order))return false
 for(const [m,kit] of staged)m.moves=kit
 return true
}

