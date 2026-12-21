import {moves,moveInWeather,fixedDamage} from './rules.js'
import {weatherPower,effectiveness} from './combat.js'
import {compareTypes} from './matchups.js'
import {indigoPlans} from './kanto/league-plan.js'
import {list} from './kanto/wording.js'
import {gymPlan,initialSlot,teamTips,catchTips,recallMove} from './move-reminder.js'
import {reviewMoves} from './move-guide.js'
import {species} from './roster.js'
import {badge,nameOf} from './ui.js'
import {btn,esc,artFace,ico,label} from './icons.js'

// The list shows who the move can hit. Check the reverse matchup as
// well, using the announced starters and weather, never hidden IVs or AI.
export function reminderRisk(m,proposed,d,slot){
 const move=moveInWeather(proposed,d.weather),warnings=[]
 if(move.delay){
  const leads=d.other.filter(v=>v.index==null||d.limit==null||v.index<d.limit).slice(0,d.limit)
  if(leads.length&&leads.every(v=>compareTypes(m,v).back?.mult>1)){
   const source=leads.length===1?species[leads[0].id].name:leads.length===2?'Both opposing leads':'All opposing leads'
   const stop=leads.flatMap(v=>(v.moves||[]).map(k=>moves[k])).find(a=>a?.p&&
    ['pull','push','throw','shift','interrupt'].includes(a.effect)&&effectiveness(a,species[m.id])>0)
   warnings.push(source+' can hit '+species[m.id].name+' super effectively.'+
    (stop?' '+stop.name+' can interrupt the charge.':' Protect it while it charges.'))
  }
 }
 const old=moves[m.moves[slot]]
 if(old?.p&&old.r>=4&&move.p&&move.r>0&&move.r<old.r&&!fixedDamage(old)&&
   !m.moves.some((k,i)=>i!==slot&&moves[k].p&&moves[k].r>=old.r)){
  const shade=m.held==='Utility Umbrella'&&['Rain','Sun'].includes(d.weather)
  const boost=weatherPower(d.weather,old.type)
  if(!shade&&boost>1)warnings.push(d.weather+' boosts '+old.name+' by '+Math.round(100*(boost-1))+'%. Range falls from '+
   old.r+' to '+move.r+(move.r===1?' tile.':' tiles.')+' Pick another slot to keep both.')
 }
 return warnings.join(' ')
}
function options(c,d){
 const party={box:c.box,order:d.order.filter(index=>!d.draft.has(index)&&c.box[index].condition!==0)}
 const lesson=gymPlan(c,d)
 const tips=[...catchTips(party,d.targets),...teamTips(party,d.other,d.weather)]
 return lesson?[lesson,...tips.filter(t=>t.index!==lesson.index||t.move!==lesson.move)]:tips
}
const changes=(c,d)=>Array.from(d.draft,([i,m])=>{
 const previous=c.box[i]
 const pairs=m.moves.flatMap((k,j)=>k===previous.moves[j]?[]:[[previous.moves[j]||'Empty slot',k]])
 return {i,m,pairs}
})
// A reminder can rank only upgrades, and a lead can answer a single
// shared weakness. Show the move's actual coverage in either case.
export function moveTargets({move,hits,catching,purpose},d,view='list'){
 const brief=view!=='list'
 if(!move.p)return brief?'':purpose
 const mult=v=>effectiveness(move,v.types?v:species[v.id])
 const names=(foes,link)=>list([...new Set(foes.map(nameOf))],link)
 const strong=names(d.other.filter(v=>mult(v)>1))
 const current=d.other[d.focus]
 // Keep a lead swap compact. Only warn about the selected foe here.
 const check=view==='lead'&&current?[current]:d.other
 const immune=names(check.filter(v=>!mult(v)),'or')
 const lines=[]
 if(catching)lines.push('Leave '+names(hits,'or')+' with at least 1 HP.')
 else if(!brief&&purpose&&hits.length)lines.push(purpose+'.')
 else{
  if(!brief&&purpose)lines.push(purpose)
  if(strong)lines.push((brief?'Strong vs ':'Super effective against ')+strong+'.')
 }
 if(immune)lines.push('No damage to '+immune+'.')
 if(!catching&&current&&mult(current)>0&&mult(current)<1)lines.push(nameOf(current)+' resists it.')
 return lines.join(' ')
}
export function reminderLink(c,d){
 if(!d.draft||d.team)return ''
 const [first]=options(c,d),n=changes(c,d).reduce((sum,v)=>sum+v.pairs.length,0)
 if(!first&&!n)return ''
 const tip=n?(n===1?'1 move change pending':n+' move changes pending'):
  [nameOf(first.m)+' can remember '+esc(first.move.name)+'.',moveTargets(first,d,'reminder')].filter(Boolean).join(' ')
 return btn('reminders',ico('BookOpen',18)+'<span><b>Move reminder</b><small>'+tip+'</small></span>'+ico('ChevronRight',17),'reminder-link')
}
function showList(app,d){
 const c=app.c
 const chosen=changes(c,d).map(({i,m,pairs})=>`<div class="remember-pending">
  ${artFace(m,44)}<div><b>${nameOf(m)}</b>${pairs.map(([before,after])=>'<small>'+esc(before)+' → '+esc(after)+'</small>').join('')}</div>${btn('unstageMove:'+i,'Undo','mini')}
 </div>`).join('')
 const list=options(c,d).map(tip=>{
  const {m,index,move,catching,purpose:lesson}=tip
  const purpose=moveTargets(tip,d)
  const risk=reminderRisk(m,move,d)
  return btn((lesson?'comparePlan:':catching?'compareCatch:':'compareKnown:')+index,`${artFace(m,48)}<span><b>${nameOf(m)} <small>Lv. ${m.level}</small></b>
   <small>${purpose}</small>${risk?'<small class="remember-risk">'+esc(risk)+'</small>':''}</span>
   <span><b>${esc(move.name)}</b>
   <small>${badge(move.type)} ${move.p?move.p+' power':'Status'} · ${move.c} EP${move.delay?' · '+move.delay+' ticks':move.recharge?' · Skip next turn':''}</small></span>${ico('ChevronRight',17)}`,'remember-option')
 }).join('')
 app.dialog('reminders','Move reminder',`<p>Your Pokémon already know these moves. Compare one with your equipped moves.</p>
  ${chosen?label('Pending until you save the party')+chosen:''}
  ${list?label('For this battle')+'<div class="remember-list">'+list+'</div>':''}`,
  {cls:'remember-dialog',width:710,back:'reminderBack',label:d.title,foot:btn('reminderBack','Back to matchups','secondary')})
}
function review(app,d,slot){
 const {tip}=d,move=tip?.move,m=app.c.box[tip?.index]
 if(!m||!move||!Number.isInteger(slot)||slot<0||slot>=4||slot>m.moves.length)return
 d.slot=slot
 const back='reminders'
 app.dialog('remindCompare','Remember '+move.name+'?',reviewMoves(m,move.name,slot,'Choose Save party to keep this change. You can relearn either move for free.',reminderRisk(m,move,d,slot)),
  {width:745,cls:'compare-moves',back,label:(m.nickname||species[m.id].name)+' · Four moves',
   foot:btn(back,'Cancel','secondary')+btn('stageMove',ico('Repeat2',16)+(m.moves[slot]?'Replace '+esc(m.moves[slot]):'Add '+esc(move.name)),'gold')})
}

