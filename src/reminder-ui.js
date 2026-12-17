import {initialSlot,teamTips,catchTips,recallMove} from './move-reminder.js'
import {reviewMoves} from './move-guide.js'
import {species} from './roster.js'
import {badge,nameOf} from './ui.js'
import {btn,esc,artFace,ico,label} from './icons.js'

function options(c,d){
 const party={box:c.box,order:d.order.filter(index=>!d.draft.has(index))}
 return [...catchTips(party,d.targets),...teamTips(party,d.other,d.weather)]
}
const changes=(c,d)=>Array.from(d.draft,([i,m])=>{
 const previous=c.box[i],slot=m.moves.findIndex((k,j)=>k!==previous.moves[j])
 return {i,m,before:previous.moves[slot],after:m.moves[slot]}
})
export function reminderLink(c,d){
 if(!d.draft)return ''
 const [first]=options(c,d),n=d.draft.size
 if(!first&&!n)return ''
 const tip=n?(n===1?'1 move change pending':n+' move changes pending'):
  nameOf(first.m)+' can remember '+esc(first.move.name)+'.'
 return btn('reminders',ico('BookOpen',18)+'<span><b>Move reminder</b><small>'+tip+'</small></span>'+ico('ChevronRight',17),'reminder-link')
}
function showList(app,d){
 const c=app.c
 const chosen=changes(c,d).map(({i,m,before,after})=>`<div class="remember-pending">
  ${artFace(m,44)}<div><b>${nameOf(m)}</b><small>${esc(before)} → ${esc(after)}</small></div>${btn('unstageMove:'+i,'Undo','mini')}
 </div>`).join('')
 const list=options(c,d).map(({m,index,move,hits,catching})=>{
  const target=hits.length===1?esc(species[hits[0].id].name):hits.length===d.other.length?'all '+hits.length+' opponents':hits.length+' opponents'
  const purpose=catching?(hits.length===1?'Leave '+target+' with at least 1 HP':'Weaken one target to at least 1 HP'):'Super effective against '+target
  return btn((catching?'compareCatch:':'compareKnown:')+index,`${artFace(m,48)}<span><b>${nameOf(m)} <small>Lv. ${m.level}</small></b>
   <small>${purpose}</small></span>
   <span><b>${esc(move.name)}</b>
   <small>${badge(move.type)} ${move.p} power · ${move.c} EP${move.delay?' · '+move.delay+' ticks':move.recharge?' · Skip next turn':''}</small></span>${ico('ChevronRight',17)}`,'remember-option')
 }).join('')
 app.dialog('reminders','Move reminder',`<p>Your Pokémon already know these moves. Compare one with any of the four equipped moves.</p>
  ${chosen?label('Pending until you save the party')+chosen:''}
  ${list?label('For this battle')+'<div class="remember-list">'+list+'</div>':''}`,
  {cls:'remember-dialog',width:710,back:'reminderBack',label:d.title,foot:btn('reminderBack','Back to matchups','secondary')})
}
function review(app,d,slot){
 const {tip}=d,move=tip?.move,m=app.c.box[tip?.index]
 if(!m||!move||!Number.isInteger(slot)||!m.moves[slot])return
 d.slot=slot
 const back='reminders'
 app.dialog('remindCompare','Remember '+move.name+'?',reviewMoves(m,move.name,slot,'Choose Save party to keep this change. You can relearn either move for free.'),
  {width:745,cls:'compare-moves',back,label:(m.nickname||species[m.id].name)+' · Four moves',
   foot:btn(back,'Cancel','secondary')+btn('stageMove',ico('Repeat2',16)+'Replace '+esc(m.moves[slot]),'gold')})
}

export function remindAction(app,d,cmd,n,render){
 if(!app.home||d?.team||!d?.draft||!app.preview||!['matchups','reminders','remindCompare'].includes(app.page))return false
 switch(cmd){
  case 'reminders':
   if(app.page==='matchups')d.top=app.modal.querySelector('.dialog-body')?.scrollTop||0
   d.tip=null;showList(app,d);return true
  case 'reminderBack':
   if(app.page!=='reminders')return false
   d.tip=null;render(app,'reminders');return true
  case 'compareCatch':
  case 'compareKnown':{
   if(app.page!=='reminders')return false
   const tip=options(app.c,d).find(t=>t.index===n&&!!t.catching===(cmd==='compareCatch'))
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

