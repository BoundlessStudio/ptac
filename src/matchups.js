// Type advice deliberately ignores positioning, power modifiers and HP.
// Only damaging moves actually equipped by this particular Pokémon qualify.
import {sameTypeBonus} from './rules.js'
import {species,canEvolve,health} from './roster.js'
import {actions,effectiveness,affordable} from './combat.js'

export const multiplier=n=>n===.25?'¼×':n===.5?'½×':n+'×'
const traits=m=>m.types?m:species[m.id]
export function typeOptions(attacker,defender,readyOnly=false){
 const user=traits(attacker),target=traits(defender)
 return actions(attacker).filter(m=>m?.p>0&&m.target!=='ally'&&(!readyOnly||affordable(attacker,m)))
  .map(move=>({move,mult:effectiveness(move,target),same:sameTypeBonus(user,move)}))
  .sort((a,b)=>b.mult-a.mult||Number(b.same)-Number(a.same)||b.move.p-a.move.p||a.move.c-b.move.c)
}
export function compareTypes(partner,other,readyOnly=false){
 return {out:typeOptions(partner,other,readyOnly)[0],back:typeOptions(other,partner,readyOnly)[0]}
}
export function swapLeads(order,from,to){
 if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=order.length||to>=order.length)return
 const next=order.slice()
 next[to]=order[from];next[from]=order[to]
 return next
}
export function setOrder(c,next){
 if(!Array.isArray(next)||next.length!==c.order.length||new Set(next).size!==c.order.length||next.some(i=>!c.order.includes(i)))return false
 c.order=next.slice()
 return true
}
// A single concrete clue, drawn from this party and the opposing moveset.
// Prefer an attack that hits several opponents and has a safe switch-in.
function bestCounter(c,foes,limit){
 const options=[]
 let fit=0
 for(const [slot,index] of c.order.entries()){
  const m=c.box[index]
  if(m.condition===0)continue
  const starts=fit++<limit
  const scores=foes.map(v=>compareTypes(m,v))
  // An attack covering the whole team can still leave its user facing
  // a fourfold hit from every opposing lead. Keep the individual damage
  // preview, but do not recommend opening with that partner.
  if(foes.length&&limit&&scores.slice(0,limit).every(s=>s.back?.mult>=4))continue
  for(const a of actions(m)){
   if(!a||a.p<=0||a.target==='ally')continue
   const hit=foes.filter(v=>effectiveness(a,traits(v))>1)
   if(!hit.length)continue
   const risk=scores.filter(s=>s.back?.mult>1).length
   const resisted=scores.filter(s=>s.back?.mult<1).length
   const score=hit.length*4+resisted-risk*1.5+Number(traits(m).types.includes(a.type))+.25*Number(starts)
   // A Fire type with Energy Ball can cover most of Misty’s roster,
   // but every lead can punish that opening. Prefer an answer that
   // can also survive the return matchup when one is available.
   const front=scores.slice(0,limit)
   const exposed=front.every(s=>s.back?.mult>1)
   const safe=front.every(s=>!(s.back?.mult>1))&&foes.slice(0,limit).some(v=>hit.includes(v))
   options.push({m,index,move:a,slot,hit,score,safe,exposed})
  }
 }
 const ranked=options.sort((a,b)=>b.score-a.score)
 const top=ranked[0]
 return top?.exposed?ranked.find(o=>o.safe)||top:top
}
export function battleHint(c,foes,limit){
 const best=bestCounter(c,foes,limit)
 const ready=c.order.find(i=>species[c.box[i].id].evolutions.some(e=>canEvolve(c.box[i],e,c)))
 return {best,ready}
}

// Spot a shared weakness before placement. Only use the moves visible
// in this battle and the four moves currently equipped by each partner.
export function sharedWeakness(c,foes,limit,weather){
 const team=c.order.map(i=>c.box[i]).filter(m=>m.condition!==0),leads=team.slice(0,limit)
 if(leads.length<2)return
 const threats=[]
 for(const [index,foe] of foes.slice(0,limit).entries()){
  const attacks=typeOptions(foe,leads[0])
  for(const {move} of attacks){
   const mult=leads.map(m=>effectiveness(move,traits(m)))
   if(mult.some(n=>n<=1))continue
   const bonus=m=>Number(weather==='Rain'&&m.type==='Water'||weather==='Sun'&&m.type==='Fire')
   const responses=team.slice(limit).flatMap(m=>{
    if(typeOptions(foe,m).some(x=>x.mult>1))return []
    return typeOptions(m,foe).filter(x=>x.mult>1).map(x=>({
     m,move:x.move,mult:x.mult,score:x.mult*30+Number(x.same)*10+bonus(x.move)*6+
       Number(!x.move.delay&&!x.move.recharge)*4+Number(x.move.shape==='single')*3-x.move.c
    }))
   })
   const reply=responses.sort((a,b)=>b.score-a.score)[0]
   threats.push({foe,index,move,reply,score:Math.max(...mult)*10+Number(!!reply)*100+move.p+bonus(move)*6})
  }
 }
 return threats.sort((a,b)=>b.score-a.score)[0]
}


