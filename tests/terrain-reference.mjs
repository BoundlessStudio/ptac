// Independent 2.1 field rules. No game imports, board helpers or combat
// forecasts. All coordinates, movement costs and sight lines are derived here.
import {dex} from './contract/reference.mjs'

export const kinds='grass road water ice bridge wood sand snow marsh lava stone void'.split(' ')
export const props=['','rock','tree','wall','vines']
export const slots=Array.from({length:88},(_,i)=>i)
const x=i=>i%11,z=i=>Math.floor(i/11)
export const distance=(i,j)=>Math.abs(x(i)-x(j))+Math.abs(z(i)-z(j))
export const around=slots.map(i=>slots.filter(j=>distance(i,j)===1))
export const water=t=>t.kind==='water'||t.kind==='marsh'
export const open=t=>!t.prop&&t.kind!=='void'
export const safe=t=>open(t)&&t.kind!=='lava'
export function initial(tiles,sky){
 return tiles.map(t=>sky==='Snow'&&water(t)?{...t,kind:'ice',thaw:t.kind,ice:3}:{...t})
}
export function profile(u){
 const {mode,passive,types,spd,stage}=dex[u.id]
 const air=!u.status.grounded&&(mode==='fly'||passive==='Levitate')
 const cross=air||mode==='burrow'||mode==='phase'
 const tall=mode==='jump'||mode==='climb'
 const jump=1+2*Number(tall)+Number(stage!==0)+Number(u.nature==='Wild')
 const steps=3+Number(spd>=97)+Number(spd>=131)
 const natural=steps+(passive==='Run Away'&&2*u.hp<u.max?2:0)
 const budget=u.status.ingrain?0:(u.status.bind||u.status.snare)?1:natural
 return {air,cross,mode,passive,types,steps,jump,budget,natural,snared:!!u.status.snare}
}
export function cost(p,t,sky){
 if(p.cross)return 1
 let result=1
 if(p.mode!=='swim'&&(water(t)||sky==='Rain'&&t.kind==='sand'))result++
 if(t.kind==='lava'&&!p.types.includes('Fire'))result++
 if(!p.types.includes('Ice')&&(sky==='Snow'||t.kind==='snow'))result++
 return p.snared&&result<=p.natural?1:result
}
export function hazards(p,t,max,item){
 const wet=!p.air&&water(t)
 const protectedFeet=p.air||item==='Heavy-Duty Boots'||p.passive==='Magic Guard'
 const hot=t.kind==='lava'||t.burn>0
 const scorch=!protectedFeet&&hot&&!p.types.includes('Fire')?Math.floor((3*max+24)/25):0
 const poison=!protectedFeet&&t.cloud>0&&!p.types.some(k=>k==='Steel'||k==='Poison')
 return {wet,scorch,poison,heal:0}
}
// Enumerate paths in increasing order of total points spent. An ally can be
// crossed, an enemy can block transit, and neither can be a landing tile.
export function walking(tiles,sky,units,u,beacon=-1){
 const p=profile(u),start=u.i
 const occupied=Array(88)
 for(const v of units)if(v.hp&&!v.reserve)occupied[v.i]=v
 const rates=tiles.map(t=>cost(p,t,sky))
 function allowed(i,j){
  const t=tiles[j]
  if(t.kind==='void'&&!p.air)return false
  if(p.cross)return true
  return j!==beacon&&!t.prop&&(!occupied[j]||occupied[j].side===u.side)&&t.h-tiles[i].h<=p.jump
 }
 const best=new Map([[start,0]])
 const layer=Array.from({length:p.budget+1},()=>[])
 layer[0].push(start)
 for(let spent=0;spent<p.budget;spent++)for(const i of layer[spent]){
  for(const j of around[i]){
   const next=spent+rates[j]
   if(next>p.budget||best.has(j)||!allowed(i,j))continue
   best.set(j,next)
   layer[next].push(j)
  }
 }
 for(const i of best.keys())if(occupied[i]||i===beacon||!open(tiles[i]))best.delete(i)
 function price(route){
  let i=start,n=0
  for(const j of route){
   if(!around[i].includes(j)||!allowed(i,j))return Infinity
   n+=rates[j]
   i=j
  }
  return n
 }
 return {p,rates,best,price}
}

