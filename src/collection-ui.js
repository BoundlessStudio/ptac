import {textButton,btn,ico,artFace,label,esc,dexno} from './icons.js'
import {ids,species,derive,health} from './roster.js'
import {color,moves} from './rules.js'
import {battlefields,regions} from './boards.js'
import {complete,populations} from './story.js'
import {completeDex,dexIndex,guardians,guardianProgress} from './collection.js'
import {ballIcon} from './balls.js'
import {shinyRates} from './wild-odds.js'
import {availablePool,wildLevelLabel,regionLevelLabel} from './kanto/populations.js'
import {localPool,whereabouts,landmarks,places} from './kanto/atlas.js'
import {unmet,worldOpen} from './kanto/progress.js'
import {access} from './kanto/travel.js'
import {partnerSources,habitatPlan} from './kanto/sources.js'
import {diploma,saveDiploma} from './diploma.js'

const areaName=(n,c)=>n==='here'?whereabouts(c).name:n==='guardians'?'Legendaries':landmarks[n]?.name||regions[n]?.name||'All areas'
const entries=(n,c)=>n==='here'?localPool(whereabouts(c)):n==='guardians'?guardians:landmarks[n]?localPool(landmarks[n]):populations[n]||ids
const counts=(d,n)=>n==='here'?d.here:n==='guardians'?d.special:d.byPlace[n]||d.regions[n]||d.all
const statusOf=(i,d)=>d.caught.has(i)?'Caught':d.seen.has(i)?'Seen':'Unseen'
const byNumber=(a,b)=>a-b
const arrow=ico('ChevronRight',16)

