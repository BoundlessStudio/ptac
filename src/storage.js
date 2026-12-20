// Keep the collection in arrival order. All sorting happens on an index
// so a battle, an evolution and the first partner still refer to the same member.
import {species,canEvolve,derive} from './roster.js'

export const boxPageSize=24
export const boxFilters=['All Pokémon','Favorites','Shiny','Ready to evolve','Missing evolutions','Holding an item','Releasable duplicates']
export const boxSorts=['Newest','Pokédex No.','Name','Level','Friendship','HP','Attack','Defense','Sp. Atk','Sp. Def','Speed']
const keys=['max','attack','defense','spAttack','spDefense','speed']
export const boxDefaults=()=>({query:'',type:'All types',filter:boxFilters[0],sort:boxSorts[0],page:0})
const clean=s=>String(s).normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f\s.\u2019'\-]+/g,'')
function match(m,s,c,filters,query,duplicates,index){
 if(filters.type!=='All types'&&!s.types.includes(filters.type))return false
 if(filters.filter==='Shiny'&&!m.luminous||filters.filter==='Favorites'&&!m.favorite||
    filters.filter==='Ready to evolve'&&!s.evolutions.some(e=>canEvolve(m,e,c))||
    filters.filter==='Missing evolutions'&&!missingEvolutions(c,m).length||
    filters.filter==='Holding an item'&&!m.held)return false
 if(duplicates&&releaseBlock(c,index,duplicates))return false
 if(!query)return true
 if(/^#?\d+$/.test(query))return String(m.id).padStart(3,'0').includes(query.replace('#',''))
 return [m.nickname,s.name,s.passive,m.nature,m.held,...s.types,...m.moves].some(k=>k&&clean(k).includes(query))
}
export function storedPokemon(c,filters){
 const order=new Set(c.order),indices=[],query=clean(filters.query)
 let duplicates
 if(filters.filter==='Releasable duplicates'){
  const seen=new Set()
  duplicates=new Set()
  for(const {id} of c.box){if(seen.has(id))duplicates.add(id);seen.add(id)}
 }
 for(let i=0;i<c.box.length;i++){
  if(order.has(i))continue
  const m=c.box[i]
  if(match(m,species[m.id],c,filters,query,duplicates,i))indices.push(i)
 }
 const key=keys[boxSorts.indexOf(filters.sort)-5]
 const stat=i=>derive(c.box[i])[key]
 const values=key?new Map(indices.map(i=>[i,stat(i)])):null
 const by=(a,b)=>{
  const ma=c.box[a],mb=c.box[b]
  if(key)return values.get(b)-values.get(a)
  switch(filters.sort){
   case 'Pokédex No.':return ma.id-mb.id||mb.level-ma.level
   case 'Name':return (ma.nickname||species[ma.id].name).localeCompare(mb.nickname||species[mb.id].name,'en')
   case 'Level':return mb.level-ma.level
   case 'Friendship':return mb.bond-ma.bond
   default:return b-a
  }
 }
 indices.sort((a,b)=>by(a,b)||b-a)
 const pageCount=Math.max(1,Math.ceil(indices.length/boxPageSize))
 const page=Math.max(0,Math.min(filters.page,pageCount-1)),start=page*boxPageSize
 return {page,pageCount,total:indices.length,indices,list:indices.slice(start,start+boxPageSize),values}
}


export const missingEvolutions=(c,m)=>species[m.id].evolutions.map(e=>e[0]).filter(id=>!c.caught.includes(id))
export const sameSpecies=(c,index)=>c.box.flatMap((m,i)=>i!==index&&m.id===c.box[index]?.id?[i]:[])
export function evolutionWarning(c,m,next){
 if(species[m.id].evolutions.length<2||c.box.some(other=>m!==other&&m.id===other.id))return ''
 const missing=missingEvolutions(c,m).filter(id=>id!==next.id).map(id=>species[id].name)
 return missing.length?'This is your last '+species[m.id].name+'. You still need another for '+missing.join(' and ')+'.':''
}
export function releaseBlock(c,index,duplicates){
 const m=c.box[index]
 if(!m||!Number.isInteger(index)||c.league||c.towerEntry&&!c.towerEntry.closed)return 'Return to the PC between battles.'
 if(index===0)return 'Your first partner is protected.'
 if(c.order.includes(index))return 'Party members are protected.'
 if(m.favorite)return 'Favorites are protected.'
 if(m.luminous)return 'Shiny Pokémon are protected.'
 if(m.met?.guardian||species[m.id].rarity===3)return 'Legendary Pokémon are protected.'
 if(m.held&&c.bag[m.held]>=100000000)return 'Make space in your Bag first.'
 if(!(duplicates?.has(m.id)??c.box.some((other,i)=>i!==index&&other.id===m.id)))return 'Your only '+species[m.id].name+' is protected.'
 return ''
}
// Only an explicit confirmation for the same object can consume a slot.
// Collection history survives release. Remap indices, preserving party order.
export function releaseDuplicate(c,index,expected){
 if(!expected||c.box[index]!==expected||releaseBlock(c,index))return false
 if(expected.held)c.bag[expected.held]=(c.bag[expected.held]||0)+1
 c.box.splice(index,1)
 c.order=c.order.map(i=>i>index?i-1:i)
 return true
}
