import {battleStat,statRule,statWords} from './battle-stats.js'
import {formNameOf} from './transform.js'
import {comparisonHead,comparisonLine} from './move-reading.js'
import {companionInfo,roleOf,fieldWelcome} from './field-cues.js'
import {assistance} from './play-notes.js'
import {followThrough} from './teamwork.js'
import {barrierUp} from './barriers.js'
import {conditionDetails} from './status-ui.js'
import {explain} from './terms.js'
import {wildStars} from './collection.js'
import {person} from './portraits.js'
import {incoming} from './planning.js'
import {pendingAim,aimedOrders} from './orders.js'
import {currentStep,stepHUD,riverSteps,riverCoaching} from './lesson.js'
import {ico,esc,btn,facingArrow,ib,artFace,fieldFace,label,cost,weatherIcon,ornament,pad,dexno} from './icons.js'
import {types,color,iconNames,balls,items,fieldGear,moveInfo,moves,weatherRules,terrainRules} from './rules.js'
import {species,passives,instincts} from './roster.js'
import {finalTick,bannerState,canRally,progressText,timed,travelPartner,waveBlocked,waveNote,waveTiles} from './objectives.js'
import {canRun} from './campaign.js'
import {regions,dist} from './boards.js'
import {ballIcon,specialBall,ballCount} from './balls.js'
import {movementBudget,medicines,tooLate,beaconGuard,travelerGuard,goalTitle,goalHelp,atSeal,alive,reserves,waitGain,unit,active,where,actions,affordable,timeline,itemMove,affected,validTarget,range,forecast,occupant,fronts,passengers,ferryPlan,watched,reviveTarget} from './combat.js'
export function smallMove(k,tag=''){
 const m=typeof k==='string'?moves[k]:k
 return `<span class="move-ico" style="--t:${color(m.type)}">${typeIcon(m.type,19)}</span><span class="move-text"><b>${esc(m.name)} ${tag}</b><small>${m.type} · ${m.r?m.r+' tile'+(m.r===1?'':'s'):'Self'} · ${explain(moveInfo(m))}</small></span>${cost(m.c)}`
}
export const typeIcon=(t,n=16)=>ico(iconNames[types.indexOf(t)],n)
export const badge=(t,short=false)=>`<span class="type ${short?'short':''}" style="--t:${color(t)}" title="${t}">${typeIcon(t,short?15:14)}${short?'':t}</span>`
export const nameOf=m=>esc(m.nickname||species[m.id].name)
export const fill=(v,m)=>Math.max(0,Math.min(100,v/m*100))
export const meter=(name,v,m,css='')=>`<div class="meter ${css}${css==='hp'&&v<=m*.5?v<=m*.25?' critical':' hurt':''}"><span>${name}</span><div class="bar"><i style="width:${fill(v,m)}%"></i></div><strong>${v}<small> / ${m}</small></strong></div>`
export const stat=(i,v,l)=>`<span class="stat">${ico(i,16)}<b>${esc(v)}</b> ${esc(l)}</span>`
const pts=n=>n<0?'+'+Math.abs(n):'−'+n
const fieldName=t=>t.wallType?t.wallType+' wall':t.prop?t.prop:t.burn?'Flames':t.cloud?'Toxic cloud':({grass:'Grass',snow:'Snow',road:'Stone path',stone:'Stone',sand:'Sand',bridge:'Bridge',wood:'Wood',water:'River',marsh:'Marsh',ice:'Ice',lava:'Lava',void:'Sky'})[t.kind]
// The battle copy changes every turn. PC storage, caught IDs and the original
// party do not change until settlement. Guests and summons do not use slots.
export const participants=(b,side=0)=>b.units.filter(v=>v.index!=null&&!v.npc&&!v.wisp&&v.side===side)
const ailments=v=>Object.keys(v.status).filter(k=>['burn','poison','sleep','stun','slow','snare'].includes(k))
export function partyStrip(b,acting){
 if(!b.fieldLimit||b.practice)return ''
 const team=participants(b)
 if(!team.length)return ''
 const dots=team.map(v=>{
  const cls=!v.hp?'down':ailments(v).length?'status':v.hp<=v.max/4?'low':v.reserve?'resting':'out'
  return `<span class="${cls}${v.uid===b.cur?' is-turn':''}">${ballIcon('Poké Ball',18)}</span>`
 }).join('')
 const healthy=team.filter(v=>v.hp).length
 return btn('partyNow',dots+ico('ChevronRight',13),'party-strip','Battle party · '+healthy+' of '+team.length+' able to battle',acting?'disabled':'')
}
export function turnCard(b,u,large=false){
 const ty=u.types[0],name=nameOf(u),listen=large&&!u.wisp,role=roleOf(u)
 return `<div class="unit-card ${large?'large':''} ${u.side?'enemy':''}">
  ${btn((listen?'fieldCry:':'inspect:')+u.uid,`<span class="portrait">${artFace(u,112)}<i style="--t:${listen?'#ffdc86':color(ty)}" class="type-dot">${listen?ico('Volume2',17):typeIcon(ty,18)}</i></span>`,'portrait-btn',(listen?'Play cry for ':'Inspect ')+u.name)}
  <div class="card-text">
   <div class="namebar"><b>${u.luminous?'✦ ':''}${name}</b><span>${u.transformed?formNameOf(u)+' · ':''}Lv. ${u.level}</span></div>
   <div class="classrow"><span>${role?role.title+' · Auto':esc(u.passive)}</span><span class="diamond"></span><span>${u.types.join(' / ')}</span></div>
   ${meter('HP',u.hp,u.max,'hp')}${meter('EP',u.energy,u.cap,'ep')}
  </div>
 </div>`
}
function objectiveTitle(b,compact=false){
 const tracked=unit(b,b.trailUid),stars=wildStars(b)
 if(b.wild&&b.objective==='defeat'&&!ballCount(b.bag)){
  const target=stars[0]?'✦ Shiny '+esc(stars[0].name):tracked?.hp?'Tracking '+esc(tracked.name):'Defeat all'
  return target+' · No Poké Balls'
 }
 if(stars.length&&b.objective==='defeat')return 'Defeat or catch · ✦ Shiny '+(stars.length===1?esc(stars[0].name):'×'+stars.length)
 if(tracked?.hp)return 'Defeat or catch · Tracking '+esc(tracked.name)
 if(compact&&b.objective==='defeat'&&b.wild)return 'Defeat or catch all<span class="long-goal"> wild Pokémon</span>'
 if(compact&&b.objective==='guard'&&b.fieldLimit)return 'Guard<span class="guard-rounds"> 5 rounds</span> · '+(beaconGuard(b)?'½ damage':'Exposed')
 if(b.objective==='defeat')return b.wild?'Defeat or catch all wild Pokémon':'Defeat the opposing team'
 if(b.objective==='capture')return 'Catch '+esc(unit(b,b.mark)?.name)
 if(b.objective==='boss')return 'Defeat '+esc(unit(b,b.mark)?.name)
 return goalTitle(b)
}
function missionReadout(app){
 const b=app.b,u=active(b)
 if(!app.acting&&canRun(b,app.ctx))return btn('runWild',ico('LogOut',16)+'<span>Run'+(b.captured.length?' · '+b.captured.length+(b.captured.length===1?' catch':' catches'):'')+'</span>','field-order escape-wild','Run from this expedition')
 const traveler=travelPartner(b),flag=b.objective==='control'?bannerState(b):null
 const free=!app.acting&&!u.npc&&!u.side&&canRally(b)
 if(b.barrier){
  const check=!app.acting&&!u.side&&!u.npc&&!app.positions&&['move','skills'].includes(app.mode)
  const phase=barrierUp(b)?'1 / 2':'2 / 2'
  return btn(check?'fort':'objective',ico(barrierUp(b)?'Shield':'Flag',15)+'<span>'+phase+' · '+(check?'Compare moves':barrierUp(b)?'Barrier':'Beacon')+'</span>','field-order',check?'Compare moves against the fort':'Fort details')
 }
 let info='',icon='',good=false
 if(free){
  info=traveler?'Escort to gate':'Hold positions'
  icon=traveler?'Footprints':'Shield'
  good=true
 }else if(b.wave){
  good=waveBlocked(b)
  icon=good?'ShieldCheck':'ChevronsDown'
  info=waveNote(b)
 }else if(traveler){
  const cover=travelerGuard(b,traveler)
  info=app.guide?.blocked?'Clear the route':cover?'Protected · −35%':'Stand beside '+esc(traveler.name)
  good=!!cover&&!app.guide?.blocked
  icon=app.guide?.blocked?'Footprints':'Shield'
 }else if(b.rescue){
  good=atSeal(b,u)
  info=good?'Finish turn to free':app.guide?.remaining.length?'Follow gold dots':'End turn by seal'
  icon=good?'Check':'Flag'
 }else if(flag||timed(b)){
  info=(flag?'Round end':b.round<5?'Next round':'Final round')+' · '+(b.nextRound-b.time)+' ticks'
  icon='Clock'
 }
 if(!info)return ''
 return btn(free?'rally':'objective',ico(icon,16)+'<span>'+info+'</span>'+(!free&&(b.wave||traveler||b.rescue)?artFace(b.wave||traveler||b.rescue,25):'')+(free?ico('ChevronRight',15):''),'field-order'+(free?' rally':good?' denied':''),free?'Review party orders':'Objective and reinforcement details')
}
export function initiativeQueue(b,count=8,orders=incoming(b),move=null,aim=null,projected,skips=[]){
 const end=finalTick(b)-b.time
 const list=timeline(b,count,null,{move,aim,projected,skips}).filter(o=>o.tick<end).map((row,i)=>({...row,priority:i?3:-1}))
 for(const skip of skips)if(skip.reason==='Recharging'&&skip.tick<end)list.push({...skip,priority:3})
 for(const impact of orders)list.push({impact,tick:impact.tick,priority:impact.uid?2:1})
 return list.sort((a,c)=>a.tick-c.tick||a.priority-c.priority||(a.priority===3?a.uid-c.uid:0)).slice(0,count)
}
export function initiative(b,app,aim=b.tiles[app.target]){
 const move=!app.acting&&app.mode==='aim'?app.skill:null
 const {orders,projected}=aimedOrders(b,move,aim,app.passenger)
 const plan=move&&pendingAim(b,move)
 if(plan)orders.push(plan)
 orders.sort((a,c)=>a.tick-c.tick)
 const pending=orders[0]
 const count=Math.max(6,Math.min(8,alive(b).length)),skips=[]
 const list=initiativeQueue(b,count,orders,move,aim,projected,skips)
 const skip=skips.filter(s=>s.reason==='Recharging'&&s.tick<finalTick(b)-b.time).sort((a,c)=>a.tick-c.tick)[0]
 const tip=!pending&&!skip&&!app.acting&&assistance(b)
 const play=tip?.offer
 const high=play?(tip.foe?'Watch ':'After ')+esc(tip.foe?play.move:play.first):''
 const title=pending?ico('Clock',13)+(pending.preview?'Preview · ':'')+esc(pending.name)+' · '+pending.tick+' ticks'+(orders.length>1?' +'+(orders.length-1)+' more':''):
  skip?ico('Hourglass',13)+esc(unit(b,skip.uid).name)+' · Recharge +'+skip.tick:high?ico('PawPrint',13)+high+' · Turn order':'Turn order'
 return `<div class="order">
  <div class="order-strip">${list.map(({uid,tick,impact,reason},i)=>{
   if(impact){
    const source=unit(b,impact.uid),type=moves[impact.name]?.type
    const hint=(impact.preview?'Preview · ':'')+(source?source.name+' · ':'')+impact.name+' lands in '+tick+' ticks'
    return btn('chargeOrder',`${type?typeIcon(type,19):ico(impact.name==='Lightning'?'Zap':'Mountain',17)}<b>+${tick}</b>`,'order-face impact-token'+(impact.preview?' planned':'')+(source?.side?' foe':''),hint,'aria-label="'+esc(hint)+'" style="--t:'+color(type)+'"')
   }
   const u=unit(i&&move?.effect==='copy'&&projected?projected:b,uid),role=roleOf(u)
   const who=u.name+(u.transformed?' as '+formNameOf(u):'')
   if(reason){
    const preview=move?.recharge&&uid===b.cur
    const hint=(preview?'Preview · ':'')+who+' recharges in '+tick+' ticks and skips this turn'
    return btn('orders',artFace(u,45)+ico('Hourglass',18)+'<b>+'+tick+'</b>','order-face impact-token recharge-token'+(preview?' planned':'')+(u.side?' foe':''),hint,'aria-label="'+esc(hint)+'" style="--t:#ffc275"')
   }
   const mark=role?'<span class="side-mark">'+ico(role.icon,12)+'</span>':'<span class="side-mark"></span>'
   return btn('inspect:'+uid,`${fieldFace(u,50)}${mark}${!i?'<i class="now"></i>':''}`,'order-face '+(role?'companion ':u.side?'foe ':'')+(i?'':'first'),who+' · '+(u.side?'Opponent':role?role.title+' · Auto':'Ally')+' · '+(i?tick+' ticks':'Acting now'))
  }).join('')}</div>
  ${btn('orders','<span></span>'+title+ico('ChevronDown',13),'turn-label'+(pending?' incoming':play?' relay-ready'+(tip.foe?' relay-foe':''):''),'View turn order ['+app.key('orders')+']'+(play?' · '+play.name+' can use '+play.move:''),app.acting?'disabled':'')}
 </div>`
}
export const cameraBar=ctx=>`<div class="camera-tools">
 <div class="cam-group">${ib('rotateL','RotateCcw','Rotate left ['+ctx.key('left')+']','',18)}${ib('rotateR','RotateCw','Rotate right ['+ctx.key('right')+']','',18)}</div>
 <div class="cam-group">${ib('zoomIn','Plus','Zoom in [+]','',19)}${ib('zoomOut','Minus','Zoom out [−]','',19)}</div>
 <div class="cam-group">${ib('top','Layers','Toggle tactical view ['+ctx.key('top')+']','',19)}${ib('resetView','Focus','Center camera ['+ctx.key('resetView')+']','',18)}</div>
</div>`
// The two phone shortcuts stay reachable when a move is being aimed.
function viewSwitches(){
 return '<span class="field-switches">'+
  btn('fieldView',ico('Maximize',19)+ico('LocateFixed',20),'ib field-view','See the whole battlefield','aria-pressed="false"')+
  btn('fieldTools',ico('SlidersHorizontal',20)+ico('X',20),'ib field-tools-toggle','Battle controls','aria-controls="field-controls" aria-expanded="false"')+'</span>'
}
function fieldControls(app,u){
 const b=app.b
 return `<div id="field-controls" role="group" aria-label="Battle controls">
  <div class="phone-tray-caption"><b>Battle controls</b><small>Drag to pan · Pinch to zoom</small></div>
  ${cameraBar(app)}
  ${u?`<div class="side-tools">${!app.acting&&!u.npc&&(b.manual||!u.side)?btn('threat',ico('Eye',18)+'<span>Threats</span>','ib reach-toggle','Enemy reach ['+app.key('threat')+']'):''}${b.practice?ib('laboratory','FlaskConical','Sandbox controls'):''}${ib('log','ScrollText','Battle history ['+app.key('log')+']')}${ib('help','CircleHelp','How to play [?]')}</div>`:''}
  <div class="phone-tray-settings">
   ${ib('field:audio',app.settings.sound?'Volume2':'VolumeX',app.settings.sound?'Mute sound':'Enable sound')}
   ${ib('field:settings','Settings','Settings')}
  </div>
 </div>`
}
function actionDock(app,u){
 const commands=[['move',u.moved?'Undo':'Move',u.moved?'Undo2':'Footprints'],['skills','Moves','Swords'],['capture','Catch','Ball'],['bag','Bag','Backpack'],['guard','Guard','Shield']]
 const b=app.b
 if(reserves(b,u).length&&!u.wild&&!u.npc&&!u.boss)commands.push(['switch','Switch','Repeat2'])
 const acting=app.acting||u.side&&!b.manual||u.npc,role=roleOf(u)
 if(app.ballAction){
  const {type,name,to}=app.ballAction
  const action=type==='capture'?'You threw '+(name==='Ultra Ball'?'an ':'a ')+esc(name)+'!':'Switching to '+nameOf(unit(b,to))+'…'
  return `<div class="acting panel" role="status">${ico('Ball',20)} ${action}</div>`
 }
 if(acting)return `<div class="acting panel">${ico('Hourglass',20)} ${nameOf(u)} ${u.side?'is acting':role?'· '+role.title+' · Auto':'· '+esc(app.notice||'In action')}</div>`
 return `<nav class="dock${u.moved?' moved':''}" aria-label="Battle commands">
  ${commands.map(([cmd,title,icon],i)=>{
   const aiming=app.back==='move'?'skills':app.back
   let on=app.mode===cmd||app.mode==='aim'&&aiming===cmd
   const empty=cmd==='capture'&&b.wild&&!ballCount(b.bag)
   const off=empty||cmd==='capture'&&(u.side||!alive(b).some(v=>v.wild))
   return btn(cmd,`<span class="keyhint">${app.key(cmd)}</span>${cmd==='switch'?'<span class="ball-count">'+ico('Ball',12)+reserves(b,u).length+'</span>':''}${ico(icon,29)}<span>${empty?'No balls':title}</span>`,'command '+(on?'selected ':'')+(off?'muted':''),empty?'No Poké Balls left':off?'Trained Pokémon cannot be captured':title+' ['+app.key(cmd)+']',empty?'disabled':'')
  }).join('')}
 </nav>`
}
export function guardPanel(plan,u){
 const v=plan.source
 const note=plan.move?esc(plan.move)+' in '+plan.tick+' ticks · if positions hold':'Nearest opponent'
 return `<div class="aim-panel panel tactics-card guard" aria-label="Guard direction">
 <div class="panel-head">${ico('Shield',18)}<strong>Face and guard</strong>${ib('back','X','Cancel guard','plain',17)}</div>
 <div class="tactics-scroll">
 <p>Halve attack damage for ${plan.guard} ticks.</p>
 ${v?`<div class="guard-foe">${artFace(v,32)}<span><b>${esc(v.name)}</b><small>${note}</small></span></div>`:''}
 <div class="guard-choices">${[3,0,1,2].map(d=>{
  const {angle,damage,berry}=plan.directions[d]
  const read=damage==null?angle:(damage>0?'−'+damage:damage<0?'+'+(-damage):'0')+' HP'
  const hint=fronts[d]+(angle?' · '+angle:'')+(damage!=null?' · '+read:'')+(berry?' · '+berry:'')
  return btn('face:'+d,facingArrow(d)+fronts[d]+'<small>'+read+'</small>',
   'mini '+(d===u.dir?'lit ':'')+(angle==='Front'?'front':angle==='Rear'?'rear':''),hint)
 }).join('')}</div>
 ${btn('wait',ico('Hourglass',15)+' End Turn · '+plan.wait+' ticks, +'+plan.gain+' EP','guard-time secondary','Wait without guarding')}
 </div></div>`
}
function skillPanel(app,u){
 const b=app.b,mode=app.mode
 if(!['skills','capture','bag'].includes(mode))return ''
 const opts=mode==='skills'?actions(u,b):(mode==='capture'?balls.filter(k=>!specialBall(k)||b.bag[k]):medicines).map(itemMove)
 const follow=mode==='skills'&&followThrough(b,u)
 const read=mode==='skills'?app.matchRead:null
 const title={skills:'Choose a move',capture:'Choose a Poké Ball',bag:'Use an item'}[mode]
 return `<div class="palette panel ${mode}"><div class="panel-head">${read?comparisonHead(read):'<strong>'+title+'</strong>'}${ib('back','X','Cancel','plain',17)}</div>
  ${opts.map((m,i)=>{
   const late=tooLate(b,m)
   const disabled=m.item?!b.bag[m.name]:late||!affordable(u,m)
   const note=m.effect==='copy'&&u.original?'Recall to change form':late?'Too late · '+(finalTick(b)-b.time)+' ticks left, needs '+m.delay:m.item?items[m.name][0]:
    read&&m.afterHit?m.category+' • '+statWords(m.afterHit)+' on hit • '+m.p+' power':moveInfo(m)
   const same=m.p>0&&m.effect!=='struggle'&&u.types.includes(m.type)
   const timing=m.recharge?'<span class="move-time recharge">Skip next turn</span>':m.delay?'<span class="move-time">Charge +'+m.delay+'</span>':m.name==='Solar Beam'?'<span class="move-time sun">Instant</span>':''
   const choice=btn('aim:'+m.name,`<span class="move-ico" style="--t:${m.item?'#f6c980':color(m.type)}">${m.item?mode==='capture'?ballIcon(m.name,26):ico('FlaskRound',22):typeIcon(m.type,20)}</span>
    <span class="move-text"><span><b>${esc(m.name)}${same?'<span class="same-star" data-tip="Same-type attack bonus · 18% more damage" tabindex="0">✦</span>':''}</b>${timing}<small>${m.item?'':m.type+' · '+(m.r?range(b,u,m)+' tiles':'Self')}</small></span>
    <small>${explain(note)}</small>${comparisonLine(read,i)}${follow?.move===m.name?'<small class="follow-row">'+ico('PawPrint',13)+'After '+esc(follow.first)+'</small>':''}</span><span class="uses">${m.item?'×'+(b.bag[m.name]||0):m.c?cost(m.c):'Free'}</span>`,late?'move-row missed-window':'move-row',null,disabled?'disabled':'')
   return mode==='skills'?'<div class="skill-choice'+(read?.best&&read.best===read.rows[i]?' top-choice':'')+'">'+choice+ib('moveGuide:'+i,'Info','About '+m.name,'plain skill-info',19)+'</div>':choice
  }).join('')}
 </div>`
}
function openingLesson(app,u,step){
 const n=app.b.lesson,aim=app.mode==='aim'
 const tiles=riverSteps.map(([id,move],i)=>`<span class="lesson-tile ${i<n?'finished':i===n?'now-playing':''}" title="${move}">${artFace(id,39)}${i<n?ico('Check',16):''}</span>`).join('')
 return `<div class="opening-lesson${aim?' forecasting':''}">
  <header class="intro-ribbon">
   <div class="lesson-name panel">${ico('Waves',23)}<div><small>Prologue · ${n+1}/5</small><h2>River lesson</h2></div></div>
   <div class="lesson-tiles">${tiles}</div>
   <div class="lesson-tools">
    ${viewSwitches()}
    ${ib('audio',app.settings.sound?'Volume2':'VolumeX',app.settings.sound?'Mute sound':'Enable sound')}
    ${ib('settings','Settings','Settings','',19)}
    ${ib('menu','Menu','Game menu','',20)}
   </div>
  </header>
  ${fieldControls(app)}
  <div id="terrain" hidden></div>
  ${app.acting||aim?'':`<section class="lesson panel lesson-guide" aria-label="River lesson" aria-live="polite">
   ${person(8,92)}
   <div class="lesson-copy"><small>Tamsin  ·  ${esc(u.name)}’s turn</small>
    <h3>${n+1}/5 · ${step[3]}</h3><p>${riverCoaching[n]}</p></div>
   <div class="lesson-actions">${btn('lessonAim','Preview '+step[1]+ico('ChevronRight',16),'gold')}
    ${btn('skipLesson','Skip lesson','skip-lesson')}</div>
   </section>`}
 </div>`
}
export function battleHUD(app){
 const b=app.b,u=active(b)
 if(app.ctx?.opening&&currentStep(b))return openingLesson(app,u,currentStep(b))
 const round=pad(b.round),isStory=app.isStory
 const progress=progressText(b)
 return `<header class="hud-top">
 <div class="mission-block">
  ${btn('objective',`<span class="banner-icon">${ico('Flag',23)}</span><span class="mission-info"><span class="eyebrow">${esc(isStory?regions[b.region].name:b.mode)} <i></i> Round ${round}</span><b>${esc(b.label)}</b></span>`,'mission-title','Mission details')}
  ${currentStep(b)?stepHUD(app):btn('objective',`<span class="obj-dot"></span><span>${b.objective==='control'?'Hold banner · '+bannerState(b).text:objectiveTitle(b,true)}</span>${progress?'<em>'+progress+'</em>':''}`,'obj'+(progress&&b.objective!=='defeat'?' tracked':'')+(travelPartner(b)?' escort-goal':''))}
  ${missionReadout(app)}
 </div>
 ${initiative(b,app)}
 <div class="tools">
  ${viewSwitches()}
  ${btn('weather',ico(weatherIcon[b.weather],24)+`<span>${b.weather}</span>`,'weather','Weather • '+weatherRules[b.weather])}
  ${ib('audio',app.settings.sound?'Volume2':'VolumeX',app.settings.sound?'Mute sound':'Enable sound')}
  ${ib('settings','Settings','Settings')}
  ${btn('menu',ico('Menu',21)+'<span>Menu</span>','menu-toggle','Game menu ['+app.key('menu')+' / Esc]')}
 </div></header>
 ${fieldControls(app,u)}
 <div class="hud-foot">
  ${fieldWelcome(app)}
  ${app.mode==='move'&&!app.acting?'<div id="stepout" role="status"></div>':''}
  <div class="vitals">${partyStrip(b,app.acting||!!u.side||u.npc)}${turnCard(b,u)}</div>
  <div class="commands">${actionDock(app,u)}${app.mode==='skills'?'':skillPanel(app,u)}</div>
  <div class="end-panel">
   <div class="tile-info" id="terrain"></div>
   <div class="end-buttons">${btn('auto',ico(app.auto?'Pause':'FastForward',17),'auto-button '+(app.auto?'lit':''),app.auto?'Stop auto battle':'Auto battle')}
   ${btn('wait',ico('Hourglass',19)+'<span>End Turn</span>','end-turn','Wait, recover '+waitGain(b,u)+' EP and act sooner [Space]',app.acting||u.side&&!b.manual||u.npc?'disabled':'')}</div>
  </div>
 </div>${app.mode==='skills'?skillPanel(app,u):''}`
}
export function tileInfo(b,t){
 let obs=waveTiles(b).includes(t)?waveBlocked(b)?'Entry blocked':'Enemy entry':watched(b,active(b),t)?'Alarm risk':t.prop==='tree'?'Trees':t.prop==='rock'?'Rock':wetLabel(t)
 const ticks=t.duration||t.ice||t.burn||t.cloud||t.flood
 if(ticks&&!waveTiles(b).includes(t))obs+=' · '+ticks+' rnd'
 return `<span>${ico(t.prop==='tree'?'Trees':t.kind==='water'?'Waves':t.kind==='grass'?'Leaf':'Mountain',15)} ${esc(obs)}</span><span>${ico('Layers',14)} Ht. ${t.h}</span>`
}
export const wetLabel=t=>t.flood&&!t.ice&&!t.prop&&!t.burn&&!t.cloud?'Flood':fieldName(t)[0].toUpperCase()+fieldName(t).slice(1)
export function helpContent(app){
 return `<div class="rule-grid">${[
 ['HeartPulse','Status icons','Tap a portrait in Turn order and inspect that Pokémon to see its status icons, effects and turns remaining. Open the Poké Balls beside your active partner to review the whole party.'],
 ['Footprints','Move','Point to a blue tile or hold it on a touchscreen to preview cost, terrain and possible attacks. Tap to move. Undo is free until you act. On phones, drag to pan, pinch to zoom and use Battle controls to rotate. Tap the corners icon for the whole field. With a mouse, drag to orbit or right-drag to pan.'],
 ['ShieldCheck','Allies and protection','Green tags mark allies who act on their own. Guests fight alongside you. Escorts follow the gold route. Stand beside an escort to reduce damage from moves by 35%, or guard a beacon to halve damage. A moon shield shows sleep immunity from Synchrony. Dashed links preview a move.'],
 ['Eye','Overlapping Pokémon','Each Pokémon occupies the tile under its ring. Tap the center of the ring or the HP bar. If a larger Pokémon blocks the selected one, the overlap fades. Drag to see the field from another angle.'],
 ['Swords','Moves','Tap an opponent to compare your moves, type advantages and catch chances. Or choose Moves first and aim at a tile. Check the outlined area and HP changes before confirming. A red warning marks friendly fire. A clock means the move hits later.'],
 ['Route','Compare positions','Choose a move, then Compare positions. Choose a target, then a blue tile or a row. The eye counts enemies who can reach you without moving. Walk, review your forecast, then confirm or undo.'],
 ['Ball','Catch','Lower HP and status conditions raise your chance. Select a target to compare balls. Tap the info icon for a catch forecast. False Swipe leaves at least 1 HP. Try a Quick Ball on round 1, a Net Ball for Water or Bug, a Dusk Ball at night or a Timer Ball in long battles. You keep catches on victory. On a wild expedition, Run also keeps them.'],
 ['Ball','After a Pokémon faints','If two or more partners can enter, check the tile, opposing moves and timing before sending one out. The clock pauses while you choose. A replacement needs only the send-out time. Auto follows party order. You can set the same preference for manual battles in Settings.'],
 ['FlaskRound','Party medicine','In the Bag, choose an item and then a portrait. On the field, reach an ally within three tiles. Partners in Poké Balls can take medicine from anywhere. If a teammate has already filled the spot, Revive restores half HP in the ball. Either way, using one item ends your turn.'],
 ['Shield','Guard or wait','Face an attacker to avoid a flank or rear hit. Guard halves attack damage. End Turn restores up to 2 EP and can bring your next turn forward.'],
 ['Grid2x2','Formation','Choose Formation in the briefing or from Menu before your first move. Swap allies, set facing and check which starting tiles enemies can reach.'],
 ['Eye','Enemy reach','Use the eye button or '+app.key('threat')+' to select a foe. Red crosses show reach from here. Amber dashes add attacks after a move.'],
 ['TriangleAlert','Incoming attacks','Striped tiles mark charged attacks, lightning or collapse. Open the timer for impact details and interrupt options. Confirm a risky move with the button.'],
 ['Clock','Turn order','Tap a portrait in Turn order to inspect moves and stats. Recovery is when you can act again. Impact is when a charge lands. You can interrupt, move or guard first. A charge that cannot land before the final round ends is unavailable.'],
 ['ShieldCheck','Friendly Pokémon','Green badges mark helpers that take their own turns. Escorts follow the gold route. Guests and wisps fight for you. A shield link shows damage reduction.'],
 ['Mountain','Use height','Higher ground improves power and can extend reach. Attacks from the side gain 15%, rear hits 35%. Trees and high ledges break sight.'],
 ['Waves','Change the field','Surf floods low ground. Electricity spreads through connected water, including allies. Freeze a crossing with Ice or put out fires with Water.'],
 ['Ball','Switch partners','Switch before moving. Your first two Pokémon lead, or three from mission level 12. Recall costs 18 ticks plus half the incoming Pokémon’s normal recovery. The new partner takes that tile immediately. A Pokémon in its ball restores 1 EP every 24 ticks.'],
 ['Award','Stat training','Choose one stat boost at levels 4, 8, 12 and 16. Your two paths follow your types. Single-type Pokémon share Balance. Reset for free in Party.'],
 ['Swords','Move categories','Physical moves use Attack and Defense. Special moves use Sp. Atk and Sp. Def. Status moves have other effects. Bring up to four moves. Matching a Pokémon’s type boosts damage by 18%.'],
 ['ChevronsUp','Change stats','Growl lowers Attack, weakening physical moves. Use Metal Sound to lower Sp. Def before a special attack. '+statRule],
 ['Wind','Speed and steps','Speed shortens the wait between turns. Steps determine walking distance. Terrain can cost extra steps. Jump limits how far you can climb in one step.'],
 ['Footprints','Follow a trail','The atlas names the first wild Pokémon. Pin a species in the Pokédex and win in its habitat for one clue. Earn two by sending out a partner with at least 125 Speed on its Party screen. Gear counts. A reserve must enter the field. Two clues guarantee a sighting in every new group there while pinned, until caught.'],
 ['MapPinned','Changing your target','Formation locks the group. During battle, warnings follow your current pin. The first local species you tracked on this hunt gets the clues if you win. Run keeps your catches and costs one hour.'],
 ['Crown','Guardian trials','Win either of a guardian’s challenges to earn its respect and a gift. Win the other to recruit it. Expect the first arena’s hazard at two thirds HP and the new one at one third. The Pokédex lists both challenges and your progress.'],
 ['Leaf','Change your team','Use Menu to open the map, your party or the Pokédex. Rest at a Centre, shop in town, equip items, train stats and evolve.']
 ].map(([i,h,p])=>`<div class="rule"><h3>${ico(i,19)}${h}</h3><p>${p}</p></div>`).join('')}</div><p class="note">Arrow keys move the cursor. Enter selects or confirms. Esc goes back. ${app.key('left')} and ${app.key('right')} rotate, ${app.key('top')} toggles the tactical view, ${app.key('resetView')} resets it, and ${app.key('log')} opens the log.</p>`
}
export function inspectContent(b,u){
 const t=where(b,u),next=b.casts.find(c=>c.uid===u.uid)
 const instinct=instincts[species[u.id].style]
 return `<div class="inspection">${turnCard(b,u,true)}
 ${u.transformed?'<p class="form-note"><b>'+esc(u.name)+' → '+formNameOf(u)+'</b> · Recall or faint to return to '+species[u.id].name+'. HP, energy, status and held item stay with the original Pokémon.</p>':''}
 ${companionInfo(u)}
 <div class="statbar">${stat('Footprints',movementBudget(u),'Steps')}${stat('ArrowUp',u.jump,'Jump')}${stat('Swords',battleStat(u,'attack',b),'Attack')}${stat('Shield',battleStat(u,'defense',b),'Defense')}${stat('Sparkles',battleStat(u,'spAttack',b),'Sp. Atk')}${stat('ShieldCheck',battleStat(u,'spDefense',b),'Sp. Def')}${stat('Wind',battleStat(u,'speed',b),'Speed')}</div>
 <p>${u.types.map(k=>badge(k)).join(' ')} ${u.wild?'Wild':u.side?'Trained':'Ally'} · ${esc(u.mode)} · Facing ${fronts[u.dir]}</p>
 ${u.wild?'<p><b>'+instinct[0]+'</b> · '+instinct[1]+'</p>':''}
 <p><b>${u.passive}</b> · ${passives[u.passive]}</p><p>${esc(u.nature)} · ${esc(u.held||(u.berryUsed?u.berryUsed+' eaten':'No held item'))}${u.held?' · '+esc(fieldGear[u.held][0]):''}</p>
 ${next?'<p>Charging '+esc(next.name)+' · '+(next.at-b.time)+' ticks</p>':''}
 ${conditionDetails(u)}
 <div class="rule-grid">${actions(u,b).map(m=>`<div class="rule"><h3>${badge(m.type,true)} ${esc(m.name)} ${cost(m.c)}</h3><p>Range ${range(b,u,m)} · ${explain(moveInfo(m))}</p></div>`).join('')}</div>
 <p>${tileInfo(b,t)} · ${terrainRules[t.kind]}</p></div> `
}
export function missionContent(b){
 const r=regions[b.region]
 return `<div class="brief"><h3>${ico('Flag')} ${objectiveTitle(b)}</h3><p>${goalHelp(b)}</p>
 ${b.wave?'<h3>'+ico('ChevronsDown')+' '+waveNote(b)+'</h3><p>Red chevrons mark the entry. Occupy that tile or raise a wall there before the next round to block arrival. A green check means the route is blocked. Flames and poison affect arrivals.</p>':''}
 ${b.objective==='guard'&&b.fieldLimit?'<p>'+(beaconGuard(b)?esc(beaconGuard(b).name)+' is shielding the beacon. It takes half damage.':'No partner is guarding the beacon. Move beside it to halve damage.')+'</p>':''}
 ${b.objective==='control'?'<p>'+bannerState(b).text+' · '+b.progress+' of 3 rounds secured. The dashed gold line marks the capture area.</p>':''}
 ${alive(b).map(companionInfo).join('')}
 ${travelPartner(b)?'<p>Gold dots show the traveler’s intended route. Clear their next landing tile. Once the field is safe, use Escort to gate to travel together.</p>':''}
 ${b.desc?'<p>'+esc(b.desc)+'</p>':''}
 <h3>${ico('MapPin')} ${r.name} · ${esc(b.name)}</h3><p>${r.lore}</p>
 <h3>${ico(weatherIcon[b.weather])} ${b.weather}</h3><p>${weatherRules[b.weather]}</p>
 <p>Round ${b.round} · ${b.difficulty} · ${b.wild?'Wild encounter':'Trainer battle'}</p>
 </div>`
}
