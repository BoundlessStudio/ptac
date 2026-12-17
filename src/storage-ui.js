import {ico,btn,esc} from './icons.js'
import {types} from './rules.js'
import {boxFilters,boxSorts,storedPokemon} from './storage.js'

export function favoriteButton(m){
 const title=m.favorite?'Remove from favorites':'Add to favorites'
 return btn('favorite',ico('Star',20),'ib favorite',title,'aria-pressed="'+!!m.favorite+'"')
}
export function storageControls(f,select){
 return `<div class="pc-tools">
  <label>${ico('Search',18)}<input data-opt="pcSearch" type="search" autocomplete="off"
   placeholder="Name, number, move, item…" aria-label="Search PC Storage" value="${esc(f.query)}"></label>
  ${select('PC type',['All types',...types],f.type)+select('PC filter',boxFilters,f.filter)+select('Sort PC',boxSorts,f.sort)}
 </div>`
}
export function storageList(c,filters,card){
 const {page,pageCount,total,list,values}=storedPokemon(c,filters)
 filters.page=page
 const nav=pageCount>1?`<div class="pc-pages">
  ${btn('pcPage:'+(page-1),ico('ChevronLeft',17),'mini','Previous box',page?'':'disabled')}
  ${page+1} / ${pageCount}
  ${btn('pcPage:'+(page+1),ico('ChevronRight',17),'mini','Next box',page===pageCount-1?'disabled':'')}
 </div>`:''
 const reset=filters.query||filters.type!=='All types'||filters.filter!==boxFilters[0]||filters.sort!==boxSorts[0]?
  btn('pcReset',ico('RotateCcw',14)+'Reset','mini','Clear PC filters'):''
 const cards=list.map(i=>card(c,i,0,values?filters.sort+' '+values.get(i):filters.sort==='Friendship'?'Friendship '+c.box[i].bond:'')).join('')
 return `<div class="pc-count"><span role="status">${total} in PC</span>${reset}${nav}</div>
  ${cards?`<div class="team-grid">${cards}</div>`:'<p class="empty">No Pokémon match. Try a different filter.</p>'}`
}

