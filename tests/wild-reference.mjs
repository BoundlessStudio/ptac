// Released 2.1 encounter contract, independent of game code. habitats.tsv
// records the ordered residents on 20590e2 rather than deriving the expected
// pool from today's atlas. A change in order can reroll existing saves.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {dex,ids,skies} from './contract/reference.mjs'
const source=readFileSync(new URL('contract/2.1/habitats.tsv',import.meta.url),'utf8').trimEnd().split(/\r?\n/)
assert.equal(source.shift(),'place\tregion\tboard\tgate\tresidents')
export const stops=source.map(row=>{
 const [id,r,m,g,list]=row.split('\t')
 const residents=list==='-'?[]:list.split(',').map(Number)
 assert.equal(new Set(residents).size,residents.length,id)
 assert.ok(residents.every(i=>ids.includes(i)),id)
 return {id,region:+r,map:+m,gate:g==='-'?'':g,residents}
})
export const where=Object.fromEntries(stops.map(p=>[p.id,p]))
export const homes=stops.filter(p=>p.residents.length)
export const pairs=homes.flatMap(p=>p.residents.map(id=>p.id+'/'+id))
export const wildIds=ids.filter(id=>homes.some(p=>p.residents.includes(id)))
assert.deepEqual([Object.keys(where).length,stops.length,homes.length,pairs.length,wildIds.length],[59,59,53,634,124])

// Badge thresholds by Pokédex number. 9 denotes Champion.
const groups={
 0:[1,4,7,10,11,13,14,16,19,21,23,25,27,29,32,35,37,39,41,43,46,48,50,52,54,56,58,60,63,66,69,72,74,77,79,81,83,84,86,88,90,92,95,96,98,100,102,104,106,107,108,109,111,114,116,118,120,122,123,127,128,129,132,133,137,138,140,142,144,145,146,147,150,151],
 1:[17,30,33,61,70],
 2:[44,64,67,75,93],
 3:[12,15,20,22,24,28,42,47,49,51,53,57,73,99,117,119],
 4:[36,40,55,78,80,82,85,87,89,97,101,105,110,125,126],
 5:[2,3,5,6,8,9,18,26,38,45,59,62,71,91,103,112,115,121,131,134,135,136,139,141],
 6:[31,34,68,76,94,113,130,143,148],
 7:[65,124],
 9:[149]
}
export const tiers=Object.fromEntries(Object.entries(groups).flatMap(([n,list])=>list.map(i=>[i,+n])))
assert.deepEqual(Object.keys(tiers).map(Number),ids)
export const rare=new Set([1,2,3,4,5,6,7,8,9,12,15,18,31,34,36,45,62,68,71,76,83,85,94,95,103,106,107,108,113,114,115,122,123,124,125,126,127,128,130,131,132,133,134,135,136,137,138,139,140,141,142,143,147,148,149])
export const caps=[10,15,20,25,30,35,40,45,55]
// Independent expectations for fixed habitats. Keep the original mean,
// floor, individual offsets and cap below for the 21 adaptive habitats.
export const fixedLevels={
 pallet:[2,4],r1:[2,5],meadow:[3,6],viridian:[3,6],r2:[4,7],forest:[3,6],
 pewter:[6,9],r3:[7,11],moon:[9,14],r4:[11,15],r5:[13,17],r6:[10,15],
 diglett:[6,10],r7:[10,14],celadon:[9,13],r8:[16,21],r9:[18,23],
 rock:[20,25],r10:[22,27],r11:[14,19],r16:[17,22],r17:[25,31],
 seafoam:[36,42],r23:[42,47],grove:[12,17],r24:[12,16],r25:[14,18],
 tower:[23,28],mansion:[35,41],plant:[34,40],cave:[50,55],reserve:[30,36]
}
assert.equal(Object.keys(fixedLevels).length,32)
assert.equal(homes.filter(p=>!fixedLevels[p.id]).length,21)
export const unlocked=(p,phase)=>p.residents.filter(i=>tiers[i]<=phase)
const climates=['Clear','Rain','Sandstorm','Clear','Sun','Snow','Clear','Thunder']
export function weather(p,day,hour){
 const region=p.region,native=climates[region]
 const index=(region+day*3+Math.trunc(hour/4))%8
 const sky=[native,'Clear',native,skies[(region+day)%6],'Sun',native,'Rain','Clear'][index]
 return ['r19','r20'].includes(p.id)?({Snow:'Rain',Sandstorm:'Thunder'})[sky]??sky:sky
}