// Preview a single exchange. Keep downed partners in their stored slots,
// just as campaign deployment skips them. A pending move counts immediately.
// A hunt calls for a durable pair, not a super-effective attack on the
// Pokémon the trainer is trying to catch. Use only the visible group,
// actual HP, equipped moves and party positions. Never rearrange it here.
export function huntLead(c,{trail,order,other,limit,draft}){
 if(!trail||!limit||order.length<=limit||!other.length||!other.every(v=>v.wild))return
 const wild=other.find(v=>v.id===trail)
 const ready=[]
 for(const [slot,index] of order.entries()){
  const m=draft?.get(index)||c.box[index]
  if(!m||m.condition===0)continue
  const risk=other.map(v=>({foe:v,...typeOptions(v,m)[0]})).filter(row=>row.mult>1)
  const hit=wild&&typeOptions(m,wild).some(row=>row.move.name==='False Swipe'&&row.mult)
  ready.push({m,slot,hp:health(m),risk,hit})
 }
 const choices=[]
 for(const a of ready.slice(0,limit)){
  for(const z of ready.slice(limit)){
   if(z.m.level<a.m.level+2||z.hp<a.hp*1.15||z.hp<health({...z.m,condition:1})*.75)continue
   if(Object.keys(z.m.fieldAilments||{}).length||a.hit&&!z.hit)continue
   if(z.risk.length>a.risk.length||z.risk.some(r=>r.mult>=4))continue
   const danger=z.risk[0]
   const score=z.hp-a.hp+(a.risk.length-z.risk.length)*12
   choices.push({hunt:true,m:z.m,replaced:a.m,from:a.slot,slot:z.slot,hp:z.hp,was:a.hp,
    danger,index:Math.max(0,other.indexOf(danger?.foe||wild)),score})
  }
 }
 return choices.sort((a,b)=>b.score-a.score)[0]
}
// Compare the openings after the swap. Losing the only good answer to
// one foe matters even when another partner covers the selected portrait.
function replaceableLead(box,leads,partner,foes){
 const table=[...leads.map(i=>box[i]),partner].map(m=>foes.map(v=>{
  const {out,back}=compareTypes(m,v)
  return {hit:out?.mult??0,risk:back?.mult??0}
 }))
 const options=leads.map((index,slot)=>{
  const kept=table.filter((_,i)=>i!==slot)
  let covered=0,exposed=0,strongest=0,threat=0,attack=0
  for(const j of foes.keys()){
   const best=Math.max(...kept.map(row=>row[j].hit))
   if(best>1)covered++
   if(kept.every(row=>row[j].risk>1))exposed++
   strongest+=best
   threat+=table[slot][j].risk
   attack+=table[slot][j].hit
  }
  return {index,covered,exposed,strongest,threat,attack}
 })
 // For equivalent coverage, bench the more vulnerable or weaker attacker.
 // An exact tie retains the original first-fit order.
 return options.sort((a,b)=>b.covered-a.covered||a.exposed-b.exposed||b.strongest-a.strongest||
  b.threat-a.threat||a.attack-b.attack)[0].index
}
export function suggestedLead(c,d){
 if(d.draft&&d.trail)return huntLead(c,d)
 if(!d.draft||d.order.length<=d.limit||d.other.some(v=>v.wild))return
 const box=c.box.slice()
 for(const [i,m] of d.draft)box[i]=m
 const {order,other,limit,weather}=d,party={order,box}
 const leads=order.filter(i=>box[i].condition!==0).slice(0,limit)
 if(!leads.length)return
 const risk=sharedWeakness(party,other,limit,weather)
 let best
 if(risk?.reply){
  best={...risk.reply,hit:[risk.foe],slot:order.findIndex(i=>box[i]===risk.reply.m)}
 }else best=bestCounter(party,other,limit)
 if(!best||best.exposed||leads.includes(order[best.slot]))return
 const front=other.filter(v=>!v.reserve).slice(0,limit)
 const from=order.indexOf(replaceableLead(box,leads,best.m,front))
 return {...best,from,replaced:box[order[from]]}
}
