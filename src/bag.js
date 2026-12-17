import {conditions,innateBlock} from './conditions.js'
import {gear,items,moves,typeItems} from './rules.js'
import {species,derive,health,evolutionPlan} from './roster.js'
import {statKeys,statNames} from './training.js'

// Between battles, use items only when they can change this partner.
// Stones open the normal evolution preview. Only its confirmation spends one.
export const stone=k=>!!gear[k]&&k.endsWith(' Stone')
export const medicine=k=>k==='Potion'||k==='Full Restore'||k==='Revive'
export function stoneFor(m,k){
 return species[m.id].evolutions.findIndex(([,method,target])=>method==='Item'&&target===k)
}
export function itemPlan(c,i,item,mode){
 const m=c.box[i]
 if(!m||!Number.isInteger(i)||!Object.hasOwn(items,item)||!(c.bag[item]>0))return
 const s=species[m.id],path=stoneFor(m,item)
 if(mode==='give'&&Object.hasOwn(gear,item)){
  if(m.held===item)return {reason:'Already holding this item'}
  const before=derive(m),after=derive({...m,held:item})
  const summary=[...statKeys,'steps','jump','cap'].flatMap((key,i)=>
   before[key]===after[key]?[]:[(statNames[i]||['Move','Jump','EP'][i-6])+' '+before[key]+' → '+after[key]])
  if(item==='Sitrus Berry')summary.push('At '+Math.floor(after.max/2)+' HP or less · +'+Math.floor(after.max/4)+' HP')
  if(item==='Leppa Berry'){
   const count=m.moves.filter(k=>moves[k].c<=3).length
   summary.push('0 → 3 / '+after.cap+' EP · '+count+' of '+m.moves.length+' moves cost 3 EP or less')
  }
  if(item==='Lum Berry'){
   const immune=conditions.filter(k=>innateBlock(s,k))
   summary.push(immune.length?'Already immune to '+immune.join(' and '):'Covers all '+conditions.length+' status conditions')
  }
  if(item==='Leftovers')summary.push('Recover '+Math.max(1,Math.floor(after.max/16))+' HP each turn')
  if(typeItems[item]){
   const affected=m.moves.filter(k=>moves[k].p>0&&moves[k].type===typeItems[item])
   summary.push(affected.length?affected.join(', ')+' +15%':'No matching moves equipped')
  }
  if(stone(item))summary.push(path<0?'Cannot evolve with this stone':'Can evolve into '+species[s.evolutions[path][0]].name)
  return {mode,summary:summary.join(' · ')||items[item][0],returned:m.held}
 }
 if(mode!=='use')return
 if(stone(item)){
  const next=path>=0&&evolutionPlan(m,s.evolutions[path],c)
  return next?{mode,path,summary:'Evolve into '+species[next.id].name}:{reason:'No effect'}
 }
 if(!medicine(item))return
 const hp=health(m),{max}=derive(m)
 if(item==='Revive'&&hp)return {reason:'Has not fainted'}
 if(!hp&&item!=='Revive')return {reason:'Needs a Revive'}
 if(hp>=max)return {reason:'Full HP'}
 const after=item==='Revive'?Math.ceil(max/2):item==='Potion'?Math.min(max,hp+32):max
 return {mode,hp,after,max,summary:'HP '+hp+' → '+after+' / '+max}
}
export function applyItemPlan(c,i,item,mode){
 const p=itemPlan(c,i,item,mode)
 if(!p||p.reason||p.path!=null)return false
 const m=c.box[i]
 if(mode==='give'){
  if(m.held)c.bag[m.held]=(c.bag[m.held]||0)+1
  m.held=item
 }else if(p.after===p.max)delete m.condition
 else m.condition=p.after/p.max
 c.bag[item]--
 return true
}