export function remindAction(app,d,cmd,n,render){
 if(!app.home||d?.team||!d?.draft||!app.preview&&!d.entry||app.c.league)return false
 if(app.page==='indigoPlan'||cmd==='reviewIndigo')return indigoAction(app,d,cmd,n,render)
 if(!['matchups','reminders','remindCompare'].includes(app.page))return false
 switch(cmd){
  case 'reminders':
   if(app.page==='matchups')d.top=app.modal.querySelector('.dialog-body')?.scrollTop||0
   d.tip=null;showList(app,d);return true
  case 'reminderBack':
   if(app.page!=='reminders')return false
   d.tip=null;render(app,'reminders');return true
  case 'comparePlan':
  case 'compareCatch':
  case 'compareKnown':{
   if(app.page!=='reminders')return false
   const tip=options(app.c,d).find(t=>t.index===n&&!!t.purpose===(cmd==='comparePlan')&&!!t.catching===(cmd==='compareCatch'))
   if(!tip)return false
   d.tip=tip
   review(app,d,initialSlot(tip.m,tip.move,d.other));return true
  }
  case 'compareSlot':
   if(app.page!=='remindCompare')return false
   review(app,d,n);return true
  case 'unstageMove':
   if(app.page!=='reminders'||!d.draft.delete(n))return false
   showList(app,d);return true
  case 'stageMove':{
   if(app.page!=='remindCompare'||!d.tip)return false
   const {index,move}=d.tip
   const next=recallMove(app.c.box[index],d.slot,move.name)
   if(!next||!app.c.order.includes(index))return false
   d.draft.set(index,next)
   d.tip=null;d.selected=null
   render(app,'reminders')
   return true
  }
 }
 return false
}


