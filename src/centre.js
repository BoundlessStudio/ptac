import {ico,label,btn,esc,artFace,pad} from './icons.js'
import {derive,health,species} from './roster.js'
import {restPlan} from './campaign.js'
import {party,needsCare} from './kanto/care.js'
import {meter} from './ui.js'
import {fieldStatus} from './status-ui.js'

function station(m,j,healed){
 const {max}=derive(m),hp=health(m,max),status=fieldStatus(m)
 const fill=hp<=max*.2?'danger':hp<=max*.5?'low':'healthy'
 return `<li class="centre-partner ${fill}" style="--arrive:${j*70}ms">
  <span>${artFace(m,52)}${ico(healed?'Sparkles':'Ball',18)}</span>
  <div><div><b>${esc(m.nickname||species[m.id].name)}</b><small>Lv. ${m.level}</small></div>
    ${status?'<small class="partner-health">'+esc(status)+'</small>':''}
    ${meter('HP',hp,max)}</div></li>`
}
function restOption(c,dusk){
 const p=restPlan(c,dusk),target=pad(p.wakeHour)+':00'
 const desc='Day '+p.wakeDay+' · '+p.hours+(p.hours===1?' hour':' hours')
 return btn(dusk?'rest:dusk':'rest',
  ico(dusk?'Sunset':'Sunrise',21)+`<span>Rest until ${target}<small>${desc}</small></span>`,
  'centre-rest','Rest until '+target+' · '+desc,'aria-haspopup="dialog"')
}
export function centrePanel(c,healed=0){
 const hurt=c.box.filter(needsCare).length
 const stored=hurt-party(c).filter(needsCare).length
 const state=healed?healed+' Pokémon healed!':hurt?hurt+' Pokémon '+(hurt===1?'needs':'need')+' care.':'Your Pokémon are at full health.'
 const button=btn('healParty',ico(hurt?'HeartPulse':'CircleCheck',19)+(hurt?'Heal Pokémon':'Full HP'),'gold','Heal Pokémon',hurt?'':'disabled')
 return `<section class="centre-care${healed?' healed':''}">
  <header><div role="status"><h3>${state}</h3><p>${stored?'That includes '+stored+' in the PC. ':''}Free care for your party and PC. Time stays at ${pad(c.hour)}:00.</p></div>${button}</header>
  <ul>${c.order.map((i,j)=>station(c.box[i],j,healed)).join('')}</ul>
 </section>
 <div class="centre-hours">${label('Rest to change the time')}
  <div>${restOption(c,false)+restOption(c,true)}</div>
  <p>Ghost, Poison, Psychic and Ice Pokémon appear more often at night. Rest heals the team. If you have no ordinary balls and can’t afford one, wild expeditions lend you balls.</p>
 </div>`
}

