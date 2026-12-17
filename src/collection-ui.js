import {btn,ico,artFace,label,esc,dexno} from './icons.js'
import {ids,species,derive,health} from './roster.js'
import {color,moves} from './rules.js'
import {battlefields,regions} from './boards.js'
import {crests,populations,storyline} from './story.js'
import {completeDex,dexIndex,guardians,guardianProgress} from './collection.js'
import {ballIcon} from './balls.js'
import {shinyRates} from './wild-odds.js'
import {travelNote} from './traversal.js'
import {diploma,saveDiploma} from './diploma.js'

const areaName=n=>n==='guardians'?'Sanctuaries':regions[n]?.name||'All areas'
const entries=n=>n==='guardians'?guardians:populations[n]||ids
const counts=(d,n)=>n==='guardians'?d.special:d.regions[n]||d.all
const statusOf=(i,d)=>d.caught.has(i)?'Caught':d.seen.has(i)?'Seen':'Unseen'
const byNumber=(a,b)=>a-b
const arrow=ico('ChevronRight',16)

export function matchingSpecies(app,d){
 const {c,searchTerm,searchType,filter,dexArea}=app
 const query=searchTerm?.trim().toLowerCase().replace(/^#/,'')||''
 const list=entries(filter==='Local'?c.region:dexArea)
 return list.filter(i=>{
  const s=species[i]
  return (s.name.toLowerCase().includes(query)||dexno(i).includes(query)||s.learn.some(k=>k.toLowerCase().includes(query))||s.passive.toLowerCase().includes(query))&&
    (searchType==='All types'||s.types.includes(searchType))&&
    (filter==='All'||filter==='Caught'&&d.caught.has(i)||filter==='Seen'&&d.seen.has(i)||filter==='Missing'&&!d.caught.has(i)||
     filter==='Local'||filter==='Tracking'&&c.trail===i||filter==='Party & PC'&&d.partners.has(i)||filter==='Shiny'&&d.shine.has(i))
 }).sort(byNumber)
}
function meter(summary){
 return `<span class="area-meter"><i style="width:${100*summary.caught/summary.total}%"></i></span>`
}
export function areaBar(app,d){
 const {c,dexArea,filter}=app
 const here=filter==='Local'?c.region:dexArea
 const summary=counts(d,here),local=here==='all'?d.regions[c.region]:summary
 const button=btn('dexAreas',ico('MapPinned',20)+`<span>${areaName(here)} <small>${summary.caught} / ${summary.total}</small>${meter(summary)}</span>`+ico('ChevronDown',16),'area-picker','Browse Pokémon by area')
 const more=completeDex(c)?btn('diploma',ico('Trophy',18)+' Diploma','mini earned-diploma'):
  here==='all'?btn('areaQuick',ico(local.missing.length?'Footprints':'CircleCheck',16)+
   (local.missing.length?local.missing.length+' missing here':'All local species caught'),'mini',regions[c.region].name+' · '+local.missing.length+' missing'):
  btn('areaReset',ico('X',15)+' Clear area','mini')
 return '<div class="area-bar">'+button+more+'</div>'
}
export function dexCards(app,d){
 const {c,filter,matches,dexArea}=app
 const cards=matches.map(i=>{
  const s=species[i],caught=d.caught.has(i),seen=d.seen.has(i)
  const shiny=d.shine.has(i),count=d.partners.get(i)?.length||0
  const tags=(c.trail===i?ico('Footprints',14):'')+(shiny?'<i>'+ico('Sparkles',15)+'</i>':'')+ico(caught?'Ball':seen?'Eye':'Diamond',14)
  const hint=s.name+' · '+statusOf(i,d)+(count?' · '+count+' in party or PC':'')+(shiny?' · Shiny':'')
  const face=artFace({id:i,luminous:shiny&&filter==='Shiny'},83)
  return btn('entry:'+i,`<div>${dexno(i)} <span>${tags}</span></div>${face}<b>${s.name}</b>`,
   'dex-card '+(caught?'collected':seen?'discovered':''),hint,`style="--type:${color(s.types[0])}"`)
 }).join('')
 if(filter==='Shiny'){
  const rate=(label,n)=>`<span>${label} <strong>1 in ${n.toLocaleString('en-US')}</strong></span>`
  const charm=completeDex(c)?'Shiny Charm active. Every wild Pokémon gets two rolls.':
   'Register all 151 species to earn the Shiny Charm and a second roll for each wild Pokémon.'
  const help=`<div class="shiny-guide"><b>${ico('Sparkles',17)} Shiny odds per roll</b>
   ${rate('Wild',shinyRates.wild)}${rate('Rare trail leader',shinyRates.leader)}${rate('Legendary',shinyRates.legendary)}
   <small>${charm} Guardians roll once when they join after both victories.</small></div>`
  if(!d.shine.size)return help+'<p class="empty">Shiny Pokémon you catch will appear here. Watch for a gold star in the wild.</p>'
  if(cards)return help+cards
 }
 if(cards)return cards
 if(filter==='Tracking'&&!c.trail)return '<p class="empty">Open a species and choose Track to mark its habitats on the atlas.</p>'
 if(filter==='Missing'&&!counts(d,dexArea).missing.length){
  const all=completeDex(c)
  return `<div class="complete-area">${ico(all?'Trophy':'CircleCheck',28)}
    <h3>${all?'Pokédex complete!':'Area complete!'}</h3>
    <p>${all?'You registered all 151 species. Your Shiny Charm is active.':'You registered every species in '+areaName(dexArea)+'.'}</p>
    ${all?btn('dexReset','View all 151','secondary'):btn('dexAreas','Check other areas','secondary')}</div>`
 }
 return '<div class="complete-area">No matches.'+btn('dexReset','Clear filters','mini')+'</div>'
}

function showAreas(app){
 const {c}=app,d=dexIndex(c)
 const row=(n,sub,type)=>{
  const s=counts(d,n),current=n===c.region,selected=n===app.dexArea
  const icon=type?artFace(s.missing[0]||entries(n)[0],42):ico(n==='guardians'?'Trophy':'BookOpen',24)
  const info=`<span class="area-icon">${icon}</span><span><b>${areaName(n)}</b><small>${current?'Here · ':''}${sub}</small></span>`
  const tally=`<span class="area-tally">${s.caught} / ${s.total}${meter(s)}</span>`
  const show=btn('areaAll:'+n,info+tally,'area-all','','aria-pressed="'+selected+'"')
  const missing=s.missing.length?btn('areaMissing:'+n,s.missing.length+' missing'+arrow,'mini','Find '+s.missing.length+' missing in '+areaName(n)):
   `<span class="area-done">${ico('CircleCheck',16)} Complete</span>`
  return `<div class="area-line" style="--t:${type?color(type):'#ffde95'}">${show}${missing}</div>`
 }
 const rows=regions.map(r=>row(r.id,r.id>c.badges.length?'Needs '+crests[r.id-1]+' Badge':r.town,r.type)).join('')
 app.dialog('dexAreas','Where to look',`<div class="area-list">
  ${row('all','Unique species')+rows+row('guardians','Legendary Pokémon')}</div>
  <p class="note">Choose an area to see its wild Pokémon, or select a missing count to narrow the list. Some species live in more than one area.</p>`,
  {label:'Pokédex · '+d.all.caught+' of '+d.all.total,back:'dex',width:700,cls:'area-dialog'})
}
export function guardianHint(c,id){
 const {trials,wins,joined,gift}=guardianProgress(c,id)
 const clues=trials.map(q=>{
  const story=storyline.includes(q)
  const done=(story?c.done:c.side).includes(q.n)
  const hint=done?'Complete':story?'Final chapter':!c.badges.includes(q.region)?'Earn the '+crests[q.region]+' Badge':q.gate?esc(travelNote(c,q.gate)):'Request available'
  return `<li class="${done?'cleared':''}"><b>${done?ico('CircleCheck',15)+' ':''}${esc(q.title)}</b><span>${regions[q.region].town} · ${hint}</span></li>`
 })
 const help=joined?(wins<2?'Already recruited. Your partner stays with you.':'Trusted partner · Both challenges complete.'):
  wins?'Respect earned. Win the other challenge to recruit this guardian.':
  'Win either challenge to earn respect and receive '+gift+'. Win both to earn its trust and recruit it.'
 return `<div class="guardian-progress"><b>Guardian progress · ${wins}/2 victories</b>
  <div class="guardian-steps" aria-hidden="true"><i class="${wins?'filled':''}"></i><i class="${wins===2?'filled':''}"></i></div>
  <small>${esc(help)}</small></div><ul class="guardian-clues">${clues.join('')}</ul>`
}

export function ownerLink(c,id){
 const positions=c.box.flatMap((m,index)=>m.id===id?[index]:[])
 if(!positions.length)return c.caught.includes(id)?'<small class="earlier-form">Registered · No current partner</small>':''
 const party=positions.filter(i=>c.order.includes(i)).length,pc=positions.length-party
 const owned=[party?party+' in party':'',pc?pc+' in PC':''].filter(Boolean)
 const star=positions.some(i=>c.box[i].luminous)?ico('Sparkles',16):''
 return btn('myPartners',star+owned.join(' · ')+arrow,'own-record','View your '+species[id].name)
}
function showPartners(app){
 const c=app.c,id=app.entryId,s=species[id]
 const members=dexIndex(c).partners.get(id)
 if(!members)return
 const position=i=>c.order.includes(i)?c.order.indexOf(i):i+10
 const list=members.sort((a,b)=>position(a)-position(b)).map(i=>{
  const m=c.box[i],d=derive(m),met=m.met,rank=c.order.indexOf(i)
  const place=met?.tower?'Battle Tower · Floor '+met.tower:met?battlefields[met.map]?.name||'':''
  const where=met?'Day '+met.day+' · '+place+' · Lv. '+met.level:place
  const ball=met?.ball?ballIcon(met.ball,21):''
  const kit=m.moves.map(k=>`<span style="--t:${color(moves[k].type)}">${esc(k)}</span>`).join('')
  const values=[['HP',health(m,d.max)+'/'+d.max],['Attack',d.attack],['Defense',d.defense],['Sp. Atk',d.spAttack],['Sp. Def',d.spDefense],['Speed',d.speed]]
  return `<article class="dex-owner">
    <div>${artFace(m,57)}<div>${label((rank<0?'PC Storage':'Party '+(rank+1))+(m.luminous?' · Shiny':''))}
     <h3>${esc(m.nickname||s.name)} <small>Lv. ${m.level}</small></h3>
     <small>${esc(m.nature)} · Friendship ${m.bond}${m.held?' · '+esc(m.held):''}</small></div></div>
    <dl>${values.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')}</dl>
    <div class="owner-kit">${kit}</div>
    ${where?'<small>'+ball+esc(where)+(met?.ball?' · '+esc(met.ball):met?.guardian?' · Guardian':'')+'</small>':''}
   </article>`
 }).join('')
 app.dialog('myPartners','Your '+s.name,'<div class="owner-list">'+list+'</div>',{label:dexno(id)+' · Party & PC',back:'returnEntry',width:590,cls:'dex-owner-dialog'})
}
function changeArea(app,n,filter){
 if(n!=='guardians'&&n!=='all'&&!regions[n])return
 app.dexArea=n==='all'||n==='guardians'?n:Number(n)
 app.filter=filter
 app.searchTerm='';app.searchType='All types';app.dexTop=0
 app.dex()
}

export function collectionAction(app,cmd,arg){
 const {page,c}=app
 switch(cmd){
  case 'dexAreas':
   if(page!=='dex')break
   app.dexTop=app.modal.querySelector('.dialog-body').scrollTop
   showAreas(app);break
  case 'areaAll':case 'areaMissing':
   if(page==='dexAreas')changeArea(app,arg,cmd==='areaMissing'?'Missing':'All')
   break
  case 'areaReset':case 'dexReset':
   if(page==='dex')changeArea(app,'all','All')
   break
  case 'areaQuick':
   if(page==='dex'){
    const local=dexIndex(c).regions[c.region]
    changeArea(app,c.region,local.missing.length?'Missing':'All')
   }
   break
  case 'myPartners':
   if(page==='dexEntry')showPartners(app)
   break
  case 'returnEntry':
   if(page==='myPartners')app.entry(app.entryId,app.dexTab,app.previewShiny)
   break
  case 'diploma':{
   if(!completeDex(c)||!['trainer','dex','result','evolution'].includes(page))break
   if(page==='dex')app.dexTop=app.modal.querySelector('.dialog-body').scrollTop
   const back=page==='trainer'?'trainerReturn':page==='evolution'?app.afterDiploma||'result':page
   app.dialog('diploma','Pokédex complete',diploma(c),{label:'151 of 151 species',back,width:790,cls:'diploma',foot:
    btn('saveDiploma',ico('Download',17)+' Save diploma','secondary')+btn(back,'Continue','gold')})
   break
  }
  case 'saveDiploma':
   if(page==='diploma'&&completeDex(c))saveDiploma(app)
   break
  default:return false
 }
 return true
}

