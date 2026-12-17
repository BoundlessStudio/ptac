import {btn,ico,artFace,label,esc,pad,dexno} from './icons.js'
import {badge} from './ui.js'
import {medal} from './badges.js'
import {person} from './portraits.js'
import {regions} from './boards.js'
import {crests,storyline} from './story.js'
import {species} from './roster.js'
import {color} from './rules.js'
import {completeDex} from './collection.js'
import {firstId,firstPartner,trainerName,numberForTrainer} from './trainer.js'

const gyms=regions.map(r=>storyline.find(q=>q.gym&&q.region===r.id))
const nextGym=c=>Math.min(7,c.badges.length)
const nameOf=m=>(m.luminous?'✦ ':'')+(m.nickname||species[m.id].name)
const value=(k,v,icon)=>`<div>${ico(icon,18)}<span>${k}<strong>${v}</strong></span></div>`
function identity(c){
 const partner=firstPartner(c),id=partner?.id||firstId(c),trainer=esc(c.trainer?.name||'Trainer')
 const nick=partner&&partner.nickname?esc(nameOf(partner))+' · ':''
 const player=btn('trainerName',`<strong>${trainer}</strong>${ico('SquarePen',17)}`,'card-name','Edit trainer name')
 const friend=`${artFace(partner||id,98)}<span>${label('First partner')}<b>${nick}${species[id].name}</b>
  ${partner?`<small>Lv. ${partner.level} &nbsp; ${ico('Heart',14)} Friendship ${partner.bond}</small>`:''}</span>`
 return `<div class="identity" style="--t:${color(species[id].types[0])}">
  <div class="identity-left">${label(c.trainer?'ID No. '+c.trainer.number:'Trainer ID · Set your name')+player}
  <div>${ico('MapPin',15)} ${regions[c.region].town} · Day ${c.day}</div></div>
  ${partner?btn('trainerPartner',friend,'identity-partner','View '+nameOf(partner)):''}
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
 const gym=gyms[i],r=regions[i],won=c.badges.includes(i),here=c.region===i,locked=i>nextGym(c)
 const ready=!won&&!locked&&gym.n===c.done.length
 const path=won?(i===7?'All eight Gyms cleared.':'Opened the route to '+regions[i+1].town+'.'):
  locked?'Earn the '+crests[i-1]+' Badge to reach '+r.town+'.':
  ready?'Ready for your challenge.':'Complete Chapter '+pad(gym.n)+' to challenge '+r.leader+'.'
 const route=home&&!locked?btn(here?'gym':'region:'+i,(here?won?'Rematch':'View Gym':'View route')+ico('ChevronRight',16),'secondary'):''
 return `<div class="gym-info" aria-live="polite">${person(i,75)}
  <div class="badge-details">${label(crests[i]+' Badge · '+(won?'Earned':ready?'Ready':'Chapter '+pad(gym.n+1)))}
   <h3>${r.leader} <small>· ${r.town} Gym</small></h3>
   <div>${badge(r.type)} <b>Lv. ${gym.level}</b> <span>${path}</span></div>
  </div>${route}</div>`
}
function caseBody(c,current,home){
 const pins=crests.map((title,i)=>{
  const earned=c.badges.includes(i)
  const desc=title+' Badge · '+(earned?'Earned':regions[i].town+' Gym')
  return btn('viewBadge:'+i,medal(i)+'<span>'+title+'</span>','badge-pin'+(earned?' earned':''),desc,'aria-pressed="'+(i===current)+'"')
 }).join('')
 return `<div class="badge-heading">${label('Gym Badges')}<i></i><strong>${c.badges.length} / 8</strong></div>
 <div class="badge-case" role="group" aria-label="Gym Badges">${pins}</div>
 <div id="badge-details">${gymInfo(c,current,home)}</div>`
}
export function badgeReward(name){
 const i=crests.indexOf(name)
 return i<0?'':`<div class="badge-award">${medal(i,66,'won')}<div>${label(regions[i].town+' Gym')}<h3>${name} Badge earned</h3>
  <small>${i===7?'All eight badges collected!':'The road to '+regions[i+1].town+' is open.'}</small></div></div>`
}
export const trainerScreens={
 trainerCard(index=this.badgeView??nextGym(this.c)){
  const c=this.c
  this.badgeView=index
  const more=(completeDex(c)?btn('diploma',ico('Sparkles',17)+' Diploma','secondary'):'')+
   (c.hall?btn('hall',ico('Trophy',18)+' Hall of Fame','gold'):'')
  this.dialog('trainer','Trainer Card',identity(c)+stats(c)+caseBody(c,index,this.home),{
   back:this.trainerBack||'menu',width:786,cls:'trainer-card',foot:more||undefined})
 },
 hallOfFame(){
  const c=this.c
  if(!c.hall)return
  const list=c.hall.team.map(m=>`<article class="champion" style="--t:${color(species[m.id].types[0])}">
    ${artFace(m,74)}<div>${label(dexno(m.id)+' · '+(m.nickname?species[m.id].name+' · ':'')+'Lv. '+m.level)}
    <b>${esc(nameOf(m))}</b><small>${m.moves.map(esc).join(' · ')}</small></div></article>`).join('')
  const returnTo=this.page==='ending'?'ending':'trainerReturn'
  this.dialog('hall','Hall of Fame',`<div class="honour-roll">${ico('Trophy',37)}<div><h3>${esc(c.hall.name||'Trainer')}’s Hall of Fame team</h3>
   <p>Day ${c.hall.day} · ${c.badges.length} Gym Badges</p></div></div><div class="champions">${list}</div>`,
   {back:returnTo,width:784,cls:'trainer-hall',foot:btn(returnTo,'Continue '+ico('ChevronRight',16),'gold')})
 },
 trainerAction(cmd,args){
  const c=this.c
  switch(cmd){
   case 'trainer':{
    this.trainerBack=this.page==='world'?'world':'menu'
    const i=+args[0]
    this.trainerCard(regions[i]?i:nextGym(c))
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
    if(this.page!=='trainer'||!regions[i])break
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

