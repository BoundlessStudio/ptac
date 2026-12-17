// Type advice deliberately ignores positioning, power modifiers and HP.
// Only damaging moves actually equipped by this particular Pokémon qualify.
import {species,canEvolve} from './roster.js'
import {actions,effectiveness,affordable} from './combat.js'

export const multiplier=n=>n===.25?'¼×':n===.5?'½×':n+'×'
const traits=m=>m.types?m:species[m.id]
export function typeOptions(attacker,defender,readyOnly=false){
 const user=traits(attacker),target=traits(defender)
 return actions(attacker).filter(m=>m?.p>0&&m.target!=='ally'&&(!readyOnly||affordable(attacker,m)))
  .map(move=>({move,mult:effectiveness(move,target),same:user.types.includes(move.type)}))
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
export function battleHint(c,foes,limit){
 const options=[]
 for(const [slot,index] of c.order.entries()){
  const m=c.box[index]
  const scores=foes.map(v=>compareTypes(m,v))
  for(const a of actions(m)){
   if(!a||a.p<=0||a.target==='ally')continue
   const hit=foes.filter(v=>effectiveness(a,traits(v))>1)
   if(!hit.length)continue
   const risk=scores.filter(s=>s.back?.mult>1).length
   const safe=scores.filter(s=>s.back?.mult<1).length
   const score=hit.length*4+safe-risk*1.5+Number(traits(m).types.includes(a.type))+.25*Number(slot<limit)
   options.push({m,index,move:a,slot,hit,score})
  }
 }
 const best=options.sort((a,b)=>b.score-a.score)[0]
 const ready=c.order.find(i=>species[c.box[i].id].evolutions.some(e=>canEvolve(c.box[i],e,c)))
 return {best,ready}
}

// Spot a shared weakness before placement. Only use the moves visible
// in this battle and the four moves currently equipped by each partner.
export function sharedWeakness(c,foes,limit,weather){
 const team=c.order.map(i=>c.box[i]),leads=team.slice(0,limit)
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

