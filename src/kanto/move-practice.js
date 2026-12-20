import {moves} from '../rules.js'
import {getLearn,species} from '../roster.js'

// Spotlight actual unlocks only. When a wide movepool has lessons close
// together, favor the stronger milestone and keep the rest in the Reminder.
const cache=new Map()
export function practicePlan(id){
 if(cache.has(id))return cache.get(id)
 const s=species[id],plan=[]
 for(let i=4;i<s.learn.length;i++){
  const k=s.learn[i],level=s.levels[i]
  if(level<6||k==='False Swipe')continue
  const previous=plan.at(-1)
  if(previous&&level-previous.level<3){
   if(moves[k].p<24||moves[k].p<=moves[previous.k].p)continue
   plan.pop()
  }
  plan.push(Object.freeze({k,level,available:level,category:moves[k].category}))
 }
 cache.set(id,Object.freeze(plan))
 return plan
}

// The battle report records what the individual actually learned, excluding
// moves already known from TMs and earlier evolutions.
export function moveAwards(m,g){
 const known=getLearn(m)
 const options=[...new Set(g.moves)].filter(k=>known.includes(k))
 const lessons=practicePlan(m.id).filter(p=>p.level>g.from&&p.level<=m.level&&options.includes(p.k))
 return {lessons,options}
}
