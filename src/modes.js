import {menuCard} from './game-menu.js'
import {pendingChoice} from './kanto/progress.js'
import {communityOpen} from './community/access.js'
import {btn,ib,ico,esc,artFace,label,dexno,pad} from './icons.js'
import {stone} from './bag.js'
import {select} from './screens.js'
import {person,faces} from './journey.js'
import {species,ids,createMon,derive} from './roster.js'
import {battlefields} from './boards.js'
import {party,contract,expedition} from './campaign.js'
import {skies,natures,natureText,moves,gear,rng} from './rules.js'
import {takeTurn} from './lesson.js'
import {riverSetup,setup,modes,modeBlock,roster,customBattle,newRun,stageFor,runBattle,prizeFor,leadPartner,chooseIds,difficulties,skirmishLevels} from './challenges.js'
import {activeTower,beginTower,leaveTower} from './tower.js'
import {towerScreens} from './tower-ui.js'
import {readyForTest} from './workshop.js'
import {huntExit,canDiscard} from './hunt-ui.js'
import {fieldSize,active,alive,objectives,battle,changeWeather} from './combat.js'
import {badge,smallMove} from './ui.js'
import {statKeys,statNames} from './training.js'
const inTower=app=>!app.home&&app.ctx?.kind==='tower'&&!app.b.end
// The title can open practice without a profile. Modes which grant rewards
// must use Continue's trainer and must never replace a pending decision or fight.
const practiceModes=new Set(['editor','sandbox','skirmish'])
export function titleModeBlock(saved,k){
 if(practiceModes.has(k))return ''
 if(!saved)return k==='tower'?'Become Champion to enter.':k==='wild'?'Reach the Kanto map to hunt for Pokémon.':'Finish or skip Oak’s opening lessons.'
 const {c,home,towerDraft}=saved.data
 const block=modeBlock(c,k)
 if(block)return block
 if(towerDraft||!home)return 'Continue your current game first.'
 if(pendingChoice(c)||c.puzzle||c.cityStep!=null&&c.cityStep<5&&c.place==='viridian')return 'Finish your current stop on the map first.'
 return ''
}
const mapNames=battlefields.map(b=>pad(b.id+1)+' · '+b.name)
export const chooseMap=(k,id)=>select(k,battlefields.map(b=>b.id),id,mapNames)
export const chooseGoal=(k,obj)=>select(k,Object.keys(objectives),obj,Object.values(objectives))
export const setting=(title,control)=>`<label class="mode-setting"><span>${title}</span>${control}</label>`
const toggle=(k,value,on='Yes',off='No')=>select(k,['0','1'],value?'1':'0',[off,on])
const slots=[0,...ids],names=['Empty',...ids.map(i=>dexno(i)+' · '+species[i].name)]
const namesOf=list=>list.map(u=>species[u.id].name)
const boardName=o=>typeof o.map==='number'?battlefields[o.map].name:o.map.name
// Choosing a move already in another slot exchanges the two. It never
// silently removes a fourth option, even in unrestricted practice.
function swapMove(modal,prefix,mon,slot,key){
 if(!Object.hasOwn(moves,key)||!mon.moves[slot])return
 const prior=mon.moves.indexOf(key)
 if(prior!==-1){
  mon.moves[prior]=mon.moves[slot]
  modal.querySelector('[data-opt="'+prefix+'-m'+prior+'"]').value=mon.moves[prior]
 }
 mon.moves[slot]=key
}
function customInfo(m,field=false){
 const d=field?m:derive(m)
 return `<div class="switch-stats">${statKeys.map((k,i)=>'<span>'+statNames[i]+' <b>'+d[k]+'</b></span>').join('')}</div>
  ${m.held?'<small>'+esc(m.held)+' · '+esc(gear[m.held][0])+'</small>':''}
  <div class="four-moves">${m.moves.map((k,i)=>'<div class="move-row"><b>'+(i+1)+'</b>'+smallMove(k)+'</div>').join('')}</div>`
}
export function lineup(o,side,canBorrow=true){
 const units=o.teams[side]
 const rows=Array.from({length:6},(_,i)=>{
  const id=units[i]
  return `<div class="draft-slot">${id?btn('customize:'+side+':'+i,artFace(o.custom[side+'-'+i]||id,41),'draft-icon','Edit '+species[id].name):'<span class="blank-seat">'+ico('Plus',17)+'</span>'}${select('slot-'+side+'-'+i,slots,id||0,names)}${id?ib('customize:'+side+':'+i,'SlidersHorizontal','Edit moves','plain',16):''}</div>`
 }).join('')
 return `<article class="lineup ${side?'enemy':''}"><div class="between"><h3>${side?'Opponents':'Allies'} · ${units.length}</h3><div class="row">${side||!canBorrow?'':btn('myTeam','Use party','mini')}${ib('randTeam:'+side,'Dices','Randomize','plain',17)}</div></div>${rows}</article>`
}
export const modeScreens={
 ...towerScreens,
 modes(){
  if(this.page==='world'||this.page==='menu')this.modesBack=this.page
  const title=this.front
  if(title)this.modeSlot=this.titleSlots().saved
  const saved=title?this.modeSlot:null,c=title?saved?.data.c:this.c,clubOpen=communityOpen(c),tower=inTower(this)
  const mode=k=>{
   const [icon,name,body]=modes[k]
   const blocked=title?titleModeBlock(saved,k):modeBlock(c,k)
   const detail=k==='tower'&&c?.tower?'Best floor '+c.tower+' · Draft two rentals to start.':
    k==='tournament'&&c?.arenas?c.arenas+' wins · Four rounds for 200 ₽.':body
   return menuCard('gameMode:'+k,icon,name,detail,{blocked})
  }
  const community=menuCard('club:enter:home',clubOpen?'Trophy':'Lock','Community League',
   clubOpen?'Create, share and play Challenge Cards.':'Finish or skip Oak’s four opening lessons.',{blocked:this.acting?'Wait for the current action to finish.':''})
  const practice=menuCard('riverLesson','Waves','Route 1 practice','Try movement and attacks in five turns.',{blocked:!title&&c.league?'Finish or leave the League challenge first.':''})
  // Browsing never abandons a Tower run. Community matches keep their
  // own party and can be played while the Tower battle is paused.
  const guide=tower?'<p class="note">Your Tower run is paused. You can play Community League without leaving the Tower. Other modes require ending your run.</p>':''
  const group=(name,cards)=>'<section class="mode-group"><h3>'+name+'</h3><div class="nav-grid mode-list">'+cards.join('')+'</div></section>'
  const training=group('Practice & create',[mode('skirmish'),mode('sandbox'),practice,mode('editor')])
  const trainer=group('Trainer challenges',[community,mode('wild'),mode('tournament'),mode('tower')])
  const returnCard=!this.home&&this.ctx?.kind&&!this.ctx.edit?
   menuCard('gameMode:campaign','Map','Return to campaign','Leave this mode and return to your Kanto journey.'):''
  const list=guide+(title&&!clubOpen?training+trainer:trainer+training)+returnCard
  if(title){
   const id=saved?'Slot '+saved.slot+' · '+(c.trainer?.name||'Trainer'):'Kanto · Free practice'
   const action=saved?btn('continueSlot:'+saved.slot,'Continue','secondary'):btn('firstGame','New game','gold')
   this.dialog('modes','Game modes',list,{cls:'title-modes',width:800,back:'mainTitle',label:id,
    foot:btn('saveMenu',ico('Save',17)+'Save files','secondary')+action})
  }else this.dialog('modes','Game modes',list,{width:800,menuTabs:true,back:this.modesBack||'menu'})
 },
 checkTowerExit(){
  if(!inTower(this))return false
  this.confirm('End your Tower run?','Leave the Tower to change modes. Your current team and supplies will be lost.','leave','modes')
  return true
 },
 suspend(){
  if(!this.home&&!this.editor&&contract(this.c,this.ctx)&&!this.b.end)this.resume={b:this.b,ctx:this.ctx}
  this.auto=false;clearTimeout(this.autoTimer)
 },
 async finishMode(){
  if(this.ctx?.kind==='tower'){
   const run=this.b.reward?.next||this.ctx.run
   if(run.phase==='prize'||run.phase==='recruit'&&run.n===12)return
   leaveTower(this.c,run)
   this.run=null;this.swapping=null
  }
  if(this.ctx.edit){await this.returnEditor();return}
  await this.restoreStory()
 },
 async restoreStory(){
  this.resumeEditor=null
  if(this.quickPlay){await this.launch();this.modes();return}
  if(this.resume){
   const {b,ctx}=this.resume;this.resume=null;await this.start(b,ctx)
  }else{this.editor=null;this.world()}
 },
 async gameMode(k){
  if(!Object.hasOwn(modes,k))return
  if(this.front){
   if(this.page!=='modes'||k==='campaign')return
   const saved=this.titleSlots().saved
   if(saved?.slot!==this.modeSlot?.slot||saved?.value!==this.modeSlot?.value){
    this.modes();this.toast('Your save changed. Check your trainer and choose again.');return
   }
   const reason=titleModeBlock(saved,k)
   if(reason){this.toast(reason);return}
   if(practiceModes.has(k)){
    if(k==='editor'){this.startPractice();await this.openEditor();return}
    this.setup=setup(k,this.settings.difficulty);this.setupScreen();return
   }
   await this.enterGame(saved.data,saved.slot)
   if(this.front||this.page!=='world'||!this.home||!this.autosave)return
   this.modesBack='world'
  }
  const block=modeBlock(this.c,k)
  if(block){this.toast(block);return}
  if(this.checkTowerExit())return
  const q=contract(this.c,this.ctx)
  if(k==='campaign'){
   if(this.home)this.world()
   else if(q)this.close()
   else this.confirm('Return to the campaign?','Your practice encounter or challenge run will end.','restoreStory','modes')
  }else if(k==='wild'){
   if(huntExit(this,true))return
   if(this.home)this.brief({expedition:expedition(this.c)},'modes')
   else this.confirm('Head out on an expedition?','This will leave the current encounter and take you to the region’s wild trails. Completed campaign missions stay saved.','wildDepart','modes')
  }else if(k==='editor')await this.openEditor()
  else if(k==='tower')this.openDraft()
  else if(k==='tournament'){
   this.run=newRun(this.c,k,this.c.order.length<5);this.roundScreen()
  }else {this.setup=setup(k,this.settings.difficulty);this.setupScreen()}
 },
 setupScreen(){
  const o=this.setup,sandbox=o.kind==='sandbox',name=modes[o.kind][1]
  const fields=`<div class="setup-options">
    ${o.edit?setting('Battlefield','<b>'+esc(boardName(o))+'</b>'):setting('Battlefield',chooseMap('config-map',o.map))}
    ${setting('Objective',chooseGoal('config-objective',o.objective))}
    ${setting('Weather',select('config-weather',skies,o.weather))}
    ${setting('Lighting',toggle('config-night',o.night,'Night','Day'))}
    ${setting('Level',select('config-level',skirmishLevels,o.level))}
    ${setting('Difficulty',select('config-difficulty',difficulties,o.difficulty))}
    ${setting('Opponent',toggle('config-wild',o.wild,'Wild','Trainer'))}
    ${sandbox?setting('Control',toggle('config-manual',o.manual,'Both sides','Your side')):''}
   </div>`
  const both=o.teams.every(v=>v.length)
  const msg=sandbox?'Use the flask to change weather, heal or try any move mid-battle.':'Pick any species and use the sliders beside it to customize its loadout.'
  this.dialog('setup',o.edit?'Test your battlefield':name,fields+`<div class="two-lineups">${lineup(o,0,this.front?!!this.modeSlot:!this.quickPlay||!!this.c?.trainer)+lineup(o,1)}</div>
   <p class="note">${both?msg:'Choose at least one Pokémon on each team.'} Practice battles keep campaign inventory and experience intact.</p>`,
   {width:910,back:o.edit?'close':'modes',label:'Custom battle',foot:(sandbox?btn('riverLesson',ico('Waves',17)+'Route 1 practice','secondary'):'')+btn('rollMap',ico('Dices',18)+'Shuffle','secondary')+btn('launchCustom',ico('Swords',17)+'Start battle','gold',null,both?'':'disabled')})
 },
 customize(side,j){
  this.editing=[side,j]
  const setup=this.setup,m=roster(setup,side)[j],s=species[m.id]
  const all=setup.kind==='sandbox'?Object.keys(moves).sort():[...new Set([...s.learn,...m.moves])]
  const held=['',...Object.keys(gear).filter(k=>!stone(k)||k===m.held)]
  this.dialog('custom',s.name,`<div class="region-title">${artFace(m,72)}<div><h3>${s.name} · Lv. ${m.level}</h3><div class="row">${s.types.map(t=>badge(t)).join('')}</div></div></div>
    <div class="tune-settings">
    ${setting('Nature',select('member-nature',natures,m.nature,natures.map((n,i)=>n+' · '+natureText[i])))}
    ${setting('Held item',select('member-held',held,m.held,['None',...held.slice(1)]))}
    ${m.moves.map((k,n)=>setting('Move '+(n+1),select('member-m'+n,all,k))).join('')}
    ${setting('Palette',toggle('member-luminous',m.luminous,'Shiny','Standard'))}
    </div><div class="custom-info">${customInfo(m)}</div>`,{back:'setup',label:m.moves.length===1?'One move':'Edit four moves',cls:'edit-four',width:700,foot:btn('clearCustom','Restore default','secondary')+btn('setup','Done','gold')})
 },
 async launchCustom(){
  const o=structuredClone(this.setup)
  if(!o.teams.every(t=>t.length))return
  if(o.edit&&this.editor){
   Object.assign(this.editor,{objective:o.objective,weather:o.weather,night:o.night,teams:structuredClone(o.teams)})
   this.saveEditor()
   const issue=readyForTest(this.editor)
   if(issue){this.close();this.refreshEditor();this.toast(issue);return}
  }
  let b
  try{
   b=customBattle(o)
   if(o.edit&&b.units.filter(v=>!v.npc).length<o.teams[0].length+o.teams[1].length)throw Error('More starting tiles are needed.')
  }catch(e){this.toast(e.message);return}
  if(this.front)this.startPractice()
  this.suspend()
  await this.start(b,{kind:o.kind,rules:o,edit:!!o.edit,opening:!!o.guided})
 },
 roundScreen(){
  const r=this.run
  this.lineupPreview=null
  if(r.kind==='tower')return this.towerScreen()
  const q=stageFor(r),first=r.n===0
  const starters=r.squad.filter(m=>m.condition!==0).slice(0,fieldSize(q.level))
  const crew=r.squad.map((m,i)=>{
   const name=esc(m.nickname||species[m.id].name)
   const lead=m.condition===0?'<small>Fainted</small>':m!==starters[0]?btn('lead:'+i,'Lead','mini','Move '+name+' to the front'):'<small>Lead</small>'
   const pct=Math.max(m.condition===0?0:1,Math.floor((m.condition??1)*100))
   const use='<small>'+pct+'%</small>'
   return `<div class="crew${starters.includes(m)?' on-field':''}">${btn('seePartner:'+i,artFace(m,46),'draft-icon','Check moves and stats')}<strong>${name}</strong>${use}${lead}</div>`
  }).join('')
  const action=first?btn('runTeam:1','Rental team',r.rental?'mini lit':'mini')+btn('runTeam:0','My party',r.rental?'mini':'mini lit'):''
  const change=first&&this.c.commitment==='League'?btn('runInvite',r.invite?'Back to open tournament':'Play Silph invitational · Lv. 40','secondary'):''
  const rule='Your party heals before each round. Win all four for '+(r.invite?350:200)+' ₽.'+(this.c.arenas?'':' The first title also earns +3 League reputation.')
  const live=r.squad.some(m=>m.condition!==0)
  this.dialog('run',q.title,`<div class="round-intro">
   <div class="region-title">${person(q.speaker,92)}
   <div><h3>${objectives[q.objective]}</h3><p>${battlefields[q.map].name} · ${q.weather} · ${q.difficulty}</p></div></div>
   <div class="round-track">${Array.from({length:r.limit},(_,i)=>'<i class="'+(i===r.n?'here':i<r.n?'won':'')+'"></i>').join('')}</div>
   <div class="brief-leads">${label('Opponents · Lv. '+q.level)}${live?btn('matchups',ico('ArrowLeftRight',16)+'Type matchups','mini'):''}</div>${faces(q.foes,48,false)}
   <div class="between">${label((r.rental?'Rental team':'Your party')+' · Lv. '+r.squad[0].level)}<div class="row">${action}</div></div>
   <div class="floor-squad">${crew}</div><small>Gold borders mark the ${starters.length} starting Pokémon. Choose a portrait to check moves and stats.</small><p>${rule}</p>${change}
   </div>`,{width:680,label:modes[r.kind][1]+' · '+(r.n+1)+' / '+r.limit,lock:!first,back:'modes',foot:(first?'':btn('finishMode','End run','secondary'))+btn('startRound',ico('Swords',17)+'Battle','gold',null,live?'':'disabled')})
 },
 async startRound(){
  if(this.page!=='run'||this.swapping!=null||!this.run?.squad.some(m=>m.condition!==0))return
  const run=structuredClone(this.run)
  if(run.kind==='tower'){
   if(this.drafting){
    if(!beginTower(this.c,run)){this.toast('Check your rentals and entry fee.');return}
   }else if(!activeTower(this.c,run)||run.phase!=='ready')return
   this.drafting=false;this.swapping=null
  }
  this.suspend()
  const started=this.start(runBattle(run),{kind:run.kind,run})
  // Save every round before loading models. The Tower fee and first floor are atomic.
  this.save()
  await started
 },
 modeRewards(){prizeFor(this.c,this.b,this.ctx)},
 modeResultButtons(){
  const next=this.b.reward.next
  if(next?.kind==='tower')return btn('advanceRound','Choose recruit'+ico('ArrowRight',17),'gold')
  let act=next?btn('advanceRound','Next round','gold'):this.ctx.run?'':btn('retry','Rematch','gold')
  return btn('finishMode',this.ctx.edit?'Edit field':this.ctx.run?'End run':'Return','secondary')+act
 },
 async rematch(){
  if(this.ctx.rules){this.setup=this.ctx.rules;await this.launchCustom()}
 },
 lab(){
  const b=this.b,u=active(b)
  if(!b.practice||!u||this.acting)return
  const options=Object.keys(moves).sort()
  this.dialog('lab','Sandbox controls',`<div class="tune-settings">
   ${setting('Active Pokémon',select('lab-turn',alive(b).filter(v=>!v.npc).map(v=>v.uid),u.uid,alive(b).filter(v=>!v.npc).map(v=>(v.side?'Red':'Blue')+' · '+v.name+' #'+v.uid)))}
   ${setting('Weather',select('lab-weather',skies,b.weather))}
   ${setting('Control',toggle('lab-manual',b.manual,'Both sides','Your side'))}
   ${setting('Lighting',toggle('lab-night',b.night,'Night','Day'))}
   ${u.moves.map((k,j)=>setting(u.name+' · '+(j+1),select('lab-m'+j,options,k))).join('')}</div>
   <div class="custom-info">${customInfo(u,true)}</div>
   <p class="note">Switch the active Pokémon to give it a fresh turn. Energy and items refill automatically. Practice captures stay here.</p>`,{width:590,label:'Free practice · '+u.name,foot:btn('labHeal','Restore active units','secondary')+btn('closeLab','Apply','gold')})
 },
 modeInput(){},
 modeChange(el){
  const [which,k,j]=(el.dataset.opt||'').split('-')
  const o=this.setup,v=el.value
  if(which==='config'){
   o[k]=['manual','wild','night'].includes(k)?v==='1':['map','level'].includes(k)?+v:v
   if(k==='objective'&&v==='capture'){o.wild=true;this.setupScreen()}
  }else if(which==='slot'){
   const p=o.teams[+k],pos=Math.min(+j,p.length)
   if(+v)p[pos]=+v;else if(p[pos])p.splice(pos,1)
   for(let n=pos;n<6;n++)if(!+v||n===pos)delete o.custom[k+'-'+n]
   this.setupScreen()
  }else if(which==='member'){
   const [side,n]=this.editing,who=side+'-'+n
   const m=o.custom[who]??=roster(o,side)[n]
   if(/^m[0-3]$/.test(k))swapMove(this.modal,'member',m,+k[1],v)
   else if(k==='luminous'){m.luminous=v==='1';this.customize(side,n)}
   else if(k==='nature'||k==='held')m[k]=v
   this.modal.querySelector('.custom-info').innerHTML=customInfo({...m,level:o.level})
  }else if(which==='lab'){
   const b=this.b,u=active(b)
   if(!b.practice||this.acting)return
   delete b.lesson
   if(k==='turn'&&takeTurn(b,+v)){
    this.kbd=active(b).i;this.select('move');this.stage.sync();this.save();this.lab();return
   }
   if(/^m[0-3]$/.test(k)){
    swapMove(this.modal,'lab',u,+k[1],v)
    this.modal.querySelector('.custom-info').innerHTML=customInfo(u,true)
   }
   else if(k==='weather'){changeWeather(b,v);this.stage.sync()}
   else b[k]=v==='1'
   this.stage.climate();this.select(this.player()?'move':'none');this.save()
  }
 },
 async modeAction(cmd,args){
  if(cmd.startsWith('tw')){await this.towerAction(cmd,args);return true}
  const [a,j]=args,i=+a,c=this.c
  switch(cmd){
   case 'riverLesson':if((!this.front&&this.c.league)||this.checkTowerExit())break;this.setup=riverSetup();this.setup.guided=this.page==='oakLessons';await this.launchCustom();break
   case 'modes':this.modes();break
   case 'gameMode':await this.gameMode(a);break
   case 'restoreStory':await this.restoreStory();break
   case 'wildDepart':
    if(!['confirm','huntExit'].includes(this.page)||!canDiscard(this,cmd))break
    this.resume=null;this.resumeEditor=null;this.world();this.brief({expedition:expedition(this.c)},'world');break
   case 'setup':this.setupScreen();break
   case 'myTeam':{
    const owner=this.front?this.modeSlot?.data.c:c
    if(!owner||this.quickPlay&&!owner.trainer)return
    const o=this.setup;o.teams[0]=party(owner).map(m=>m.id)
    for(const [k,m] of party(owner).entries())o.custom['0-'+k]=structuredClone(m)
    this.setupScreen();break
   }
   case 'customize':this.customize(i,+j);break
   case 'clearCustom':delete this.setup.custom[this.editing.join('-')];this.customize(...this.editing);break
   case 'rollMap':case 'randTeam':{
    const o=this.setup; o.seed=(o.seed*78017+33)>>>0
    for(const side of cmd==='rollMap'?[0,1]:[i]){
     o.teams[side]=chooseIds(o.teams[side].length||3,o.seed+side*321)
     for(let n=0;n<6;n++)delete o.custom[side+'-'+n]
    }
    if(cmd==='rollMap'){if(!o.edit)o.map=o.seed%battlefields.length;o.weather=skies[(o.seed>>>8)%6]}
    this.setupScreen();break
   }
   case 'launchCustom':await this.launchCustom();break
   case 'seePartner':{
    const m=this.run?.squad[i]
    if(this.page!=='run'||!m)break
    const s=species[m.id]
    this.dialog('rentalProfile',m.nickname||s.name,`<div class="region-title">${artFace(m,80)}<div><h3>${s.name} · Lv. ${m.level}</h3>
     <div class="row">${s.types.map(t=>badge(t)).join('')}</div></div></div>
     <div class="custom-info">${customInfo(m)}</div>`,{width:610,label:'Four moves',back:'returnRun',foot:btn('returnRun','Back to team','gold')})
    break
   }
   case 'returnRun':if(this.run&&(this.page==='rentalProfile'||this.page==='matchups'&&this.lineupPreview?.run===this.run))this.roundScreen();break
   case 'runInvite':case 'runTeam':if(this.page==='run'&&this.run.kind==='tournament'&&!this.run.n){
    const switchCup=cmd==='runInvite',r=this.run
    if(switchCup&&c.commitment!=='League')break
    this.run=newRun(c,'tournament',switchCup?r.rental:!!i,switchCup?!r.invite:!!r.invite);this.roundScreen()
   }break
   case 'lead':{
    const r=this.run
    if(this.page!=='run'||!leadPartner(r,i))break
    if(r.n)this.save()
    this.roundScreen();break
   }
   case 'startRound':await this.startRound();break
   case 'advanceRound':
    if(this.page!=='result'||!this.b.reward?.next)break
    this.run=this.b.reward.next
    if(this.run.kind==='tower'){this.b.reward.atCamp=true;this.swapping=null;this.save()}
    this.roundScreen();break
   case 'finishMode':await this.finishMode();break
   case 'laboratory':this.lab();break
   case 'labHeal':for(const u of alive(this.b)){u.hp=u.max;u.energy=u.cap;u.status={}}await this.stage.sync();this.save();this.toast('Active Pokémon restored.');break
   case 'closeLab':this.close();break
   default:return false
  }
  return true
 }
}

