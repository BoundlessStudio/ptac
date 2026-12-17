import {btn,ib,ico,esc,artFace,label,dexno,pad} from './icons.js'
import {select} from './screens.js'
import {person,faces} from './journey.js'
import {species,ids,createMon,derive} from './roster.js'
import {battlefields,regions} from './boards.js'
import {party,contract,expedition} from './campaign.js'
import {skies,natures,natureText,moves,gear,rng} from './rules.js'
import {takeTurn} from './lesson.js'
import {riverSetup,setup,modes,roster,customBattle,newRun,stageFor,runBattle,prizeFor,leadPartner,chooseIds,difficulties,skirmishLevels} from './challenges.js'
import {activeTower,beginTower,leaveTower} from './tower.js'
import {towerScreens} from './tower-ui.js'
import {readyForTest} from './workshop.js'
import {huntExit,canDiscard} from './hunt-ui.js'
import {fieldSize,active,alive,objectives,battle,changeWeather} from './combat.js'
import {badge,smallMove} from './ui.js'
import {statKeys,statNames} from './training.js'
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
export function lineup(o,side){
 const units=o.teams[side]
 const rows=Array.from({length:6},(_,i)=>{
  const id=units[i]
  return `<div class="draft-slot">${id?btn('customize:'+side+':'+i,artFace(o.custom[side+'-'+i]||id,41),'draft-icon','Edit '+species[id].name):'<span class="blank-seat">'+ico('Plus',17)+'</span>'}${select('slot-'+side+'-'+i,slots,id||0,names)}${id?ib('customize:'+side+':'+i,'SlidersHorizontal','Edit moves','plain',16):''}</div>`
 }).join('')
 return `<article class="lineup ${side?'enemy':''}"><div class="between"><h3>${side?'Opponents':'Allies'} · ${units.length}</h3><div class="row">${side?'':btn('myTeam','Use party','mini')}${ib('randTeam:'+side,'Dices','Randomize','plain',17)}</div></div>${rows}</article>`
}
export const modeScreens={
 ...towerScreens,
 modes(){
  if(!this.home&&this.ctx?.kind==='tower'&&!this.b.end){
   this.confirm('End your Tower run?','Leave the Tower to change modes. Your current team and supplies will be lost.','leave','menu')
   return
  }
  if(!['modes','setup','run','brief','towerDraft'].includes(this.page))this.modesBack=this.page==='world'?'world':'menu'
  const cards=Object.entries(modes).filter(([k])=>k!=='gym').map(([k,[i,title,body]])=>{
   let detail=k==='tournament'?this.c.arenas+' wins':k==='tower'?'Best floor '+this.c.tower:k==='campaign'?this.c.done.length+'/32':null
   return btn('gameMode:'+k,ico(i,25)+`<span><b>${title}${detail?'<small>'+detail+'</small>':''}</b><small>${body}</small></span>${ico('ChevronRight',16)}`,'nav-btn')
  }).join('')
  this.dialog('modes','Game modes','<div class="nav-grid mode-list">'+cards+'</div>',{width:840,back:this.modesBack||'menu',label:'Legends of the Wild',foot:btn('riverLesson',ico('Waves',17)+'River lesson · 5 turns','gold')})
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
  if(this.resume){
   const {b,ctx}=this.resume;this.resume=null;await this.start(b,ctx)
  }else{this.editor=null;this.world()}
 },
 async gameMode(k){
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
  this.dialog('setup',o.edit?'Test your battlefield':name,fields+`<div class="two-lineups">${lineup(o,0)+lineup(o,1)}</div>
   <p class="note">${both?msg:'Choose at least one Pokémon on each team.'} Practice battles keep campaign inventory and experience intact.</p>`,
   {width:910,back:o.edit?'close':'modes',label:'Custom battle',foot:(sandbox?btn('riverLesson',ico('Waves',17)+'River lesson','secondary'):'')+btn('rollMap',ico('Dices',18)+'Shuffle','secondary')+btn('launchCustom',ico('Swords',17)+'Start battle','gold',null,both?'':'disabled')})
 },
 customize(side,j){
  this.editing=[side,j]
  const setup=this.setup,m=roster(setup,side)[j],s=species[m.id]
  const all=setup.kind==='sandbox'?Object.keys(moves).sort():[...new Set([...s.learn,...m.moves])]
  const held=['',...Object.keys(gear).filter(k=>!k.endsWith(' Stone')||k===m.held)]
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
  this.suspend()
  await this.start(b,{kind:o.kind,rules:o,edit:!!o.edit})
 },
 rematchGym(q){
  const opts=setup('gym',this.settings.difficulty,q.map)
  opts.teams=[party(this.c).map(m=>m.id),q.enemy]
  opts.level=25
  for(const [i,m] of party(this.c).entries())opts.custom['0-'+i]=structuredClone(m)
  opts.weather=q.weather||regions[q.region].weather
  this.setup=opts
  this.dialog('rematch',regions[q.region].town+' Gym',`<div class="region-title">${person(q.region,96)}<div><h3>${regions[q.region].leader}</h3><p>Both squads battle at level 25. Train here as often as you like.</p></div></div><br>${faces(q.enemy,58,false)}`,{label:'Gym rematch',back:'world',foot:btn('launchCustom','Challenge','gold')})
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
  const rule='Your party recovers before each round. Win four consecutive rounds for the championship.'
  const live=r.squad.some(m=>m.condition!==0)
  this.dialog('run',q.title,`<div class="round-intro">
   <div class="region-title">${person(q.speaker,92)}
   <div><h3>${objectives[q.objective]}</h3><p>${battlefields[q.map].name} · ${q.weather} · ${q.difficulty}</p></div></div>
   <div class="round-track">${Array.from({length:r.limit},(_,i)=>'<i class="'+(i===r.n?'here':i<r.n?'won':'')+'"></i>').join('')}</div>
   <div class="brief-leads">${label('Opponents · Lv. '+q.level)}${live?btn('matchups',ico('ArrowLeftRight',16)+'Type matchups','mini'):''}</div>${faces(q.foes,48,false)}
   <div class="between">${label((r.rental?'Rental team':'Your party')+' · Lv. '+r.squad[0].level)}<div class="row">${action}</div></div>
   <div class="floor-squad">${crew}</div><small>Gold borders mark the ${starters.length} starting Pokémon. Choose a portrait to check moves and stats.</small><p>${rule}</p>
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
  // Persist the debit and first floor together before waiting for models.
  if(run.kind==='tower')this.save()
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
   case 'riverLesson':this.setup=riverSetup();await this.launchCustom();break
   case 'modes':this.modes();break
   case 'gameMode':await this.gameMode(a);break
   case 'restoreStory':await this.restoreStory();break
   case 'wildDepart':
    if(!['confirm','huntExit'].includes(this.page)||!canDiscard(this,cmd))break
    this.resume=null;this.resumeEditor=null;this.world();this.brief({expedition:expedition(this.c)},'world');break
   case 'setup':this.setupScreen();break
   case 'myTeam':{
    const o=this.setup;o.teams[0]=party(c).map(m=>m.id)
    for(const [k,m] of party(c).entries())o.custom['0-'+k]=structuredClone(m)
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
    if(cmd==='rollMap'){if(!o.edit)o.map=o.seed%40;o.weather=skies[(o.seed>>>8)%6]}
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
   case 'runTeam':if(this.page==='run'&&this.run.kind==='tournament'&&!this.run.n){this.run=newRun(c,'tournament',!!i);this.roundScreen()}break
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

