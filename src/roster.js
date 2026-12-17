// Replaceable roster: every rule and save uses a numerical field-guide id.
import {expandedLearnset} from './learnset-update.js'
import {levelMoves} from './level-moves.js'
import {dex} from './species.js'
import {details} from './dex-data.js'
import {trainingBonus} from './training.js'
import {schools,natures,clamp,choose,moves} from './rules.js'
import {catalog} from './catalog.js'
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
export const passives={
 'Limber':'Immune to stun until Transform replaces this Ability.',
 'Blaze':'Fire moves gain 40% at half HP or less.','Torrent':'Water moves gain 40% at half HP or less.','Overgrow':'Grass moves gain 40% at half HP or less.',
 'Static':'Immune to stun. Electric hits interrupt charged moves.','Keen eye':'Ignores poor visibility.','Shell':'Reduces move damage by 3, to a minimum of 1.',
 'Levitate':'Immune to Ground moves. Floats over hazards and uneven ground.','Synchrony':'Protects adjacent allies from sleep.',
 'Runaway':'Gains two steps below half health.','Chlorophyll':'Speed rises 35% in sunlight. Charge times stay fixed.','Swift swim':'Speed rises 35% in rain. Charge times stay fixed.',
 'Sturdy':'At full HP, survives a knockout hit with 1 HP.','Guts':'Damage +25% with an ailment.','Shadow':'Crosses barriers and ignores flanking.',
 'Adapt':'Same-type attacks on the first turn deal 15% extra damage.','Mender':'Restores 4 HP to adjacent allies at turn start.',
 'Hustle':'Damage +20% against targets below half HP.','Spines':'Close attackers take 5 damage.','Conduit':'Immune to Electric moves. Electric hits restore 2 EP.',
 'Frost coat':'Immune to Speed drops. Recovers 4 HP each turn in snow.','Last light':'Recovers 8 HP on defeating a foe.','Regrowth':'Recovers 4 HP each turn.',
 'Sand veil':'Ignores sand damage and takes 20% less move damage in sandstorms.','Pressure':'Adjacent foes recover 1 less EP.',
 'Inner light':'Recovers 1 extra EP each turn.','Light feet':'Ignores moves that limit walking to one step.','Intimidate':'Adjacent foes deal 13% less damage.',
 'Clarity':'Immune to sleep.','Clear scales':'Immune to Speed drops and forced movement.','Magic guard':'Ignores ground hazards.'
}
// These are learnable moves. They always take one of the four slots in battle.
const techniques={Normal:'Helping Hand',Fire:'Swift Rush',Water:'Fortify',Electric:'Tailwind',Grass:'Vine Wall',Ice:'Starfall',Fighting:'Drive',Poison:'Ambush',Ground:'Rupture',Flying:'Tailwind',Psychic:'Starfall',Bug:'Synthesis',Rock:'Fortify',Ghost:'Call wisp',Dragon:'Triplet',Dark:'Ambush',Steel:'Drive',Fairy:'Chorus'}
// Add the catch move at an unused level. All existing moves keep their original unlocks.
const swipers=new Set([1,2,3,4,5,6,7,8,9,15,21,22,27,28,46,47,52,53,83,98,99,104,105,123,127,135,151])
const regularLevel=i=>Math.max(1,(i-4)*2)
// The old type pools are only needed when bringing a saved team forward.
const oldPools={}
export const byName={}
for(const [n,record] of Object.entries(catalog)){
 const id=+n
 const [name,kinds,mode,passive,hp,atk,def,spd,spa,custom,evolutions,stage,rarity,size,spdDef]=record
 const types=kinds.split(' '),[first,secondary=first]=types
 const s=schools[first],t=schools[secondary]
 const draft=custom.split('/')
 const dusk=[24,52,53,94,97,150].includes(id)?['Midnight','Eclipse']:[]
 const learn=levelMoves[id].split('/'),levels=learn.map((_,i)=>regularLevel(i))
 if(swipers.has(id)){
  const at=levels.filter(level=>level<5).length
  learn.splice(at,0,'False Swipe');levels.splice(at,0,5)
 }
 oldPools[id]=[...new Set([...draft,choose(t,id+4),...types.map(k=>techniques[k]),...dusk,...s.flatMap((k,i)=>[k,t[i]]),'Feint','Vault',...t].filter(Boolean))]
 const [, ,height,,parent,catchRate,...base]=dex[id-1]
 const [genus,weight]=details[id]
 const d={id,name,types,mode,passive,style:wildStyle(id),hp,atk,def,spd,spa,spdDef,...expandedLearnset(id,learn,levels),evolutions,stage,rarity,size,base,height:height/10,weight:weight/10,genus,parent,catchRate}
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
// Each nature has all 4^6 possible sets of individual values. One uniform
// draw picks the nature and six disjoint pairs of bits, with no reroll.
export function wildMon(id,level,draw,luminous=false,moveRoll=null){
 const value=Math.floor(draw*natures.length*4096)
 const m=partner(id,level,natures[value>>>12],[0,2,4,6,8,10].map(shift=>(value>>>shift)&3),luminous)
 // Keep early hunts approachable and scripted battles intact. One slot
 // can vary later, retaining the signature move and an affordable attack.
 if(level>=8&&moveRoll!=null){
  const pool=getLearn(m).filter(k=>!m.moves.includes(k)&&k!=='False Swipe'&&moves[k].c<=6)
  const recent=pool.slice(-6),pick=recent[Math.floor(moveRoll*recent.length)]
  const slot=[3,2,1].find(i=>m.moves.some((k,j)=>j!==i&&moves[k].p&&moves[k].c<=2))
  if(pick)m.moves[slot??3]=pick
 }
 return m
}
export const learnedAt=(i,s)=>s?s.levels[i]:regularLevel(i)
export const v12Moves=m=>oldPools[m.id].filter((k,i)=>m.level>=learnedAt(i))
export function getLearn(m){
 const s=species[m.id]
 if(m.id===132)return s.learn.slice()
 return [...new Set([...s.learn.filter((k,i)=>m.level>=learnedAt(i,s)),...(m.legacy||[])])]
}
export const costForLevel=l=>40+l*4
export function levelUp(m,xp){
 const before=m.level
 m.xp+=xp
 while(m.level<55&&m.xp>=costForLevel(m.level)){m.xp-=costForLevel(m.level);m.level++}
 if(m.level===55)m.xp=0
 m.bond=clamp(m.bond+5,0,100)
 return m.level-before
}
export const skillPoints=m=>Math.max(0,Math.min(4,Math.floor(m.level/4))-m.skills.length)
export function derive(m){
 const s=species[m.id],l=m.level,n=m.nature,h=m.held,b=trainingBonus(s.types,m.skills)
 const max=Math.round(s.hp+3.2*l+m.iv[0]+(n==='Gentle'?8:0)+(h==='Amber bell'?12:0))+b.max
 const attack=s.atk+Math.floor(1.2*l)+m.iv[1]+(n==='Spirited'?3:0)+(h==='Fang bead'?4:0)+b.attack
 const defense=s.def+Math.floor(.75*l)+m.iv[2]+(n==='Bold'?3:0)+(h==='Iron band'?3:0)+b.defense
 const spAttack=s.spa+Math.floor(1.2*l)+(m.iv[3]||0)+(n==='Modest'?3:0)+(h==='Wise glasses'?4:0)+b.spAttack
 const spDefense=s.spdDef+Math.floor(.75*l)+(m.iv[4]||0)+(n==='Calm'?3:0)+(h==='Silk vest'?3:0)+b.spDefense
 const speed=s.spd+(m.iv[5]||0)+(n==='Curious'?6:0)+(h==='Dawn ribbon'?10:0)+b.speed
 const steps=(s.spd>=131?5:s.spd>=97?4:3)+(h==='Sailcloth'?1:0)
 const jump=(['climb','jump'].includes(s.mode)?3:1)+(n==='Wild'?1:0)+(s.stage>0?1:0)
 const cap=6+(n==='Patient'?2:0)+(h==='Star prism'?2:0)
 return {max,attack,defense,spAttack,spDefense,speed,steps,jump,cap}
}
// Fractions survive level and gear changes. Avoid creating an extra HP
// when a restored fraction multiplies to slightly above a whole number.
export const health=(m,max=derive(m).max)=>Math.ceil(max*(m.condition??1)-1e-8)
export function canEvolve(m,e,c){
 const [to,method,value]=e
 return method==='Level'?m.level>=value:method==='Bond'?m.bond>=value:method==='Item'?m.held===value||c.bag[value]>0:method==='Time'?m.level>=value&&((c.hour<6||c.hour>=18)):method==='Badge'?c.badges.length>=value:false
}
// Build the prospective partner without touching the save or spending a
// stone. A training choice stays equipped unless its slot is explicitly used.
export function evolutionPlan(m,e,c,slot=-1){
 if(!e||!species[m.id].evolutions.some(path=>path.every((value,i)=>value===e[i]))||!canEvolve(m,e,c))return
 if(!Number.isInteger(slot)||slot< -1||slot>=m.moves.length)return
 const next={...m,id:e[0],moves:m.moves.slice(),legacy:getLearn(m),bond:Math.min(100,m.bond+10)}
 const s=species[next.id]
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

