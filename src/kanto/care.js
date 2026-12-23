import {health,derive,species,getLearn,levelUp,costForLevel} from '../roster.js'
import {spendHeldItems} from '../berries.js'
import {standing,honor,capFor} from './progress.js'
import {whereabouts} from './atlas.js'
import {gear,items,balls,moves} from '../rules.js'
import {machines,departments} from './field-data.js'
import {innateBlock} from '../conditions.js'

export const party=c=>c.order.map(i=>c.box[i])
export const fit=m=>m.condition!==0
export const fitCount=c=>party(c).filter(fit).length
export const needsCare=m=>m.condition<1||!!m.fieldAilments
export const bagCeiling=100_000_000
export const add=(c,k,n=1)=>c.bag[k]=Math.min(bagCeiling,(c.bag[k]||0)+n)
export const lasting=['burn','poison','sleep','paralysis','toxic']
export function carryHealth(b,team){
 spendHeldItems(b,team)
 for(const v of b.units){
  if(v.side||v.npc||(!v.deployed&&!v.treated)||v.index==null||!team[v.index])continue
  const m=team[v.index]
  m.condition=v.hp/v.max
  const active=lasting.filter(k=>v.status[k]>0&&!innateBlock(species[m.id],k))
  if(active.length)m.fieldAilments=Object.fromEntries(active.map(k=>[k,v.status[k]]))
  else delete m.fieldAilments
 }
}
export function healTeam(team){
 let count=0
 for(const m of team){
  if(needsCare(m))count++
  delete m.condition
  delete m.fieldAilments
 }
 return count
}
export function healAtCentre(c){
 if(!whereabouts(c).center||c.league)return 0
 return healTeam(c.box)
}
export const restores=['Potion','Full Restore','Revive','Full Heal']
export function useMedicine(m,bag,name){
 if(!m||!restores.includes(name)||!bag[name])return false
 const down=!fit(m)
 if(down!==(name==='Revive'))return false
 if(name==='Full Heal'){
  if(!m.fieldAilments)return false
  delete m.fieldAilments
  bag[name]--
  return true
 }
 const max=derive(m).max,hp=health(m,max)
 if(!down&&hp>=max&&!(m.fieldAilments&&name==='Full Restore'))return false
 m.condition=name==='Revive'?Math.ceil(max/2)/max:name==='Full Restore'?1:Math.min(1,(hp+32)/max)
 if(name!=='Potion')delete m.fieldAilments
 bag[name]--
 return true
}
export function discount(c,k){
 const offer=honor(c,'celadon')?10:0
 if(balls.includes(k)&&honor(c,'viridian')||!gear[k]&&!balls.includes(k)&&standing(c,'Rescue')||
   gear[k]&&standing(c,'League'))return 20+offer
 return offer
}
export const price=(c,k)=>Math.ceil(items[k][1]*(100-discount(c,k))/100)
// A TM can teach a future level-up move early or add compatible coverage.
const allMachines={...machines,...departments}
export const storeTMs=Object.keys(departments)
export const ownedTMs=c=>c.storeTMs?[...c.tms,...c.storeTMs]:c.tms
export const tmFor=(id,k)=>Object.hasOwn(allMachines,k)&&(species[id].learn.includes(k)||allMachines[k].includes(id))
// A stored move can come from an earlier evolution or from a compatible
// TM. Check the source independently of the save's claimed move history.
const machineNames=Object.keys(moves).filter(k=>Object.hasOwn(allMachines,k))
export function legalMovePool(m){
 const names=new Set()
 for(let id=m.id;species[id];id=species[id].parent){
  for(const k of getLearn({id,level:m.level}))names.add(k)
  for(const k of machineNames)if(tmFor(id,k))names.add(k)
 }
 return names
}
export const tmEligible=(c,m,k)=>!!m&&ownedTMs(c).includes(k)&&tmFor(m.id,k)&&!getLearn(m).includes(k)
export function tmPrice(c,k){
 return storeTMs.includes(k)?(k==='Swift'?100:200)*(honor(c,'celadon')?.9:1):0
}
export function buyTM(c,k){
 const cost=tmPrice(c,k)
 if(!cost||c.place!=='celadon'||c.league||c.puzzle||c.coins<cost||ownedTMs(c).includes(k))return false
 c.coins-=cost
 ;(c.storeTMs??=[]).push(k)
 return true
}
export function teachTM(c,index,k){
 const m=c.box[index]
 if(c.league||!tmEligible(c,m,k))return false
 m.legacy=[...(m.legacy||[]),k]
 return true
}
export function service(c,index){
 if(c.league||!honor(c,c.place))return false
 if(c.place==='lavender'&&c.fujiDay!==c.day){
  c.fujiDay=c.day
  for(const m of party(c))m.bond=Math.min(100,m.bond+8)
  return true
 }
 const m=c.box[index]
 if(c.place==='cinnabar'&&c.order.includes(index)&&m&&m.level<capFor(c)&&c.labDay!==c.day){
  c.labDay=c.day
  levelUp(m,costForLevel(m.level),capFor(c))
  return true
 }
 return false
}
