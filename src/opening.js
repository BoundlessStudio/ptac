import {artPath} from './art-path.js'
import {observeSlot,changedSlot} from './save-slots.js'
import {openSaveLink} from './save-sharing.js'
import {textButton,btn,ico,ib,esc,pad} from './icons.js'
import {person} from './portraits.js'
import {titleTheme} from './music/catalog.js'
import {exitMusic} from './music/room.js'
import {openingSet,titleField} from './opening-set.js'
import {openField,newCampaign} from './campaign.js'
import {medal} from './badges.js'
import {landmarks,whereabouts} from './kanto/atlas.js'
import {resetNotice,acknowledgeReset} from './kanto/preferences.js'
import {choosePartner,numberForTrainer,trainerName} from './trainer.js'
import {selection,partnerInfo,welcomeScreen,nameScreen} from './registration.js'
import {loadModel} from './models.js'
import {atlasFocus} from './story.js'

// The opening and campaign share the same cast, atlas, weather and stage.
// The title tableau stays separate from a player's suspended battle.
const get=id=>document.getElementById(id)
const nextFrame=()=>new Promise(requestAnimationFrame)
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const desk=()=>get('gateway')
const sequence=[
 ['Welcome to Kanto','I’m Professor Oak. I study the Pokémon that live here, from the tall grass outside my lab to the caves on those distant islands.',10500],
 ['Eight Badges, one Champion','Up in those mountains is the Pokémon League. You’ll need eight Badges to enter. Once we reach Viridian City, you can choose your first Gym.',11000],
 ['One partner to start','Come to my lab in Pallet Town. We’ll choose your first partner together. The next ones are out there waiting for you to find them.',9600]
]
const preloadImage=file=>{
 const image=new Image()
 image.src=artPath(file)
 return image.decode().catch(()=>null)
}
function state(text,value=0){
 const el=get('boot')
 el.classList.remove('gone')
 el.setAttribute('aria-hidden','false')
 get('loadtext').textContent=text
 get('loadvalue').textContent=Math.round(value)+'%'
 get('loadbar').style.setProperty('--loaded',value+'%')
 get('loadbar').setAttribute('aria-valuenow',Math.round(value))
}
async function prepare(b,headline,art=false){
 const ids=[...new Set(b.units.filter(u=>u.hp).map(u=>u.id))]
 const tasks=ids.map(loadModel)
 if(art)tasks.push(preloadImage(innerWidth<=860?'atlas-night.webp':'atlas.webp'),preloadImage('cast.webp'),
  Promise.allSettled(['700 26px Cinzel','600 36px Lora','800 16px Nunito'].map(f=>document.fonts.load(f))))
 let n=0,failed=false
 state(headline,6)
 await Promise.all(tasks.map(async p=>{
  try{await p}catch(error){failed=true;throw error}
  // Late successes belong to the failed load. Keep the original error and
  // reload button visible instead of showing a frozen progress percentage.
  if(!failed)state(headline,6+77*++n/tasks.length)
 }))
 state('Setting the scene…',89)
 await nextFrame()
}
function reveal(){
 const boot=get('boot')
 boot.classList.add('gone')
 boot.setAttribute('aria-hidden','true')
}
function slotTitle(data){
 if(data.towerDraft)return 'Battle Tower · Rental draft'
 if(data.ctx?.kind==='tower'){
  const next=data.b.reward?.next
  return next?.n===12?'Battle Tower · Summit':'Battle Tower · Floor '+((next?.n??data.ctx.run.n)+1)
 }
 if(data.c.league)return 'Pokémon League · '+(data.c.league.n+1)+' / 5'
 return data.b?.label||whereabouts(data.c).name
}
const logo=`<div class="opening-logo">
 <div class="crest-line"><b></b><img alt="" src="assets/crest.svg"><b></b></div>
 <h1><span>Pokémon</span> <strong>Tactics</strong></h1>
 <div class="crest-line below"><b></b><i></i><b></b></div>
 <p>The Kanto Journey</p>
</div>`
function sound(settings){
 return ib('titleSound',settings.sound?'Volume2':'VolumeX',settings.sound?'Mute sound':'Enable sound','title-sound',21)
}
function titleButtons(saved){
 const main=(key,name,icon,detail='')=>textButton(key,ico(icon,22)+'<span>'+name+(detail?'<small>'+esc(detail)+'</small>':'')+'</span>'+ico('ChevronRight',19),'title-choice',name)
 return `<nav class="opening-options" aria-label="Main menu">
  ${saved?main('continueSlot:'+saved.slot,'Continue','Play',(saved.data.c.trainer?.name||'Slot '+pad(saved.slot))+'  ·  '+slotTitle(saved.data)):''}
  ${main('firstGame','New game',saved?'Plus':'Play')}
  ${main('modes','Game modes','ModeFlags')}
  <div class="opening-links">${btn('saveMenu',ico('Save',17)+'Save files')}<i></i>${btn('settings',ico('Settings',17)+'Settings')}</div>
 </nav>`
}
function stars(){
 return '<div class="title-stars" aria-hidden="true">'+Array.from({length:29},(_,i)=>
  `<i style="left:${(41*i+12)%98}%;top:${(47*i+14)%99}%;--delay:${-i*.36}s;--s:${i%3===0?5:3}px"></i>`).join('')+'</div>'
}
// The isometric cells dissolve in diagonal groups, in the direction of flow.
function curtain(){
 const lanes=Array.from({length:12},()=>[])
 for(let j=0;j<=10;j++)for(let i=0;i<=8;i++){
  const x=i*16+(j%2?8:0)-16,y=j*10
  const lane=Math.max(0,Math.min(11,Math.floor((x+y*.42)/13)))
  lanes[lane].push('M'+x+' '+(y-10.18)+'l8.14 10.18 -8.14 10.18 -8.14 -10.18Z')
 }
 return '<svg class="tile-curtain" aria-hidden="true" preserveAspectRatio="none" viewBox="0 0 100 100">'+lanes.map((line,i)=>`<path d="${line.join('')}" style="--lane:${i}"/>`).join('')+'</svg>'
}
const wipe=curtain()
function leagueView(){
 const {x,y,name}=landmarks.indigo
 const medals=Array.from({length:8},(_,i)=>medal(i,44,'journey')).join('')
 return `<div class="opening-atlas league-view" aria-hidden="true">
  <div style="--ix:${x/12.6}%;--iy:${y/8.4}%"></div>
  <aside><strong>${name}</strong><span>${medals}</span></aside>
 </div>`
}
function sceneMarkup(n,paused){
 const [title,copy]=sequence[n],last=n===sequence.length-1
 const stamp='Professor Oak  ·  '+(n+1)+' / '+sequence.length
 const ticks=sequence.map(([title],i)=>btn('storyPage:'+i,'<i></i>','story-tick'+(i<=n?' reached':''),'Scene '+(i+1)+' · '+title,i===n?'aria-current="step"':'')).join('')
 const map=n===0?`<div class="opening-atlas" aria-hidden="true"><div>${atlasFocus.map(([x,y],k)=>`<i style="left:${x}%;top:${y}%;--i:${k}"></i>`).join('')}</div></div>`:n===1?leagueView():''
 return `<main class="prologue prologue-${n}${paused?' manual':''}" aria-label="Story">
  ${map}
  <div class="cinema-light"></div>
  <div class="story-top">
   ${btn('mainTitle',ico('ChevronLeft',17)+'Main menu','film-link')}
   ${btn('storySkip','Skip story'+ico('SkipForward',16),'film-link')}
  </div>
  <section class="story-caption oak-caption" aria-live="polite" aria-atomic="true">
   ${person(0,142)}<div><small>${stamp}</small><h2>${title}</h2><p>${esc(copy)}</p></div>
  </section>
  <nav class="story-controls" aria-label="Story playback">
   ${btn('storyPrev',ico('ChevronLeft',19),'film-key','Previous scene',n?'':'disabled')}
   <div class="story-ticks">${ticks}</div>
   ${ib('storyPause',paused?'Play':'Pause',paused?'Play story':'Pause story','film-key',16)}
   ${btn('storyNext',(last?'Pallet Town':'Next')+ico(last?'ArrowRight':'ChevronRight',18),'gold forward')}
  </nav>
  ${wipe}
 </main>`
}
function playback(game){
 cancelAnimationFrame(game.storyFrame)
 let last=performance.now()
 function tick(ts){
  if(game.page!=='prologue'||game.entering)return
  const dt=Math.max(0,Math.min(100,ts-last));last=ts
  if(!game.storyPaused&&!document.hidden){
   game.storyTime+=dt
   const n=game.storyIndex
   const p=Math.min(1,game.storyTime/sequence[n][2])
   desk().style.setProperty('--played',String(p))
   game.setpiece.time(game.storyTime*.001)
   if(p===1){game.dispatch('storyNext').catch(game.onError);return}
  }
  game.storyFrame=requestAnimationFrame(tick)
 }
 game.storyFrame=requestAnimationFrame(tick)
}
export const opening={
 async launch(){
  const at=performance.now()
  this.entering=true
  get('boot').classList.remove('entry')
  this.front=true;this.ready=false;this.quickPlay=false;this.modeSlot=null;this.modesBack='world'
  this.lastJourney=null;this.mapCamera=null;this.mapSelected=null
  this.auto=false;this.acting=false;this.home=false
  this.autosave=false;this.editor=null;this.resume=null
  this.b=null;this.c=null;this.ctx=null;this.frame=null;this.formation=null
  this.positions=null;this.stage.guided=false;this.loadingHome=false;this.stage.selected=null
  this.preview=null;this.resumeEditor=null;this.craft=null
  clearTimeout(this.autoTimer)
  this.hideViewer?.();this.modalState(false);this.page='loading'
  document.body.classList.add('in-opening')
  this.canvas.inert=true
  for(const el of [this.hud,this.float,this.modal,desk()])el.replaceChildren()
  get('toast').classList.remove('on')
  this.audio.setScene(titleTheme)
  const field=titleField()
  await prepare(field,'Gathering your partners…',true)
  await this.stage.bind(field)
  this.setpiece=openingSet(this.stage)
  this.setpiece.show(-1)
  state('Route 1',100)
  await nextFrame();await nextFrame()
  if(!this.settings.reduced)await delay(Math.max(0,920-(performance.now()-at)))
  this.entering=false
  this.mainTitle()
  reveal()
 },
 mainTitle(){
  exitMusic(this)
  cancelAnimationFrame(this.storyFrame)
  this.pendingStart=null;this.modeSlot=null
  this.audio.setScene(titleTheme)
  this.page='title';this.previous='';this.locked=true;this.keyPending=null
  this.modal.replaceChildren()
  this.stage.covered=false
  desk().inert=false
  document.body.classList.toggle('reduced',this.settings.reduced)
  this.setpiece.show(-1)
  const {saved,corrupt}=this.titleSlots()
  desk().innerHTML=`<main class="opening-menu">
   <div class="opening-emblem">
    <div class="windrose" aria-hidden="true"></div>${stars()}${logo}${titleButtons(saved)}
   </div><div class="title-tools">${ib('listen','Music','Music room','title-music',21)}${sound(this.settings)}</div>
  </main>`
  if(resetNotice()){
   this.dialog('newVersion','A new journey in Kanto',
    '<div class="lesson-after">'+person(0,96)+'<p>Moves, Abilities, evolution and held items have changed. Start a new game in Pallet Town. Your previous saves are untouched, but progress, Pokémon, Tower runs and Community League records cannot transfer. Create new Challenge Cards to play with friends. Your sound, graphics and accessibility settings are still here.</p></div>',
    {lock:true,label:'Combat update · New save required',width:560,foot:btn('ackReset','I understand','gold')})
   return
  }
  if(corrupt)this.toast('Unreadable progress is preserved in Save files.',5400)
  openSaveLink(this)
 },
 async fresh(slot,hold=false,stamp=observeSlot(slot)){
  if(!this.front)await this.launch()
  if(changedSlot(stamp,slot)){
   this.mainTitle()
   this.toast('That save changed. Check Save files before starting again.',6000)
   return
  }
  const {value}=this.titleSlots().entries[slot-1]
  get('toast').classList.remove('on')
  this.pendingStart={slot,hold,value,stamp,heard:new Set(),first:1,number:numberForTrainer()}
  this.modal.replaceChildren();desk().inert=false
  this.stage.covered=false
  this.storyPaused=this.settings.reduced
  this.storyScene(0)
  Promise.allSettled([10,13,69].map(loadModel))
 },
 trainerIntro(){
  if(!this.pendingStart)return
  cancelAnimationFrame(this.storyFrame)
  this.page='name';this.locked=true
  this.setpiece.show(-2,25)
  desk().innerHTML=nameScreen(this.pendingStart.number,this.pendingStart.name)
 },
 meetStarters(){
  if(this.page!=='name')return
  const p=this.pendingStart
  p.name=trainerName(get('trainerName').value)
  this.page='register';this.locked=true
  this.setpiece.show(-2,p.first)
  desk().innerHTML=welcomeScreen(p.first,p.number,p.name)
 },
 storyScene(n){
  this.page='prologue';this.storyIndex=n;this.storyTime=0
  this.locked=true
  this.setpiece.show(n,this.pendingStart.first)
  desk().style.setProperty('--played','0')
  desk().innerHTML=sceneMarkup(n,this.storyPaused)
  // Scene navigation does not touch the score. Hear the environmental
  // accents only on the first visit, even when paging back and forth.
  if((n===1||n===2)&&!this.pendingStart.heard.has(n)){
   this.pendingStart.heard.add(n)
   this.audio.fx(n===1?'brook':'whistle')
  }
  playback(this)
 },
 leaveTitle(){
  this.setpiece?.dispose();this.setpiece=null
  this.pendingStart=null;desk().replaceChildren()
  document.body.classList.remove('in-opening')
  this.front=false;this.stage.covered=false;this.canvas.inert=false
 },
 // Practice uses the battle engine without loading or writing a story slot.
 // A saved trainer can lend a party. With no save there is no trainer.
 startPractice(){
  this.leaveTitle()
  this.quickPlay=true;this.autosave=false;this.ctx={}
  this.c=this.modeSlot?.data.c||newCampaign()
  this.modeSlot=null
 },
 async enterGame(d,slot,hold=false,stamp=observeSlot(slot)){
  if(this.entering)return
  this.entering=true
  cancelAnimationFrame(this.storyFrame)
  const {value}=this.titleSlots().entries[slot-1]
  if(changedSlot(stamp,slot)||this.pendingStart&&this.pendingStart.value!==value){
   this.entering=false;this.mainTitle()
   this.toast('That save changed while the story was playing. Choose a slot again.',6000)
   return
  }
  this.page='loading';desk().inert=true;this.modal.replaceChildren()
  const b=d.b||openField(d.c,this.settings.difficulty)
  get('boot').classList.add('entry')
  await prepare(b,d.ctx?.intro?'Preparing the training field…':'Opening your save…')
  this.leaveTitle();this.slot=slot;this.modeSlot=null
  await this.load(d,hold,stamp)
  state('Ready',100)
  await nextFrame();await nextFrame()
  this.entering=false;reveal()
  this.openChallengeHash?.(true)
 },
 async startLesson(){
  if(!this.pendingStart||this.entering)return
  const {slot,hold,stamp}=this.pendingStart
  const c=newCampaign()
  if(!choosePartner(c,this.pendingStart))return
  const b=openField(c,this.settings.difficulty)
  await this.enterGame({c,ctx:{main:0,intro:true},b,home:false},slot,hold,stamp)
 },
 async openingAction(cmd,args){
  const n=+args[0]
  switch(cmd){
   case 'ackReset':if(this.front&&this.page==='newVersion'){acknowledgeReset();this.mainTitle();this.openChallengeHash?.()}return
   case 'trainerIntro':return this.trainerIntro()
   case 'meetStarters':return this.meetStarters()
   case 'returnTitle':
    if(!this.b||this.acting||this.editor||this.formation)return
    if(!this.autosave){this.toast('Export this game or save it in a slot first.');return}
    this.save()
    if(!this.autosave||this.invalidSnapshot)return this.saveMenu()
    await this.launch();return
   case 'mainTitle':if(this.front)this.mainTitle();return
   case 'partnerPick':{
    if(this.page!=='register'||!selection.includes(n))return
    this.pendingStart.first=n
    for(const el of desk().querySelectorAll('.partner-choice'))el.setAttribute('aria-pressed',String(el.dataset.act==='partnerPick:'+n))
    get('partner-text').innerHTML=partnerInfo(n)
    this.setpiece.show(-2,n)
    this.audio.cry(n,true)
    return
   }
   case 'beginJourney':if(this.page==='register')await this.startLesson();return
   case 'firstGame':{
    const {current,empty,saved}=this.titleSlots()
    if(empty)await this.fresh(empty.slot)
    else if(!saved)await this.fresh(current.slot,true)
    else{this.saveMenu();this.toast('All slots are full. Choose a slot for your new game.',4800)}
    return
   }
   case 'continueSlot':{
    const {data}=this.titleSlots().entries[n-1]
    if(data)await this.enterGame(data,n)
    else{this.mainTitle();this.toast('Choose another save file.')}
    return
   }
   case 'titleSound':{
    const s=this.settings
    s.sound=!s.sound;this.options();this.audio.toggle()
    desk().querySelector('.title-sound').outerHTML=sound(s)
    return
   }
   case 'storySkip':if(this.page==='prologue')this.trainerIntro();return
   case 'storyNext':
    if(this.page!=='prologue')return
    if(this.storyIndex+1===sequence.length)this.trainerIntro()
    else this.storyScene(this.storyIndex+1)
    return
   case 'storyPrev':if(this.storyIndex>0)this.storyScene(this.storyIndex-1);return
   case 'storyPage':if(sequence[n])this.storyScene(n);return
   case 'storyPause':{
    this.storyPaused=!this.storyPaused
    const el=desk().querySelector('.prologue')
    el.classList.toggle('manual',this.storyPaused)
    const b=el.querySelector('[data-act=storyPause]')
    b.innerHTML=ico(this.storyPaused?'Play':'Pause',16)
    b.title=this.storyPaused?'Play story':'Pause story'
    b.setAttribute('aria-label',b.title)
    return
   }
  }
 },
 openingKey(e){
  if(this.entering||e.ctrlKey||e.metaKey||e.altKey)return false
  const title=this.page==='title'
  if(this.page==='name'){
   if(e.key==='Enter'&&!e.repeat&&!e.isComposing&&e.target.tagName!=='BUTTON'){e.preventDefault();this.dispatch('meetStarters')}
   if(e.key==='Escape'){e.preventDefault();this.mainTitle()}
   return true
  }
  if(this.page==='register'){
   if(e.isComposing)return true
   const buttons=[...desk().querySelectorAll('.partner-choice')]
   if(e.key==='Escape'){e.preventDefault();this.mainTitle();return true}
   if(['ArrowLeft','ArrowRight'].includes(e.key)&&e.target.tagName!=='INPUT'){
    const at=selection.indexOf(this.pendingStart.first),button=buttons[(at+(e.key==='ArrowLeft'?selection.length-1:1))%selection.length]
    e.preventDefault();button.focus();button.click();return true
   }
   if(e.key==='Enter'&&e.target.tagName!=='BUTTON'){
    e.preventDefault();if(!e.repeat)this.dispatch('beginJourney')
   }
   return true
  }
  if(!title&&this.page!=='prologue')return false
  const k=e.key,nav=title?['ArrowUp','ArrowDown','ArrowLeft','ArrowRight']:[]
  if(nav.includes(k)){
   e.preventDefault()
   const choices=[...desk().querySelectorAll('button')]
   const i=choices.indexOf(document.activeElement),sign=nav.indexOf(k)%2?1:-1
   choices[(i<0?(sign>0?0:choices.length-1):(i+sign+choices.length)%choices.length)].focus()
   return true
  }
  if(['Enter',' '].includes(k)&&e.target.matches('button:focus-visible')){
   if(e.repeat)e.preventDefault()
   return true
  }
  const action=title?['Enter',' '].includes(k)&&desk().querySelector('.title-choice').dataset.act:
   ({ArrowRight:'storyNext',ArrowLeft:'storyPrev',Escape:'mainTitle',Enter:'storyNext',' ':'storyPause'})[k]
  if(!action)return false
  e.preventDefault()
  if(!e.repeat){this.audio.unlock();this.dispatch(action).catch(this.onError)}
  return true
 }
}

