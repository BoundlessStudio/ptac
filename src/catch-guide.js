import {artFace,btn,esc,ico} from './icons.js'
import {ballIcon,inCave} from './balls.js'
import {active,catchGuide,unit} from './combat.js'
import {items} from './rules.js'

function ballHelp(name,bonus,b){
 if(!bonus)return items[name][0]
 switch(name){
  case 'Net Ball':return 'This target is a Water or Bug type.'
  case 'Quick Ball':return 'It’s still the first round.'
  case 'Timer Ball':return bonus<50?'The bonus grows by 5 points each round until round 15.':'The Timer Ball has reached its full bonus.'
  case 'Dusk Ball':
   if(inCave(b))return b.night?'The cave and night bonuses count only once.':'The cave bonus works even in daylight.'
   return 'Nighttime gives this ball a boost.'
  default:return 'This bonus applies in every encounter.'
 }
}

export function showCatchGuide(app){
 const b=app.b,m=app.skill
 if(app.page||app.mode!=='aim'||m?.target!=='wild'||app.target==null||!app.player())return
 const u=active(b),v=unit(b,app.projection?.rows[0]?.uid),g=catchGuide(b,u,v,m)
 if(!g||!b.bag[m.name])return
 const boost=g.bonus?' · +'+g.bonus+' points':''
 const detail=(label,chance)=>`<div><span>${label}</span><strong>${chance}%</strong></div>`
 const status=[...g.ailments,...(g.speedDrop?['Speed drop']:[])].map(k=>k==='snare'?'1 step':k).join(', ')
 const show=points=>Number(points.toFixed(2))
 const facts=[g.species!=null?'Species '+show(g.species):'',g.health?'Missing HP +'+show(g.health):'',
  g.bonus?m.name+' +'+g.bonus:'',status?status+' +16':'',g.field?g.field+' +5':'',
  g.whistle?'Catching Charm +12':'',v.luminous?'Shiny −6':''].filter(Boolean)
 const subject=`<div class="catch-subject">${artFace(v,55)}<div><strong>${v.luminous?'Shiny ':''}${esc(v.name)}</strong><small>${esc(v.types.join(' / '))} · ${v.hp} / ${v.max} HP</small></div>
  <b>${g.chance}%</b></div>`
 const summary=`<div class="catch-ball">${ballIcon(m.name,36)}<div><strong>${esc(m.name)} ×${b.bag[m.name]}${boost}</strong><small>${esc(ballHelp(m.name,g.bonus,b))}</small></div></div>`
 const rows=[
  g.half?detail('At '+g.half.hp+' HP',g.half.chance):'',
  g.last!=null?detail('At 1 HP',g.last):'',
  g.withAilment!=null?detail('With a status condition at '+v.hp+' HP',g.withAilment):''
 ].join('')
 const forecast=rows?`<div class="catch-forecast"><h3>How the odds could change</h3>${rows}</div>`:''
 const reason='Ailments like sleep, paralysis or poison, a Speed drop or a movement restriction add 16 points once. Attack and defense changes give no catch bonus.'
 const copy=`<div class="catch-reasons">
  <div>${facts.map(note=>'<span>'+esc(note)+'</span>').join('')}</div>
  <p>${show(g.points)} points → <strong>${g.chance}%</strong>. We add the bonuses first, then round and limit the chance to 5%–99%.</p>
  <small>At full HP, the chance with a Poké Ball is ${g.base}% without bonuses. ${reason} A throw uses one ball and ends your turn.</small></div>`
 app.dialog('catchDetails','Catch chance',subject+summary+forecast+copy,{
  cls:'catch-details',label:'Round '+b.round+' · '+b.weather,width:470,
  foot:btn('close',ico('ArrowLeft',16)+'Back to throw','gold')
 })
}

