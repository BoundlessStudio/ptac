import {isStat,conditionName,statSummary,shortCondition,currentStages} from './battle-stats.js'
import {statExample} from './stat-preview.js'
import {riverInsight} from './lesson.js'
import {betterHit,typeReading,catchEstimate} from './move-reading.js'
import {describePlay} from './play-notes.js'
import {barrierUp,layerLabel,layerHP} from './barriers.js'
import {ico,esc,btn,ib,artFace,fieldFace,originalFace,cost,weatherIcon} from './icons.js'
import {captureMessage} from './campaign.js'
import {explain} from './terms.js'
import {sameTypeBonus,types,color,iconNames,items,moveInfo,moves,weatherShift,dangerousWeather} from './rules.js'
import {species,movementNames} from './roster.js'
import {ballIcon} from './balls.js'
import {itemIcon} from './item-icons.js'
import {wishText,switchingMove,pivotOptions,missedTurn,launchStats,beaconGuard,beaconHit,hasFieldSpace,medicinePlan,reviveEnergy,ballChoices,active,alive,unit,where,passengers,range,speedDelay,timeline,projectedTurn} from './combat.js'
import {canCompare} from './positions.js'
import {needsWarning,peacefulTarget,aimObstacle} from './planning.js'
import {possibleBreaks} from './orders.js'
import {finalTick} from './objectives.js'

const title=s=>s[0].toUpperCase()+s.slice(1)
const name=v=>esc(v.name)
const coord=t=>(t.x+1)+', '+(t.z+1)
const signed=n=>n<0?'−'+Math.abs(n):'+'+n
const fields={
 conduct:['Zap','Conduct'],flood:['Waves','Flood'],freeze:['Snowflake','Freeze'],thaw:['Droplets','Thaw'],
 ignite:['Flame','Ignite'],douse:['Droplets','Douse'],trench:['Pickaxe','Lower'],poison:['FlaskConical','Poison'],
 wash:['Waves','Clear poison'],break:['Pickaxe','Break cover'],vines:['Leaf','Vine wall'],wall:['Mountain','Wall'],lava:['Flame','Lava']
}
const flag=(icon,text,cls='')=>'<div class="battle-note '+cls+'">'+ico(icon,16)+'<span>'+text+'</span></div>'
function reachReport(b,p,threats){
 const names=threats.map(id=>name(unit(b,id)||p.arrivals.find(v=>v.uid===id)))
 return (names.length?names.join(names.length===2?' and ':', '):'No foe')+' can hit you without moving.'
}
function landingNote(b,p){
 if(!p?.landing)return ''
 const {i,threats}=p.landing
 return flag(threats.length?'Eye':'ShieldCheck','Land at '+coord(b.tiles[i])+' · '+reachReport(b,p,threats),threats.length?'risk':'')
}
const typeStamp=m=>m.item?itemIcon(m.name,28):`<span class="type short" style="--t:${color(m.type)}" title="${m.type}">${ico(iconNames[types.indexOf(m.type)],16)}</span>`

