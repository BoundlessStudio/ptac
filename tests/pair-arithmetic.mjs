// An independent, integer reference for first-use combat in Kanto 2.1.
// Inputs here are the versioned test records, never the live game exports.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {chart,dex,ids,learned,line,rules} from './contract/reference.mjs'

const digest=rows=>createHash('sha256').update(rows.sort().join('\n')).digest('hex')

// Freeze the exact (species, move, source level) list from release 20590e2.
// A compatible TM can teach something sooner. This audit follows native
// unlocks and preserved moves only, independently of the TM inventory.
const native=ids.flatMap(id=>Array.from(dex[id].native,([k,l])=>id+':'+k+':'+l))
assert.equal(digest(native),'caa103c20751674fc08d222f3b9ebc4d846d489921217e62e3322dbfa5e7ce02')
assert.equal(digest(ids.filter(id=>dex[id].parent).map(id=>{
 const {parent,evolution}=dex[id]
 return [id,parent,...evolution.slice(1)].join(':')
})),'537580acff3ae7932faf45df4baee18d71ab77be7e1c6fd90c646730f6b8397a')

// The nearest source is not necessarily the earliest. For instance,
// Ivysaur can retain Vine Whip at 16 before its own level-21 unlock.
function earliest(row){
 let first=row,floor=1
 for(const s of line(row.id)){
  const unlock=s.native.get(row.move)
  if(unlock&&Math.max(floor,unlock)<first.level){
   first={...row,from:s.id,route:'inherited',unlock,level:Math.max(floor,unlock)}
  }
  if(s.evolution?.[1]==='Level')floor=Math.max(floor,s.evolution[2])
 }
 return first
}
export const routes=learned.map(row=>({row,first:earliest(row)}))
assert.equal(digest(routes.map(({row})=>row.id+':'+row.move)),
 '2e051472a2089684f5bcb5569d68554180da0ef54fe0870c51e903f26855f378')
assert.equal(digest(routes.map(({first})=>first.id+':'+first.move+':'+first.level)),
 '18cb53939fe867576a5fce94541efa8a488079a893bc1f7bb19c041f988b63fb')
assert.equal(routes.filter(({row,first})=>row!==first).length,350)
assert.equal(routes.filter(({row})=>rules[row.move].p>0).length,2050)

// Start with the reference Pokédex stats, including the two special stats.
// Every fixture has a Bold nature, zero IVs and no training.
const halfUp=(n,d)=>Math.floor((2*n+d)/(2*d))
export function stats(id,level){
 const [hp,atk,def,spa,spd,spe]=dex[id].base
 return {
  level,max:43+halfUp(42*hp,100)+halfUp(16*level,5),
  attack:5+halfUp(158*atk,1000)+Math.floor(6*level/5),
  defense:7+halfUp(142*def,1000)+Math.floor(3*level/4),
  spAttack:5+halfUp(158*spa,1000)+Math.floor(6*level/5),
  spDefense:4+halfUp(142*spd,1000)+Math.floor(3*level/4),
  speed:55+halfUp(66*spe,100)
 }
}

const climate={Clear:{},Rain:{Fire:70,Water:125},Sun:{Fire:125,Water:70},Snow:{Ice:125},
 Sandstorm:{Ground:120,Rock:120},Thunder:{Electric:130}}
const lowHealth={Blaze:'Fire',Overgrow:'Grass',Swarm:'Bug',Torrent:'Water'}
const absorb={Levitate:'Ground','Volt Absorb':'Electric','Lightning Rod':'Electric',
 'Water Absorb':'Water','Dry Skin':'Water','Flash Fire':'Fire'}
const raised=(stat,n=0)=>n>=0?halfUp(stat*(2+n),2):halfUp(stat*2,2-n)

// A speed change is displayed after weather and paralysis. Round it only
// once, even when the stage multiplier gives a fractional intermediate.
export function displayedStat(unit,key,sky){
 const stage=unit.stages[key]||0
 if(key!=='speed')return raised(unit[key],stage)
 let n=unit.speed*(2+Math.max(stage,0)),d=2+Math.max(-stage,0)
 if((sky==='Sun'&&unit.passive==='Chlorophyll')||(sky==='Rain'&&unit.passive==='Swift Swim')){
  n*=27;d*=20
 }
 if(unit.status.paralysis)d*=2
 return halfUp(n,d)
}

// Modifier products may exceed Number.MAX_SAFE_INTEGER. Keep numerators and
// denominators exact through the final half-up rounding, even for Flail.
// This scope is a duel without allies in range or permanent equipment buffs.
export function damage(m,u,v,sky,o={}){
 const a=dex[u.id],d=dex[v.id]
 const type=d.types.reduce((n,t)=>n*chart[m.type][t],1)
 if(!type||absorb[d.passive]===m.type)return {power:0,mult:0}
 const limit=m.name==='False Swipe'||v.hp===v.max&&(d.passive==='Sturdy'||o.sash)?v.hp-1:Infinity
 if(m.name==='Seismic Toss')return {power:Math.min(limit,u.level),mult:1}
 const physical=m.category==='Physical'
 const offense=raised(physical?u.attack:u.spAttack,o.atk)
 const defense=raised(physical?v.defense:v.spDefense,o.def)
 const same=a.types.includes(m.type)
 const weather=climate[sky][m.type]??100
 const angle=d.passive==='Shell Armor'?'Front':o.angle||'Front'
 const high=o.high||0
 const base=m.p*(1000+21*u.level)+460*offense-500*defense
 let n=BigInt(base)*BigInt(4*type),den=4000n
 function times(p,q=100){n*=BigInt(p);den*=BigInt(q)}
 times(weather)
 times({Front:100,Flank:115,Rear:135}[angle])
 times(100+high*7)
 if(same)times(118)
 if(u.hp*2<=u.max&&lowHealth[a.passive]===m.type)times(140)
 if(a.passive==='Technician'&&m.p<=15)times(130)
 if(a.passive==='Iron Fist'&&m.name.endsWith(' Punch'))times(120)
 if(a.passive==='Tinted Lens'&&type<1)times(150)
 if(a.passive==='Analytic'&&o.acted)times(120)
 if(m.name==='Flail')times(5*u.max-3*u.hp,2*u.max)
 if(o.help)times(150)
 if(o.belt&&type>1)times(115)
 if(o.guard)times(50)
 if(o.screen&&!['Brick Break','Psychic Fangs'].includes(m.name))times(50)
 if(d.passive==='Thick Fat'&&['Fire','Ice'].includes(m.type))times(50)
 if(d.passive==='Multiscale'&&v.hp===v.max)times(50)
 if(d.passive==='Dry Skin'&&m.type==='Fire')times(125)
 if(d.passive==='Filter'&&type>1)times(75)
 if(d.passive==='Sand Veil'&&sky==='Sandstorm')times(80)
 if(d.passive==='Intimidate'&&physical&&o.adjacent&&!['Inner Focus','Own Tempo'].includes(a.passive))times(87)
 const result=Math.max(1,Number((2n*n+den)/(2n*den)))
 return {power:Math.min(limit,result),mult:type,offense,defense,same,angle,high,weather:weather/100}
}
