import {captureMoment,catchWatch} from './catch-feedback.js'
import {menuTabs,menuKey} from './game-menu.js'
import {handleClub,installClub,matchGuard} from './community/wire.js'
import {command} from './community/match.js'
import {watchGraphics} from './graphics-recovery.js'
import {slotKey,watchSlot} from './save-slots.js'
import {openSaveLink} from './save-sharing.js'
import {showDrill,labAction} from './kanto/drill-ui.js'
import {blockedCatch} from './capacity.js'
import {renderGuidance,noteAction,recommendation as oakAdvice} from './kanto/oak.js'
import {betterHit,readMoves,stopsCharge,supportArea} from './move-reading.js'
import {stepReading,stepReport} from './step-guide.js'
import {roleOf} from './field-cues.js'
import {showFollowMove} from './play-notes.js'
import {openMoveGuide,guideAim} from './battle-moves.js'
import {showFort,aimAtFort} from './fort.js'
import {showOpponent,tryMove} from './opponent-ui.js'
import {showCatchGuide} from './catch-guide.js'
import {giveMedicine,reviewMedicine} from './medicine.js'
import {battleParty} from './battle-party.js'
import {chooseSwitch,reviewSwitch,commitSwitch,chooseReplacement,confirmReplacement} from './switch.js'
import {bindDefinitions} from './terms.js'
import {savedView,setView} from './view-settings.js'
import {orderPanel,fieldOrder,counterPlan,tickCount} from './orders.js'
import {positionControls} from './position-controls.js'
import {noPositions} from './positions.js'
import {formationScreens} from './formation.js'
import {Field} from './stage.js'
import {modelId} from './forms.js'
import {currentStep,progressLesson,riverSteps} from './lesson.js'
import {canRally,escorting,travelPartner,waveNote} from './objectives.js'
import {pivotOptions,switchingMove,withReplacementChoice,sendReplacement,tooLate,rally,escortPlan,rescueApproach,battle,active,footprint,unit,alive,where,move,undo,wait,act,passengers,ferryPlan,occupant,affordable,validTarget,targets,range,actions,movement,itemMove,area,timeline,routeAlarm,reserves,switchPlan,log} from './combat.js'
import {at,dist,regions,valid} from './boards.js'
import {moves,items,balls,clamp,weatherShift,moveInWeather} from './rules.js'
import {ballCount} from './balls.js'
import {plan,auto as playAI} from './ai.js'
import {autoReplacement} from './auto-replacement.js'
import {btn,ib,esc,ico,label,artFace,pad} from './icons.js'
import {wildStars} from './collection.js'
import {warnBeforeAuto} from './hunt-ui.js'
import {catchModes,catchTurn,recordCatchTurn} from './auto-catch.js'
import {callFrequency} from './community/call-frequency.js'
import {preview,guardPlan,targetPoints,aimObstacle,incoming,routeInfo,threatMap,needsWarning} from './planning.js'
import {aimHUD,threatHUD} from './tactical-ui.js'
import {battleHUD,initiative,guardPanel,tileInfo,wetLabel,helpContent,missionContent,inspectContent,captureHint} from './ui.js'
import {Sound} from './sound.js'
import {volumeSettings} from './audio-options.js'
import {encounterMusic} from './music/catalog.js'
import {openMusicLink} from './music/room.js'
import {contract} from './campaign.js'
import {screens,read} from './screens.js'
import {opening} from './opening.js'
import {person} from './portraits.js'
const $=sel=>document.querySelector(sel)
// Keep the live region mounted. Its message leaves the accessibility tree
// with the visual cue, including when another screen dismisses it early.
function showNotice(message,battleCue=false){
 const el=$('#toast'),line=document.createElement('span')
 line.textContent=message
 el.classList.toggle('battle-cue',battleCue)
 el.classList.add('on')
 el.replaceChildren(line)
 return el
}
const pause=ms=>new Promise(r=>setTimeout(r,ms))
const defaults={left:'Q',right:'E',move:'1',skills:'2',capture:'3',bag:'4',guard:'5',switch:'6',threat:'T',orders:'O',resetView:'R',top:'V',log:'L',grid:'G',menu:'M'}
const settings={compact:false,rememberView:true,mapRequests:true,mapCleared:true,autoCatch:'Tracked & Shiny',askNext:true,autoCries:true,sound:false,speed:1,grid:true,reduced:false,quality:'High',keys:{},difficulty:'Standard'}
function loadSettings(){
 const o=read('pwt-options')
 const s={...settings,...volumeSettings(o),calls:callFrequency(o?.calls),reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,keys:{}}
 if(!o||typeof o!=='object')return s
 s.camera=savedView(o.camera)
 for(const k of ['compact','rememberView','sound','grid','reduced','askNext','autoCries','mapRequests','mapCleared'])if(typeof o[k]==='boolean')s[k]=o[k]
 if(['High','Balanced','Low'].includes(o.quality))s.quality=o.quality
 if(catchModes.includes(o.autoCatch))s.autoCatch=o.autoCatch
 if(['Relaxed','Standard','Expert'].includes(o.difficulty))s.difficulty=o.difficulty
 if([.7,1,1.6,2.5].includes(o.speed))s.speed=o.speed
 for(const k of Object.keys(defaults)){
  const v=o.keys?.[k]
  if(typeof v==='string'&&/^[A-Z0-9]$/.test(v))s.keys[k]=v
 }
 // Preserve bindings from saves made before these shortcuts.
 for(const key of ['threat','orders'])if(!s.keys[key]&&Object.values(s.keys).includes(defaults[key]))
  s.keys[key]='TYUIOPASDFGHJKLZXCVBNM67890'.split('').find(k=>!Object.values({...defaults,...s.keys}).includes(k))
 if(new Set(Object.values({...defaults,...s.keys})).size!==Object.keys(defaults).length)s.keys={}
 return s
}
// The battlefield remains visible under a conversation. Keep its inputs
// out of the keyboard order until the dialog is dismissed.
function dialogTab(e,modal){
 const box=modal.querySelector('[role="dialog"]')
 if(!box)return
 const controls=[...box.querySelectorAll('button,input,select,textarea,summary,a[href],[tabindex]')]
  .filter(node=>node.tabIndex>=0&&!node.matches(':disabled')&&!node.closest('[inert]')&&node.getClientRects().length&&getComputedStyle(node).visibility==='visible')
 const first=controls[0],last=controls.at(-1)
 const outside=!controls.includes(e.target)
 if(outside||e.target===(e.shiftKey?first:last)){
  e.preventDefault()
  const target=e.shiftKey?last:first
  ;(target||box).focus()
 }
}
class Game{
 constructor(){
  this.modal=$('#modal');this.float=$('#float');this.hud=$('#hud')
  this.canvas=$('#stage');this.page='';this.timers=0;this.seq=0
  this.settings=loadSettings();this.onError=failure
  document.body.classList.toggle('compact-field',this.settings.compact)
  this.audio=new Sound(this.settings,()=>this.toast('Couldn’t load the audio. Try again or check the game files.'))
  this.stage=new Field(this.canvas,$('#tags'),this.settings)
  this.bindInput()
 }
 key(id){return this.settings.keys?.[id]||defaults[id]||''}
 toast(t,len=2200,battleCue=false){
  const el=showNotice(t,battleCue)
  clearTimeout(this.tipTimer);this.tipTimer=setTimeout(()=>el.classList.remove('on'),len)
 }
 modalState(covered,scene=false){
  this.releaseMap?.()
  this.stage.covered=covered
  document.body.classList.toggle('reduced',this.settings.reduced)
  document.body.classList.toggle('dialogue',scene)
  if(covered&&$('#toast').classList.contains('battle-cue'))$('#toast').classList.remove('on')
  if(scene)$('#toast').classList.remove('on')
  else if(!this.front)this.stage.endScene()
  const blocked=!!(covered||scene)
  if(blocked)this.cancelCanvasInput?.()
  this.canvas.inert=blocked||!!this.front
  this.hud.inert=this.float.inert=blocked
  if(this.front)$('#gateway').inert=blocked
 }
 close(){
  if(this.front)return this.mainTitle()
  this.modalState(false)
  this.hideViewer?.();if(this.home&&!this.editor){this.world();return}
  this.modal.innerHTML='';this.page='';this.previous=''
  if(this.editor)this.drawEditor()
  else if(this.b&&!this.b.end){this.paint();this.schedule()}
 }
 dialog(key,title,content,opts={}){
  const tabs=opts.menuTabs,refocus=tabs&&document.activeElement?.closest('.menu-tabs')
  if(this.page==='title'&&(key==='saves'||key==='receiveSave'))$('#toast').classList.remove('on')
  if(this.page==='settings'&&key!=='settings')this.keyPending=null
  const keepSlot=key===this.page&&opts.cls==='compare-moves'&&this.modal.querySelector('.choose-slot button:focus-visible')
  this.modalState(key!=='scene',key==='scene');this.hideViewer?.();this.page=key;this.previous=opts.back??'game'
  const back=opts.back&&opts.back!=='game'
  const close=opts.lock?'':tabs?ib(key==='modes'&&opts.back==='world'?'world':'close','X','Close menu','',20):
   ib(back?opts.back:'close',back?'ChevronLeft':'X',back?'Back':'Close','',19)
  const heading=tabs?menuTabs(key):`<div>${opts.label?label(opts.label):''}<h2>${esc(title)}</h2></div>`
  this.modal.innerHTML=`<section role="dialog" tabindex="-1" aria-modal="true" aria-label="${esc(title)}" class="dialog ${opts.cls||''}${tabs?' game-menu':''}" style="--width:${opts.width||640}px">
   <header class="dialog-head">${heading}${close}</header>
   <div class="dialog-body"${tabs?' id="game-panel" role="tabpanel" aria-labelledby="game-tab-'+key+'"':''}>${content}</div>${opts.foot?'<div class="foot">'+opts.foot+'</div>':''}</section>`
  this.locked=!!opts.lock
  this.modal.firstElementChild.focus({preventScroll:true})
  if(refocus)this.modal.querySelector('.menu-tabs [aria-selected=true]').focus({preventScroll:true})
  if(keepSlot)this.modal.querySelector('.choose-slot button.active')?.focus()
 }
 returnOpponent(){
  const choice=this.versus
  if(!choice||!this.player())return
  this.select(active(this.b).moved?'skills':'move')
  showOpponent(this,choice.uid,choice.preferred)
 }
 backAction(){
  if(this.formation){this.dispatch('formCancel');return}
  if(this.page){if(this.locked)return;this.previous&&this.previous!=='game'?this.dispatch(this.previous):this.close();return}
  if(this.editor){this.dispatch('editorMenu');return}
  if(this.b?.end){this.results();return}
  if(this.positions){this.closePositions();return}
  if(this.mode==='aim'&&this.versus)return this.returnOpponent()
  if(this.mode==='aim'){this.select(this.back||'skills');return}
  if(this.mode==='threat'){this.select(this.scoutBack||'move');return}
  if(this.mode!=='move'&&this.mode!=='none'){this.select('move');return}
  this.dispatch('menu')
 }
 async start(b,context={},freshEncounter=false){
  let sid=++this.seq
  const firstTurn=!b.units.some(v=>!v.side&&!v.npc&&v.turns>Number(v.uid===b.cur))
  this.introduce=firstTurn?b.units.filter(v=>roleOf(v)).map(v=>v.uid):[]
  // Oak steps back on a free expedition. Remind the player how to inspect
  // a tile once, without covering tutorials, allies or a resumed battle.
  if(firstTurn&&freshEncounter&&context.expedition&&!this.c.expeditions&&!this.introduce.length)this.introduce.push('first')
  this.modalState(false);$('#toast').classList.remove('on');this.hideViewer?.();this.home=false;this.editor=null;this.auto=false;this.acting=true;this.ctx=context
  this.modal.innerHTML='';this.page='';this.hud.innerHTML='';this.float.innerHTML=''
  this.b=b;this.foePick=null;this.versus=null;this.positions=null;this.target=null;this.hover=null;this.formation=null;this.stage.selected=null;this.mode='none';this.ready=false;this.frame=null
  this.isStory=b.mode==='Story'
  b.events=[]
  this.stage.rehearsal=!!context.lab
  this.stage.guided=!!context.opening
  // Lock the accepted starters, inventory and enemy group before model
  // loading. A disappearing tab must never reroll an entered encounter.
  if(freshEncounter&&this.autosave)this.save()
  await this.stage.bind(b)
  if(this.seq!==sid)return
  this.ready=true;this.acting=false
  if(!this.entering)$('#boot').classList.add('gone')
  this.begin()
  if(freshEncounter&&context.expedition&&!this.page&&!b.end){
   // Announce only a Pokémon the player can actually see. Resuming a
   // battle, reopening Formation or inspecting a save must stay quiet.
   const visible=alive(b).filter(v=>v.wild)
   const lead=wildStars(b)[0]||visible.find(v=>v.uid===b.trailUid)||visible[0]
   if(lead){
    const kind=lead.luminous?'✦ Shiny ':lead.uid===b.trailUid?'Tracked ':'Wild '
    this.toast(kind+lead.name+' appeared!',1750,true)
    this.audio.cry(lead.id,true)
   }
  }
 }
 battleMusic(){
  if(this.loadingHome)return
  const b=this.b
  const allies=alive(b).filter(v=>!v.side&&!v.npc)
  const critical=allies.length&&allies.reduce((sum,v)=>sum+v.hp/v.max,0)<Math.max(.3,Math.min(allies.length*.48,b.playerCount*.32))
  const scene=encounterMusic(b,this.ctx,contract(this.c,this.ctx)?.gym,critical,riverSteps.length)
  this.audio.setScene(scene,b.region)
 }
 begin(){
  this.autoPause=null
  this.acting=false;this.notice='';this.hover=null;this.target=null;this.frame=null;this.matchUid=null
  this.autoTimer&&clearTimeout(this.autoTimer)
  const b=this.b
  this.save()
  if(this.ctx.lab)return showDrill(this)
  if(b.replacement){
   const queued=this.auto
   this.auto=false;this.mode='none';this.stage.cells('acting')
   this.hud.innerHTML='';this.float.innerHTML=''
   if(queued)return this.dispatch('auto')
   return chooseReplacement(this)
  }
  if(b.end){this.auto=false;this.mode='none';this.stage.cells();this.float.innerHTML='';this.hud.innerHTML='';this.results();return}
  const u=active(b)
  this.battleMusic()
  this.kbd=u.i
  this.select(this.player()?(u.moved?'skills':'move'):'none')
  if(b.practice&&b.lesson===riverSteps.length){
   this.auto=false
   this.dialog('lessonComplete','Route 1 practice complete','<div class="brief"><p>You flooded a bank, conducted electricity through the river and carried Pikachu across. The vines burned because you planted them on a dry bridge. Vines rooted in water resist fire.</p><p>Keep experimenting. Use the flask to switch the active Pokémon, moves or weather. An Ice move will freeze the crossing.</p></div>',{label:'Sandbox · 5 / 5',lock:true,width:600,foot:btn('finishMode',this.quickPlay?'Game modes':'Return to campaign','secondary')+btn('lessonEnd','Free play','gold')})
   return
  }
  if(!this.loadingHome&&this.ctx.intro&&!this.ctx.read){this.intro();return}
  if(!this.loadingHome&&this.ctx.expedition&&this.player()&&this.explainRun())return
  this.schedule()
 }
 player(){const u=active(this.b);return !this.b.replacement&&u&&(!u.side||this.b.manual)&&!u.npc&&!this.acting&&!this.b.end}
 schedule(){
  clearTimeout(this.autoTimer)
  if(this.suspended||document.hidden)return
  if(this.formation||this.loadingHome||this.home||this.acting||!this.b||this.b.end||this.b.replacement||this.page||this.editor||this.player()&&!this.auto)return
  this.autoTimer=setTimeout(()=>{
   if(!this.suspended&&!document.hidden&&!this.b.end&&!this.acting&&!this.page&&(this.auto||!this.player())){
    const hunt=!this.clubMatch&&this.auto&&this.player()&&catchTurn(this)
    if(hunt?.pause){
     this.auto=false;this.autoPause=hunt
     if(this.b.log[0]!==hunt.pause)log(this.b,hunt.pause)
     this.save();this.paint();this.toast(hunt.pause)
     return
    }
    this.execute(()=>{
     playAI(this.b,hunt||plan(this.b))
     if(hunt)recordCatchTurn(this,hunt)
     return true
    })
   }
  },(this.settings.reduced?100:510)/this.settings.speed)
 }
 select(mode,skill=null,aimSubject=null){
  skill=moveInWeather(skill,this.b?.weather)
  this.aimSubject=aimSubject
  this.orderAim=null;this.positions=null;this.versus=null;this.mode=mode;this.skill=skill;this.target=null;this.hover=null;this.passenger=null;this.projection=null
  const b=this.b,u=active(b)
  this.stepCache=new Map()
  this.paths=mode==='move'&&!u.moved?movement(b,u):new Map()
  this.range=mode==='aim'?targets(b,u,skill,where(b,u),['empty','fallen'].includes(skill.target)||skill.effect==='swap'&&!skill.p).map(t=>t.i):[]
  this.points=mode==='aim'?targetPoints(b,u,skill):new Map()
  this.noPositions=mode==='aim'&&noPositions(b,skill,this.points,this.matchRead)
  this.optionsInRange=[...this.points.keys()].map(id=>unit(b,id))
  this.guide=escorting(b)?escortPlan(b):mode==='move'?rescueApproach(b,u):null
  this.orders=incoming(b)
  this.defense=mode==='guard'?guardPlan(b,u):null
  this.coverage=mode==='threat'?threatMap(b,unit(b,this.scout)):null
  this.paint()
 }
 paint(){
  if(this.editor||!this.b||!this.ready||this.b.end)return
  if(this.frame?.replacement||this.b.replacement&&!this.frame)return
  if(this.frame){
   const b=this.frame
   this.hud.innerHTML=battleHUD({...this,key:this.key.bind(this),b})
   $('#terrain').innerHTML=tileInfo(b,where(b,active(b)))
   this.stage.refreshPhone()
   return
  }
  this.matchRead=this.mode==='skills'?readMoves(this.b,this.matchUid):null
  this.hud.innerHTML=battleHUD(this)
  this.orderAim=this.target
  this.redraw()
 }
 redraw(){
  if(this.formation){this.formRedraw();return}
  const b=this.b,u=active(b)
  if(!u||!$('#terrain'))return
  if(this.positions){
   renderGuidance(this)
   return this.drawPositions()
  }
  const t=b.tiles[this.target??this.hover]||null
  $('#terrain').innerHTML=tileInfo(b,t||where(b,u))
  let mode='grid',indices=[],highlights=[],step
  const readout=$('#stepout')
  this.projection=null
  if(this.mode==='move'){
   mode='move';indices=this.guiding()?[]:[...this.paths.keys()]
   const path=!this.guiding()&&!this.acting&&this.paths.get(this.hover)
   highlights=path||[]
   if(path?.length){
    if(!this.stepCache.has(t.i))this.stepCache.set(t.i,stepReading(b,t,path,this.orders))
    step=this.stepCache.get(t.i)
   }
  }
  if(readout)readout.innerHTML=step?stepReport(step,wetLabel(t),t.h):''
  if(this.mode==='aim'){
   mode=supportArea(this.skill)?'support':'attack';indices=this.range
   if(this.skill.target==='fallen'&&this.target==null)this.passenger=null
   if(this.guiding())indices=[]
   this.projection=preview(b,u,this.skill,t,this.passenger)
   highlights=this.projection?.cells||[]
   this.float.innerHTML=aimHUD(this,t,this.projection)
   // The order strip follows the same valid preview as the damage
   // panel. Moving away or cancelling must restore the original queue.
   const aim=this.projection?t:null
   if(this.orderAim!==(aim?.i??null)){
    const bar=this.hud.querySelector('.order')
    if(bar)bar.outerHTML=initiative(b,this,aim)
    this.orderAim=aim?.i??null
   }
  }else if(this.mode==='guard'){
   mode='guard'
   if(this.defense?.source)highlights=footprint(b,this.defense.source).map(p=>p.i)
   this.float.innerHTML=guardPanel(this.defense,u)
  }else if(this.mode==='threat'){
   mode='reach'
   this.float.innerHTML=threatHUD(this,t)
  }else this.float.innerHTML=''
  const focus=this.mode==='aim'&&this.target!=null?occupant(b,b.tiles[this.target])?.uid:
   this.mode==='skills'?this.matchUid:undefined
  const newcomer=this.mode==='move'&&this.introduce?.length?b.units.find(v=>this.introduce.includes(v.uid)&&v.hp&&!v.reserve):null
  const lessonCell=renderGuidance(this)
  this.stage.cells(mode,indices,t?.i,highlights,{lessonCell,threatUids:step?.threatUids,anchor:this.target??lessonCell??newcomer?.i,step:step&&!step.route.fatal&&!step.route.alarmLoss?t.i:null,projection:this.projection,reading:this.mode==='skills'?this.matchRead?.v:null,orders:this.orders,coverage:this.coverage,scout:this.scout,focus,escort:this.guide?.remaining})
 }
 scoutFoe(id){
  const b=this.b,u=active(b),origin=where(b,u)
  const foes=alive(b).filter(v=>v.side!==u.side)
  const v=foes.find(v=>v.uid===id)||foes.sort((a,c)=>dist(where(b,a),origin)-dist(where(b,c),origin))[0]
  if(!v){this.toast('No enemies left.');return}
  if(this.mode!=='threat')this.scoutBack=this.mode==='aim'?this.back:this.mode
  this.scout=v.uid
  this.select('threat')

 }
 async execute(fn,op='auto',...args){
  if(this.acting||this.b.end)return
  const b=this.b,sid=this.seq,u=active(b)
  b.events=[]
  const before=structuredClone(b)
  const ask=(this.auto||this.settings.askNext)&&b.fieldLimit&&!b.practice&&b.lesson==null
  const bytes=this.clubMatch&&command(b,op,...args)
  if(!(ask?withReplacementChoice(b,fn):fn()))return
  if(bytes)this.clubMatch.tape.push(bytes[0]|(ask?128:0),...bytes.slice(1))
  // Auto uses the same legal pause as the player, including simultaneous
  // knockouts. Record each choice so old and new match tapes both replay.
  while(this.auto&&b.replacement){
   const pick=autoReplacement(b)
   if(!pick||!sendReplacement(b,pick.uid))break
   if(bytes)this.clubMatch.tape.push(...command(b,'replace',pick.uid))
  }
  const events=b.events.splice(0)
  for(const ev of events)if(ev.type==='capture')ev.moment=captureMoment(this,before,ev)
  if(!u.side&&!u.npc&&!u.moved)this.introduce=[]
  for(const v of b.units)if(roleOf(v)&&!unit(before,v.uid))this.introduce.push(v.uid)
  if(b.tutorial)noteAction(b,u,events,{auto:this.auto,previewed:this.mode==='aim'&&this.target!=null&&!!this.projection,
   step:this.hud.querySelector('.oak-coach[data-cell]')?.dataset.cell,positioned:active(before).moved,from:active(before).i})
  if(b.lesson!=null)progressLesson(b,u,events)
  this.positions=null;this.acting=true;this.mode='none'
  this.frame=before
  this.stage.cells('acting');this.float.innerHTML=''
  if(before.replacement||this.ctx.lab){
   this.modalState(false);this.modal.innerHTML='';this.page='';this.hud.innerHTML=''
  }else{
   const ballAction=events.find(e=>e.type==='capture'||e.type==='recall')
   this.hud.innerHTML=battleHUD({...this,key:this.key.bind(this),b:before,ballAction})
   $('#terrain').innerHTML=tileInfo(before,where(before,active(before)))
  }
  this.stage.refreshPhone()
  if(events.some(e=>e.type==='walk'))this.audio.fx('step')
  await this.stage.animate(events,ev=>{
   if(!b.end&&this.ctx.league===4&&ev.type==='faint')this.battleMusic()
   this.audio.fx(ev.element)
   if(ev.type!=='capture')this.toast((unit(b,ev.uid)?.name??'Sky')+' · '+ev.name,850,true)
  },cue=>this.audio.fx(cue),before)
  if(!events.length)await pause(145)
  if(this.seq!==sid)return
  if(!this.auto&&!b.end){
   const arrival=events.find(e=>{
    if(e.type!=='arrive')return false
    const v=unit(b,e.uid)
    return v?.hp&&!v.side&&!v.reserve&&(v.escort||v.index!=null&&!v.npc)
   })
   if(arrival)this.audio.cry(unit(b,arrival.uid).id,true)
  }
  if(b.end&&this.page){this.modal.innerHTML='';this.page=''}
  this.begin()
  if(!b.end&&!this.page&&b.weather!==before.weather)this.toast(b.weather+' · '+weatherShift[b.weather],3700,true)
 }
 tileClick(t,inspect=false){
  if(this.formation){this.formPlace(t).catch(failure);return}
  if(this.editor){if(t)this.editTile(t);return}
  if(this.home||this.page||this.b.end||this.acting)return
  if(this.guiding()){
   const step=currentStep(this.b)
   if(this.mode!=='aim')this.dispatch('lessonAim')
   else if(t?.i===step[2]&&!needsWarning(this.projection))this.dispatch('confirm')
   else this.toast('Review the highlighted tiles and confirm '+step[1]+'.')
   return
  }
  const b=this.b,u=active(b),v=occupant(b,t)
  if(inspect&&v)return this.dispatch('inspect:'+v.uid)
  if(!this.player())return
  if(this.positions)return this.positionTile(t)
  if(!t){
   if(this.mode==='aim'&&this.target!=null){this.target=null;this.redraw()}
   else this.select('move')
   return
  }
  this.kbd=t.i
  if(b.goalHP&&t.i===b.goal&&['move','skills'].includes(this.mode)){
   if(b.barrier)return showFort(this)
   return this.dispatch('objective')
  }
  if(this.mode==='threat'){
   if(v&&v.side!==u.side)this.scoutFoe(v.uid)
   else{this.hover=t.i;this.redraw()}
   return
  }
  if(this.mode==='aim'){
   const m=this.skill
   this.aimSubject=null
   if(!validTarget(b,u,m,t)){
    if(m.effect==='copy'&&v&&(v===u||v.original||v.id===132)){
     this.target=null;this.hover=t.i;this.redraw()
     this.toast(v===u?'Choose another Pokémon':v.original?'This Pokémon is already transformed':'Ditto has no other moves to copy',1700)
     return
    }
    if((v&&v!==u||b.barrier&&t.i===b.goal)&&!u.moved&&this.compare(t))return
    this.target=null;this.hover=t.i;this.redraw()
    this.toast(!this.range.includes(t.i)?aimObstacle(b,u,m,t):m.target==='wild'?'Choose a wild Pokémon':m.target==='ally'?'Select an ally':m.target==='empty'?'Select an empty tile':'Choose another tile',1500)
   }else if(this.target===t.i){
    if(needsWarning(this.projection))this.toast('Review the warning and use Confirm risk to proceed.')
    else this.dispatch('confirm')
   }
   else{
    if(m.target==='fallen')this.passenger=null
    this.target=t.i;this.redraw();this.audio.fx('tick')
   }
   return
  }
  if(v&&v.side!==u.side){
   if(b.lesson==null)return showOpponent(this,v.uid,t.i)
   const options=actions(u,b).filter(m=>m.p>0&&affordable(u,m)&&validTarget(b,u,m,t))
   if(!options.length){this.dispatch('inspect:'+v.uid);return}
   this.back='skills';this.select('aim',options[0]);this.target=t.i;this.redraw();return
  }
  if(v){if(v===u)this.select('skills');else this.dispatch('inspect:'+v.uid);return}
  if(!u.moved&&this.mode==='move'&&this.paths.has(t.i)){
   const route=routeInfo(b,u,t,this.paths.get(t.i),this.orders)
   if(route.fatal||route.alarmLoss){
    this.auto=false;clearTimeout(this.autoTimer)
    this.hover=t.i;this.redraw()
    if(route.alarmLoss){
     this.dialog('fatalMove','This route raises the third alarm',
      '<div class="region-title">'+artFace(u,68)+'<p>'+esc(u.name)+' would cross a sentry’s sightline. The third alarm ends the mission immediately, even if you reach the flag. Break sight or choose another route.</p></div>',
      {label:'Infiltration · 2 of 3 alarms',width:480,foot:btn('close','Stay here','secondary')+btn('acceptMove:'+t.i,ico('TriangleAlert',16)+'Move anyway','gold confirm-risk')})
     return
    }
    this.dialog('fatalMove','This move will cause a knockout',
     '<div class="region-title">'+artFace(u,68)+'<p>'+esc(u.name)+' has '+u.hp+' HP. Stepping here deals '+route.scorch+' damage. The turn will end and you cannot undo this move.</p></div>',
     {label:'Terrain hazard · Tile '+(t.x+1)+', '+(t.z+1),width:460,foot:btn('close','Stay here','secondary')+btn('acceptMove:'+t.i,ico('TriangleAlert',16)+'Move anyway','gold confirm-risk')})
    return
   }
   this.execute(()=>move(b,t.i),'move',t.i);return
  }
  if(this.mode!=='move'){this.select('move');return}
  this.toast(u.moved?'Already moved · choose an action or undo':t.prop?'Blocked by '+t.prop:'Select a blue tile to move',1500)
 }
 playCry(id){
  if(!this.settings.cries){this.toast('Raise the Pokémon volume in Settings to hear cries.');return}
  this.audio.cry(id)
 }
 guiding(){return !!this.ctx?.opening&&!!currentStep(this.b)}
 async dispatch(raw){
  if(this.entering)return
  const [cmd,...args]=raw.split(':'),arg=args[0],val=+arg,b=this.b
  if(cmd==='club')return handleClub(this,args)
  if(matchGuard(this,cmd))return
  if(['labList','labOpen','labUse','labExit'].includes(cmd))return labAction(this,cmd,arg)
  if(!this.home&&this.ctx?.lab){if(cmd==='back'&&this.page==='drill')this.backAction();return}
  if(this.stage.phone.enabled&&!this.page){
   if(cmd==='fieldView')return this.stage.phone.toggle(this.stage)
   if(cmd==='fieldTools'){
    const el=this.hud.querySelector('.field-tools-toggle')
    if(el)el.setAttribute('aria-expanded',String(el.getAttribute('aria-expanded')!=='true'))
    return
   }
   if(cmd==='field'&&['audio','settings'].includes(arg))return this.dispatch(arg)
  }
  if(this.page==='result'){
   this.resultTop=this.modal.querySelector('.dialog-body')?.scrollTop||0
   this.resultLibrary=!!this.modal.querySelector('.move-library[open]')
  }
  if(['ackReset','trainerIntro','meetStarters','firstGame','partnerPick','beginJourney','continueSlot','mainTitle','titleSound','storyPause','storyPage','storyNext','storyPrev','storySkip','returnTitle'].includes(cmd))
   return this.openingAction(cmd,args)
  if(this.front){
   if(cmd==='back')return this.backAction()
   if(cmd==='close')return this.close()
   return this.extra(cmd,args)
  }
  if(b?.replacement&&!this.home&&!this.editor){
   // The battle clock advances before the animation catches up. An Auto
   // tap during that last hit still belongs to the turn visible on screen.
   if(this.acting){
    if(cmd==='auto'&&!this.page&&!this.frame?.replacement){
     this.auto=!this.auto;this.paint()
     this.toast(this.auto?'Auto after this move':'Manual control')
    }
    return
   }
   if(this.page==='autoTrail'&&(cmd==='close'||cmd==='back'))return chooseReplacement(this)
   if(cmd==='replacePick'&&this.page==='replace')return reviewSwitch(this,val)
   if(cmd==='sendNext')return confirmReplacement(this,val)
   if(cmd==='replaceList'||cmd==='back'&&this.page==='replacePick')return chooseReplacement(this)
   if(!(cmd==='auto'&&(!this.page||this.page==='replace')||cmd==='approveAuto'&&this.page==='autoTrail'))return
  }
  if(this.guiding()&&!this.page){
   if(this.acting&&!['audio','rotateL','rotateR','left','right','zoomIn','zoomOut','top','resetView'].includes(cmd))return
   if(cmd==='skipLesson')return this.finishMode()
   if(cmd==='skills'||cmd==='move')return this.dispatch('lessonAim')
   if(['orders','switch','wait','auto','threat','guard','capture','bag','log','help','laboratory','aimAt','passenger','compare'].includes(cmd)){
    this.toast('Use Preview and Confirm to follow the Route 1 practice.')
    return
   }
  }
  const u=b&&active(b),s=this.stage
  if(this.formation&&!['rotateL','rotateR','left','right','zoomIn','zoomOut','resetView','top'].includes(cmd))return this.formCommand(cmd,val)
  switch(cmd){
   case 'oakWalk':{
    if(!b?.tutorial||this.home||this.page||this.editor||this.acting||this.frame||this.auto||this.positions||this.mode!=='move'||b.coach?.quiet||b.end||!this.player()||!this.paths?.has(val))return
    const tip=oakAdvice(this)
    if(tip?.walk&&tip.cell===val)this.tileClick(b.tiles[val])
    return
   }
   case 'switch':
    if(arg!=null)break
    if(this.page&&this.page!=='switchPick'||!this.player()||this.editor||this.home)return
    this.auto=false;clearTimeout(this.autoTimer)
    return chooseSwitch(this)
   case 'remedy':return reviewMedicine(this,val,args[1])
   case 'giveRemedy':return giveMedicine(this,val)
   case 'partyNow':return battleParty(this,val===1?1:0)
   case 'switchPick':return reviewSwitch(this,val)
   case 'switchYes':return commitSwitch(this,val)
   case 'chargeOrder':
   case 'orders':
   case 'ordersReturn':
    if((cmd==='ordersReturn'?this.page!=='inspect'||this.previous!==cmd:this.page)||!this.player()||this.editor)return
    this.auto=false;clearTimeout(this.autoTimer)
    this.dialog('orders','Turn order',orderPanel(b,this.mode==='aim'?this.skill:null,b.tiles[this.target??this.hover],this.positions?.selected,this.passenger),{width:535,label:'Round '+b.round+' · '+tickCount(b.nextRound-b.time)+' left'})
    if(cmd==='ordersReturn')this.modal.querySelector('.dialog-body').scrollTop=this.orderTop||0
    return
   case 'counter':{
    if(this.page!=='orders'||!this.player())return
    const answer=counterPlan(b,val)
    this.close()
    if(!answer){this.toast('Check the field again.');return}
    this.back='skills';this.select('aim',answer.m)
    if(answer.step){
     if(this.compare(b.tiles[answer.i],true)){
      this.compareTarget(null,answer.i)
      this.selectPosition(answer.from)
     }
    }else{this.kbd=this.target=answer.i;this.redraw()}
    return
   }
   case 'acceptAlarm':{
    if(this.page!=='lastAlarm'||!this.player())return
    this.close()
    await this.execute(()=>wait(b,arg!=='wait',arg==='wait'?undefined:val),'wait',arg!=='wait',val)
    return
   }
   case 'acceptRally':
    if(this.page!=='rally'||!canRally(b)||!this.player())return
    this.close()
    await this.execute(()=>rally(b),'rally')
    return
   case 'acceptMove':
    if(this.page!=='fatalMove'||this.mode!=='move'||this.acting||!this.player()||this.kbd!==val||!this.paths.has(val))return
    this.close()
    await this.execute(()=>move(b,val),'move',val)
    return
   case 'formation':return this.formOpen()
   case 'close':this.close();return
   case 'back':this.backAction();return
   case 'rotateL':case 'left':s.rotate(-1);this.cameraChanged('orbit');return
   case 'rotateR':case 'right':s.rotate(1);this.cameraChanged('orbit');return
   case 'zoomIn':s.zoom(1.17);this.cameraChanged('zoom');return
   case 'zoomOut':s.zoom(1/1.17);this.cameraChanged('zoom');return
   case 'top':s.top();this.cameraChanged('orbit');return
   case 'resetView':s.resetCamera();this.cameraChanged('reset');return
   case 'grid':this.settings.grid=!this.settings.grid;this.paint();this.options();return
   case 'lessonAim':{
    const step=currentStep(b)
    if(!step||this.acting||this.page)return
    this.auto=false;clearTimeout(this.autoTimer)
    this.back='move';this.select('aim',moves[step[1]])
    this.kbd=this.target=step[2];this.redraw();return
   }
   case 'lessonEnd':delete b.lesson;this.battleMusic();this.save();this.close();return
   case 'audio':this.settings.sound=!this.settings.sound;this.audio.toggle();this.options();this.paint();this.toast('Sound '+(this.settings.sound?'on':'off'));return
   case 'auto':
   case 'approveAuto':{
    if(cmd==='approveAuto'){
     if(this.page!=='autoTrail')return
     this.close()
    }else if(this.page&&this.page!=='replace'||!this.auto&&warnBeforeAuto(this))return
    if(!this.auto){this.autoThrows=new Map();this.autoSetups=new Map();this.autoPause=null}
    if(b.replacement){
     const pick=autoReplacement(b)
     if(!pick)return chooseReplacement(this)
     this.auto=true
     return this.execute(()=>sendReplacement(b,pick.uid),'replace',pick.uid)
    }
    this.auto=!this.auto;this.paint();this.schedule();this.toast(this.auto?'Auto battle on':'Manual control');return
   }
   case 'log':this.dialog('log','Battle history',b.log.map((row,i)=>`<div class="log-row"><span>${pad(b.log.length-i)}</span>${esc(row)}</div>`).join(''),{label:b.label});return
   case 'help':this.dialog('help','Field guide',helpContent(this),{width:820,label:'How to play',foot:this.c?.league||!this.home&&!this.isStory||this.editor||this.acting?'':btn('riverLesson',ico('Waves',18)+'Route 1 practice','gold'),back:this.page==='menu'?'menu':'game'});return
   case 'tryMove':return tryMove(this,arg)
   case 'foeReturn':
    if(this.page==='inspect'&&this.previous==='foeReturn'&&this.foePick)showOpponent(this,this.foePick.subject,this.foePick.preferred)
    return
   case 'foeReach':
    if(this.page==='opponent'&&this.foePick){this.close();this.scoutFoe(this.foePick.subject)}
    return
   case 'followMove':return showFollowMove(this)
   case 'guideAim':return guideAim(this,val)
   case 'fort':return showFort(this)
   case 'fortAim':return aimAtFort(this,val)
   case 'fieldCry':{
    const other=unit(b,val)
    if(this.page==='inspect'&&other)this.playCry(modelId(other))
    return
   }
   case 'inspect':{
    const other=unit(b,val),inOrder=args[1]==='orders',fromFoe=args[1]==='opponent'&&this.foePick?.subject===val
    if(inOrder&&this.page==='orders')this.orderTop=this.modal.querySelector('.dialog-body').scrollTop
    if(other?.reserve&&this.player()){
     const turns=fieldOrder(b,this.mode==='aim'?this.skill:null,b.tiles[this.target??this.hover],this.passenger)
     const arrival=turns.find(e=>e.uid===val&&e.arrival)?.arrival
     if(!arrival)return
     const incoming={...other,...arrival,reserve:false}
     return this.dialog('inspect',other.name,inspectContent(b,incoming),{width:635,back:inOrder?'ordersReturn':undefined,label:'Entry preview · '+(other.side?'Opponent':'Your party'),foot:btn('inspectDex:'+val,ico('BookOpen',16)+'Pokédex','secondary')})
    }
    if(other&&!other.reserve)this.dialog('inspect',other.name,inspectContent(b,other),{width:635,back:inOrder?'ordersReturn':fromFoe?'foeReturn':undefined,label:other.side?other.wild?(this.c.caught.includes(other.id)?'Wild Pokémon · Caught':'Wild Pokémon · New species'):'Opponent':roleOf(other)?.title||'Your party',foot:btn('inspectDex:'+val,ico('BookOpen',16)+'Pokédex','secondary')+(!this.home&&!this.editor&&this.player()&&other.hp&&other.side!==u.side?btn('scout:'+val,ico('Eye',17)+'Show reach','gold'):'')})
    return
   }
   case 'weather':case 'objective':this.dialog('mission',b.label,missionContent(b,catchWatch(this),this.c),{label:b.mode+' · Round '+b.round});return
  }
  if(cmd==='scout'&&this.page==='inspect')this.close()
  if(await this.extra(cmd,args))return
  if(this.page||this.editor||!this.player())return
  this.auto=false;clearTimeout(this.autoTimer)
  switch(cmd){
   case 'rally':{
    if(!canRally(b))return
    const v=travelPartner(b)
    const after=structuredClone(b)
    if(!rally(after)){this.toast('Clear the next tile on the escort route.');return}
    const risks=alive(b).filter(a=>!a.side&&unit(after,a.uid).hp<a.hp).map(a=>esc(a.name)+' −'+(a.hp-unit(after,a.uid).hp)+' HP')
    const title=v?'Escort to flag':'Hold positions'
    const arrival=b.wave?waveNote(b)+'. ':''
    const report=b.objective==='control'?'Banner held for '+after.progress+' of 3 rounds. ':''
    const outcome=v?'Guard in place while '+esc(v.name)+' follows the route. '+(after.end==='win'?esc(v.name)+' will reach the flag.':after.end?'':'Clear the next stretch to keep moving.'):
     arrival+'Guard in place until the end of this round. '+report+(after.end==='win'?'This will secure victory.':'')
    const danger=risks.length>0||after.end==='loss'
    this.dialog('rally',title,'<div class="brief"><p>'+outcome+' This commits your turn. Weather and status effects still apply.</p>'+
     (risks.length?'<p class="hazard-readout">'+risks.join(' · ')+'</p>':'')+
     (after.end==='loss'?'<p class="hazard-readout">'+esc(after.reason)+'</p>':'')+'</div>',
     {width:475,label:'Party orders',foot:btn('close','Cancel','secondary')+btn('acceptRally',danger?'Confirm risk':title,'gold'+(danger?' confirm-risk':''))})
    return
   }
   case 'threat':if(this.mode==='threat')this.backAction();else this.scoutFoe();break
   case 'scout':this.scoutFoe(val);break
   case 'move':
    if(u.moved&&undo(b)){if(this.clubMatch)this.clubMatch.tape.push(2);await s.sync();this.save()}
    this.select('move');break
   case 'skills':case 'bag':case 'capture':case 'guard':
    if(cmd==='capture'&&(u.side||!alive(b).some(v=>v.wild))){this.toast(captureHint(b));break}
    if(cmd==='capture'&&blockedCatch(b)){this.toast('PC Storage is full. Win or use Run to keep existing catches.');break}
    if(cmd==='capture'&&!ballCount(b.bag)){this.toast('No Poké Balls left. Restock at the Poké Mart.');break}
    this.select(this.mode===cmd?'move':cmd);break
   case 'dismissWelcome':this.introduce.shift();this.paint();break
   case 'compareFoe':{
    const v=unit(b,val)
    if(this.mode!=='skills'||!this.player()||!v?.hp||v.reserve||v.side===u.side||this.page)return
    this.matchUid=val
    this.paint()
    this.hud.querySelector('[data-act="compareFoe:'+val+'"]')?.focus({preventScroll:true})
    break
   }
   case 'stronger':{
    if(this.page||this.mode!=='aim'||!this.player()||this.target==null||this.positions)return
    const alt=betterHit(b,this.skill,this.projection,val)
    if(!alt)return
    const match=this.versus
    this.select('aim',alt.m,val)
    this.versus=match
    this.kbd=this.target=alt.aim
    this.redraw()
    break
   }
   case 'moveGuide':return openMoveGuide(this,val)
   case 'catchDetails':return showCatchGuide(this)
   case 'chooseBall':{
    if(this.page||this.mode!=='aim'||this.skill?.target!=='wild'||this.target==null||!balls.includes(arg)||!b.bag[arg])return
    const m=itemMove(arg)
    if(!validTarget(b,u,m,b.tiles[this.target]))return
    const top=this.float.querySelector('.tactics-scroll')?.scrollTop||0
    this.skill=m;this.redraw()
    this.float.querySelector('.tactics-scroll').scrollTop=top
    this.float.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true})
    break
   }
   case 'aim':{
    const m=actions(u,b).find(k=>k.name===arg)||(items[arg]?itemMove(arg):null)
    if(!affordable(u,m)||tooLate(b,m)||m.effect==='baton'&&!pivotOptions(b,u,m).length)return
    this.back=this.mode
    const row=this.mode==='skills'&&this.matchRead?.rows.find(e=>e.m.name===arg)
    // An indirect hit recommended by Oak may need an empty square. Keep
    // the legal aim from the move list and let the player confirm it.
    const guided=row&&!row.direct&&row===this.matchRead.best&&this.hud.querySelector('.oak-coach')?.dataset.cue===raw
    const match=(this.matchUid||guided||stopsCharge(this.matchRead,row))?row:null
    // Moves can name a foe even when the attack needs a walk or aims
    // indirectly. Keep that choice separate from the legal aiming tile.
    this.select('aim',m,row&&!row.support?this.matchRead.v.uid:null)
    if(match?.aim!=null||!m.r){this.kbd=this.target=match?.aim??u.i;this.redraw()}
    break
   }
   case 'compare':if(this.mode==='aim'&&!this.positions)this.compare(b.tiles[this.target],true,this.aimSubject);break
   case 'compareUnit':this.compareTarget(val);break
   case 'compareTile':this.compareTarget();break
   case 'position':this.selectPosition(val);break
   case 'takePosition':await this.takePosition();break
   case 'aimAt':{
    const v=this.optionsInRange?.find(u=>u.uid===val)
    if(v&&this.mode==='aim'){
     // The same tile can forecast a different partner and turn order.
     if(this.skill.target==='fallen'){this.passenger=val;this.orderAim=null}
     this.aimSubject=v.side!==u.side?val:null;this.kbd=this.target=this.points.get(val);this.redraw()
    }
    break
   }
   case 'passenger':{
    if(this.mode!=='aim'||this.page)return
    const legal=this.skill.effect==='ferry'?passengers(b,u):pivotOptions(b,u,this.skill)
    if(!legal.some(v=>v.uid===val))return
    this.passenger=val;this.redraw()
    this.float.querySelector('[data-act="passenger:'+val+'"]')?.focus({preventScroll:true})
    break
   }
   case 'impact':{
    if(this.mode!=='aim'||this.page||this.target==null||!this.projection?.rows.some(row=>row.uid===val))return
    const view=this.float.querySelector('.tactics-scroll')
    const row=view?.querySelector('[data-hit="'+val+'"]')
    if(!row)return
    for(const link of this.float.querySelectorAll('.hit-link'))link.setAttribute('aria-pressed',String(link.dataset.act===raw))
    for(const el of view.querySelectorAll('.hit-row'))el.classList.toggle('reading',el===row)
    view.scrollTop+=row.getBoundingClientRect().top-view.getBoundingClientRect().top-3
    return
   }
   case 'confirm':
    if(this.mode==='aim'&&this.target!=null)await this.execute(()=>act(b,this.skill,this.target,this.passenger),'act',this.skill,this.target,this.passenger);break
   case 'face':case 'wait':
    if(b.progress>=2&&routeAlarm(b,u,[u.i])){
     const canSwitch=reserves(b,u).some(v=>switchPlan(b,u,v)?.reason==='')
     this.dialog('lastAlarm','A sentry can see you',
      '<div class="region-title">'+artFace(u,68)+'<p>Ending this turn here will ring the third alarm and end the mission. Leave the striped tiles or break sight first.'+(canSwitch?' You can also switch Pokémon to avoid the alarm.':'')+'</p></div>',
      {label:'Infiltration · 2 of 3 alarms',width:460,foot:btn('close','Go back','secondary')+btn('acceptAlarm:'+(cmd==='face'?val:'wait'),ico('TriangleAlert',16)+'End anyway','gold confirm-risk')})
     return
    }
    await this.execute(()=>wait(b,cmd==='face',cmd==='face'?val:undefined),'wait',cmd==='face',val);break
  }
 }
 options(){this.cameraWrite=null;try{localStorage.setItem('pwt-options',JSON.stringify(this.settings))}catch{}}
 cameraChanged(kind,defer=false){
  const f=this.stage
  if(this.editor||this.formation||f.guided||f.rehearsal||f.shot||this.home)return
  if(!setView(this.settings,f.view,kind))return
  clearTimeout(this.cameraWrite)
  if(defer)this.cameraWrite=setTimeout(()=>this.options(),150)
  else this.options()
 }
 bindInput(){
  bindDefinitions()
  const closeTools=()=>{
   const el=this.hud.querySelector('.field-tools-toggle[aria-expanded="true"]')
   if(el)el.setAttribute('aria-expanded','false')
   return !!el
  }
  // The backdrop is inert. A selection drag that ends outside a text field
  // can also send its click to #modal. Only explicit controls navigate back.
  this.modal.addEventListener('pointerdown',e=>{
   if(e.target===this.modal)e.preventDefault()
  })
  document.addEventListener('pointerdown',e=>{
   if(this.page||!this.stage.phone.enabled||e.target.closest('#field-controls,.field-tools-toggle'))return
   if(closeTools()&&e.target===this.canvas)e.stopPropagation()
  },true)
  document.addEventListener('click',e=>{
   const limit=e.target.closest('[data-unavailable]')
   if(limit&&!e.target.closest('.skill-info')){
    this.dispatch('moveGuide:'+limit.dataset.unavailable).catch(failure)
    return
   }
   const el=e.target.closest('button[data-act]')
   if(!el||el.disabled)return
   if(this.settings.sound){
    this.audio.unlock()
    if(!el.dataset.act.startsWith('fieldCry:')&&el.dataset.act!=='clip:cry')this.audio.fx('tick')
   }
   if(el.closest('#field-controls')&&!el.closest('.camera-tools'))closeTools()
   this.dispatch(el.dataset.act).catch(failure)
  })
  document.addEventListener('change',e=>this.onChange(e.target))
  document.addEventListener('input',e=>this.onInput(e.target))
  document.addEventListener('keydown',e=>{
   if(this.editor&&!this.page&&(e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase())){e.preventDefault();this.dispatch(e.key==='y'||e.shiftKey?'edRedo':'edUndo');return}
   if(e.ctrlKey||e.altKey||e.metaKey)return
   if(this.entering)return
   if(this.keyPending)return this.remap(e)
   if(e.key==='Tab'&&this.page)return dialogTab(e,this.modal)
   if(this.page&&menuKey(e))return
   if(this.front&&this.openingKey(e))return
   if(this.page==='scene'&&['Enter',' '].includes(e.key)&&!e.target.matches('button:focus-visible')){
    e.preventDefault()
    if(!e.repeat)this.modal.querySelector('.gold')?.click()
    return
   }
   if(e.key==='Escape'){e.preventDefault();if(!closeTools())this.backAction();return}
   if(['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)||this.page||!this.ready)return
   if(['Enter',' '].includes(e.key)&&e.target.matches('button:focus-visible'))return
   let key=e.key.toUpperCase()
   let cmd=Object.keys(defaults).find(k=>this.key(k)===key)||({' ':'wait','+':'zoomIn','=':'zoomIn','-':'zoomOut','?':'help','/':'help'})[key]
   if(this.editor&&!['top','left','right','resetView','zoomIn','zoomOut','menu'].includes(cmd))return
   if(cmd){e.preventDefault();if(!e.repeat||['zoomIn','zoomOut'].includes(cmd))this.dispatch(cmd).catch(failure);return}
   if(this.editor)return
   if(this.acting)return
   if(this.guiding()){
    if(key==='ENTER'&&!e.repeat){e.preventDefault();this.dispatch(this.mode==='aim'?'confirm':'lessonAim').catch(failure)}
    return
   }
   if(key.startsWith('ARROW')){
    e.preventDefault()
    let dir=['ARROWRIGHT','ARROWDOWN','ARROWLEFT','ARROWUP'].indexOf(key)
    dir=((dir-Math.round(this.stage.view.angle/(Math.PI/2)))%4+4)%4
    const t=this.b.tiles[this.kbd]||where(this.b,active(this.b))
    const dest=at(this.b,t.x+[1,0,-1,0][dir],t.z+[0,1,0,-1][dir])
    if(dest){this.kbd=dest.i;this.hover=dest.i;this.target=null;this.redraw()}
   }
   if(key==='ENTER'){
    e.preventDefault()
    if(e.repeat)return
    if(this.target!=null&&needsWarning(this.projection)){
     this.float.querySelector('.confirm-risk')?.focus()
     this.toast('Review the warning and use Confirm risk to proceed.')
    }else if(this.target!=null)this.dispatch('confirm')
    else this.tileClick(this.b.tiles[this.kbd])
   }
  })
  const canvas=this.canvas,stage=this.stage
  const pts=new Map()
  const pick=e=>{
   const priority=this.positions?this.positions.cells:this.formation?[...(this.formation.choices?.keys()||[])]:this.mode==='aim'&&(['empty','tile','fallen'].includes(this.skill?.target)||this.skill?.effect==='swap'&&!this.skill.p)?this.range:
    this.mode==='move'&&!this.editor?[...this.paths.keys()]:null
   return stage.pick(e.clientX,e.clientY,!this.editor&&!e.altKey,e.button===2?null:priority)
  }
  let drag=null,previousPair=null
  // Ignore the release of a board gesture interrupted by a dialog.
  this.cancelCanvasInput=()=>{
   drag=previousPair=null
   for(const id of pts.keys())if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)
   pts.clear()
  }
  // A phone can suspend the tab between the rules resolving and the
  // animations finishing. Save the resolved state, never the old frame.
  const sleep=()=>{
   if(this.suspended)return
   this.suspended=true
   clearTimeout(this.autoTimer)
   this.cancelCanvasInput()
   if(this.cameraWrite){clearTimeout(this.cameraWrite);this.options()}
   if(this.frame&&!this.formation&&!this.home)this.save()
  }
  const wake=()=>{
   if(document.hidden||stage.lost||!this.suspended)return
   this.suspended=false
   if(!this.ready||!this.b)return
   // Read sizes on the next visible frame, after Android restores orientation.
   stage.watchSize()
   if(!this.home&&!this.page&&!this.acting&&!this.editor)this.schedule()
  }
  watchGraphics(this,sleep,wake)
  document.addEventListener('visibilitychange',()=>document.hidden?sleep():wake())
  window.addEventListener('storage',event=>{
   if(this.front||this.editor||this.entering||!this.ready||!this.autosave)return
   if(event.key!==null&&event.key!==slotKey(this.slot))return
   if(watchSlot(this)&&this.page==='saves')this.saveMenu()
  })
  window.addEventListener('pagehide',sleep)
  window.addEventListener('pageshow',wake)
  const pinch=()=>{
   const [a,b]=[...pts.values()]
   return {d:Math.hypot(b.x-a.x,b.y-a.y),x:(a.x+b.x)/2,y:(a.y+b.y)/2}
  }
  canvas.addEventListener('pointerdown',e=>{
   if(!this.ready)return
   this.drawing=false
   canvas.setPointerCapture(e.pointerId)
   if(this.settings.sound)this.audio.unlock()
   pts.set(e.pointerId,{x:e.clientX,y:e.clientY})
   drag={x:e.clientX,y:e.clientY,pan:e.shiftKey||e.button!==0||stage.phone.enabled&&e.pointerType==='touch',down:performance.now(),active:false,button:e.button}
   if(pts.size>=2){previousPair=pinch();drag.active=true}
   else if(e.pointerType==='touch'&&this.mode==='move'&&!this.editor&&!this.formation&&!this.positions&&!this.guiding()&&!this.acting){
    const press=drag,paths=this.paths
    setTimeout(()=>{
     if(press!==drag||drag.active||paths!==this.paths||this.page||this.acting||this.mode!=='move'||!this.ready)return
     const t=pick(e)
     if(!t||!paths.get(t.i)?.length||occupant(this.b,t))return
     drag.preview=true
     this.hover=t.i;this.redraw()
    },340)
   }
  })
  canvas.addEventListener('pointermove',e=>{
   if(!this.ready||this.page)return
   if(pts.has(e.pointerId))pts.set(e.pointerId,{x:e.clientX,y:e.clientY})
   if(pts.size>=2){
    const pair=pinch(),prev=previousPair
    if(prev?.d>1){
     stage.zoom(pair.d/prev.d,prev.x,prev.y)
     stage.pan(pair.x-prev.x,pair.y-prev.y)
     this.cameraChanged('zoom',true)
    }
    previousPair=pair;return
   }
   if(drag){
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!drag.active&&Math.abs(dx)+Math.abs(dy)<5)return
    drag.active=true
    if(drag.pan)stage.pan(dx,dy)
    else if(this.editor&&this.tool!=='camera'&&e.pointerType!=='touch'){const c=stage.pick(e.clientX,e.clientY,false);if(c&&c.i!==drag.last){this.editTile(c,true);drag.last=c.i}}
    else{stage.view.angle-=dx*.008;stage.view.pitch=clamp(stage.view.pitch+dy*.006,.32,1.52);this.cameraChanged('orbit',true)}
    drag.x=e.clientX;drag.y=e.clientY;return
   }
   if(this.acting||this.guiding()||e.pointerType==='touch'||this.b?.end)return
   const t=pick(e)
   if(this.editor){this.hoverEditor(t);return}
   if(this.target==null&&this.hover!==t?.i){
    this.hover=t?.i;this.redraw()
    canvas.style.cursor=t&&(occupant(this.b,t)||this.paths.has(t.i)||this.range.includes(t.i))?'pointer':'grab'
   }
  })
  canvas.addEventListener('pointerleave',e=>{
   if(!drag&&e.pointerType==='mouse'&&this.ready&&!this.page&&!this.acting&&!this.editor&&!this.formation&&this.mode==='move'&&this.hover!=null){
    this.hover=null;this.redraw()
   }
  })
  // Board actions already run on pointerup. A delayed compatibility click
  // can otherwise land on a button the board just opened under the finger.
  canvas.addEventListener('touchend',e=>{if(e.cancelable)e.preventDefault()},{passive:false})
  canvas.addEventListener('pointerup',e=>{
   pts.delete(e.pointerId)
   if(!drag)return
   if(!drag.active&&!drag.preview&&!pts.size){
    const t=pick(e)
    if(drag.button===2&&!this.editor&&!occupant(this.b,t))this.backAction()
    else this.tileClick(t,drag.button===2||performance.now()-drag.down>560)
   }
   if(!pts.size)drag=null
   else Object.assign(drag,[...pts.values()][0])
  })
  canvas.addEventListener('pointercancel',e=>{pts.delete(e.pointerId);drag=null})
  canvas.addEventListener('contextmenu',e=>e.preventDefault())
  canvas.addEventListener('wheel',e=>{e.preventDefault();stage.zoom(Math.exp(-clamp(e.deltaY,-160,160)*.0011),e.clientX,e.clientY);this.cameraChanged('zoom',true)},{passive:false})
 }
}
Object.assign(Game.prototype,screens,formationScreens,positionControls,opening)
function failure(err){
 console.error(err)
 const boot=$('#boot')
 if(!boot.classList.contains('gone')){
  $('#loadtext').textContent='Could not load the game. '+err.message+' · Use a WebGL 2 browser and keep the assets folder beside index.html.'
  $('#loadvalue').textContent=''
  $('#retryLoad').hidden=false
 }
 else {const el=showNotice('Could not complete that action. '+err.message);setTimeout(()=>el.classList.remove('on'),4500)}
}
try{
 const game=new Game()
 if(location.hash==='#test')window.game=game
 game.launch().then(()=>{
  openMusicLink(game)
  installClub(game)
  window.addEventListener('hashchange',()=>{openSaveLink(game);openMusicLink(game)})
 }).catch(failure)
}catch(e){failure(e)}