// Calculate the independent draw streams with unsigned integer arithmetic.
// Ordinary Number products in the draw recurrence stay below 2^53.
const unsigned=n=>BigInt.asUintN(32,n)
function mix(input){
 let x=unsigned(input)
 x=unsigned((x^(x>>16n))*0x7feb352dn)
 x=unsigned((x^(x>>15n))*0x846ca68bn)
 return x^(x>>16n)
}
const width=2**32
function draws(seed){
 let n=Number(mix(seed))
 return ()=>n=(1664525*n+1013904223)%width
}
export const keyFor=c=>mix(BigInt(c.seed)^BigInt(c.expeditions+1)*0x9e3779b9n^BigInt(c.region+1)*0x85ebca6bn)
const preferNight=new Set(['Ghost','Poison','Psychic','Ice'])
export function group(c,p,phase,branches){
 const pool=unlocked(p,phase)
 const regular=pool.filter(i=>!rare.has(i)),special=pool.filter(i=>rare.has(i))
 if(!regular.length||!special.length)return
 const key=keyFor(c),next=draws(key^0x51c7a0f3n)
 const marked=mix(key^0x719c2a5dn)*10n<0x100000000n
 const count=next()>=width/2&&c.order.length>1?3:2
 const wanderer=special[(Math.floor(c.hour/4)+6*c.day+p.region)%special.length]
 const enemy=marked?[wanderer]:[]
 while(enemy.length<count){
  // The per-slot chance compounds to a group chance of 9% to 30%.
  const high=(1-next()/width)**count*100>91-3*p.region
  const remaining=pool.filter(i=>!enemy.includes(i))
  let band=remaining.filter(i=>rare.has(i)===high)
  if(!band.length){band=remaining;branches?.add('exhausted')}
  const roll=100*next()/width
  const unseen=band.filter(i=>!c.caught.includes(i))
  const dark=c.hour>=18||c.hour<6
  const nocturnal=band.filter(i=>dark&&dex[i].types.some(t=>preferNight.has(t)))
  const tide=[72,98,90,116][Math.floor(c.hour/6)]
  if(p.id==='vermilion'&&roll>=58&&band.includes(tide)){
   branches?.add('harbor '+tide)
   band=[tide]
  }else if(roll<42&&unseen.length){branches?.add('unseen');band=unseen}
  else if(roll<76&&nocturnal.length){branches?.add('night');band=nocturnal}
  else branches?.add('ordinary')
  enemy.push(band[Math.floor(next()*band.length/width)])
 }
 const cap=caps[Math.min(8,phase)],floor=Math.max(3,cap-12)
 const total=c.order.reduce((n,i)=>n+c.box[i].level,0)
 const mean=Math.floor((2*total+c.order.length)/(2*c.order.length))
 const range=fixedLevels[p.id]
 const level=range?(range[0]+range[1])>>1:Math.min(cap,Math.max(floor,mean-1))
 return {place:p.id,region:p.region,map:p.map,rare:marked,enemy,level,weather:weather(p,c.day,c.hour),wanderer}
}
const natures='Bold Curious Gentle Spirited Patient Wild Modest Calm'.split(' ')
export function individuals(c,q,range=fixedLevels[q.place]){
 const key=keyFor(c)
 const traits=draws(key^0xb6538073n),palette=draws(key^0x27d4eb2fn),extra=draws(key^0x63e13597n)
 const charm=q.charm??ids.every(id=>c.caught.includes(id))
 return q.enemy.map((id,i)=>{
  const replacement=q.replaced&&i===q.enemy.length-1
  const owner=mix(key^BigInt(id)*0x632be5abn^BigInt(i+1)*0x78d4f267n)
  const stats=replacement?draws(owner^0xb6538073n):traits
  const roll=replacement?draws(owner^0x27d4eb2fn):palette
  const bonus=replacement?draws(owner^0x63e13597n):extra
  const threshold=width/(q.rare&&i===0?256:512)
  const normal=roll(),second=charm?bonus():width
  const luminous=normal<threshold||second<threshold
  const levelRoll=stats()
  const level=range?range[0]+Math.floor(levelRoll*(range[1]-range[0]+1)/width):
   Math.min(caps[c.badges.length],Math.max(1,q.level-1+Math.floor(levelRoll/(width/4))))
  const draw=Math.floor(stats()/131072)
  const iv=Array.from({length:6},(_,n)=>Math.floor(draw/4**n)%4)
  return {id,level,nature:natures[Math.floor(draw/4096)],iv,luminous}
 })
}
