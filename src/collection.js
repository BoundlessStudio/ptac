import {ids,species} from './roster.js'
import {populations,requests,storyline} from './story.js'

// The Pokédex records species over a trainer's entire journey. The PC
// describes today's individual partners. An evolution changes only the latter
// for the previous form. The new form gets an entry of its own.
export const guardians=ids.filter(id=>!populations.some(list=>list.includes(id)))
export const sanctuaries=id=>[...storyline,...requests].filter(q=>q.edict&&q.enemy[0]===id)
const offerings={144:'Never-Melt Ice',145:'Magnet',146:'Charcoal',150:'Twisted Spoon',151:'Expert Belt'}
// Mission records are the source of truth, including in pre-trial saves. An
// existing partner stays registered even with only one sanctuary complete.
export function guardianProgress(c,id){
 const trials=sanctuaries(id)
 const cleared=trials.filter(q=>(storyline.includes(q)?c.done:c.side).includes(q.n))
 return {trials,cleared,wins:cleared.length,joined:c.caught.includes(id),gift:offerings[id]}
}
export function guardianTrial(c,q){
 if(!q?.edict)return q
 const {cleared,trials,joined,gift}=guardianProgress(c,q.enemy[0])
 const previous=cleared.find(p=>p.edict!==q.edict)
 const done=cleared.some(p=>p.edict===q.edict)
 // Either route can be the final test. Never send a late-game party back
 // to a level 9 fight. At two thirds HP the first sanctuary returns.
 const level=previous&&!done?Math.min(55,Math.max(...trials.map(p=>p.level+2),
  Math.round(c.order.reduce((n,i)=>n+c.box[i].level,0)/c.order.length))):q.level
 return {...q,level,trial:{previous:previous?.edict,joined,gift,done,wins:cleared.length,
  next:trials.find(p=>p.edict!==q.edict)?.title}}
}
export function completeDex(c){
 if(!c?.caught||c.caught.length<ids.length)return false
 const records=new Set(c.caught)
 return ids.every(id=>records.has(id))
}
export function dexIndex(c){
 const caught=new Set(c.caught),seen=new Set(c.seen),partners=new Map(),shine=new Set()
 for(const [index,m] of c.box.entries()){
  const group=partners.get(m.id)||[]
  group.push(index);partners.set(m.id,group)
  if(m.luminous)shine.add(m.id)
 }
 const tally=list=>{
  const missing=list.filter(i=>!caught.has(i))
  return {total:list.length,caught:list.length-missing.length,missing}
 }
 return {caught,seen,partners,shine,all:tally(ids),regions:populations.map(tally),special:tally(guardians)}
}
export function recordSightings(c,b){
 for(const v of b.units){
  if(v.wisp||v.reserve&&!v.deployed||!species[v.id]||c.seen.includes(v.id))continue
  c.seen.push(v.id)
 }
}

export const wildStars=b=>b.units.filter(v=>v.wild&&v.hp>0&&v.luminous&&!v.reserve&&!v.wisp)