function interruptionHint(q){
 const kind=q.cause==='KO'?'knock you out':'interrupt'
 return esc(q.name)+' could '+kind+' with '+esc(q.move)+(q.step?' after moving':'')+' (+'+q.tick+').'
}
function effects(b,u,m,p,guided=false,replies=null,linked=false){
 let output=''
 if(p.phase)output+=flag('TriangleAlert',esc(p.phase.warning),'risk phase-warning')
 const risk=p.turn?.interruption
 if(risk){
  const cause={knockout:'Knockout',displacement:'Forced movement',sleep:'Sleep',flinch:'Flinch'}[risk.cause]
  output+=flag('TriangleAlert',esc(risk.name)+' in '+risk.tick+' ticks could break this charge.'+(cause?' '+cause+' risk.':''),'risk')
 }
 for(const e of p.berries||[])output+=flag('Leaf',name(unit(b,e.uid))+' · '+esc(e.name)+' · '+esc(e.effect),'combo')
 if(p.alarm)output+=flag('Eye',m.target==='wild'?'If the sentry still sees you, '+(p.alarmLoss?'the third alarm ends the mission.':'an alarm will ring.'):p.alarmLoss?'Third alarm · this action ends the mission.':'A sentry will see you · alarm +1.','risk')
 if(p.objectiveRisk)output+=flag('TriangleAlert','This will knock out your capture target.','risk')
 if(p.shinyRisk?.length)output+=flag('Sparkles','This will knock out '+p.shinyRisk.map(id=>'Shiny '+name(unit(b,id))).join(' and ')+' before you can catch it.','risk')
 if(p.trailRisk&&!p.shinyRisk?.includes(b.trailUid))output+=flag('Footprints','This will knock out '+name(unit(b,b.trailUid))+' before you can catch it.','risk')
 for(const row of p.rows.filter(r=>r.danger))output+=flag('TriangleAlert',name(unit(b,row.uid))+' could faint from status or terrain at the start of its turn.','risk')
 if(p.reaction)output+=flag('TriangleAlert',name(u)+' · '+p.reaction+' after this move.','risk')
 if(p.risks.length){
  const causes=new Map()
  for(const id of p.risks){
   const key=p.rows.find(r=>r.uid===id)?.hazard||'Friendly fire'
   if(!causes.has(key))causes.set(key,[])
   causes.get(key).push(name(unit(b,id)))
  }
  for(const [reason,names] of causes)output+=flag('TriangleAlert',reason+' · '+names.join(', '),'risk')
 }
 const knockout=p.rows.find(r=>r.selfDamage&&r.ko&&!r.friendly)
 if(knockout)output+=flag('TriangleAlert',knockout.selfDamage.map(e=>e.source).join(' and ')+' will knock out '+name(u)+'.','risk')
 if(p.delay){
  const before=p.turn.before.length
  output+=flag('Clock','If the field holds · impact in '+p.delay+' ticks'+(before?' · '+before+' may act first':'')+(!risk&&p.turn.ticks<p.delay?' · '+name(u)+' can act again before impact':''),'charge')
 }
 if(p.turn?.skip)output+=flag('Hourglass','Hits now. You can’t switch out to avoid the recovery turn.','charge')
 if(replies?.length&&!risk){
  const detail=interruptionHint(replies[0])+(replies.length>1?' +'+(replies.length-1)+' more in Turn order.':'')
  output+=flag('Eye',detail,'possible-reply')
 }
 if(p.goal){
  const cover=beaconGuard(b)
  if(cover){
   const saved=beaconHit(b,launchStats(u,m),m,null).power-p.goal
   output+=flag('Shield',esc(cover.name)+' guards the beacon · half damage'+(saved>0?' · '+saved+' HP saved':''),p.ownBeacon?'combo':'risk')
  }
 }
 if(p.goal&&b.barrier){
  const left=layerHP(b)-p.goal,{type}=beaconHit(b,u,m)
  const edge=type>1?'Super effective ×2 · ':type<1?'Resisted ×0.5 · ':''
  output+=flag(barrierUp(b)?'Shield':'Flag',edge+layerLabel(b)+' −'+p.goal+' HP · '+
   (left?left+' left':barrierUp(b)?'Barrier down':'Destroyed'),type>1||!left?'combo':'')
 }else if(p.goal)output+=flag('Flag',(p.ownBeacon?'Allied beacon':'Beacon')+' −'+p.goal+' HP · '+(b.goalHP-p.goal)+' left',p.ownBeacon?'risk':'')
 if(p.relocation){
  const {prop,to,duration}=p.relocation
  output+=flag(prop==='vines'?'Leaf':'Mountain',title(prop)+' → '+coord(b.tiles[to])+(duration?' · '+duration+' rounds left':''),'combo')
 }
 if(p.entry)output+=flag('ChevronsDown',p.entry==='blocked'?'Blocks the next reinforcement':'Reopens the entry',p.entry==='blocked'?'combo':'risk')
 if(p.shelter)output+=flag('Shield',p.shelter==='open'?'Leaves the beacon exposed':'Beacon protected · half damage',p.shelter==='open'?'risk':'combo')
 if(p.banner)output+=flag('Flag','Banner · '+p.banner,p.banner==='Holding'?'combo':'')
 if(p.weather)output+=flag(weatherIcon[p.weather],'<b>'+b.weather+' → '+p.weather+'</b> · '+weatherShift[p.weather],dangerousWeather(p.weather)?'weather-change danger':'weather-change')
 const groups=Object.entries(p.changes)
 if(groups.length)output+='<div class="field-outcome">'+groups.map(([key,cells])=>{
  const [icon,verb]=fields[key]||['Layers',title(key)]
  return `<span class="change-${key}" title="${cells.map(i=>coord(b.tiles[i])).join(' · ')}">${ico(icon,15)} ${key==='conduct'?cells.length+' connected '+(cells.length===1?'tile':'tiles'):verb+' '+cells.length+' '+(cells.length===1?'tile':'tiles')}</span>`
 }).join('')+'</div>'
 for(const v of p.arrivals)output+=flag('PawPrint',esc(v.name)+' joins at '+coord(b.tiles[v.i]),v.side===u.side?'':'risk')
 for(const q of p.exposed||[]){
  output+=flag('Clock',esc(q.name)+' enters '+esc(q.move)+' · '+q.tick+' ticks',q.side===u.side?'risk':'combo')
 }
 if(p.follow&&!linked){
  const f=p.follow
  if(f.bonus&&!guided)output+=flag(f.bonus==='water'?'Zap':'PawPrint',describePlay(b,f),'combo')
  else output+=flag('Zap',esc(f.name)+' can reach '+f.foes+(f.foes===1?' foe':' foes')+' through the water with '+esc(guided&&m.name==='Surf'?'Thunder Shock':f.move)+'.'+(f.risk?' Allies are in the current too.':''),'combo')
 }
 return output
}
function statHint(sample){
 if(!sample)return ''
 const numbers=sample.old+' → '+sample.now
 if(sample.timing)return '<small class="stat-sample">Normal recovery · '+numbers+' ticks</small>'
 const who=esc(sample.user+'’s '+sample.move+(sample.linked?'':' vs '+sample.target))
 const alt=sample.unchanged
 const contrast=alt?'<small class="stat-alt">'+esc(alt.move)+' ('+alt.category+') stays at '+alt.damage+' damage</small>':''
 return '<small class="stat-sample'+(sample.linked?' linked':'')+'">'+(sample.linked?ico('PawPrint',13):'')+
  who+' · <span>'+numbers+' damage here</span></small>'+contrast
}
function previewRow(b,u,m,r,sample){
 const v=unit(b,r.uid),j=r.chance!=null
 const facts=[],actor=v===u
 if(v.wild&&v.luminous)facts.push('Shiny')
 if(v.uid===b.trailUid)facts.push('Tracked')
 if(j)facts.push('Catch chance')
 const type=typeReading(m,r.mult,r)
 if(type&&type!=='Neutral'&&type!=='Alert')facts.push(type)
 if(r.immune&&!r.stopped&&r.reason&&r.reason!=='No effect')facts.push(r.blockedBy==='Alert'?explain(r.reason):esc(r.reason))
 if(r.stopped&&r.hp===1)facts.push(r.stopped+' · 1 HP left')
 const beforeStats=facts.length
 if(r.offense!=null&&!r.immune){
  const special=m.category==='Special'
  facts.push((special?'Sp. Atk ':'Atk ')+r.offense+' vs '+(special?'Sp. Def ':'Def ')+r.defense)
  if(r.gearBoost)facts.push(esc(u.held)+' +15%')
  if(r.weather&&r.weather!==1)facts.push(esc(b.weather)+' '+signed(Math.round((r.weather-1)*100))+'%')
  if(r.friendship)facts.push(explain('Friendship')+' +10%')
 }
 if(r.notes)facts.push(...r.notes.map(esc))
 if(r.angle&&r.angle!=='Front')facts.push(r.angle+(r.angle==='Rear'?' +35%':' +15%'))
 if(r.high)facts.push((r.high>0?'High ground ':'Low ground ')+signed(r.high*7)+'%')
 if(r.interrupted)facts.push('Charge broken')
 if(r.phase)facts.push('Phase '+r.phase+(r.phaseCapped?' hit limit':''))
 if(r.copied)facts.push('Becomes '+species[r.form.id].name)
 for(const {source,amount} of r.selfDamage||[]){
  if(source!=='Substitute')facts.push(source+(amount===-r.delta?'':' −'+amount+' HP'))
 }
 if(r.passing)facts.push('Returns to its Poké Ball')
 if(r.source)facts.push('Form to copy')
 if(m.target==='fallen')facts.push((v.energy+r.energy)+' / '+v.cap+' EP')
 else if(r.energy&&(!actor||r.energy>0||m.item))facts.push(signed(r.energy)+' EP'+(actor&&m.delay?' at impact':''))
 if(r.landing!=null)facts.push((m.effect==='ferry'&&!actor?'Passenger → ':'Lands at ')+coord(b.tiles[r.landing]))
 if(r.ko)facts.push('Knockout')
 else if(!j){
  if(r.stats&&!r.passing)facts.push(...r.stats.map(q=>explain(statSummary(q))))
  if(r.added.length)facts.push(...r.added.filter(k=>!isStat(k)).map(conditionName))
  if(r.removed.length)facts.push(...r.removed.filter(k=>!isStat(k)).map(k=>k==='paralysis'?'Paralysis cleared':conditionName(k)+' cleared'))
  if(!r.stats?.length&&!r.passing){
   if(v.stages&&(r.delta>0||m.item&&r.removed.length))facts.push('Keeps '+currentStages(v))
   if(m.effect==='haze'||m.effect==='smog'&&!r.immune&&r.delta<0&&!v.stages)facts.push('No stat stages to reset')
  }
  if(!facts.length&&!r.delta)facts.push('No change')
 }
 // Keep the estimated throw near the HP bar, ahead of the damage breakdown.
 if(r.afterCatch)facts.splice(beforeStats,0,esc(r.afterCatch.name)+' after hit · '+catchEstimate(r)+(r.withoutFlinch==null?' if conditions hold':''))
 const amount=j?r.chance+'%':r.delta?signed(r.delta)+' HP':r.immune&&!r.stopped?m.p>0?'No damage':'Blocked':''
 const bar=!j&&r.delta?`<span class="result-meter" style="--from:${100*v.hp/v.max}%;--to:${100*r.hp/v.max}%"></span>`:''
 return `<div class="hit-row ${r.friendly?'friendly':''} ${r.delta>0?'healing':''}" data-hit="${v.uid}">
 ${j?originalFace(v,33):artFace(v,33)}<span><b>${name(v)}</b>${bar}<small>${facts.join(' · ')}</small>${statHint(sample)}</span>
 <strong class="${r.delta<0?'loss':r.immune?'unchanged':'gain'}">${amount}${j||r.delta?`<small>${j?v.hp:r.hp} / ${v.max} HP</small>`:''}</strong></div>`
}
function throwOptions(b,u,v,m){
 const list=ballChoices(b,u,v)
 if(list.length<2)return ''
 const best=list[0].chance
 return '<div class="throw-options'+(list.length>4?' wide':'')+'" role="group" aria-label="Compare catch chances">'+list.map(({name,chance,count})=>{
  const picked=m.name===name
  return btn('chooseBall:'+name,ballIcon(name,22)+'<span>'+name.split(' ')[0]+'</span><b>'+chance+'%</b>',(picked?'picked ':'')+(chance===best?'high':''),name+' · '+chance+'% · '+count+' in Bag','aria-pressed="'+picked+'"')
 }).join('')+'</div>'
}
function formPreview(u,v,f){
 const stats=[['Atk',f.attack],['Def',f.defense],['Sp. Atk',f.spAttack],['Sp. Def',f.spDefense],['Speed',f.speed]]
 return `<div class="transform-view">
 <div class="form-head">${artFace(u,34)}${ico('ArrowRight',16)}${artFace({...f,luminous:u.luminous},38)}
 <div><b>${species[f.id].name}</b> · ${v.side===u.side?'Ally':'Foe'}<small>${f.types.join(' / ')} · ${f.passive}</small></div></div>
 <div class="form-moves">${f.moves.map(k=>'<span style="--type:'+color(moves[k].type)+'">'+esc(k)+(k==='Transform'?' · locked':'')+'</span>').join('')}</div>
 <div class="form-stats">${stats.map(([label,value])=>'<span>'+label+'<b>'+value+'</b></span>').join('')}</div>
 <small>${movementNames[f.mode]} · ${f.steps} steps · Jump ${f.jump} · ${u.hp} / ${u.max} HP</small>
 <small>Keep your HP, item, conditions and stat stages. Recall to revert.</small></div>`
}
// List the whole area separately from the aim picker. Picking a forecast
// only scrolls the explanation. It never changes the selected square.
export function affectedLinks(b,u,p){
 if(!p||p.rows.length<2)return ''
 const links=p.rows.map(r=>{
  const v=unit(b,r.uid)
  const risk=p.risks.includes(v.uid),role=u===v?'User':u.side===v.side?'Ally':'Foe'
  const delta=r.delta?signed(r.delta):r.immune?'0':r.stopped?'×':'•'
  const help=r.delta?signed(r.delta)+' HP':r.immune?'Immune':r.stopped?'Blocked':'Status'
  const label=role+' · '+v.name+' · '+help+(risk?' · '+(r.hazard||'Friendly fire'):'')+' · Show forecast'
  const mark=risk?ico('TriangleAlert',13):''
  return btn('impact:'+v.uid,artFace(v,25)+'<span>'+mark+delta+'</span>',
   'hit-link '+(risk?'danger':r.delta>0?'gain':u.side===v.side?'friend':'foe'),label,'data-notice aria-pressed="false"')
 }).join('')
 return '<div class="hit-links" role="group" aria-label="Inspect affected Pokémon">'+links+'</div>'
}
function pivotPanel(app,p){
 const {b,skill:m}=app,u=active(b),options=pivotOptions(b,u,m)
 if(!options.length)return flag('Ball',u.status.bind||u.status.ingrain?'Trapped · Attack only':'No reserve ready · Attack only')
 const selected=app.passenger??options[0].uid,entry=p?.turn?.pivot
 const members=options.map((v,index)=>{
  const current=selected===v.uid
  return btn('passenger:'+v.uid,artFace(v,30)+'<span>'+name(v)+'<small>'+v.hp+' HP · '+v.energy+' EP</small></span>',
   'mini '+(current?'lit':''),'Reserve '+(index+1)+' · '+v.name+' · '+v.hp+' HP · '+v.energy+' EP','aria-pressed="'+current+'"')
 }).join('')
 const forecast=entry?name(unit(b,entry.uid))+' · '+(entry.hp?'Acts in '+entry.ticks+' ticks'+(entry.hp!==entry.prior?' · '+entry.hp+' HP on entry':''):'Would faint before acting'):
  p?'No switch on this hit':'Choose a reserve to send out'
 const relay=entry?.pass?'<span class="relay-detail">'+(entry.stages.length?entry.stages.map(s=>esc(statSummary(s))).join(' · '):'No stat changes to pass')+'</span>':''
 return '<div class="boarding pivot"><small>'+forecast+'</small>'+relay+'<div class="row">'+members+'</div></div>'
}
// Use the same order as the top bar, including a knockout or speed change.
// Only run this for a selected tile, never on every hover or drag.
function nextTurn(app,u,t,turn){
 const {b,skill:m}=app
 const ticks=turn.ticks
 let text='Ready in '+ticks+' ticks'
 const field=app.target!=null&&!m.delay&&projectedTurn(b,m,t,app.passenger)
 if(field&&!turn.skip&&(!active(field)?.hp||!alive(field).some(v=>v.side!==u.side)||field.end))return ''
 if(field){
  const faints=[]
  const order=timeline(field,256,u.uid,{faints,includeReserves:true})
  const risk=faints.find(f=>f.uid===u.uid)
  if(risk&&risk.tick<finalTick(b)-b.time){
   const cause=esc(risk.source==='Trapped'?'Trap damage':risk.source||'Damage')
   return '<span class="missed-turn">'+ico('TriangleAlert',13)+
    '<span class="term" tabindex="0" data-tip="Recovery +'+ticks+' ticks. Without help, '+esc(u.name)+' will faint in '+risk.tick+' ticks before it can act.">'+cause+' could knock you out</span></span>'
  }
  const next=order.at(-1)
  if(next?.uid===u.uid){
   const foes=order.filter(v=>unit(field,v.uid).side!==u.side)
   const only=foes.length===1&&unit(b,foes[0].uid)
   text=next.tick>=finalTick(b)-b.time?'No turn left':only?.reserve?
    name(only)+' acts before you':foes.length?
    'They get '+foes.length+' turn'+(foes.length===1?'':'s')+' before you':'Go again before the next foe'
  }
 }
 if(turn.skip)return '<span class="missed-turn">'+ico('Hourglass',13)+
  '<span class="term" tabindex="0" data-tip="Skip +'+turn.skip+' · Act +'+turn.ticks+' ticks">Miss the next turn</span></span>'
 return '<span>'+ico('Clock',13)+'<span class="term" tabindex="0" data-tip="Recovery +'+ticks+' ticks. This is the wait until the next turn if nothing changes.">'+text+'</span></span>'
}
function reviveChoices(list,inBall,selected){
 if(!list.length)return ''
 const destination=inBall?'In Poké Balls':'Return to field'
 const buttons=list.map(v=>{
  const slot=v.index==null?'':(v.index+1)+' · '
  const chosen=!inBall&&v.uid===selected
  return btn((inBall?'remedy:':'aimAt:')+v.uid,artFace(v,28)+'<span>'+slot+name(v)+'</span>',
   'aim-unit'+(chosen?' chosen':''),'Revive '+slot+v.name+' · '+Math.ceil(v.max/2)+' HP · '+reviveEnergy(v)+' EP · '+destination,
   inBall?'':'aria-pressed="'+chosen+'"')
 }).join('')
 return '<div class="target-choices revive-choices'+(inBall?' reserve-targets':'')+'"><small>'+destination+'</small>'+buttons+'</div>'
}
export function aimHUD(app,t,p){
 const b=app.b,u=active(b),m=app.skill,odds=m.target==='wild',revive=m.target==='fallen'
 const note=m.item?items[m.name][0]:moveInfo(m)+(sameTypeBonus(u,m)?' • Same type +18%':'')
 const form=p?.rows.find(r=>r.copied)?.form
 const allies=m.effect==='ferry'?passengers(b,u):[]
 const guided=app.ctx?.opening&&b.lesson!=null
 const boarding=switchingMove(m)?pivotPanel(app,p):guided&&m.effect==='ferry'?flag('PawPrint','Passenger · '+(allies[0]?name(allies[0]):'None')):m.effect!=='ferry'?'':'<div class="boarding">'+(allies.length?'<small>Passenger</small><div class="row">'+allies.map(v=>btn('passenger:'+v.uid,artFace(v,26)+name(v),'mini '+(v.uid===(app.passenger||allies[0].uid)?'lit':''))).join('')+'</div>':'<p>Move next to an ally before using Ferry.</p>')+'</div>'
 const reserve=m.item&&!odds&&!guided?b.units.filter(v=>medicinePlan(b,v.uid,m.name)?.landing===null):[]
 const picks=revive?app.optionsInRange.filter(v=>!reserve.includes(v)):app.optionsInRange
 const revived=revive&&app.target!=null&&p?.rows[0]&&unit(b,p.rows[0].uid)
 const quick=revive&&!guided?reviveChoices(picks,false,revived?.uid):
  !guided&&picks.length&&m.r?'<div class="target-choices"><small>Target</small>'+picks.map(v=>btn('aimAt:'+v.uid,fieldFace(v,30),'aim-unit'+(app.target===app.points.get(v.uid)?' chosen':''),'Target '+v.name+(v.transformed?' as '+species[v.transformed].name:'')+' · '+v.hp+' / '+v.max+' HP')).join('')+'</div>':''
 const party=revive?reviveChoices(reserve,true):
  reserve.length?'<div class="target-choices reserve-targets"><small>In Poké Balls</small>'+reserve.map(v=>btn('remedy:'+v.uid,artFace(v,32),'aim-unit','Check '+m.name+' for '+v.name+' · '+v.hp+' / '+v.max+' HP')).join('')+'</div>':''
 const noTarget=reserve.length?'Choose a partner in its Poké Ball':revive?(b.fieldLimit?'No fainted partners':'No fallen ally on an open tile in range'):odds||m.name==='Fluffy Tail'?'No eligible wild Pokémon in range':m.name==='Eject Button'?'No open landing in range':m.name==='Slow Smoke'?'No enemies in range':m.item?'No ally needs this item in range':'No valid target in range'
 const choose=m.target==='empty'?'an empty tile':m.target==='tile'?(quick?'a tile or portrait':'a tile'):'a target'
 const hint=revive&&b.fieldLimit&&!picks.length?noTarget:app.noPositions&&!reserve.length?'No target in reach, even after walking':
  m.effect==='copy'?(picks.length?'Choose an ally or foe':'Move closer to an ally or foe to copy its form'):m.effect==='swap'&&!m.p&&!t?'Aim at a foe or loose cover':!picks.length&&['ally','wild','fallen','enemy'].includes(m.target)?noTarget:t?aimObstacle(b,u,m,t):'Choose '+choose
 const replies=!guided&&p?.delay&&!p.turn.interruption&&t?.i===app.target?possibleBreaks(b,u.uid,m,t.i):null
 const examples=p&&!m.p&&!guided&&!p.turn?.pivot?p.rows.map(r=>statExample(b,r,p.follow)):[]
 const notes=p?.wish?flag('HeartPulse','Wish · Tile '+coord(t)+' · Up to '+wishText(u,p.wish.hp)+' in 50 ticks for whoever stands here.'):p?effects(b,u,m,p,guided,replies,examples.some(s=>s?.linked)):''
 const fort=app.aimSubject==='fort'&&app.target!=null&&p?.goal
 const lead=p&&!fort&&!m.item&&!guided&&app.target!=null&&p.rows.length?
  p.rows.find(r=>r.uid===(app.aimSubject??app.versus?.uid))||p.rows.find(r=>app.points.get(r.uid)===t.i)||p.rows.find(r=>unit(b,r.uid).i===t.i)||p.rows[0]:null
 const hits=p?p.rows.map((r,i)=>r===lead?'':previewRow(b,u,m,r,examples[i])).join(''):''
 const wild=odds&&p&&unit(b,p.rows[0]?.uid)
 const record=wild?flag('Ball',(wild.transformed?'Catch '+species[wild.id].name+' in its original form. ':'')+captureMessage(app.c,b,app.ctx,wild.id)):''
 const risky=needsWarning(p)
 const boardChoice=!revive||!b.fieldLimit||picks.length||hasFieldSpace(b,u.side)&&reserve.some(v=>!v.reserve)
 const compare=!guided&&boardChoice&&!app.noPositions&&canCompare(b,u,m)?btn('compare',ico('Route',16)+'Compare positions'+ico('ChevronRight',15),'compare-link','Compare positions before moving'):''
 const info=wild&&app.target!=null?btn('catchDetails',ico('Info',17),'catch-info plain','How to improve the catch chance'):''
 const recovery=(p?.turn?.pivot?flag('Ball',p.turn.ep+' EP left · '+(p.turn.pivot.pass?'Pass stat changes':u.stages?'Recall clears '+currentStages(u):'Return to Poké Ball')):p?.turn?.ticks&&!guided&&!m.item&&(!b.practice||m.recharge)?
  `<div class="turn-cost"><span class="${p.turn.ep?'':'empty-ep'}">${ico('Zap',13)} ${p.turn.ep} / ${u.cap} ${explain('EP')} left</span>${nextTurn(app,u,t,p.turn)}</div>`:'')+landingNote(b,p)
 const stock=odds?'<small class="catch-stock">×'+b.bag[m.name]+'</small>':''
 const friendlyCount=p?.risks.filter(uid=>uid!==u.uid).length
 const confirmRisk=friendlyCount?'Confirm risk · '+friendlyCount+(friendlyCount===1?' ally':' allies'):'Confirm risk'
 const action=guided?'Confirm '+m.name:p?.alarmLoss?'Confirm risk':revived?'Revive '+name(revived):m.item?odds?'Throw · '+p?.rows[0]?.chance+'%':'Use item':risky?confirmRisk:form?'Become '+species[form.id].name:m.delay?'Charge':m.recharge?'Hit now · Skip next turn':'Confirm'
 const insight=guided?riverInsight(b,p):''
 const summary=insight?'<div class="river-insight">'+ico('Waves',17)+'<span>'+esc(insight)+'</span></div>':'<div class="aim-sub">'+explain(note)+'</div>'
 // A long move description or list of secondary effects should never hide
 // the chosen target's HP change. Put immediate risks ahead of the numbers.
 const alt=lead&&betterHit(b,m,p,lead.uid)
 const advice=alt?btn('stronger:'+lead.uid,ico('ChevronsUp',17)+'<span>Stronger · '+esc(alt.m.name)+(alt.m.delay?' · charge':alt.m.recharge?' · recharge':'')+'</span><b>−'+(-alt.hit.delta)+' HP</b>'+ico('ChevronRight',14),'better-hit','Preview '+alt.m.name+' against '+unit(b,lead.uid).name+' · '+(-alt.hit.delta)+' damage'):''
 const contents=fort?recovery+notes+hits+boarding+quick+compare+summary:
  switchingMove(m)?boarding+recovery+notes+(lead?previewRow(b,u,m,lead,examples[p.rows.indexOf(lead)]):'')+hits+quick+compare+summary:form?recovery+notes+formPreview(u,unit(b,p.rows.find(r=>r.source).uid),form)+quick+compare:
  lead?recovery+(risky?notes:'')+previewRow(b,u,m,lead,examples[p.rows.indexOf(lead)])+advice+(risky?'':notes)+hits+boarding+quick+compare+summary:
  summary+recovery+boarding+quick+party+compare+record+(p?(notes+hits)||flag('Target','Tile '+coord(t)+' · No immediate effect'):flag(reserve.length&&!picks.length?'Ball':'Crosshair',hint+(!boardChoice||reserve.length&&!picks.length?'':' · Range '+range(b,u,m))))
 return `<div class="aim-panel panel tactics-card${odds?' aiming-ball':''}" aria-label="Action forecast">
 <div class="panel-head">${typeStamp(m)}<strong>${esc(m.name)}${stock}</strong>${info}${m.c?cost(m.c):''}${app.versus?ib('back','ChevronLeft','Compare moves','plain',18):ib('back','X','Cancel action','plain',18)}</div>
 ${!guided&&!form&&app.target!=null?affectedLinks(b,u,p):''}
 <div class="tactics-scroll">
 ${contents}
 </div>
 ${wild&&app.target!=null?throwOptions(b,u,wild,m):''}
 ${app.target!=null&&p?btn('confirm',ico(risky?'TriangleAlert':'Check',17)+action,'gold confirm'+(risky?' confirm-risk':'')):''}
 </div>`
}
const peacefulNote=v=>name(v)+' won’t attack in this lesson.'
export function threatHUD(app,t){
 const b=app.b,u=active(b),v=unit(b,app.scout),team=alive(b).filter(q=>q.side!==u.side)
 const e=app.coverage.get((t||where(b,u)).i)
 const quiet=peacefulTarget(b,v)
 const read=quiet?flag('ShieldCheck',peacefulNote(v)):e?flag('Crosshair',(e.moving?'After moving · ':'In range · ')+esc(e.move.name)+(e.move.delay?' · '+e.move.delay+' ticks':e.move.recharge?' · Skip next turn':''),'risk')
   :flag('ShieldCheck','Outside this opponent’s reach')
 return `<div class="aim-panel panel tactics-card threat-panel" aria-label="Enemy reach">
 <div class="panel-head">${ico('Eye',20)}<strong>Enemy reach</strong>${ib('back','X','Close enemy reach','plain',18)}</div>
 <div class="tactics-scroll">
 <div class="target-choices">${team.map(q=>btn('scout:'+q.uid,artFace(q,31),'aim-unit'+(q===v?' chosen':''),'Show '+q.name+'’s reach')).join('')}</div>
 <div class="between"><b>${name(v)}</b>${btn('inspect:'+v.uid,'Inspect','plain')}</div>
 ${quiet?'':`<div class="reach-key"><span><i></i>From here</span><span><i></i>After moving</span></div>
 <p>${missedTurn(v)?'This Pokémon will miss its next turn.':'Point to a tile to check reach with current energy. Includes area attacks and water.'}</p>`}
 <div class="threat-reading">${read}</div></div>
 ${btn('back','Back to battle','secondary return-field')}
 </div>`
}
export function routeHUD(info){
 if(!info)return ''
 const text=['Path cost '+info.cost+' of '+info.budget]
 if(info.fatal)text.push('Lethal · '+info.scorch+' damage')
 else if(info.change)text.push(signed(info.change)+' HP')
 if(info.berry)text.push(info.berry)
 if(info.poison)text.push('Poison')
 if(info.shelter)text.push(info.shelter==='open'?'Exposes beacon':'Shields beacon −50%')
 if(info.escort)text.push(esc(info.escort))
 if(info.seal)text.push('End turn to free')
 if(info.alarm)text.push(info.alarmLoss?'Final alarm':'Alarm +1')
 for(const c of info.danger)text.push(c.name+(c.damage>0?' −'+c.damage+' HP':'')+' in '+c.tick+' ticks')
 const danger=info.shelter==='open'||info.leaving||info.scorch||info.poison||info.alarm||info.danger.length
 return `<span class="route-cost ${danger?'risk':''}">${ico(danger?'TriangleAlert':'Footprints',14)}${text.join(' · ')}</span>`
}