// Grid ray with integer interpolation. Compare obstacle tops in tenths of
// a level to the ray at each intermediate tile. A tie is visible.
const rays=slots.map(i=>slots.map(j=>{
 const span=Math.max(Math.abs(x(i)-x(j)),Math.abs(z(i)-z(j)))
 const at=(a,b,k)=>Math.floor(((span-k)*a+k*b+span/2)/span)
 return Array.from({length:Math.max(0,span-1)},(_,k)=>
  at(x(i),x(j),k+1)+11*at(z(i),z(j),k+1))
}))
function sight(tiles,p,i,j){
 const ray=rays[i][j],span=ray.length+1
 const start=tiles[i].h*10+(p.air?30:16),end=tiles[j].h*10+10
 for(const [k,idx] of ray.entries()){
  const t=tiles[idx]
  if(t.kind==='void')continue
  const top=t.h*10+(t.prop?26:0)
  if(span*top>start*(span-1-k)+end*(k+1))return false
 }
 return true
}
export function aim(tiles,sky,units,u){
 const p=profile(u),i=u.i
 const others=units.filter(v=>v!==u&&!v.reserve&&v.hp)
 const occupant=Array(88)
 for(const v of others)occupant[v.i]=v
 const enemies=others.filter(v=>v.side!==u.side)
 const visible=slots.map(j=>sight(tiles,p,i,j))
 const range=p.passive==='Keen Eye'?Infinity:({Snow:4,Sandstorm:3})[sky]??Infinity
 const free=j=>j!==i&&open(tiles[j])&&!occupant[j]
 const passengers=others.some(v=>v.side===u.side&&distance(i,v.i)===1)
 const spaces=around[i].some(free)
 function canAim(m,j){
  const t=tiles[j],v=occupant[j]
  if(t.kind==='void')return false
  if(m.r===0)return j===i&&m.effect!=='baton'&&m.effect!=='rest'
  const height=tiles[i].h-t.h
  if(m.r===1&&Math.abs(height)>2&&!p.air)return false
  const reach=Math.min(range,m.r)+Number(m.r>=2&&height>=2)
  if(distance(i,j)>reach)return false
  const bypass=m.type==='Ghost'||m.shape==='burst'||m.delay>0||['ferry','warp'].includes(m.effect)
  if(!bypass&&!visible[j])return false
  // These fields have no reserves, wounds, existing Wishes, bosses, veil,
  // beacon or restraints. The test checks placement before spending EP.
  switch(m.target){
   case 'tile':return i!==j
   case 'ally':return i===j?!['help','shift'].includes(m.effect):v?.side===u.side&&(m.effect!=='shift'||spaces)
   case 'enemy':return !!(v&&v.side!==u.side)||m.effect==='swap'&&!m.p&&['vines','rock','wall'].includes(t.prop)
   case 'wish':return open(t)
   case 'pokemon':return !!v&&v.id!==132
   case 'empty':return free(j)&&(m.effect!=='ferry'||passengers&&around[j].some(free))
   default:throw new Error('Unmapped targeting rule '+m.name)
  }
 }
 function cells(m,j){
  if(m.effect==='haze')return [i,...others.map(v=>v.i)]
  const hits=new Set([j])
  if(m.shape==='ring')return around[i].filter(k=>tiles[k].kind!=='void')
  if(m.shape==='line')for(const k of rays[i][j])if(tiles[k].kind!=='void')hits.add(k)
  if(m.shape==='cone'){
   const dx=x(j)-x(i),dz=z(j)-z(i),length=distanceSquared(i,j)
   for(const k of slots){
    if(k===i||tiles[k].kind==='void'||!visible[k])continue
    const along=dx*(x(k)-x(i))+dz*(z(k)-z(i))
    // The cone is half as wide as it is deep on either side.
    if(along>0&&along<=length&&4*length*distanceSquared(i,k)<=5*along*along)hits.add(k)
   }
  }
  if(m.shape==='cross'||m.shape==='burst'){
   const radius=m.shape==='burst'?2:1
   for(const k of slots)if(tiles[k].kind!=='void'&&distance(j,k)<=radius)hits.add(k)
  }
  if(m.effect==='chain'){
   const nearby=enemies.map(v=>v.i).filter(k=>k!==j&&distance(j,k)<=2)
   nearby.sort((a,b)=>distance(a,j)-distance(b,j))
   for(const k of nearby.slice(0,2))hits.add(k)
  }
  return m.type==='Electric'&&m.p>0?conducted(tiles,hits):[...hits]
 }
 return {canAim,cells}
}
const distanceSquared=(i,j)=>(x(i)-x(j))**2+(z(i)-z(j))**2
export function conducted(tiles,starts){
 const hits=new Set(starts),queue=[...starts].filter(k=>water(tiles[k]))
 while(queue.length){
  for(const i of around[queue.pop()])if(!hits.has(i)&&water(tiles[i])){
   hits.add(i)
   queue.push(i)
  }
 }
 return [...hits]
}
