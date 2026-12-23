// Replaceable roster: every rule and save uses a numerical field-guide id.
import {levelMoves,unlockLevels} from './level-moves.js'
import {dex} from './species.js'
import {details} from './dex-data.js'
import {trainingBonus} from './training.js'
import {natures,clamp,choose,moves,affinity} from './rules.js'
import {blocksType} from './abilities.js'
import {catalog} from './catalog.js'
import {innateBlock} from './conditions.js'
export const species={}
export const movementNames={climb:'Climber',jump:'Jumper',fly:'Flight',walk:'Land',swim:'Swimmer',phase:'Phasing',burrow:'Burrower'}
// The field guide and wild AI share these ecology groups. Membership stays
// stable across regions, saves and encounter seeds.
export const instincts={
 pack:['Pack hunter','Stays close to its group and targets the same opponent.'],
 keeper:['Territorial','Defends its starting ground and attacks intruders first.'],
 timid:['Cautious','Keeps its distance when badly hurt.'],
 ambush:['Ambusher','Looks for cover and attacks a flank or exposed back.'],
 parent:['Protector','Stays near young or wounded allies and challenges their attackers.'],
 hunter:['Hunter','Pursues isolated or weakened targets.']
}
const groups={
 pack:[12,15,16,17,18,19,20,21,22,25,26,41,42,56,57,58,59,60,72,73,77,78,81,82,84,85,100,101,102,116,117,118,119,128],
 keeper:[11,14,24,28,34,45,61,62,66,67,68,71,74,75,76,80,88,89,90,91,95,98,99,103,105,108,111,112,114,127,130,143],
 timid:[1,7,10,13,27,29,32,35,37,39,43,46,48,50,54,63,79,86,104,120,129,133,138,140,147],
 ambush:[23,38,47,49,51,52,53,64,65,69,70,92,93,94,96,97,109,110,122,123,124,132,137,141],
 parent:[3,6,9,30,31,33,36,40,87,113,115,131,148,149,151]
}
export const wildStyle=id=>Object.keys(groups).find(k=>groups[k].includes(id))||'hunter'
export {passives} from './abilities.js'
const regularLevel=i=>Math.max(1,(i-4)*2)
export const byName={}
for(const [n,record] of Object.entries(catalog)){
 const id=+n
 const [name,kinds,mode,passive,hp,atk,def,spd,spa,,evolutions,stage,rarity,size,spdDef]=record
 const types=kinds.split(' ')
 const learn=levelMoves[id].split('/'),levels=unlockLevels[id]
 const [, ,height,,parent,catchRate,...base]=dex[id-1]
 const [genus,weight]=details[id]
 const d={id,name,types,mode,passive,style:wildStyle(id),hp,atk,def,spd,spa,spdDef,learn,levels,evolutions,stage,rarity,size,base,height:height/10,weight:weight/10,genus,parent,catchRate}
 species[id]=d
 byName[name]=id
}
export const ids=Object.keys(species).map(Number)
export const starters=ids.filter(k=>!species[k].stage)
function partner(id,level,nature,iv,luminous){
 return {id,level,nature,iv,xp:0,bond:10,moves:species[id].learn.slice(0,4),skills:[],held:'',luminous}
}
// Keep scripted teams and authored starter stats stable.
export function createMon(id,level=5,seed=id,luminous=false){
 return partner(id,level,choose(natures,Math.floor(seed/3)),[1,7,17,11,13,23].map(n=>Math.floor(seed/n)%4),luminous)
}
// Preserve the attacks a wild Pokémon needs to answer immunities. In
// particular, Protect must not take Sandslash's only hit on a flying foe.
// Use only innate typing and Abilities, never the player's party or seed.
const immuneTargets=new Map()
function immunityList(k){
 const m=moves[k]
 if(m.p<=0||k==='False Swipe')return ids
 if(!immuneTargets.has(m.type))immuneTargets.set(m.type,ids.filter(id=>{
  const s=species[id]
  return !affinity(m.type,s.types)||blocksType(s,m)
 }))
 return immuneTargets.get(m.type)
}
function wildVariation(kit,recent,roll){
 const pick=recent[Math.floor(roll*recent.length)]
 if(!pick||moves[pick].p<=0)return pick
 // Four adjacent attacks can strand a group behind the first attacker.
 // Prefer a cheap ranged option over another contact hit when one exists.
 if(moves[pick].r===1&&kit.length===4&&kit.every(k=>moves[k].p>0&&moves[k].r===1)){
  const ranged=recent.filter(k=>moves[k].p>0&&moves[k].r>1&&moves[k].c<=2)
  if(ranged.length)return ranged[Math.floor(roll*ranged.length)]
 }
 // A third attack of one type cannot help from behind a partner if the
 // foe is immune and the only coverage is contact. Prefer a known ranged
 // alternative from the same level band. Keep the same single roll.
 const slot=wildSlot(kit,pick),kept=kit.filter((_,i)=>i!==slot)
 if(kept.filter(k=>moves[k].p>0&&moves[k].type===moves[pick].type).length>=2){
  const gaps=immunityList(pick).filter(id=>!kept.some(k=>moves[k].r>1&&!immunityList(k).includes(id)))
  if(gaps.length){
   const other=recent.filter(k=>moves[k].r>1&&gaps.every(id=>!immunityList(k).includes(id)))
   if(other.length)return other[Math.floor(roll*other.length)]
  }
 }
 return pick
}
function wildSlot(kit,pick){
 const slots=[3,2,1].filter(i=>kit.some((k,j)=>j!==i&&k!=='False Swipe'&&moves[k].p>0&&moves[k].c<=2))
 if(slots.length<2||kit.length<4)return slots[0]
 // Prefer the usual last slot unless dropping it would newly strand
 // the user against a target that another legal combination can hit.
 const answered=kit.map(immunityList),extra=immunityList(pick)
 let best=Infinity,chosen
 for(const i of slots){
  const remaining=[extra,...answered.filter((_,j)=>i!==j)]
  const shortest=remaining.reduce((a,b)=>b.length<a.length?b:a)
  let cost=0
  for(const id of shortest)if(!answered[i].includes(id)&&remaining.every(immune=>immune.includes(id)))cost++
  if(cost<best){best=cost;chosen=i}
  if(!cost)break
 }
 return chosen
}
// Each nature has all 4^6 possible sets of individual values. One uniform
// draw picks the nature and six disjoint pairs of bits, with no reroll.
export function wildMon(id,level,draw,luminous=false,moveRoll=null){
 const value=Math.floor(draw*natures.length*4096)
 const m=partner(id,level,natures[value>>>12],[0,2,4,6,8,10].map(shift=>(value>>>shift)&3),luminous)
 // Keep early hunts approachable and scripted battles intact. One slot
 // can vary later, retaining the signature move and an affordable attack.
 if(level>=8&&moveRoll!=null){
  const pool=getLearn(m).filter(k=>!m.moves.includes(k)&&k!=='False Swipe'&&moves[k].effect!=='baton'&&moves[k].c<=6)
  const recent=pool.slice(-6),pick=wildVariation(m.moves,recent,moveRoll)
  const slot=pick&&wildSlot(m.moves,pick)
  if(pick&&slot!=null)m.moves[Math.min(slot,m.moves.length)]=pick
 }
 return m
}
export const learnedAt=(i,s)=>s?s.levels[i]:regularLevel(i)
export function getLearn(m){
 const s=species[m.id]
 if(m.id===132)return s.learn.slice()
 return [...new Set([...s.learn.filter((k,i)=>m.level>=learnedAt(i,s)),...(m.legacy||[])])]
}
export const maxLevel=60
export const costForLevel=l=>40+l*4
export function levelUp(m,xp,cap=maxLevel){
 const before=m.level
 m.xp+=xp
 while(m.level<cap&&m.xp>=costForLevel(m.level)){m.xp-=costForLevel(m.level);m.level++}
 if(m.level>=cap)m.xp=0
 m.bond=clamp(m.bond+5,0,100)
 return m.level-before
}
export const skillPoints=m=>Math.max(0,Math.min(4,Math.floor(m.level/4))-m.skills.length)
// Keep a trainer's preferred item when this individual can use its bonus.
// A fully evolved Pokémon gains nothing from Eviolite. A band will not
// help a set that attacks only with special moves, and vice versa.
export function trainerGear(m,preferred){
 if(preferred==='Eviolite'&&species[m.id].evolutions.length)return preferred
 if(!['Muscle Band','Wise Glasses','Eviolite'].includes(preferred))return preferred
 const types=m.moves.filter(k=>moves[k]?.p>0).map(k=>moves[k].category)
 if(preferred==='Wise Glasses'&&types.includes('Special'))return preferred
 if(types.includes('Physical'))return 'Muscle Band'
 return types.includes('Special')?'Wise Glasses':'Leftovers'
}
// Healing has negative power. Status and recovery moves both turn off
// Assault Vest even if a teammate can otherwise attack.
export const allDamaging=m=>!!m.moves?.length&&m.moves.every(k=>moves[k]?.p>0)
export function derive(m){
 const s=species[m.id],l=m.level,n=m.nature,h=m.held,b=trainingBonus(s.types,m.skills)
 const max=Math.round(s.hp+3.2*l+m.iv[0]+(n==='Gentle'?8:0))+b.max
 const attack=s.atk+Math.floor(1.2*l)+m.iv[1]+(n==='Spirited'?3:0)+b.attack
 const defense=s.def+Math.floor(.75*l)+m.iv[2]+(n==='Bold'?3:0)+b.defense
 const spAttack=s.spa+Math.floor(1.2*l)+(m.iv[3]||0)+(n==='Modest'?3:0)+b.spAttack
 const spDefense=s.spdDef+Math.floor(.75*l)+(m.iv[4]||0)+(n==='Calm'?3:0)+b.spDefense
 const speed=s.spd+(m.iv[5]||0)+(n==='Curious'?6:0)+b.speed
 const steps=(s.spd>=131?5:s.spd>=97?4:3)+(h==='Float Stone'?1:0)
 const jump=(['climb','jump'].includes(s.mode)?3:1)+(n==='Wild'?1:0)+(s.stage>0?1:0)+(h==='Magic Balloon'?1:0)
 const cap=6+(n==='Patient'?2:0)
 const scale=(value,rate)=>Math.round(value*rate)
 const young=h==='Eviolite'&&s.evolutions.length>0
 const vest=h==='Assault Vest'&&allDamaging(m)
 return {max,attack:scale(attack,h==='Muscle Band'?1.1:1),defense:scale(defense,young?1.5:1),
  spAttack:scale(spAttack,h==='Wise Glasses'?1.1:1),spDefense:scale(spDefense,young||vest?1.5:1),
  speed:scale(speed,h==='Choice Scarf'?1.5:1),steps,jump,cap}
}
// Fractions survive level and gear changes. Avoid creating an extra HP
// when a restored fraction multiplies to slightly above a whole number.
export const health=(m,max=derive(m).max)=>Math.max(0,Math.ceil(max*(m.condition??1)-1e-8))
export function canEvolve(m,e,c){
 const [to,method,value]=e
 return method==='Level'?m.level>=value:method==='Bond'?m.bond>=value:method==='Item'?m.held===value||c.bag[value]>0:method==='Time'?m.level>=value&&((c.hour<6||c.hour>=18)):method==='Badge'?c.badges.length>=value:false
}
// Build the prospective partner without touching the save or spending a
// stone. A training choice stays equipped unless its slot is explicitly used.
export function evolutionPlan(m,e,c,slot=-1){
 if(!e||!species[m.id].evolutions.some(path=>path.every((value,i)=>value===e[i]))||!canEvolve(m,e,c))return
 if(!Number.isInteger(slot)||slot< -1||slot>=4||slot>m.moves.length)return
 const next={...m,id:e[0],moves:m.moves.slice(),legacy:getLearn(m),bond:Math.min(100,m.bond+10)}
 const s=species[next.id]
 if(next.fieldAilments){
  next.fieldAilments=Object.fromEntries(Object.entries(m.fieldAilments).filter(([k])=>!innateBlock(s,k)))
  if(!Object.keys(next.fieldAilments).length)next.fieldAilments=undefined
 }
 if(e[1]==='Item'&&m.held===e[2])next.held=''
 if(slot>=0){
  if(next.moves.includes(s.learn[0]))return
  next.moves[slot]=s.learn[0]
 }
 return next
}
export function evolve(m,e,c,slot=-1){
 const next=evolutionPlan(m,e,c,slot)
 if(!next)return false
 if(e[1]==='Item'&&m.held!==e[2])c.bag[e[2]]--
 Object.assign(m,next)
 return true
}
export const evoText=([id,method,v])=>species[id].name+' • '+(method==='Time'?'Lv. '+v+' at night':method==='Item'?v:method==='Bond'?'Friendship '+v:method+' '+v)