// Incoming attacks and hitting a teammate are independent risks. A tile
// with zero foes in reach can still knock out a partner.
function allyWarning({position,impact}){
 const allies=impact.rows.filter(r=>r.friendly&&r.uid!==position.actor.uid)
 if(!allies.length)return {}
 const loss=r=>r.delta<0?' '+signed(r.delta)+' HP'+(r.ko?' KO':''):''
 const partner=r=>unit(position.field,r.uid).name
 const [one]=allies,many=allies.length>1
 const kind=allies.some(r=>r.delta<0)?'Friendly fire':many?'Allies at risk':'Ally at risk'
 const label=kind+' · '+allies.map(r=>partner(r)+loss(r)).join(', ')
 const full=many?allies.length+' allies at risk':kind+' · <b>'+esc(partner(one))+'</b>'+loss(one)
 const compact=many?allies.length+' allies':one.ko?'Ally KO':one.delta<0?'Ally '+signed(one.delta)+' HP':'Ally risk'
 return {label,badge:`<strong class="position-ally">${ico('TriangleAlert',13)}<span>${full}</span><span>${compact}</span></strong>`}
}

function choiceSummary(b,c,selected){
 const {i,position,row,threats,impact}=c
 const origin=i===active(b).i
 const amount=row?.chance!=null?row.chance+'%':row?.delta?signed(row.delta)+' HP':
  row?.blockedBy==='Alert'?'Alert':row?.immune?'Immune':row?.added?.[0]?shortCondition(row.added[0]):row?.stats?.length?'Reset':impact.goal?'−'+impact.goal+' HP':'Ht. '+b.tiles[i].h
 const cost=position.route.cost
 const angle=row?.angle||''
 const landing=impact.landing?'Land at '+coord(b.tiles[impact.landing.i]):''
 const foes=threats.length+(threats.length===1?' foe':' foes')
 const danger=landing&&threats.length||needsWarning(impact)||position.route.change<0||position.route.alarm||position.route.poison||position.route.danger.length
 const {label:warning,badge=''}=allyWarning(c)
 // Show damage to the chosen target separately from other foes caught in
 // the same attack. An immune foe or a partner in the area isn't a bonus.
 const others=impact.rows.filter(r=>r.uid!==row?.uid&&r.delta<0&&!r.immune&&unit(position.field,r.uid).side!==position.actor.side)
 const extra=others.length?'<b class="position-extra">+'+others.length+(others.length===1?' foe':' foes')+'</b>':''
 const hits=others.length?'Also hits '+others.map(r=>unit(position.field,r.uid).name+' '+signed(r.delta)+' HP').join(', '):''
 return btn('position:'+i,`<span>${origin?'Stay':ico('Footprints',13)+cost} <small>${coord(b.tiles[i])}</small></span>
 <span>${amount}${extra}<small>${landing||angle||'Height '+b.tiles[i].h}</small></span>
 <span>${ico(danger?'TriangleAlert':threats.length?'Eye':'ShieldCheck',14)} ${foes}<small>can hit you</small></span>${badge}`,
 'position-choice'+(selected?' chosen':'')+(danger?' warning':''),
 [(origin?'Stay at ':'Walk to ')+coord(b.tiles[i]),amount,angle,landing,hits,warning,foes+' can hit you without moving'].filter(Boolean).join(' · '),'aria-pressed="'+selected+'"')
}
export function positionHUD(app){
 const {b,positions:p}=app,{options,selected:c,m}=p
 const u=active(b)
 const pick=p.picks.map(v=>btn('compareUnit:'+v.uid,artFace(v,29),'aim-unit'+(v.uid===options?.uid?' chosen':''),'Plan for '+v.name)).join('')
 const aim=options?.uid?unit(b,options.uid):null
 const head=`<div class="panel-head">${ico('Route',19)}<strong>${esc(m.name)}</strong>${ib('back','X','Close position comparison','plain',18)}</div>
 <div class="target-choices">${pick}${options&&m.r?btn('compareTile',ico('Crosshair',13)+'Change target','mini'):''}</div>`
 if(!c){
  const reason=p.unavailable?'No position reaches '+name(p.unavailable)+'. ':''
  return `<div class="aim-panel panel tactics-card position-panel">${head}${flag('Crosshair',reason+'Choose a highlighted target tile'+(pick?' or portrait':'')+'. You can move first.')}</div>`
 }
 const {position,impact,threats}=c,{field:f,actor:a,route}=position
 const same=c.i===p.from
 const danger=route.berry||route.poison||route.change<0||route.danger.length||route.alarm
 const show=options.featured.includes(c)?options.featured:[c,...options.featured.slice(0,2)]
 const total=options.byCell.size,more=show.length<total
 const count=(more?show.length+' of ':'')+total+(total===1?' position':' positions')
 const hint=more?'Tap any blue tile to see it here.':'Tap a choice or a blue tile to preview it.'
 if(impact.delay&&!impact.turn.interruption)c.replies??=possibleBreaks(f,a.uid,m,c.aim)
 const rows=aim?impact.rows.toSorted((a,b)=>Number(b.uid===aim.uid)-Number(a.uid===aim.uid)):impact.rows
 const fore=effects(f,a,m,impact,false,c.replies)+rows.map(r=>previewRow(f,a,m,r,!m.p&&statExample(f,r))).join('')
 const tile=b.tiles[c.aim],why=options.fort?layerLabel(b):aim?name(aim):'Tile '+coord(tile)
 const stops=impact.delay?[]:b.casts.filter(o=>impact.rows.some(r=>r.uid===o.uid&&r.interrupted))
 const follow=stops.length?esc(m.name)+' can stop '+stops.map(o=>esc(o.name)).join(' and ')+'.':''
 const report=landingNote(b,impact)||flag('Eye',!threats.length&&aim&&peacefulTarget(b,aim)?peacefulNote(aim):reachReport(f,impact,threats))
 return `<div class="aim-panel panel tactics-card position-panel" aria-label="Compare positions">
 ${head}
 <div class="tactics-scroll">
 <div class="position-options">
 <div class="position-title"><b>${why}</b><span>${count}</span></div>
 <div class="position-list">${show.map(o=>choiceSummary(b,o,o===c)).join('')}</div>
 ${more||!follow?'<p class="position-hint">'+hint+'</p>':''}
 </div>
 <div class="position-details">
 ${follow?flag('ShieldCheck',follow,'combo'):''}
 ${!same&&danger?routeHUD(route):''}
 ${report}
 ${(options.fort?b.goal!==c.aim:aim&&aim.i!==c.aim)?flag('Crosshair','Aim at '+coord(tile)+(impact.changes.conduct?' · via water':' · area hit')):''}
 ${fore||flag('Target','Target '+coord(tile))}
 </div>
 </div>
 ${btn('takePosition',ico(same?'Target':danger?'TriangleAlert':'Footprints',17)+(same?'Aim from here':'Walk to '+coord(b.tiles[c.i]))+ico('ChevronRight',15),'gold confirm'+(danger&&!same?' confirm-risk':''))}
 <small class="position-help">${same?'Review your action before confirming.':follow?'Walk first. Then confirm '+esc(m.name)+' or undo.':'Walk only. Review the action or undo.'}</small>
 </div>`
}

