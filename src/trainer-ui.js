import {communityOpen} from './community/access.js'
import {textButton,btn,ico,artFace,label,esc,pad,dexno} from './icons.js'
import {badge} from './ui.js'
import {medal} from './badges.js'
import {person} from './portraits.js'
import {whereabouts,gymPlaces} from './kanto/atlas.js'
import {unmet,missionAt,gyms,worldOpen} from './kanto/progress.js'
import {crests,catalogByKey,complete} from './story.js'
import {species} from './roster.js'
import {color} from './rules.js'
import {completeDex} from './collection.js'
import {firstId,firstPartner,trainerName,numberForTrainer} from './trainer.js'

const nextGym=c=>{
 const nearby=gymPlaces.indexOf(c.place)
 return nearby>=0&&!c.badges.includes(nearby)&&(nearby<7||c.badges.length===7)?nearby:gyms.find(g=>!c.badges.includes(g.id))?.id??7
}
const nameOf=m=>(m.luminous?'✦ ':'')+(m.nickname||species[m.id].name)
const value=(k,v,icon)=>`<div>${ico(icon,18)}<span>${k}<strong>${v}</strong></span></div>`
function identity(c){
 const partner=firstPartner(c),id=partner?.id||firstId(c),trainer=esc(c.trainer?.name||'Trainer')
 const nick=partner&&partner.nickname?esc(nameOf(partner))+' · ':''
 const player=textButton('trainerName',`<strong>${trainer}</strong>${ico('SquarePen',17)}`,'card-name','Edit trainer name')
 const friend=`${artFace(partner||id,98)}<span>${label('First partner')}<b>${nick}${species[id].name}</b>
  ${partner?`<small>Lv. ${partner.level} &nbsp; ${ico('Heart',14)} Friendship ${partner.bond}</small>`:''}</span>`
 return `<div class="identity" style="--t:${color(species[id].types[0])}">
  <div class="identity-left">${label(c.trainer?'ID No. '+c.trainer.number:'Trainer ID · Set your name')+player}
  <div>${ico('MapPin',15)} ${whereabouts(c).name} · Day ${c.day}</div></div>
  ${partner?textButton('trainerPartner',friend,'identity-partner','View '+nameOf(partner)):''}
 </div>`
}
function stats(c){
 const seen=new Set(c.seen).size,caught=new Set(c.caught).size
 const shiny=c.box.filter(m=>m.luminous).length
 return `<div class="trainer-stats">
  ${btn('dex',`<span>${ico('BookOpen',19)} Pokédex ${ico('ChevronRight',15)}</span>
    <b>${caught} / 151 caught</b><small>${seen} seen</small><i><i style="width:${100*seen/151}%"></i><i style="width:${100*caught/151}%"></i></i>`,'card-dex')}
  <div class="card-totals">
   ${value('Money',c.coins+' ₽','Coins')+value('Wins',c.wins,'Battle')+value('Shiny',shiny,'Sparkles')}
   ${value('Expeditions',c.expeditions,'Footprints')+value('Tournaments',c.arenas,'Trophy')+value('Best floor',c.tower,'Castle')}
  </div>
 </div>`
}
function gymInfo(c,i,home){
 const g=gyms[i],won=c.badges.includes(i),here=c.place===gymPlaces[i],revealed=i!==7||complete(c,'takeover')
 const key=won?(complete(c,'mentor'+i)?'rematch':'mentor')+i:(complete(c,'coach'+i)?'gym':'coach')+i
 const task=catalogByKey[key],lock=unmet(c,task)
 const done=complete(c,task),name=revealed?g.name:'Unknown Leader'
 const path=done?'Mentor request and rematch complete.':lock||task.title+' available.'
 const route=home&&!c.league&&worldOpen(c)?btn(here?'local:'+gymPlaces[i]:'locate:'+gymPlaces[i],(here?'Missions':'View route')+ico('ChevronRight',16),'secondary'):''
 const level=missionAt(c,catalogByKey['gym'+i]).level+1
 return `<div class="gym-info" aria-live="polite">${person(revealed?g.npc:0,75)}
  <div class="badge-details">${label(g.badge+' Badge · '+(won?'Earned · #'+(c.badges.indexOf(i)+1):lock?'Pending':'Ready'))}
   <h3>${name} <small>· ${g.venue}</small></h3>
   <div>${revealed?badge(g.type):''}<b>${won?'TM · '+g.tm:revealed?'Ace · Lv. '+level:''}</b> <span>${esc(path)}</span></div>
  </div>${route}</div>`
}
function caseBody(c,current,home){
 const pins=crests.map((title,i)=>{
  const earned=c.badges.includes(i)
  const rank=c.badges.indexOf(i)+1
  const desc=(earned?rank+' ':'')+title+' Badge · '+(earned?'Earned #'+rank:gyms[i].venue)
  return btn('viewBadge:'+i,medal(i)+(earned?'<small class="badge-order">'+rank+'</small> ':'')+'<span>'+title+'</span>','badge-pin'+(earned?' earned':''),desc,'aria-pressed="'+(i===current)+'"')
 }).join('')
 return `<div class="badge-heading">${label('Gym Badges')}<i></i><strong>${c.badges.length} / 8</strong></div>
 <div class="badge-case" role="group" aria-label="Gym Badges">${pins}</div>
 <div id="badge-details">${gymInfo(c,current,home)}</div>`
}
export function badgeReward(name,team=[]){
 const i=crests.indexOf(name)
 const winners=team.length?'<div class="badge-winners" aria-label="Winning team">'+team.map(v=>artFace(v,40)).join('')+'</div>':''
 return i<0?'':`<div class="badge-award">${medal(i,66,'won')}<div>${label(gyms[i].venue)}<h3>${name} Badge earned</h3>
  <small>${i===7?'All eight badges collected!':'TM unlocked · '+gyms[i].tm}</small></div>${winners}</div>`
}
export const trainerScreens={
 trainerCard(index=this.badgeView??nextGym(this.c)){
  const c=this.c
  this.badgeView=index
  const more=(completeDex(c)?btn('diploma',ico('Sparkles',17)+' Diploma','secondary'):'')+
   (c.hall?btn('hall',ico('Trophy',18)+' Hall of Fame','gold'):'')
  this.dialog('trainer','Trainer Card',identity(c)+(!this.acting&&communityOpen(c)?'<div class="cl-trainer-links">'+btn('club:enter:profile',ico('Pencil',16)+'Style & share','secondary')+btn('club:enter:new',ico('Trophy',16)+'Create Challenge','secondary')+'</div>':'')+stats(c)+caseBody(c,index,this.home),{
   back:this.trainerBack||'menu',width:786,cls:'trainer-card',foot:more||undefined})
 },
 hallOfFame(){
  const c=this.c
  if(!c.hall)return
  const list=c.hall.team.map(m=>`<article class="champion" style="--t:${color(species[m.id].types[0])}">
    ${artFace(m,74)}<div>${label(dexno(m.id)+' · '+(m.nickname?species[m.id].name+' · ':'')+'Lv. '+m.level)}
    <b>${esc(nameOf(m))}</b><small>${m.moves.map(esc).join(' · ')}</small></div></article>`).join('')
  const [returnTo,backLabel]=this.page==='ending'?['ending','Back to epilogue']:['trainerReturn','Back to Trainer Card']
  const defenses=c.leagueRematches||0
  this.dialog('hall','Hall of Fame',`<div class="honour-roll">${ico('Trophy',37)}<div><h3>${esc(c.hall.name||'Trainer')}’s Hall of Fame team</h3>
   <p>Day ${c.hall.day} · ${c.badges.length} Gym Badges · ${defenses} title defense${defenses===1?'':'s'}</p></div></div><div class="champions">${list}</div>`,
   {back:returnTo,width:784,cls:'trainer-hall',foot:btn(returnTo,ico('ChevronLeft',16)+backLabel,'gold')})
 },
 trainerAction(cmd,args){
  const c=this.c
  switch(cmd){
   case 'trainer':{
    this.trainerBack=this.page==='world'?'world':'menu'
    const i=+args[0]
    this.trainerCard(gyms[i]?i:nextGym(c))
    break
   }
   case 'trainerReturn':this.trainerCard();break
   case 'trainerName':{
    if(this.page!=='trainer')break
    const input=`<label class="start-identity">${label('Trainer name')}<input id="card-input" maxlength="14" enterkeyhint="done" autocomplete="off" placeholder="Trainer" value="${esc(c.trainer?.name)}"></label>`
    this.dialog('trainerName','Edit trainer name',input,{back:'trainerReturn',width:426,
     foot:btn('trainerReturn','Cancel','secondary')+btn('trainerSave',ico('Check',17)+'Save','gold')})
    const el=this.modal.querySelector('#card-input')
    el.focus();el.select()
    el.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&!e.repeat){e.preventDefault();this.dispatch('trainerSave')}})
    break
   }
   case 'trainerSave':{
    if(this.page!=='trainerName')break
    const name=trainerName(this.modal.querySelector('#card-input').value)
    if(!c.trainer)c.trainer={first:firstId(c),number:numberForTrainer()}
    c.trainer.name=name
    this.save();this.trainerCard()
    break
   }
   case 'trainerPartner':{
    if(this.page!=='trainer')break
    const index=c.box.indexOf(firstPartner(c))
    if(index<0)break
    this.teamBack='trainerReturn'
    this.boxTab=c.order.includes(index)?'party':'box'
    this.profile(index);break
   }
   case 'viewBadge':{
    const i=+args[0]
    if(this.page!=='trainer'||!gyms[i])break
    this.badgeView=i
    for(const b of this.modal.querySelectorAll('.badge-pin'))b.setAttribute('aria-pressed',String(b.dataset.act==='viewBadge:'+i))
    this.modal.querySelector('#badge-details').innerHTML=gymInfo(c,i,this.home)
    break
   }
   case 'hall':this.hallOfFame();break
   default:return false
  }
  return true
 }
}