export function matchingSpecies(app,d){
 const {c,searchTerm,searchType,filter,dexArea}=app
 const query=searchTerm?.trim().toLowerCase().replace(/^#/,'')||''
 const list=entries(filter==='Local'?'here':dexArea,c)
 return list.filter(i=>{
  const s=species[i]
  return (s.name.toLowerCase().includes(query)||dexno(i).includes(query)||s.learn.some(k=>k.toLowerCase().includes(query))||s.passive.toLowerCase().includes(query))&&
    (searchType==='All types'||s.types.includes(searchType))&&
    (filter==='All'||filter==='Caught'&&d.caught.has(i)||filter==='Seen'&&d.seen.has(i)||filter==='Missing'&&!d.caught.has(i)||
     filter==='Local'||filter==='Tracking'&&c.trail===i||(filter==='Owned'||filter==='Party & PC')&&d.partners.has(i)||filter==='Evolved'&&d.evolved.has(i)||filter==='Missing evolutions'&&d.partners.has(i)&&s.evolutions.some(([id])=>!d.caught.has(id))||filter==='Shiny'&&d.shine.has(i))
 }).sort(byNumber)
}
function meter(summary){
 return `<span class="area-meter"><i style="width:${100*summary.caught/(summary.total||1)}%"></i></span>`
}
export function areaBar(app,d){
 const {c,dexArea,filter}=app
 const here=filter==='Local'?'here':dexArea
 const summary=counts(d,here),local=here==='all'?d.here:summary
 const button=textButton('dexAreas',ico('MapPinned',20)+`<span>${areaName(here,c)} <small>${summary.caught} / ${summary.total}</small>${meter(summary)}</span>`+ico('ChevronDown',16),'area-picker','Browse Pokémon by area')
 const more=completeDex(c)?btn('diploma',ico('Trophy',18)+(d.living?' Living Pokédex':' Diploma'),'mini earned-diploma'):
  here==='all'&&local.total?textButton('areaQuick',ico(local.missing.length?'Footprints':'CircleCheck',16)+
   (local.missing.length?local.missing.length+' missing here':'All local species caught'),'mini',whereabouts(c).name+' · '+local.missing.length+' missing'):here==='all'?'':
  btn('areaReset',ico('X',15)+' Clear area','mini')
 return '<div class="area-bar">'+button+more+'</div>'
}
export function dexCards(app,d){
 const {c,filter,matches,dexArea}=app
 const cards=matches.map(i=>{
  const s=species[i],caught=d.caught.has(i),seen=d.seen.has(i)
  const shiny=d.shine.has(i),count=d.partners.get(i)?.length||0
  const tags=(c.trail===i?ico('Footprints',14):'')+(shiny?'<i>'+ico('Sparkles',15)+'</i>':'')+ico(caught?'Ball':seen?'Eye':'Diamond',14)
  const hint=dexno(i)+' '+s.name+' · '+statusOf(i,d)+(count?' · '+count+' in party or PC':'')+(shiny?' · Shiny':'')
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
   <small>${charm} Legendary Pokémon roll once when they join after both victories.</small></div>`
  if(!d.shine.size)return help+'<p class="empty">Shiny Pokémon you catch will appear here. Watch for a gold star in the wild.</p>'
  if(cards)return help+cards
 }
 if(cards)return cards
 if(filter==='Tracking'&&!c.trail)return '<p class="empty">Open a species and choose Track to mark its habitats on the atlas.</p>'
 if((filter==='Local'||dexArea==='here')&&!d.here.total)return '<p class="empty">There’s no wild habitat at '+whereabouts(c).name+'. Check the connecting routes on the map.</p>'
 if(filter==='Missing'&&!counts(d,dexArea).missing.length){
  const all=completeDex(c)
  return `<div class="complete-area">${ico(all?'Trophy':'CircleCheck',28)}
    <h3>${all?'Pokédex complete!':'Area complete!'}</h3>
    <p>${all?'You registered all 151 species. Your Shiny Charm is active.':'You registered every species in '+areaName(dexArea,c)+'.'}</p>
    ${all?btn('dexReset','View all 151','secondary'):btn('dexAreas','Check other areas','secondary')}</div>`
 }
 return '<div class="complete-area">No matches.'+btn('dexReset','Clear filters','mini')+'</div>'
}

function showAreas(app,localities=false){
 const {c}=app,d=dexIndex(c)
 const row=(n,sub,type)=>{
  const s=counts(d,n),current=n==='here',selected=n===app.dexArea
  const icon=type?artFace(s.missing[0]||entries(n,c)[0],42):ico(n==='guardians'?'Trophy':'BookOpen',24)
  const info=`<span class="area-icon">${icon}</span><span><b>${areaName(n,c)}</b><small>${current?'Here · ':''}${sub}</small></span>`
  const tally=`<span class="area-tally">${s.caught} / ${s.total}${meter(s)}</span>`
  const show=btn('areaAll:'+n,info+tally,'area-all','','aria-pressed="'+selected+'"')
  const missing=s.missing.length?btn('areaMissing:'+n,s.missing.length+' missing'+arrow,'mini','Find '+s.missing.length+' missing in '+areaName(n,c)):
   `<span class="area-done">${ico('CircleCheck',16)} Complete</span>`
  return `<div class="area-line" style="--t:${type?color(type):'#ffde95'}">${show}${missing}</div>`
 }
 if(localities){
  const rows=places.filter(p=>p.habitat).map(p=>{
   const n=availablePool(c,p).length
   return row(p.id,(c.visited.includes(p.id)?'Visited':'Unvisited')+' · '+n+' available at this tier · '+wildLevelLabel(c,p),regions[p.region].type)
  }).join('')
  app.dialog('dexHabitats','Towns and routes','<div class="area-list">'+rows+'</div>',{
   label:'Pokédex · '+Object.keys(d.byPlace).length+' habitats',width:700,back:'dexAreas',cls:'area-dialog'})
  return
 }
 const rows=regions.map(r=>{
  const stops=places.filter(p=>p.region===r.id&&p.habitat)
  return row(r.id,stops.filter(p=>c.visited.includes(p.id)).length+' / '+stops.length+' habitats visited · '+regionLevelLabel(stops),r.type)
 }).join('')
 const local=d.here.total?row('here','Local habitat'):''
 app.dialog('dexAreas','Where to look',`${btn('dexHabitats',ico('Route',16)+'Browse towns and routes'+arrow,'secondary dex-places-link')}<div class="area-list">
  ${row('all','Unique species')+local+rows+row('guardians','Two victories to recruit')}</div>
  <p class="note">Choose an area to see its wild Pokémon, or select a missing count to narrow the list. Some species live in more than one area.</p>`,
  {label:'Pokédex · '+d.all.caught+' of '+d.all.total,back:'dex',width:700,cls:'area-dialog'})
}
function jobHint(c,q){
 const done=complete(c,q)&&(!q.pick||c.picks[q.key]),here=landmarks[q.place]
 const hint=done?'Claimed':q.pick&&complete(c,q)?'Choose now':unmet(c,q)||access(c,q.place)||'Available'
 return `<li class="${done?'cleared':''}"><b>${done?ico('CircleCheck',15)+' ':''}${esc(q.title)}</b><span>${here.name} · ${esc(hint)}</span></li>`
}
export function guardianHint(c,id){
 if(!guardians.includes(id))return ''
 const {trials,wins,joined,gift}=guardianProgress(c,id)
 const help=joined?'Trusted partner · Both challenges complete.':
  wins?'Respect earned. Win the stronger return battle after becoming Champion to earn its trust.':
  'Win the first battle for respect and a '+gift+'. Win the second to recruit this Pokémon.'
 return `<div class="guardian-progress"><b>Legendary progress · ${wins}/2 victories</b>
  <div class="guardian-steps" aria-hidden="true"><i class="${wins?'filled':''}"></i><i class="${wins===2?'filled':''}"></i></div>
  <small>${esc(help)}</small></div><ul class="guardian-clues">${trials.map(q=>jobHint(c,q)).join('')}</ul>`
}
export {partnerSources}
export function acquisition(app,id){
 const c=app.c,{tower,study,wild,from,how,jobs,first,remaining,special:event}=partnerSources(c,id)
 const gate=wild.length&&habitatPlan(c,id,wild).requirement
 const destinations=wild.length?wild:[...new Set(jobs.map(q=>landmarks[q.place]))]
 const links=destinations.map(p=>{
  const lock=access(c,p.id),name=wild.length?p.name+' · '+wildLevelLabel(c,p):p.name
  return app.home&&worldOpen(c)&&!c.league?btn('locate:'+p.id,ico(lock?'Lock':p.id===c.place?'LocateFixed':'MapPin',13)+esc(name),'mini',name+' · '+(lock||'Show on map'),lock?'data-notice':''):'<small>'+esc(name)+'</small>'
 }).join('')
 const evolve=from?btn('entry:'+from.id,artFace(from.id,35)+'Evolve '+from.name+' · '+esc(how)+arrow,'mini'):''
 const note=first?'<p>Oak’s laboratory · Your first partner</p>':''
 const studyInfo=id!==133?'':study?'<p>Repeatable · Pallet Town. Win expeditions in two different habitats for another Eevee.'+(c.familyStudy?' '+c.familyStudy.length+'/2 recorded.':'')+'</p>':'<p>After the League and all four Eevee requests, return to Oak in Pallet Town for repeatable research.</p>'
 const towerInfo=tower.length?'<p>Battle Tower · Possible opponent on floor'+(tower.length===1?' ':'s ')+tower.join(', ')+'. Recruit it after a win, keep it on the team and choose it after floor 12.</p>':''
 const history=jobs.length&&!remaining.length&&!guardians.includes(id)?'<small>All one-time gifts claimed.</small>':''
 const list=guardians.includes(id)?guardianHint(c,id):jobs.length?'<ul class="guardian-clues">'+jobs.map(q=>jobHint(c,q)).join('')+'</ul>':''
 const eventLink=event?btn('mission:'+event,ico('Ball',14)+(event==='flute'?'Catch on Route 12':'Catch on the Silph survey'),'mini'):''
 return note+studyInfo+eventLink+(gate?'<p>Wild encounters · '+gate+'</p>':'')+(links||evolve?'<div class="dex-places">'+links+evolve+'</div>':'')+list+history+towerInfo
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
  const place=met?.tower?'Battle Tower · Floor '+met.tower:met?landmarks[met.place]?.name||battlefields[met.map]?.name||'':''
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
    ${where?'<small>'+ball+esc(where)+(met?.ball?' · '+esc(met.ball):met?.guardian?' · Legendary':'')+'</small>':''}
   </article>`
 }).join('')
 app.dialog('myPartners','Your '+s.name,'<div class="owner-list">'+list+'</div>',{label:dexno(id)+' · Party & PC',back:'returnEntry',width:590,cls:'dex-owner-dialog'})
}
function changeArea(app,n,filter){
 if(!['all','guardians','here'].includes(n)&&!regions[n]&&!landmarks[n]?.habitat)return
 app.dexArea=regions[n]?Number(n):n
 app.filter=filter
 app.searchTerm='';app.searchType='All types';app.dexTop=0
 app.dex()
}

export function collectionAction(app,cmd,arg){
 const {page,c}=app
 switch(cmd){
  case 'dexHabitats':if(page==='dexAreas')showAreas(app,true);break
  case 'dexAreas':
   if(page==='dexHabitats'){showAreas(app);break}
   if(page!=='dex')break
   app.dexTop=app.modal.querySelector('.dialog-body').scrollTop
   showAreas(app);break
  case 'areaAll':case 'areaMissing':
   if(page==='dexAreas'||page==='dexHabitats')changeArea(app,arg,cmd==='areaMissing'?'Missing':'All')
   break
  case 'areaReset':case 'dexReset':
   if(page==='dex')changeArea(app,'all','All')
   break
  case 'areaQuick':
   if(page==='dex'){
    const local=dexIndex(c).here
    changeArea(app,'here',local.missing.length?'Missing':'All')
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

