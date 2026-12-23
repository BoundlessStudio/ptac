import {conditionName,isStat,stageLabel} from './battle-stats.js'
import {roleOf} from './field-cues.js'
import {teamNote} from './play-notes.js'
import {barriers,barrierUp,layerLabel,layerHP} from './barriers.js'
import {moveInWeather} from './rules.js'
import {wishText,tooLate,active,unit,actions,targets,affordable,affected,timeline,projectedTurn,move as walk,movement,validTarget,footprint,chargeTurns} from './combat.js'
import {preview,needsWarning,incoming,orderImpact,routeInfo} from './planning.js'
import {timed,finalTick,waveNote,bannerState} from './objectives.js'
import {ico,artFace,esc,btn} from './icons.js'

export const tickCount=tick=>tick+(tick===1?' tick':' ticks')
export const tickDelay=tick=>tick?'in '+tickCount(tick):'this tick'
// The clock can stay still while multiple Pokémon act. Both order views
// already sort ties, so only the first entry is acting now.
export function turnTiming(tick,index){
 if(!index)return 'Acting now'
 if(!tick)return index===1?'Acts next · Same tick':'Later this tick'
 return 'Turn '+tickDelay(tick)
}
function clockText(e,index){
 if(e.priority===-1)return 'Now'
 if(!e.tick)return index===1?'Next':'Tied'
 return e.tick===1?tickCount(e.tick):'+'+e.tick
}

// Only offer a counter that will actually break the charge before it lands.
// Environmental chains, forced movement, status immunities, a wall behind
// the caster, and even an ally caught by the same blast matter here.
const instant=(actor,m)=>!m.delay&&affordable(actor,m)&&m.target!=='ally'&&m.target!=='fallen'&&
 (m.p>0||['sleep','flinch','interrupt','swap','push','pull','throw'].includes(m.effect))
export function counter(b,uid,first=false){
 const actor=active(b),foe=unit(b,uid)
 if(!foe?.hp||actor.side===foe.side||b.end||b.lesson!=null||!b.casts.some(c=>c.uid===uid))return
 let best
 for(const m of actions(actor,b)){
  if(!instant(actor,m))continue
  const direct=first&&m.r>0&&m.type!=='Electric'&&m.shape==='single'&&m.effect!=='chain'
  const points=direct?footprint(b,foe).filter(t=>validTarget(b,actor,m,t)):targets(b,actor,m)
  for(const t of points){
   if(!affected(b,actor,m,t).includes(foe))continue
   const p=preview(b,actor,m,t)
   if(!p||needsWarning(p))continue
   const hit=p.rows.find(r=>r.uid===uid)
   if(!hit?.interrupted)continue
   if(first)return {m,i:t.i,ko:hit.ko,cause:hit.ko?'KO':hit.landing!=null?'move':hit.added.includes('sleep')?'sleep':hit.added.includes('flinch')?'flinch':'interrupt'}
   const score=p.rows.reduce((s,r)=>s+(r.interrupted?60:0)-r.delta,0)-m.c*5+(t.i===foe.i?2:0)
   if(!best||score>best.score)best={m,i:t.i,score,ko:hit.ko}
  }
 }
 return best
}

// Prefer a standing answer. Walk only when a legal instant attack from
// another tile actually cancels the charge, including indirect aim.
export function counterPlan(b,uid,possible=false){
 const actor=active(b),foe=unit(b,uid)
 if(!actor?.hp||!foe?.hp||actor.side===foe.side||b.end||b.replacement||b.lesson!=null||!b.casts.some(c=>c.uid===uid))return
 const here=counter(b,uid,possible)
 if(here)return {...here,from:actor.i,step:false}
 if(actor.moved||!actions(actor,b).some(m=>instant(actor,m)))return
 const orders=possible?[]:incoming(b).filter(o=>o.uid!==uid)
 const options=Array.from(movement(b,actor)).sort((a,c)=>a[1].length-c[1].length)
 for(const [j,path] of options){
  if(j===actor.i)continue
  if(!possible){
   const route=routeInfo(b,actor,b.tiles[j],path,orders)
   if(route.fatal||route.change<0||route.alarm||route.poison||route.danger.length||route.shelter==='open')continue
  }
  const copy=structuredClone({...b,log:[],events:[]})
  if(!walk(copy,j)||copy.cur!==actor.uid||copy.end||copy.replacement||!copy.casts.some(c=>c.uid===uid))continue
  const answer=counter(copy,uid,true)
  if(answer&&(answer.m.r||answer.m.shape==='ring'))return {...answer,from:j,step:true}
 }
}

