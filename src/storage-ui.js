import {ico,btn,esc} from './icons.js'
import {types} from './rules.js'
import {derive,species} from './roster.js'
import {landmarks} from './kanto/atlas.js'
import {collectionLimit} from './capacity.js'
import {artFace} from './icons.js'
import {releaseBlock,sameSpecies,boxFilters,boxSorts,storedPokemon} from './storage.js'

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
 return `<div class="pc-count"><span role="status">${total} in PC · ${c.box.length} / ${collectionLimit} total</span>${reset}${nav}</div>
  ${cards?`<div class="team-grid">${cards}</div>`:'<p class="empty">No Pokémon match. Try a different filter.</p>'}`
}


export function pcActions(c,index){
 const blocked=releaseBlock(c,index),count=sameSpecies(c,index).length
 const compare=count?btn('comparePartners',ico('Users',16)+'Compare '+species[c.box[index].id].name,'mini'):''
 const release=blocked?'<small>'+ico('Lock',14)+esc(blocked)+'</small>':btn('releasePartner','Release…','mini pc-release')
 return '<div class="pc-actions">'+compare+release+'</div>'
}
export function partnerComparison(c,index,withIndex,select){
 const a=c.box[index],others=sameSpecies(c,index)
 if(!others.length)return ''
 if(!others.includes(withIndex))withIndex=others[0]
 const b=c.box[withIndex]
 const name=i=>{
  const m=c.box[i],slot=c.order.indexOf(i)
  return (slot<0?'PC #'+(i+1):'Party '+(slot+1))+' · '+(m.nickname||species[m.id].name)+' Lv. '+m.level+(m.luminous?' ✦':'')
 }
 const header=(m,i)=>{
  const met=m.met,p=met?.tower?'Tower F'+met.tower:landmarks[met?.place]?.name
  return '<div>'+artFace(m,68)+'<b>'+esc(name(i))+'</b><small>'+esc(m.nature)+(m.favorite?' · ★':'')+' · '+m.bond+' friendship</small>'+
   (met?'<small>'+esc(p||'Kanto')+' · Day '+met.day+' · Lv. '+met.level+'</small>':'')+'</div>'
 }
 const left=derive(a),right=derive(b)
 const stats=[['max','HP'],['attack','Attack'],['defense','Defense'],['spAttack','Sp. Atk'],['spDefense','Sp. Def'],['speed','Speed']]
 const stat=(v,w)=>'<b'+(v>w?' class="higher"':'')+'>'+v+'</b>'
 return '<label class="pc-choose">Compare with '+select('PC compare',others,withIndex,others.map(i=>esc(name(i))))+'</label>'+
  '<div class="pc-versus">'+header(a,index)+header(b,withIndex)+'</div><div class="pc-stats">'+
  stats.map(([k,label])=>stat(left[k],right[k])+'<span>'+label+'</span>'+stat(right[k],left[k])).join('')+
  '</div><div class="pc-versus">'+[a,b].map(m=>'<div><small>'+esc(m.held||'No held item')+'</small><b>'+m.moves.map(esc).join('<br>')+'</b></div>').join('')+'</div>'
}
