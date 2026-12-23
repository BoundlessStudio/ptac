import {conditions,innateBlock} from './conditions.js'
import {gear,items,moves,typeItems,fixedDamage,meleeAttack,evolutionItems,equipment,medicines,balls,tactics,vitamins} from './rules.js'
import {berries} from './berries.js'
import {species,derive,health,evolutionPlan,allDamaging} from './roster.js'
import {statKeys,statNames} from './training.js'

// Between battles, use items only when they can change this partner.
// Stones open the normal evolution preview. Only its confirmation spends one.
export const stone=k=>evolutionItems.includes(k)
export const medicine=k=>medicines.includes(k)&&k!=='Ether'
export const bagTabs={
 Supplies:{Medicine:medicines,'Poké Balls':balls},
 'Battle items':{'Tactical consumables':Object.keys(tactics),Vitamins:Object.keys(vitamins)},
 'Held items':{'Held equipment':equipment,Berries:Object.keys(berries),'Type boosters':Object.keys(typeItems)},
 Stones:{'Evolution items':evolutionItems}
}
export const tabFor=item=>Object.keys(bagTabs).find(tab=>Object.values(bagTabs[tab]).some(group=>group.includes(item)))
export function stoneFor(m,k){
 return species[m.id].evolutions.findIndex(([,method,target])=>method==='Item'&&target===k)
}
// These are warnings, so trainers can still prepare gear for a later set.
export function inactiveGear(m,item=m.held){
 if(item==='Eviolite'&&!species[m.id].evolutions.length)return 'Inactive. Give it to a Pokémon that can still evolve.'
 if(item==='Assault Vest'&&!allDamaging(m))return 'Inactive. Equip only damaging moves for the Sp. Def bonus.'
 if(item==='Charging Charm'&&!m.moves.includes('Transform')&&!m.moves.some(k=>meleeAttack(moves[k])))
  return 'Inactive. Equip a range-1 physical attack. Seismic Toss always uses level.'
 if(item==='Rescue Hood'&&!m.moves.includes('Transform')&&!m.moves.some(k=>moves[k].p<0&&(moves[k].r||moves[k].shape!=='single')))
  return 'Inactive. Equip a move that heals a teammate, such as Life Dew, Soft-Boiled or Wish.'
 const category=item==='Muscle Band'?'Physical':item==='Wise Glasses'?'Special':''
 if(category&&!m.moves.includes('Transform')&&!m.moves.some(k=>moves[k].p>0&&!fixedDamage(moves[k])&&moves[k].category===category)){
  return category==='Physical'&&m.moves.some(k=>fixedDamage(moves[k]))?'Seismic Toss uses level. Equip another physical attack to use this bonus.':'No '+category.toLowerCase()+' attacks equipped. Choose one in Moves to use this bonus.'
 }
 return ''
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
  const warning=inactiveGear(m,item)
  if(warning)summary.push(warning)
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
   const affected=m.moves.filter(k=>moves[k].p>0&&!fixedDamage(moves[k])&&moves[k].type===typeItems[item])
   summary.push(affected.length?affected.join(', ')+' +15%':'No matching moves equipped')
  }
  if(stone(item))summary.push(path<0?'Cannot use this evolution item':'Can evolve into '+species[s.evolutions[path][0]].name)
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
 if(item==='Full Heal')return m.fieldAilments?{mode,hp,after:hp,max,summary:'Cure ailments · HP unchanged'}:{reason:'No ailments'}
 if(hp>=max&&!(item==='Full Restore'&&m.fieldAilments))return {reason:'Full HP'}
 const after=item==='Revive'?Math.ceil(max/2):item==='Potion'?Math.min(max,hp+32):max
 return {mode,hp,after,max,summary:'HP '+hp+' → '+after+' / '+max+(m.fieldAilments&&item!=='Potion'?' · Cures ailments':'')}
}
export function applyItemPlan(c,i,item,mode){
 const p=itemPlan(c,i,item,mode)
 if(!p||p.reason||p.path!=null)return false
 const m=c.box[i]
 if(mode==='give'){
  if(m.held)c.bag[m.held]=(c.bag[m.held]||0)+1
  m.held=item
 }else{
  if(item!=='Full Heal'){
   if(p.after===p.max)delete m.condition
   else m.condition=p.after/p.max
  }
  if(item!=='Potion')delete m.fieldAilments
 }
 c.bag[item]--
 return true
}
