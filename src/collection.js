import {ids,species} from './roster.js'
import {populations,requests,storyline} from './story.js'
import {localPool,whereabouts,places} from './kanto/atlas.js'

// The Pokédex records species over a trainer's entire journey. The PC
// describes today's individual partners. An evolution changes only the latter
// for the previous form. The new form gets an entry of its own.
export const guardians=[144,145,146,150,151]
export const sanctuaries=id=>[...storyline,...requests].filter(q=>q.edict&&q.enemy[0]===id)
const offerings={144:'Never-Melt Ice',145:'Magnet',146:'Charcoal',150:'Twisted Spoon',151:'Expert Belt'}
// Count each victory once, independently of the number of times a save is opened.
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
 // The second meeting brings back the first arena effect at two thirds HP.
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
 const byPlace=Object.fromEntries(places.filter(p=>p.habitat).map(p=>[p.id,tally(localPool(p))]))
 const living=ids.every(id=>partners.has(id))
 return {caught,seen,partners,shine,living,evolved:new Set(c.evolved),byPlace,all:tally(ids),here:byPlace[c.place]||tally([]),regions:populations.map(tally),special:tally(guardians)}
}
export function recordSightings(c,b){
 for(const v of b.units){
  if(v.reserve&&!v.deployed||!species[v.id]||c.seen.includes(v.id))continue
  c.seen.push(v.id)
 }
}

export const wildStars=b=>b.units.filter(v=>v.wild&&v.hp>0&&v.luminous&&!v.reserve)