// A possible reply is not a committed attack. Verify an actual legal
// target and route from each opponent's turn before displaying their name.
export function possibleBreaks(b,uid,move=null,i=null){
 const result=[],seen=new Set()
 for(const field of chargeTurns(b,uid,move,i)){
  const actor=active(field)
  if(seen.has(actor.uid))continue
  const reply=counterPlan(field,uid,true)
  if(!reply)continue
  result.push({uid:actor.uid,source:uid,name:actor.name,tick:field.time-b.time,from:reply.from,
   step:reply.step,move:reply.m.name,aim:reply.i,cause:reply.cause})
  seen.add(actor.uid)
 }
 return result
}
export function pendingAim(b,move){
 move=moveInWeather(move,b.weather)
 if(!move?.delay||b.end||tooLate(b,move))return
 const u=active(b)
 if(!u||!affordable(u,move)||!u.moves.includes(move.name))return
 return {tick:move.delay,name:move.name,uid:u.uid,preview:true}
}
// Use the projected field for both order views. An interrupted charge
// disappears. A new random lightning target stays hidden until confirmed.
export function aimedOrders(b,move,aim,passenger){
 const projected=projectedTurn(b,move,aim,passenger)??null
 const field=projected??b
 const orders=incoming(field).filter(o=>o.name!=='Lightning'||!projected||field.seed===b.seed)
 for(const w of field.wishes||[]){
  const tick=w.at-b.time
  if(w.at<=finalTick(b))orders.push({...w,name:'Wish',tick,heal:true,cells:[w.i],preview:!!projected&&!b.wishes?.some(p=>p.i===w.i)})
 }
 orders.sort((a,c)=>a.tick-c.tick||Number(!!c.heal)-Number(!!a.heal))
 return {field,projected,orders}
}
export function fieldOrder(b,move,aim,passenger){
 const skips=[],arrivals=new Map()
 const {field,projected,orders}=aimedOrders(b,move,aim,passenger)
 const entries=timeline(b,9,null,{skips,move,aim,projected,arrivals}).map(({tick,uid},index)=>({tick,uid,kind:'turn',priority:index?3:-1}))
 const last=entries.at(-1)?.tick??0
 for(const e of skips)if(e.tick<=last||e.reason==='Recharging')entries.push({...e,kind:'skip',priority:3})
 for(const e of entries){
  if(!unit(b,e.uid)?.reserve)continue
  const v=unit(field,e.uid)
  e.arrival=arrivals.get(e.uid)??{i:v.i,dir:v.dir}
 }
 const conditions=[],end=finalTick(b)-b.time,finalRound=end===b.nextRound-b.time
 if(finalRound)conditions.push(b.objective==='escape'?'Reach the exit before this point':timed(b)?'Keep defending through this point':'Last chance to finish the objective')
 if(field.wave)conditions.push(waveNote(field).split(' · ')[0])
 if(field.objective==='control')conditions.push(bannerState(field).text+' · '+field.progress+'/3')
 if(field.weather==='Sandstorm')conditions.push('Sandstorm · 4 damage to vulnerable Pokémon')
 entries.push({kind:'round',finalRound,tick:b.nextRound-b.time,priority:0,conditions})
 for(const order of orders){
  if(order.heal){entries.push({kind:'wish',tick:order.tick,priority:-.5,order});continue}
  const impact=orderImpact(field,order)
  if(projected)impact.hits=impact.hits.filter(hit=>unit(b,hit.uid))
  if(impact.goal>0)impact.layer=layerLabel(field)+' −'+impact.goal+' HP'+
   (barrierUp(field)&&impact.goal===layerHP(field)?' · '+barriers[field.barrier].after+' weather':'')
  entries.push({kind:'impact',tick:order.tick,priority:order.uid?2:1,order,
   ...impact,answer:order.uid?counterPlan(b,order.uid):undefined})
 }
 const plan=pendingAim(b,move)
 if(plan)entries.push({kind:'preview',tick:plan.tick,priority:2,plan})
 return entries.filter(e=>e.tick<end||e.finalRound||e.tick===end&&e.kind==='impact'&&!e.order.uid).sort((a,c)=>a.tick-c.tick||a.priority-c.priority||(a.priority===3?a.uid-c.uid:0))
}

