import {battleStat,conditionName,currentStages} from './battle-stats.js'
import {switchTypes} from './matchup-ui.js'
import {replacements,sendReplacement,alive,active,reserves,switchPlan,unit,switchPokemon,restTicks,recallTicks,affordable} from './combat.js'
import {switchOutlook} from './planning.js'
import {moves} from './rules.js'
import {wetLabel,nameOf,badge,meter,smallMove} from './ui.js'
import {ico,artFace,esc,btn} from './icons.js'
import {statKeys,statNames} from './training.js'

const summary=(v,edges='')=>`${artFace(v,62)}<div><div class="between"><b>${nameOf(v)}</b><small>Lv. ${v.level}</small></div>
 <div class="switch-types">${v.types.map(t=>badge(t)).join(' ')}</div>
 ${meter('HP',v.hp,v.max,'hp')}${meter('EP',v.energy,v.cap,'ep')}${edges}</div>`
function firstTurn({first,remaining,before}){
 if(first>=remaining)return 'No turn left'
 const n=before.length
 return n?n+' enemy turn'+(n===1?'':'s')+' first':'Before the next foe'
}
export function chooseSwitch(app){
 const b=app.b,u=active(b),list=reserves(b,u)
 if(!list.length){app.toast('No other Pokémon are ready to switch in.');return}
 if(u.moved){app.toast('Undo movement before switching.');return}
 const foes=alive(b).filter(t=>t.side!==u.side)
 const rows=list.map(v=>{
  const p=switchPlan(b,u,v)
  const plan=!p.reason&&switchOutlook(b,v.uid)
  const when=plan?firstTurn(plan):p.reason
  const recovery=v.energy<v.cap?'Resting · '+v.energy+'/'+v.cap+' EP':'Full energy'
  return btn('switchPick:'+v.uid,summary(v,p.reason?'':switchTypes(foes,v,true))+`<div class="switch-time"><b>${esc(when)}</b>${plan?'<small>'+recovery+'</small>'+ico('ChevronRight',18):''}</div>`,'switch-row',v.name+' · '+when,p.reason?'disabled':'')
 }).join('')
 app.dialog('switch','Switch Pokémon',`<p>Switching ends this turn. Your partner takes the same tile. <b>${nameOf(u)}</b> can regain energy in its Poké Ball.</p>
  <div class="switch-list">${rows}</div>`,
  {width:605,label:'Choose from reserve · '+list.length+' ready',foot:btn('close','Cancel','secondary')})
}
const location=t=>esc(wetLabel(t))+' · '+(t.x+1)+', '+(t.z+1)
export function chooseReplacement(app){
 const b=app.b,down=unit(b,b.replacement),list=replacements(b)
 if(!down||!list.length||app.acting)return
 const foes=alive(b).filter(t=>t.side)
 const rows=list.map(({uid,i})=>{
  const v=unit(b,uid),outlook=switchOutlook(b,uid)
  const hit=outlook.impacts.find(o=>o.damage>0||o.moved!=null||o.added.length)
  const note=hit?'<span class="next-danger">'+ico('TriangleAlert',14)+esc(hit.name)+' in '+hit.tick+' ticks</span>':
    outlook.shelter==='covered'?'<span class="next-safe">'+ico('Shield',14)+'Beacon ½</span>':''
  return btn('replacePick:'+uid,summary(v,switchTypes(foes,v,true))+`<div class="switch-time"><b>${firstTurn(outlook)}</b><small>${location(b.tiles[i])}</small>${note}${ico('ChevronRight',17)}</div>`,'switch-row')
 }).join('')
 app.dialog('replace','Who will you send out?',`<div class="next-header">${artFace(down,56)}
  <div><b>${esc(down.name)} fainted.</b><p>Check a partner’s entry before you choose. Only send-out time applies.</p></div></div>
  <div class="switch-list">${rows}</div>`,{width:638,label:'Battle paused · Round '+b.round,lock:true,cls:'next-partner',
    foot:btn('auto',ico('FastForward',16)+'Auto battle','secondary','Send out in party order and use Auto battle')})
}
export function reviewSwitch(app,id){
 const b=app.b,next=app.page==='replace'&&!!b.replacement
 const v=unit(b,id),u=next?unit(b,b.replacement):active(b)
 const p=next?replacements(b).find(o=>o.uid===id):switchPlan(b,u,v)
 if(!next&&!['switch','battleParty'].includes(app.page)||!p||p.reason)return
 const back=next?'replaceList':app.page==='battleParty'?'partyNow':'switch'
 const projected=switchOutlook(b,id)
 const {impacts,before,effects,first,remaining,delay,avoidsAlarm,exposed,start,shelter}=projected
 const risks=[]
 const check=[]
 if(!next&&p.pursuit)risks.push('Pursuit deals '+Math.min(u.hp,p.pursuit)+' HP before recall.'+(!projected.outgoing.hp?' '+nameOf(u)+' will faint.':''))
 if(!next&&projected.outgoing.hp){
  if(u.passive==='Natural Cure'&&Object.keys(u.status).some(k=>!projected.outgoing.status[k]))check.push('Natural Cure clears ailments on recall')
  if(u.passive==='Regenerator'&&projected.outgoing.hp!==u.hp)check.push('Regenerator · '+projected.outgoing.hp+' HP after recall')
 }
 if(!next&&u.stages)check.push('Recall resets '+nameOf(u)+'’s stat stages · '+currentStages(u))
 if(shelter==='open')risks.push('The switch leaves the beacon exposed.')
 const cover=shelter==='covered'?'<div class="switch-impact safe"><b>'+nameOf(v)+' shields the beacon on entry. It takes half damage.</b></div>':''
 const protectedEntry=!v.turns&&(effects.scorch||effects.poison)
 if(protectedEntry)check.push('Safe from '+[effects.scorch?'scorch':'',effects.poison?'the poison cloud':''].filter(Boolean).join(' and ')+' on first entry')
 for(const key of ['burn','poison','toxic','seed','bind','sleep','flinch','paralysis'])if(v.status[key])check.push(conditionName(key))
 if(start.wish)check.push('Wish · +'+start.wish+' HP')
 if(v.turns&&effects.scorch)check.push('Scorch')
 if(v.turns&&effects.poison&&!start.berry?.prevented&&start.hp)check.push('Poison cloud')
 if(start.berry)check.push(start.berry.name+' · '+start.berry.effect)
 if(start.hp!==v.hp)check.push(start.hp?start.hp+' / '+v.max+' HP':'Faints before acting')
 if(start.energy!==v.energy&&start.hp)check.push(start.energy+' / '+v.cap+' EP')
 const readiness={...v,energy:start.energy,status:start.status}
 if(first<remaining&&start.hp&&!v.moves.some(k=>affordable(readiness,moves[k]))){
  const low=v.moves.every(k=>moves[k].c>start.energy)
  risks.push(low?'Low energy. Choose End Turn to recover EP.':'Check Moves to see why a move is blocked.')
 }
 if(exposed)risks.push('Sentries can see '+nameOf(v)+' here. Move out of sight or break their view on its turn.')
 const pending=impacts.map(o=>{
  const info=[o.reason||(o.mult===0?'No effect':o.mult>1?'Super effective ×'+o.mult:o.mult<1?'Resisted ×'+o.mult:''),
   o.damage>=v.hp?'Likely KO':o.damage?(o.damage>0?'−':'+')+Math.abs(o.damage)+' HP':'',
   o.energy?'+'+o.energy+' EP':'',o.berry,...o.added.map(conditionName),o.moved!=null?'Displaced':''].filter(Boolean)
  return '<div class="switch-impact '+(o.damage||o.added.length?'risk':'safe')+'"><b>'+esc(o.name)+' · '+o.tick+' ticks</b><span>'+esc(info.join(' · ')||'No effect')+'</span></div>'
 }).join('')
 const timing=first>=remaining?nameOf(v)+' can take this tile but won’t have a turn.':before.length?'They get '+before.length+' turn'+(before.length===1?'':'s')+' before '+nameOf(v)+' acts':impacts.length?'Queued moves land before the first turn':'Acts before the next opponent'
 const acting=before.slice(0,4).map(o=>nameOf(unit(b,o.uid))+' +'+o.tick)
 const queue=acting.length?'<span class="switch-queue">'+acting.join(' → ')+(before.length>4?' · +'+(before.length-4)+' more':'')+'</span>':''
 const rest=!next&&u.energy<u.cap?'<small>'+nameOf(u)+' recovers 1 EP every '+restTicks+' ticks in reserve. First EP at +'+restTicks+'.</small>':''
 const alarm=avoidsAlarm?'<div class="switch-impact safe"><b>Recall avoids '+(b.progress>=2?'the third alarm':'an alarm')+' this turn.</b></div>':''
 const entry=delay<remaining&&check.length?'<div class="switch-impact '+(start.hp<v.hp||start.status.poison||start.status.toxic||start.status.burn?'risk':'safe')+'"><b>+'+delay+' · Turn start</b><span>'+esc(check.join(' · '))+'</span></div>':''
 const outlook='<div class="switch-forecast"><b>'+timing+'</b>'+cover+alarm+pending+entry+(pending||entry?'<small>Each forecast uses the current field, before other actions or weather changes.</small>':'')+'</div>'
 const cost=next?nameOf(v)+' enters now on '+location(b.tiles[p.i])+'. No recall or Poké Ball needed.':
  nameOf(v)+' takes this tile now. '+(u.energy<u.cap&&projected.outgoing.hp?nameOf(u)+' regains EP in reserve. ':'')+'You keep all your Poké Balls.'
 const costParts=next?'Send out '+p.ticks:'Recall '+recallTicks+' + send out '+p.deploy
 const wait=costParts+(first>p.ticks?' + status '+(first-p.ticks):'')+
  (!next||first>p.ticks?' = '+first:'')+' ticks.'+(first>=remaining?' Only '+remaining+' ticks left.':'')
 const details='<details class="switch-timing"><summary>Timing details</summary>'+queue+'<p>'+wait+'</p>'+rest+'</details>'
 const confirm=next?btn('sendNext:'+id,ico('Ball',17)+'Send out','gold'):btn('switchYes:'+id,ico('Repeat2',17)+'Switch · End turn','gold')
 app.dialog(next?'replacePick':'switchPick','Send out '+v.name+'?',`<div class="switch-row">${summary(v)}</div>
  <div class="switch-stats">${statKeys.map((k,i)=>'<span>'+statNames[i]+' <b>'+battleStat(v,k,b)+'</b></span>').join('')}</div>
  ${outlook}${risks.length?'<p class="hazard-readout">'+risks.join(' · ')+'</p>':''}
  <div class="switch-price">${ico('Ball',25)}<div><p>${cost}</p>${details}</div></div>
  ${!next&&u.transformed?'<p class="form-note">Recalling '+nameOf(u)+' ends Transform and restores its own moves.</p>':''}
  ${switchTypes(alive(b).filter(t=>t.side!==u.side),v)}
  <div class="switch-deck">${v.moves.map(k=>'<div class="move-row'+(affordable(v,moves[k])?'':' short-ep')+'">'+smallMove(k,affordable(v,moves[k])?'':'<em>Unavailable</em>')+'</div>').join('')}</div>`,
  {back,label:u.name+' → '+v.name,width:625,foot:btn(back,'Back','secondary')+confirm})
 app.switchId=id
}
export async function confirmReplacement(app,id){
 const b=app.b
 if(app.page!=='replacePick'||app.acting||app.switchId!==id||!replacements(b).some(o=>o.uid===id))return
 delete app.switchId
 await app.execute(()=>sendReplacement(b,id),'replace',id)
}
export async function commitSwitch(app,id){
 const b=app.b
 if(app.page!=='switchPick'||app.switchId!==id||!app.player())return
 const p=switchPlan(b,active(b),unit(b,id))
 if(!p||p.reason)return
 delete app.switchId
 app.close()
 await app.execute(()=>switchPokemon(b,id),'switch',id)
}