export function indigoLink(c,d){
 if(!indigoPlans(c,d).length)return ''
 return btn('reviewIndigo',ico('Swords',18)+'<span><b>Prepare for Indigo</b><small>Compare four attacking moves for each partner.</small></span>'+ico('ChevronRight',17),'reminder-link indigo-link')
}
function planMove(k,fresh){
 const a=moves[k]
 const how=[a.type,a.p?a.category+' · '+a.p+' power':'Status',a.c+' EP',a.delay?a.delay+' ticks':a.recharge?'Recharge':''].filter(Boolean)
 return '<span class="indigo-move'+(fresh?' fresh':'')+'"><b>'+badge(a.type,true)+esc(k)+'</b><small>'+esc(how.join(' · '))+'</small></span>'
}
function showIndigo(app,d,plans,focus){
 const pick=d.indigo
 const top=app.page==='indigoPlan'?app.modal.querySelector('.dialog-body').scrollTop:0
 const rows=plans.map(({index,m,next})=>{
  const on=pick.has(index)
  const list=m.moves.map((k,j)=>{
   const change=k!==next.moves[j]
   return '<div>'+planMove(k,false)+(change?ico('ArrowRight',15)+planMove(next.moves[j],true):'<span class="indigo-keep">Keep</span>')+'</div>'
  }).join('')
  return '<article class="indigo-member"><header>'+artFace(m,42)+'<b>'+nameOf(m)+' · Lv. '+m.level+'</b>'+
   btn('indigoPick:'+index,on?'Selected':'Choose',on?'gold mini':'secondary mini','','aria-pressed="'+on+'" aria-label="Choose for '+esc(m.nickname||species[m.id].name)+'"')+
   '</header><div class="indigo-moves"><div><b>Current</b><b>Suggested</b></div>'+list+'</div></article>'
 }).join('')
 app.dialog('indigoPlan','Prepare for Indigo','<p>Plan for the Elite Four. Cover more types with attacks that fit each partner’s stats, range and energy. Keep your current moves if you need healing, status or a combo.</p>'+
  '<p>Choose partners to preview free changes. Nothing changes until you select <b>Save party</b> in Type matchups.</p>'+rows,
  {cls:'indigo-dialog',width:700,back:'indigoBack',label:'Move reminder · Attacking plan',
   foot:btn('indigoAll',pick.size===plans.length?'Clear':'Select all','secondary')+
    btn('indigoStage','Preview'+(pick.size?' · '+pick.size:''),'gold','',pick.size?'':'disabled')})
 app.modal.querySelector('.dialog-body').scrollTop=top
 if(focus)app.modal.querySelector('[data-act="'+focus+'"]')?.focus({preventScroll:true})
}
function indigoAction(app,d,cmd,n,render){
 const plans=indigoPlans(app.c,d)
 if(cmd==='reviewIndigo'){
  if(app.page!=='matchups'||!plans.length)return false
  d.top=app.modal.querySelector('.dialog-body').scrollTop
  d.indigo=new Set()
  showIndigo(app,d,plans)
  return true
 }
 const pick=d.indigo
 if(!pick)return false
 if(cmd==='indigoBack'||cmd==='indigoStage'){
  if(cmd==='indigoStage'){
   const selected=plans.filter(p=>pick.has(p.index))
   if(!selected.length||selected.length!==pick.size)return false
   for(const {index,next} of selected)d.draft.set(index,next)
   d.selected=null
  }
  delete d.indigo
  render(app,cmd==='indigoStage'?'reminders':'reviewIndigo')
  return true
 }
 if(cmd==='indigoAll'){
  d.indigo=pick.size===plans.length?new Set():new Set(plans.map(p=>p.index))
 }else if(cmd==='indigoPick'&&plans.some(p=>p.index===n)){
  if(!pick.delete(n))pick.add(n)
 }else return false
 showIndigo(app,d,plans,cmd==='indigoAll'?cmd:cmd+':'+n)
 return true
}
