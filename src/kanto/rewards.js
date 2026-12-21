import {labPartners} from '../trainer.js'
import {freeSpaces} from '../capacity.js'
import {species,createMon} from '../roster.js'
import {items} from '../rules.js'
import {catalogByKey,complete,choices,passes} from '../story.js'
import {missionAt,firstTeam,mistyGift,gyms,capFor,standing,ranks,benefits,honor,honors,notorietyNames,notoriety,pendingChoice} from './progress.js'
import {mixSeed} from '../wild-odds.js'
import {add} from './care.js'

export const register=(c,id)=>{
 if(!c.caught.includes(id))c.caught.push(id)
 if(!c.seen.includes(id))c.seen.push(id)
}
export function registerEvolution(c,id){
 register(c,id)
 if(!c.evolved?.includes(id))(c.evolved??=[]).push(id)
}
export function recruit(c,m,r){
 if(!freeSpaces(c))return
 const index=c.box.length
 r?.arrivals.push({index,first:!c.caught.includes(m.id)})
 c.box.push(m);register(c,m.id)
 r?.names.push((m.luminous?'✦ ':'')+species[m.id].name)
 if(c.order.length<6)c.order.push(index)
 return index
}
const receipt=(k,n)=>(n>1?n+' × ':'')+k
function issue(c,r,k,n=1){
 add(c,k,n);r?.extras.push(receipt(k,n))
}
const packs={
 Research:[{}, {},{'Ultra Ball':5},{'Quick Ball':5},{'Ultra Ball':10,'Catching Charm':1}],
 Rescue:[{},{Revive:3},{},{'Full Restore':4},{Revive:5,'Full Restore':5}],
 League:[{},{'Eviolite':1},{'Wise Glasses':1,'Muscle Band':1},{'Expert Belt':1,'Shell Bell':1},{'Leftovers':1,'Choice Scarf':1,'Metronome':1}]
}
const rankNotice=(org,i)=>ranks[org][i]+' · '+benefits[org][i]
// Saved wins include both the rank description and its item receipts. For a
// one-item pack the receipt already explains the benefit, including quantity.
const singleGifts=new Map()
for(const [org,levels] of Object.entries(packs))levels.forEach((pack,i)=>{
 const goods=Object.entries(pack)
 if(goods.length===1)singleGifts.set(rankNotice(org,i),{rank:ranks[org][i],gift:receipt(...goods[0])})
})
export function rewardLines(extras=[]){
 const lines=[],counts=new Map()
 for(const [i,line] of extras.entries()){
  const single=singleGifts.get(line)
  if(single&&extras[i+1]===single.gift){lines.push(single.rank);continue}
  const match=/^(\d+) × (.+)$/.exec(line),key=match?.[2]||line
  if(!Object.hasOwn(items,key)){lines.push(line);continue}
  if(!counts.has(key))lines.push(key)
  counts.set(key,(counts.get(key)||0)+(match?Number(match[1]):1))
 }
 return lines.map(line=>counts.has(line)?line+' ×'+counts.get(line):line)
}
// Reaching an unchosen organization's fourth rank remains possible after
// Silph. Until a commitment is made no group can cross the final threshold.
export function grant(c,org,amount,r){
 if(!Object.hasOwn(ranks,org)||!Number.isInteger(amount)||amount<=0)return 0
 const previous=standing(c,org)
 const delta=Math.min(amount,(c.commitment===org?40:39)-c.bond[org])
 if(delta<=0)return 0
 c.bond[org]+=delta
 r?.extras.push(org+' +'+delta)
 for(let i=previous;i<standing(c,org);i++){
  r?.extras.push(rankNotice(org,i))
  for(const [k,n] of Object.entries(packs[org][i]))issue(c,r,k,n)
 }
 return delta
}
export function decide(c,k,org){
 const data=choices[k]?.[2].find(a=>a[0]===org)
 if(!data||pendingChoice(c)?.n!==k||!c.done.includes(k)||c.flags[k])return false
 c.flags[k]=org
 if(k===catalogByKey.fossils.n&&complete(c,'raid'))c.lateMoon=true
 if(k===catalogByKey.takeover.n)c.commitment=org
 const points=grant(c,org,2)
 c.log.unshift('Day '+c.day+' · '+data[1]+' · '+org+(points?' +'+points:''))
 if(k===catalogByKey.takeover.n)c.log.unshift('Day '+c.day+' · Jenny matched the key in Giovanni’s office to Viridian Gym. He’s the missing Leader.')
 c.log.length=Math.min(100,c.log.length)
 return true
}
export function giftId(c,q){
 if(mistyGift(c,q))return 7
 const unpicked=labPartners.filter(id=>id!==firstTeam(c))
 const other=key=>catalogByKey[key].pick.find(id=>id!==c.picks[key])
 const options={starterA:unpicked[0],starterB:unpicked[1],otherFossil:other('fossilLab'),otherFighter:other('spar')}
 return options[q.partner]||q.partner
}
function present(c,id,q,r){
 const m=createMon(id,Math.min(capFor(c),q.key==='starterA'||q.key==='starterB'||mistyGift(c,q)?5:Math.max(5,q.level)),mixSeed(c.seed^id))
 m.met={day:c.day,place:q.place,map:q.map,level:m.level,ball:''}
 return recruit(c,m,r)
}
export function claimPartner(c,key,id){
 const q=pendingChoice(c)
 if(!q||q.key!==key||!q.pick?.includes(id))return false
 if(!freeSpaces(c))return false
 present(c,id,missionAt(c,q))
 c.picks[key]=id
 c.log.unshift('Day '+c.day+' · '+species[id].name+' joined you.')
 c.log.length=Math.min(100,c.log.length)
 return true
}
export function rewardMission(c,q,r){
 if(q.rocket){
  const before=notoriety(c)
  c.heat+=q.rocket
  if(notoriety(c)!==before)r.extras.push('Rocket · '+notorietyNames[notoriety(c)])
 }
 if(q.gymId!=null&&!c.badges.includes(q.gymId)){
  const g=gyms[q.gymId]
  c.badges.push(g.id)
  c.tms.push(g.tm)
  r.badge=g.badge
  r.extras.push('TM · '+g.tm,'Training limit · Lv. '+capFor(c))
 }
 if(q.org)grant(c,q.org,q.points||2,r)
 if(q.gymId!=null)grant(c,'League',2,r)
 if(q.tech&&!c.techniques.includes(q.tech)){
  c.techniques.push(q.tech)
  r.extras.push('Field move · '+passes[q.tech])
 }
 if(q.keyItem&&!c.keyItems.includes(q.keyItem)){c.keyItems.push(q.keyItem);r.extras.push(q.keyItem)}
 if(q.gift)issue(c,r,q.gift)
 if(q.partner)present(c,giftId(c,q),q,r)
 if(q.local&&honor(c,q.local)){
  r.extras.push(honors[q.local])
  if(q.local==='saffron'){issue(c,r,'Expert Belt');issue(c,r,'Wise Glasses')}
 }
 if(q.side&&!q.edict&&!q.gift&&!q.partner&&!q.pick)issue(c,r,'Great Ball')
}
