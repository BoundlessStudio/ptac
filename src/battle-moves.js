import {actionRestriction} from './combat.js'
import {battleStat,statRule} from './battle-stats.js'
import {actions,active,affordable,switchPlan,reserves,range,tooLate,weatherPower} from './combat.js'
import {finalTick} from './objectives.js'
import {altersStats,fixedDamage,sameTypeBonus,moveInfo,color,typeItems,moveTiming} from './rules.js'
import {termList} from './terms.js'
import {moveNote} from './move-guide.js'
import {btn,ico,esc,artFace} from './icons.js'
import {badge} from './ui.js'

function blocked(b,u,m){
 const reason=actionRestriction(b,u,m)
 if(reason)return reason
 if(tooLate(b,m))return 'Only '+(finalTick(b)-b.time)+' ticks left. This move needs '+m.delay+' ticks to land.'
 if(!affordable(u,m)){
  const swap=reserves(b,u).some(v=>switchPlan(b,u,v)?.reason==='')
  return 'Needs '+m.c+' EP. You have '+u.energy+'. '+(swap?'End a turn or switch to recover energy.':'Use End Turn to recover energy.')
 }
 return ''
}
export function guideText(b,u,m){
 const reach=range(b,u,m),hit=m.p>0
 const same=sameTypeBonus(u,m),sky=hit&&!(u.held==='Utility Umbrella'&&['Sun','Rain'].includes(b.weather))?weatherPower(b.weather,m.type):1
 const why=blocked(b,u,m),note=[moveNote(m,u.level),altersStats(m)?statRule:''].filter(Boolean).join(' ')
 const fact=moveInfo(m)
 const benefits=[
  same?'Same type +18%':'',
  sky!==1?b.weather+' '+(sky<1?'−':'+')+Math.round(Math.abs(sky-1)*100)+'%':'',
  hit&&!fixedDamage(m)&&typeItems[u.held]===m.type?esc(u.held)+' +15%':''
 ].filter(Boolean)
 // Multi-stat moves may link several terms to the same rule. Keep the
 // individual stat effects, but explain persistence only once per guide.
 const terms=termList(fact,m).map(([word,def])=>[word,altersStats(m)?def.replace(statRule,'').trim():def]).filter(([,def])=>def)
 const stat=fixedDamage(m)?'Fixed damage · Lv. '+u.level:m.category==='Physical'?'Attack '+battleStat(u,'attack',b)+' vs Defense':m.category==='Special'?'Sp. Atk '+battleStat(u,'spAttack',b)+' vs Sp. Def':'Status'
 const reachText=m.effect==='haze'?'Entire field':!m.r?'Self':reach+' tile'+(reach===1?'':'s')
 const timing=m.delay?'Hits in '+m.delay+' ticks':moveTiming(m)
 return `<article class="move-ledger" style="--tone:${color(m.type)}">
 <header>${artFace(u,48)}<div><b>${esc(u.name)}</b><span>${stat}</span></div>
 <span>${badge(m.type)}<small>${u.energy} / ${u.cap} EP</small></span></header>
 <div class="ledger-cost"><b>${ico('Zap',14)} ${m.c} EP</b><b>${ico('Target',15)} ${reachText}</b><b>${ico('Clock',15)} ${timing}</b></div>
 <strong>${esc(fact)}</strong>
 ${benefits.length?'<div class="ledger-tags">'+benefits.map(s=>'<b>'+s+'</b>').join('')+'</div>':''}
 ${why?'<p class="ledger-limit">'+esc(why)+'</p>':''}
 ${note?'<p>'+esc(note)+'</p>':''}
 <dl>${terms.map(([word,def])=>'<div><dt>'+esc(word)+'</dt><dd>'+esc(def)+'</dd></div>').join('')}</dl>
 </article>`
}
function chosen(app,i){
 if(app.mode!=='skills'||app.acting||!app.player()||app.positions||!Number.isInteger(i)||app.guiding())return
 return actions(active(app.b),app.b)[i]
}
export function openMoveGuide(app,i){
 if(app.page)return
 const b=app.b,m=chosen(app,i)
 if(!m)return
 const u=active(b)
 app.auto=false;clearTimeout(app.autoTimer)
 const previous=btn('close','Back','secondary')
 const aim=blocked(b,u,m)?'':btn('guideAim:'+i,ico('Target',17)+'Aim','gold','Aim '+m.name)
 app.dialog('moveGuide',m.name,guideText(b,u,m),{width:460,label:'Move '+(i+1)+' of '+u.moves.length,foot:previous+aim})
}
export function guideAim(app,i){
 if(app.page!=='moveGuide')return
 const b=app.b,m=chosen(app,i)
 if(!m||blocked(b,active(b),m))return
 app.close()
 return app.dispatch('aim:'+m.name)
}