const tile=t=>(t.x+1)+', '+(t.z+1)
function impactText(b,hit){
 const u=unit(b,hit.uid)
 const result=[]
 if(hit.damage)result.push(hit.ko?'KO':(hit.damage>0?'−':'+')+Math.abs(hit.damage)+' HP')
 if(hit.energy)result.push((hit.energy>0?'+':'')+hit.energy+' EP')
 if(hit.berry)result.push(hit.berry)
 for(const key of hit.added)if(!hit.stats||!isStat(key))result.push(conditionName(key))
 if(hit.stats)for(const q of hit.stats)result.push(stageLabel(q.key,q.stage))
 if(hit.moved!=null)result.push('→ '+tile(b.tiles[hit.moved]))
 return esc(u.name)+' '+(result.join(' · ')||'unharmed')
}
export function orderPanel(b,move,aim,step=null,passenger=null){
 const list=fieldOrder(b,move,aim,passenger)
 const focus=active(b)
 const threats=[]
 if(focus&&step&&pendingAim(b,move))threats.push(...(step.replies??possibleBreaks(step.position.field,focus.uid,move,step.aim)))
 else if(focus&&aim&&pendingAim(b,move))threats.push(...possibleBreaks(b,focus.uid,move,aim.i))
 for(const uid of new Set(b.casts.map(c=>c.uid)))if(focus&&unit(b,uid)?.side===focus.side)threats.push(...possibleBreaks(b,uid))
 const rows=list.map((e,i)=>{
  const time=`<time>${clockText(e,i)}</time>`
  if(e.kind==='wish'){
   const t=b.tiles[e.order.i]
   return '<li class="pulse-order">'+time+ico('HeartPulse',19)+'<div><b>Wish · '+(e.order.preview?'Preview':'Tile '+(t.x+1)+', '+(t.z+1))+'</b><small>Restore up to '+wishText(unit(b,e.order.uid),e.order.hp)+' to whoever occupies the tile.</small></div></li>'
  }
  if(e.kind==='round'){
   return `<li class="pulse-order">${time}${ico('Flag',19)}<div><b>${e.finalRound?'End of round '+b.round:'Round '+(b.round+1)}</b>${e.conditions.length?'<small>'+esc(e.conditions.join(' · '))+'</small>':''}</div></li>`
  }
  if(e.kind==='preview'){
   return `<li class="preview-order">${time}${artFace(unit(b,e.plan.uid),33)}<div><b>${esc(e.plan.name)} · Preview</b><small>Impact if you confirm this move now</small></div></li>`
  }
  if(e.kind==='turn'||e.kind==='skip'){
   const v=unit(b,e.uid),skipped=e.kind==='skip'
   const detail=skipped?(move?.recharge&&e.uid===b.cur?'Preview · ':'')+e.reason+' · Misses this turn':
    (v.side?(v.wild?'Wild':'Opponent'):v.npc?roleOf(v).title+' · Auto':'Ally')+(e.arrival?' · Incoming':'')+' · '+v.hp+'/'+v.max+' HP · '+v.energy+'/'+v.cap+' EP'
   const risks=skipped?[]:threats.filter(q=>q.uid===v.uid&&q.tick===e.tick)
   const warnings=risks.map(q=>'Could interrupt '+unit(b,q.source).name+' · '+q.move+(q.step?' after moving':''))
   const replies=warnings.map(line=>'<small class="order-reply">'+esc(line)+'</small>').join('')
   const tied=i&&!e.tick?'Same tick · ':''
   const content=`${time}${artFace(v,33)}<span class="turn-summary"><b>${esc(v.name)}</b><small>${tied}${esc(detail)}</small>${replies}</span>
    <span class="order-tile">${tile(b.tiles[e.arrival?.i??v.i])}${ico('ChevronRight',14)}</span>`
   const timing=skipped?e.reason+' '+tickDelay(e.tick):turnTiming(e.tick,i)
   const inspect=btn('inspect:'+v.uid+':orders',content,'peek-turn','Inspect '+v.name+' · '+timing+(warnings.length?' · '+warnings.join(' · '):''))
   return `<li class="turn-entry ${v.side?'opposing':'friendly'}${skipped?' skipped-order':''}">${inspect}</li>`
  }
  const {order,hits,answer}=e
  const source=order.uid?unit(b,order.uid):null
  const effects=hits.map(hit=>impactText(b,hit))
  if(e.layer)effects.push(e.layer)
  return `<li class="impact-order">${time}${source?artFace(source,33):ico(order.name==='Lightning'?'Zap':'Mountain',21)}
   <div><b>${esc(order.name)}${source?' · '+esc(source.name):''}</b>
   <small>${effects.length?effects.join(' / '):'No Pokémon in the area'} · ${order.cells.length} tile${order.cells.length===1?'':'s'}</small>
   ${answer?btn('counter:'+source.uid,ico(answer.step?'Route':'Target',15)+(answer.step?'Walk then ':'Preview ')+esc(answer.m.name)+' · '+(answer.ko?'KO':'Interrupt'),'secondary'):''}</div>
   <span class="order-tile">${tile(b.tiles[order.i])}</span></li>`
 }).join('')
 return `<div class="queue-view">${teamNote(b)}<p>Tap a Pokémon to inspect it. ${move&&aim&&!move.delay&&move.target!=='wild'?'Turn times and impacts assume you confirm this move. ':''}HP and EP are shown now. Later turns assume regular moves and no further changes.</p>
 <div class="queue-keys"><span>Time</span><span>Turn or event</span><span>Tile</span></div>
 <ol>${rows}</ol></div>`
}

