import {remindAction,reminderLink} from './reminder-ui.js'
import {applyLineup} from './move-reminder.js'
import {runBattle,stageFor} from './challenges.js'
import {contract,encounter,price} from './campaign.js'
import {species,derive,health} from './roster.js'
import {weatherRules,moves} from './rules.js'
import {sharedWeakness,compareTypes,multiplier,battleHint,swapLeads,setOrder} from './matchups.js'
import {badge,nameOf} from './ui.js'
import {btn,esc,artFace,ico,weatherIcon} from './icons.js'

// Opponents in the brief are visible. Their shiny roll and random traits
// stay hidden until battle. Look only at the moves they actually bring.
const opponents=b=>b.units.filter(v=>v.side&&!v.wisp&&v.index!=null).map(v=>v.original?{...v,...v.original}:v)
const name=m=>m.nickname||species[m.id].name
const noHit=m=>m.moves.includes('Transform')?'Transform':'No attack'
function cell(hit,owner,back=false){
 if(!hit)return '<span class="match-hit"><small>'+noHit(owner)+'</small></span>'
 const {mult,move}=hit
 const color=mult===1?'neutral':(mult>1)!==back?'advantage':'caution'
 const hint=move.name+' · '+move.type+' · '+move.category+' · '+(mult===0?'No effect':mult===1?'Normal damage':mult>1?'Super effective':'Resisted')
 return `<span class="match-hit ${color}" title="${esc(hint)}">${badge(move.type,true)}<span>${esc(move.name)}</span><strong>${multiplier(mult)}</strong></span>`
}
export function weakLead(c,b){
 if(!b.fieldLimit||b.wild)return
 const risk=sharedWeakness(c,opponents(b),b.fieldLimit,b.weather)
 if(!risk)return
 const {foe,index,move,reply}=risk
 const start=Math.min(b.fieldLimit,c.order.length)===2?'Both leads':'All three leads'
 const tip=start+' are weak to '+nameOf(foe)+'’s '+move.type+' attacks.'
 const answer=reply?nameOf(reply.m)+'’s '+esc(reply.move.name)+' is super effective against '+nameOf(foe)+'.':''
 return {index,face:reply?.m||foe,body:tip+(answer?' '+answer:'')}
}
export function leadWarning(c,ctx,difficulty){
 const q=contract(c,ctx)
 if(!q||q.wild||c.order.length<2)return ''
 const risk=weakLead(c,encounter(c,ctx,difficulty))
 if(!risk)return ''
 return btn('matchups:'+risk.index,artFace(risk.face,42)+'<span><strong>Shared weakness</strong>'+risk.body+'</span>'+ico('ChevronRight',16),'weak-lead','Check type matchups')
}
export function rematchTip(c,b){
 const foes=opponents(b),{best,ready}=battleHint(c,foes,b.fieldLimit)
 const tip=best?nameOf(best.m)+'’s '+esc(best.move.name)+' is super effective against '+(best.hit.length===1?nameOf(best.hit[0]):best.hit.length===foes.length?'every opponent':best.hit.length+' opponents')+'.':''
 const evolution=ready!=null?nameOf(c.box[ready])+' can evolve in Party.':''
 const risk=weakLead(c,b)
 const rule={
  sneak:'Switch before moving to avoid an alarm. Taking a sentry out of action also breaks sight.',
  capture:'Lower the wild Pokémon’s HP. Sleep, stun or a Speed drop can improve your catch chance.',
  guard:'Keep a Pokémon beside the beacon to halve the damage it takes.',
  escort:'Stay beside the traveler to protect them, or use Ferry to carry them forward.',
  block:'Block the blue gate with a partner. Push opponents away before they reach it.',
  control:'Stand on or beside the banner at round end. Clear opponents from the marked tiles.',
  escape:'Flying Pokémon can cross gaps as the edges fall away.'
 }[b.objective]
 const advice=[rule,risk?.body,evolution].filter(Boolean)
 if(!rule&&!risk){
  advice.unshift(tip||'Check your best moves against the opposing team.')
  // Only suggest an item the trainer can give without replacing gear.
  if(b.gym&&!evolution&&best&&!best.m.held){
   const owned=c.bag['Sitrus Berry']>0
   if(owned||c.coins>=price(c,'Sitrus Berry')){
    const source=owned?'your Bag':'the Poké Mart'
    advice.push('Give '+nameOf(best.m)+' a Sitrus Berry from '+source+'. It restores ¼ of max HP at half health or lower.')
   }
  }
 }
 const face=risk?.face||(!rule&&best?.m)||c.box[ready]||c.box[c.order[0]]
 return `<aside class="retry-party">${artFace(face,54)}<div><strong>Before the rematch</strong><p>${advice.join(' ')}</p></div>
 ${btn('regroup',ico('ArrowLeftRight',16)+'Review party','mini')}</aside>`
}
function comparison(c,d){
 const {order,focus,other,selected,limit,weather}=d
 const current=other[focus]
 const faces=other.map((v,i)=>btn('compareFoe:'+i,artFace(v.id,39),i===focus?'chosen':'',name(v)+' · Lv. '+v.level,'aria-pressed="'+(i===focus)+'"')).join('')
 const prompt=selected==null?'Select two Pokémon to swap positions. The first '+Math.min(order.length,limit)+' start.':'Swap '+nameOf(c.box[order[selected]])+' with another Pokémon. Select it again to cancel.'
 const rows=order.map((ix,j)=>{
  const m=d.draft?.get(ix)||c.box[ix],start=j<limit,stats=derive(m)
  const {out,back}=compareTypes(m,current)
  const state=start?'Lead '+(j+1):'Reserve'
  const speak=(hit,owner)=>hit?hit.move.name+' '+multiplier(hit.mult):noHit(owner)
  const description=state+' · '+name(m)+' · '+speak(out,m)+' · Facing '+speak(back,current)
  return btn('orderPick:'+j,`<span class="match-partner">${artFace(m,47)}<span>
   <b>${nameOf(m)}</b><small>Lv. ${m.level} <span>${health(m,stats.max)}/${stats.max} HP</span></small></span></span>
   ${cell(out,m)}${cell(back,current,true)}<span class="match-place">${selected===j?ico('ArrowLeftRight',17):state}</span>`,
   'match-row'+(start?' leading':'')+(selected===j?' picked':''),description,'aria-pressed="'+(selected===j)+'"')
 }).join('')
 const types=current.types.map(t=>badge(t)).join('')
 const copy=[current,...order.map(i=>d.draft?.get(i)||c.box[i])].some(m=>m.moves.includes('Transform'))
 return `<div class="match-opponent"><div><b>${nameOf(current)} · Lv. ${current.level}</b><div>${types}</div></div>
 <nav aria-label="Compare against">${faces}</nav></div>
  <div class="enemy-moves" aria-label="Opponent’s moves">${current.moves.map(k=>'<span>'+badge(moves[k].type,true)+esc(k)+'</span>').join('')}</div>
 ${weather==='Clear'?'':'<div class="match-weather">'+ico(weatherIcon[weather],16)+'<b>'+esc(weather)+'</b> '+esc(weatherRules[weather])+'</div>'}
 ${reminderLink(c,d)}
 <div class="match-instructions" role="status">${ico('ArrowLeftRight',17)}<span>${prompt}</span></div>
 <div class="match-head"><span>Your party</span><span>Your attack</span><span>Their attack</span><span>Starts</span></div>
 <div class="match-rows">${rows}</div>
 <p class="match-help">Choose an opponent above. The table shows each side’s highest type multiplier among its equipped moves. Power, stats, weather and position affect final damage.${copy?' Transform copies an ally or opponent. Its attacks depend on the form you choose.':''}</p>`
}
function render(app,focus){
 const d=app.lineupPreview,c=d.team||app.c,back=d.team?'returnRun':'returnBrief'
 const top=app.page==='matchups'?app.modal.querySelector('.dialog-body')?.scrollTop:d.top||0
 const changed=d.draft?.size||d.order.some((i,n)=>c.order[n]!==i)
 app.dialog('matchups','Type matchups',comparison(c,d),{
  cls:'match-dialog',label:d.title,back,width:812,
  foot:(changed?btn(back,'Cancel','secondary'):'')+btn('orderSave',d.draft?.size?'Save party':changed?'Save order':'Done','gold')
 })
 app.modal.querySelector('.dialog-body').scrollTop=top||0
 if(focus)app.modal.querySelector('[data-act="'+focus+'"]')?.focus({preventScroll:true})
}
export function matchupAction(app,cmd,n){
 if(cmd==='matchups'&&app.page==='run'&&app.run){
  const run=app.run,box=run.squad.filter(m=>m.condition!==0)
  if(!box.length)return false
  const q=stageFor(run),b=runBattle(run)
  const team={box,order:box.map((_,i)=>i)}
  app.lineupPreview={title:q.title,other:opponents(b),weather:b.weather,limit:b.fieldLimit,order:team.order.slice(),focus:0,selected:null,team,run}
  render(app)
  return true
 }
 if(cmd==='matchups'&&app.page==='brief'&&app.home&&app.preview){
  const q=contract(app.c,app.preview)
  if(!q)return false
  const b=encounter(app.c,app.preview,app.settings.difficulty)
  const other=opponents(b)
  if(!other.length)return false
  const targets=b.objective==='capture'?other.filter(v=>v.uid===b.mark):other
  app.lineupPreview={title:q.title,other,targets,weather:b.weather,limit:b.fieldLimit,order:app.c.order.slice(),focus:Number.isInteger(n)&&other[n]?n:0,selected:null,draft:new Map()}
  render(app)
  return true
 }
 if(remindAction(app,app.lineupPreview,cmd,n,render))return true
 if(app.page!=='matchups'||!app.lineupPreview)return false
 const d=app.lineupPreview
 switch(cmd){
  case 'compareFoe':if(Number.isInteger(n)&&d.other[n])d.focus=n;break
  case 'orderPick':if(Number.isInteger(n)&&d.order[n]!=null){
   if(d.selected==null)d.selected=n
   else{d.order=swapLeads(d.order,d.selected,n);d.selected=null}
  }break
  case 'orderSave':
   if(d.team){
    if(app.run!==d.run||!setOrder(d.team,d.order))return false
    // Reorder only the partners who can fight. Preserve fainted slots,
    // rental records, and the campaign's independent party order.
    let pos=0
    app.run.squad=app.run.squad.map(m=>m.condition===0?m:d.team.box[d.order[pos++]])
    app.swapping=null
    if(app.run.n||app.drafting)app.save()
    app.roundScreen()
   }else if(app.home&&app.preview){
    if(!applyLineup(app.c,d))return false
    app.save()
    app.brief(app.preview)
   }
   return true
  default:return false
 }
 render(app,cmd+':'+n)
 return true
}

export function switchTypes(foes,partner,quick=false){
 if(!foes.length)return ''
 const rows=foes.map(v=>({v,...compareTypes(partner,v,true)}))
 if(quick){
  const groups=['out','back'].map(k=>{
   const strong=rows.filter(r=>r[k]?.mult>1)
   if(!strong.length)return ''
   return '<span class="'+k+'">'+(k==='out'?'Strong vs':'Weak to')+strong.map(({v})=>'<span title="'+esc(name(v))+'">'+artFace(v,23)+'</span>').join('')+'</span>'
  }).join('')
  return groups?'<div class="switch-edges">'+groups+'</div>':''
 }
 return `<div class="switch-match"><div class="between"><b>Type matchups</b><small>With moves ready now</small></div>
 <div class="match-head"><span>Opponent</span><span>Your attack</span><span>Their attack</span></div>
 ${rows.map(({v,out,back})=>`<div class="match-row">
 <span class="match-partner">${artFace(v,32)}<span><b>${esc(v.name)}</b><small>${v.types.join(' / ')}</small></span></span>
 ${cell(out)}${cell(back,true)}</div>`).join('')}
 </div>`
}

