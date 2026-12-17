// Keep the collection in arrival order. All sorting happens on an index
// so a battle, an evolution and the first partner still refer to the same member.
import {species,canEvolve,derive} from './roster.js'

export const boxPageSize=24
export const boxFilters=['All Pokémon','Favorites','Shiny','Ready to evolve','Holding an item']
export const boxSorts=['Newest','Pokédex No.','Name','Level','Friendship','HP','Attack','Defense','Sp. Atk','Sp. Def','Speed']
const keys=['max','attack','defense','spAttack','spDefense','speed']
export const boxDefaults=()=>({query:'',type:'All types',filter:boxFilters[0],sort:boxSorts[0],page:0})
const clean=s=>String(s).normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f\s.\u2019'\-]+/g,'')
function match(m,s,c,filters,query){
 if(filters.type!=='All types'&&!s.types.includes(filters.type))return false
 if(filters.filter==='Shiny'&&!m.luminous||filters.filter==='Favorites'&&!m.favorite||
    filters.filter==='Ready to evolve'&&!s.evolutions.some(e=>canEvolve(m,e,c))||
    filters.filter==='Holding an item'&&!m.held)return false
 if(!query)return true
 if(/^#?\d+$/.test(query))return String(m.id).padStart(3,'0').includes(query.replace('#',''))
 return [m.nickname,s.name,s.passive,m.nature,m.held,...s.types,...m.moves].some(k=>k&&clean(k).includes(query))
}
export function storedPokemon(c,filters){
 const order=new Set(c.order),indices=[],query=clean(filters.query)
 for(let i=0;i<c.box.length;i++){
  if(order.has(i))continue
  const m=c.box[i]
  if(match(m,species[m.id],c,filters,query))indices.push(i)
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
 return {page,pageCount,total:indices.length,list:indices.slice(start,start+boxPageSize),values}
}

