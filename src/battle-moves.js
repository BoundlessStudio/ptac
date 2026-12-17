import {battleStat,statRule,statGroups} from './battle-stats.js'
import {actions,active,affordable,range,tooLate,weatherPower} from './combat.js'
import {finalTick} from './objectives.js'
import {moveInfo,color,typeItems,moveTiming} from './rules.js'
import {termList} from './terms.js'
import {moveNote} from './move-guide.js'
import {btn,ico,esc,artFace} from './icons.js'
import {badge} from './ui.js'

function blocked(b,u,m){
 if(u.original&&m.effect==='copy')return 'Already transformed. Recall this Pokémon before choosing a different form.'
 if(tooLate(b,m))return 'Only '+(finalTick(b)-b.time)+' ticks left. This move needs '+m.delay+' ticks to land.'
 if(!affordable(u,m))return 'Needs '+m.c+' EP. End a turn or switch to recover energy.'
 return ''
}
function extra(m,level){
 if(m.name==='Quick Attack')return 'The short recovery uses the same timing as End Turn.'
 if(m.effect==='pull')return 'Moving a target breaks its charge.'
 if(m.effect==='chain')return m.type==='Electric'?'Connected water can carry the hit to allies.':''
 if(m.effect==='push'&&m.type==='Water')return 'Douses flames. Low ground can flood, setting up an Electric move.'
 if(['dash','push','ferry','interrupt'].includes(m.effect))return ''
 return moveNote(m,level)
}
export function guideText(b,u,m){
 const reach=range(b,u,m),hit=m.p>0
 const same=hit&&m.effect!=='struggle'&&u.types.includes(m.type),sky=hit?weatherPower(b.weather,m.type):1
 const why=blocked(b,u,m),note=[extra(m,u.level),(statGroups[m.effect]||m.afterHit)?statRule:''].filter(Boolean).join(' ')
 const fact=moveInfo(m)
 const benefits=[
  same?'Same type +18%':'',
  sky!==1?b.weather+' '+(sky<1?'−':'+')+Math.round(Math.abs(sky-1)*100)+'%':'',
  hit&&typeItems[u.held]===m.type?esc(u.held)+' +15%':''
 ].filter(Boolean)
 const terms=termList(fact)
 const stat=m.category==='Physical'?'Attack '+battleStat(u,'attack',b)+' vs Defense':m.category==='Special'?'Sp. Atk '+battleStat(u,'spAttack',b)+' vs Sp. Def':'Status'
 const reachText=!m.r?'Self':reach+' tile'+(reach===1?'':'s')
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

