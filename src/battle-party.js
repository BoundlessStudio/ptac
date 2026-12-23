import {battleStat} from './battle-stats.js'
import {active,actions,switchPlan,affordable,restTicks} from './combat.js'
import {formNameOf} from './transform.js'
import {medicineButton} from './medicine.js'
import {passives} from './roster.js'
import {conditionDetails,conditionTags} from './status-ui.js'
import {artFace,ico,btn,esc} from './icons.js'
import {participants,meter,smallMove,partyMarker,heldEffect} from './ui.js'
import {statKeys,statNames} from './training.js'
import {explain} from './terms.js'

const phase=(b,v)=>!v.hp?v.captured?'Caught':'Fainted':v.reserve?v.wild?'Nearby':'In ball':v.status.recharge?'Recharging':v.uid===b.cur?'Acting':'On field'
function battleRow(b,u,v){
 const plan=switchPlan(b,u,v)
 const waiting=plan?.reason
 const can=plan&&!waiting
 const {cls}=partyMarker(v)
 const why=cls==='status'?'Condition':cls==='low'?'Low HP':cls==='out'?'On field':''
 const marker=why?'<i aria-hidden="true" class="live-dot '+cls+'"></i>':''
 const order=b.casts.find(c=>c.uid===v.uid)
 const detail=v.status.recharge?'Skips next turn':order?esc(order.name)+' in '+(order.at-b.time)+' ticks':v.hp&&v.reserve&&!v.wild&&v.energy<v.cap?
  '+1 EP in '+(restTicks-(b.time-v.restAt))+' ticks':v.hp&&v.reserve&&!v.wild?'Full energy':''
 const send=can?btn('switchPick:'+v.uid,ico('Repeat2',15)+'Switch · '+plan.ticks+' ticks','mini live-switch','Check sending out '+v.name):''
 const summary=`<span class="live-id">${artFace(v,56)}<span><b>${esc(v.name)}</b><small>${v.transformed?'As '+formNameOf(v)+' · ':''}Lv. ${v.level} · ${v.types.join(' / ')}</small></span></span>
  <span class="live-hp">${meter('HP',v.hp,v.max,'hp')}${meter('EP',v.energy,v.cap,'ep')}</span>
  <span class="live-phase"><b>${marker}${phase(b,v)}</b>${why&&why!==phase(b,v)?'<small>'+why+'</small>':''}${detail?'<small>'+detail+'</small>':''}</span>
  ${ico('ChevronDown',17)}`
 const info=`<div class="switch-stats">${statKeys.map((k,i)=>'<span>'+statNames[i]+' <b>'+battleStat(v,k,b)+'</b></span>').join('')}</div>
  <p>${explain('Friendship')} ${v.bond} · <b>${esc(v.passive)}</b> · ${esc(passives[v.passive])}</p>
  ${v.held?'<p><b>'+esc(v.held)+'</b> · '+esc(heldEffect(v))+'</p>':v.sashUsed?'<p>Focus Sash used</p>':v.berryUsed?'<p>'+esc(v.berryUsed)+' eaten</p>':''}
  ${conditionDetails(v)}
  <div class="switch-deck">${actions(v,v.hp&&!v.reserve?b:null).map(m=>'<div class="move-row'+(affordable(v,m)?'':' short-ep')+'">'+smallMove(m,affordable(v,m)?'':'<em>Unavailable</em>')+'</div>').join('')}</div>`
 const tags=conditionTags(v),medicine=medicineButton(b,v)
 return `<article class="live-mon ${!v.hp?'fainted':v.reserve?'reserve':v===u?'is-turn':'present'}">
  <details><summary>${summary}</summary><div class="live-detail">${info}</div></details>
  ${tags||plan||medicine?'<div class="live-options">'+tags+medicine+(waiting?'<small>'+esc(waiting)+'</small>':send)+'</div>':''}
 </article>`
}
export function battleParty(app,tab=0){
 const b=app.b,u=active(b)
 if(app.home||app.editor||!app.player()||!b.fieldLimit||b.practice||!['','switchPick','battleParty','medicine','menu'].includes(app.page||''))return
 app.auto=false;clearTimeout(app.autoTimer)
 if(app.page==='menu'||!app.page)app.liveBack=app.page||'game'
 const team=participants(b),foes=participants(b,1),list=tab?foes:team
 const label=(name,group)=>name+' · '+group.filter(v=>v.hp).length+' / '+group.length
 const nav=btn('partyNow:0',label('Party',team),!tab?'active':'')+btn('partyNow:1',label(b.wild?'Wild':'Rival',foes),tab?'active':'')
 const note=tab?'Choose a Pokémon to review its ability, stats and current moves.':
  u.moved?'Undo movement before switching. Choose a Pokémon for details.':
  'Choose a Pokémon for details. A switch takes this turn. Partners in a Poké Ball recover 1 EP every '+restTicks+' ticks.'
 app.dialog('battleParty',tab?b.wild?'Wild Pokémon':'Opposing party':'Battle party',`<nav class="tabs">${nav}</nav><p class="live-note">${note}</p>
  <div class="live-list">${list.map(v=>battleRow(b,u,v)).join('')}</div>`,{
   label:b.label+' · Round '+b.round,cls:'live-party',width:724,back:app.liveBack||'game',
   foot:btn('team','Party & storage','secondary')+btn('close','Back to battle','gold')})
}

