import {mapReturn,menuCard,menuTools} from './game-menu.js'
import {checkpoint} from './community/play.js'
import {refreshMessages,mailLabel} from './community/contacts.js'
import {callFrequency,callModes,callHint} from './community/call-frequency.js'
import {slotKey as sKey,saveSlots,observeSlot,checkConfirmation,selectSlot,watchSlot,conflictMessage} from './save-slots.js'
import {read,write,raw,temporary,occupied,getSlot,slotEntry,saveTitle,progressText} from './save-files.js'
import {saveLinkAction} from './save-sharing.js'
import {sharingSupported} from './save-transfer.js'
import {catchModes,throwLimit} from './auto-catch.js'
import {btn,esc,ico,label,artFace,ib,pad} from './icons.js'
import {canRun,newCampaign,openField,party} from './campaign.js'
import {species} from './roster.js'
import {recordSightings} from './collection.js'
import {battle,unit,active,where} from './combat.js'
import {regions,battlefields} from './boards.js'
import {screensExtra} from './journey.js'
import {canArrange} from './formation.js'
import {restoreSave,saveTag,encodeSave,maxSaveBytes} from './saves.js'
import {audioChannels} from './audio-options.js'
import {musicRoom,musicInput} from './music/room.js'

const percent=level=>Math.round(level*100)+'%'
export {read}
function slotAction(slot,command,icon,text,style=''){
 return btn(command+':'+slot,ico(icon,18)+'<span>'+text+'</span>','mini slot-action '+style,text+' · Slot '+pad(slot))
}
function slotHeading({slot:i,data:d,value},here){
 const exists=value!=null
 const name=d?saveTitle(d):exists?'Unreadable':'Empty'
 const description=d?progressText(d)+' · '+new Date(d.saved).toLocaleString(undefined,{dateStyle:'short',timeStyle:'short'}):
  exists?'Export to preserve the original file.':''
 const id='Slot '+pad(i)+(here?' · Current':'')+(temporary.has(sKey(i))?' · Temporary':'')
 return `<div class="save-row${exists?'':' empty-slot'}" role="group" aria-label="${esc(id+' · '+name)}"><div>${label(id)}<h3>${esc(name)}</h3>${description?'<p>'+esc(description)+'</p>':''}</div>`
}
export const select=(id,values,current,labels=values,name=id)=>`<select data-opt="${id}" aria-label="${esc(name)}">${values.map((v,i)=>`<option value="${esc(v)}" ${String(current)===String(v)?'selected':''}>${esc(labels[i])}</option>`).join('')}</select>`
export const saveJSON=(name,d)=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([typeof d==='string'?d:JSON.stringify(d,null,1)],{type:'application/json'}))
 a.download=name+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
}
const keys={move:'Walk',skills:'Moves',capture:'Catch',bag:'Items',guard:'Guard',switch:'Switch',left:'Rotate left',right:'Rotate right',top:'Tactical view',threat:'Enemy reach',orders:'Turn order',log:'History',resetView:'Reset view',grid:'Grid',menu:'Menu'}
export const screens={
 ...screensExtra,
 titleSlots(){
  const current=read('ptac-kanto-3-slot')
  const entries=saveSlots.map(slotEntry)
  const valid=entries.filter(s=>s.data)
  const saved=valid.find(s=>s.slot===current)||valid.sort((a,b)=>b.data.saved-a.data.saved)[0]
  const empty=entries.find(e=>e.value==null)
  return {saved,entries,empty,current:entries.find(e=>e.slot===current)||entries[0],corrupt:entries.some(e=>!e.data&&e.value!=null)}
 },
 async load(d,hold=false,stamp=observeSlot(this.slot)){
  selectSlot(this,stamp,hold)
  this.drafting=false;this.run=null;this.swapping=null
  this.loadingDraft=d.towerDraft
  this.c=d.c;this.home=d.home;this.resume=d.resume;this.preview=null;this.resumeEditor=null;this.craft=null
  const b=d.b||openField(newCampaign(this.c.seed,this.c.trainer?.first),this.settings.difficulty)
  if(d.home){this.autosave=false;this.loadingHome=true}
  await this.start(b,d.ctx||{main:0})
  if(d.home){this.autosave=!hold;this.loadingHome=false;this.world()}
  this.loadingDraft=null
  if(d.towerDraft)this.openDraft(d.towerDraft)
 },
 save(){
  if(this.clubMatch)return checkpoint(this)
  if(!this.autosave||!this.b||this.editor)return
  if(!this.home&&!this.ctx?.replay&&(this.ctx?.main!=null||this.ctx?.side!=null||this.ctx?.league!=null||this.ctx?.expedition)){
   recordSightings(this.c,this.b)
  }
  const data=this.snapshot()
  const value=encodeSave(data)
  if(!value){
   if(!this.invalidSnapshot)this.toast('Save paused. Your last valid save is safe. Reload it from Save files before continuing.',7500)
   this.invalidSnapshot=true
   return false
  }
  this.invalidSnapshot=false
  if(watchSlot(this))return false
  const saved=write(sKey(this.slot),value)
  if(saved)this.slotVersion={slot:this.slot,value}
  write('ptac-kanto-3-slot',this.slot)
  if(!saved&&!this.storageWarning){this.toast('Browser storage unavailable. Export your progress from Menu → Save files before closing.',6500);this.storageWarning=true}
  if(saved)this.storageWarning=false
  return saved
 },
 snapshot(){
  const draft=this.drafting?{picks:this.run.squad.map(m=>m.slot),preview:this.run.phase==='preview'}:this.loadingDraft
  return {...saveTag,c:this.c,home:this.home,ctx:this.home?null:this.ctx,b:this.home?null:this.b,resume:this.home?null:this.resume,saved:Date.now(),
   ...(draft?{towerDraft:draft}:{})}
 },
 showMenu(){
  if(this.editor){this.editorMenu();return}
  if(this.quickPlay){
   const rows=[menuCard('settings','Settings','Settings','Audio, display, battle & controls'),
    menuCard('help','CircleHelp','How to play','Field guide & shortcuts')]
   if(this.b.fieldLimit&&this.player())rows.unshift(menuCard('partyNow','Ball','Battle party','HP, energy & switches'))
   this.dialog('menu','Practice', '<div class="nav-grid">'+rows.join('')+'</div>',{label:'Practice · Your journey is unchanged',
    foot:btn('retire',this.ctx.edit?'Back to editor':'Exit to Game modes','secondary')+btn('close','Resume battle','gold')})
   return
  }
  const c=this.c,home=this.home,mail=this.acting?0:refreshMessages(c,this.settings?.calls,home)
  const contacts=this.acting?'':menuCard('club:enter:gear','BookMarked','Pokégear',mail?mailLabel(mail):'Contacts, messages & Oak',{count:mail})
  const partyCard=!home&&this.b.fieldLimit&&this.player()?
   menuCard('partyNow','Ball','Battle party','HP, energy & switches'):
   menuCard('team','Users','Party & storage',c.order.length+' in party · '+c.box.length+' total')
  const rows=[
   home?mapReturn(c):'',
   mail?contacts:'',
   canArrange(this)?menuCard('formation','Grid2x2','Formation','Starting tiles & facing'):'',
   partyCard,
   !c.league?menuCard('bagView','Backpack','Bag','Medicine, items & stones'):'',
   menuCard('dex','BookOpen','Pokédex',c.caught.length+' caught · '+c.seen.length+' seen'),
   menuCard('journal','ScrollText','Quest journal',c.done.length+' mission'+(c.done.length===1?'':'s')+' · '+c.side.length+' request'+(c.side.length===1?'':'s')),
   menuCard('trainer','Award','Trainer Card',(c.trainer?.name||'Trainer')+' · '+c.badges.length+' / 8 Badges'),
   mail?'':contacts,
   home?'':menuCard('oak','BookMarked','Call Professor Oak','Advice & lessons')
  ]
  const status='Slot '+this.slot+(!this.autosave?' · Saving paused':temporary.has(sKey(this.slot))?' · Temporary':' · Autosave on')
  const content='<div class="nav-grid campaign-list">'+rows.join('')+'</div>'+menuTools(this,status)
  let foot=''
  if(!home){
   const leave=this.ctx.expedition?btn('retire','Discard hunt','secondary')+
    btn('runWild',ico('LogOut',17)+'Run','secondary','Run from the expedition on your turn',canRun(this.b,this.ctx)&&this.player()?'':'disabled'):
    btn('retire',ico('LogOut',17)+(this.ctx.main!=null||this.ctx.side!=null?'Back to world map':'Leave encounter'),'secondary')
   foot=leave+btn('close',ico('Play',17)+'Resume battle','gold')
  }
  this.dialog('menu','Campaign',content,{width:800,menuTabs:true,back:home?'world':'game',foot})
 },
 settingsMenu(back){
  this.returnSettings=back||this.returnSettings||'game'
  const scroll=this.page==='settings'?this.modal.querySelector('.dialog-body')?.scrollTop:0
  const focus=this.page==='settings'?this.modal.querySelector('button:focus')?.dataset.act:null
  const s=this.settings
  const row=(i,k,body)=>`<div class="setting-row"><span>${ico(i,19)}${k}</span>${body}</div>`
  const toggle=(i,name,k)=>{
   const value=s[k]?'On':'Off'
   return row(i,name,btn('switch:'+k,value+'<i></i>','switch '+(s[k]?'on':''),name+' '+value,'aria-pressed="'+!!s[k]+'"'))
  }
  const choice=(i,name,k,values,labels)=>row(i,name,select(k,values,s[k],labels,name))
  const mixer=Object.entries(audioChannels).map(([key,[icon,name,detail,tip]])=>{
   const value=percent(s[key]),id='volume-'+key
   return `<div class="sound-level" title="${esc(tip||detail)}">
    <label for="${id}">${ico(icon,17)}${name}</label>
    <small id="${id}-hint">${esc(detail)}</small>
    <input id="${id}" type="range" min="0" max="1" value="${s[key]}" step=".01" data-opt="${key}" aria-describedby="${id}-hint" aria-valuetext="${value}">
    <output for="${id}">${value}</output>
   </div>`
  }).join('')
  this.dialog('settings','Settings',`<div class="settings-grid">
   <div class="settings-section settings-audio"><h3>Audio</h3><div class="sound-mix" role="group" aria-label="Sound">
    ${toggle('Volume2','Sound','sound')}${mixer}
    ${toggle('Volume2','Auto cries','autoCries')}</div></div>
   <div class="settings-section"><h3>Display & camera</h3>
    ${choice('Layers','Graphics','quality',['High','Balanced','Low'])}
    ${toggle('Grid2x2','Show grid','grid')}${toggle('Eye','Reduce motion','reduced')}
    ${toggle('Layers','Compact battle HUD','compact')}
    ${toggle('Eye','Remember battle camera','rememberView')}
    <p>Keep your zoom and angle between battles. Reset view clears the saved camera. On touchscreens, hold a control to read its hint.</p>
   </div>
   <div class="settings-section"><h3>Battle & adventure</h3>
    ${choice('FastForward','Battle speed','speed',[.7,1,1.6,2.5],['0.7×','1×','1.6×','2.5×'])}
    ${choice('Award','Difficulty','difficulty',['Relaxed','Standard','Expert'])}
    ${toggle('Ball','Choose after fainting','askNext')}
    <div class="setting-row">
     <label for="call-frequency">${ico('BookMarked',17)} Pokégear calls</label>
     <select id="call-frequency" data-opt="calls" aria-describedby="calls-hint">${callModes.map(mode=>'<option'+(mode===s.calls?' selected':'')+'>'+mode+'</option>').join('')}</select>
    </div>
    <p id="calls-hint" aria-live="polite">${callHint(s.calls)}</p>
    ${choice('Ball','Auto Catch','autoCatch',catchModes)}
    <p>Off leaves expedition catches to you. Otherwise, Auto uses your balls for shinies and tracked Pokémon first. Unregistered adds missing Pokédex entries. All Wild includes duplicates. Auto pauses after ${throwLimit} misses per Pokémon.</p>
   </div>
   <div class="settings-section"><h3>Keyboard</h3><p>Select an action, then press a letter or number.</p>
    <div class="binds">${Object.entries(keys).map(([k,v])=>btn('bind:'+k,esc(v)+`<kbd>${this.keyPending===k?'…':this.key(k)}</kbd>`,'bind')).join('')}</div>
    ${btn('resetKeys',ico('RotateCcw',15)+'Reset keys','mini')}</div>
   </div>`,{width:800,cls:'game-settings',menuTabs:['menu','modes'].includes(this.returnSettings)&&!this.quickPlay,back:this.returnSettings,foot:btn('back','Done','gold')})
  if(scroll)this.modal.querySelector('.dialog-body').scrollTop=scroll
  if(focus)this.modal.querySelector('button[data-act="'+CSS.escape(focus)+'"]')?.focus({preventScroll:true})
 },
 remap(e){
  if(this.page!=='settings'){this.keyPending=null;return}
  e.preventDefault()
  const s=this.settings,bind=this.keyPending
  let next=e.key.toUpperCase()
  if(/^[A-Z0-9]$/.test(next)){
   let old=this.key(bind)
   const other=Object.keys(keys).find(k=>k!==bind&&this.key(k)===next)
   if(other)s.keys[other]=old
   s.keys[bind]=next;this.options()
  }
  this.keyPending=null;this.settingsMenu();this.paint()
 },
 saveMenu(){
  const {entries,empty,saved}=this.titleSlots(),front=this.front
  if(front)this.importSlot=empty?.slot||saved?.slot||1
  else{
   // Return to the same menu after sharing, refreshing or cancelling.
   if(!['saves','shareSave'].includes(this.page)&&!(this.page==='confirm'&&this.previous==='saveMenu'))this.savesBack=this.page
   watchSlot(this)
  }
  const back=front?'mainTitle':this.savesBack==='leagueDesk'&&this.home&&this.c.league?'leagueDesk':'menu'
  const conflict=!front&&this.slotConflict
  const note=conflict?conflictMessage:!front&&!this.autosave?'Autosave is paused to preserve old files. Export this game or choose a slot to overwrite.':
   temporary.size?'Temporary saves last only until this tab closes. Export a backup before reloading or closing.':''
  const canShare=sharingSupported()
  const rows=entries.map(entry=>{
   const {slot:i,data:d,value}=entry,here=!front&&i===this.slot
   return `${slotHeading(entry,here)}<div class="row slot-actions">
    ${d&&(!here||conflict)?slotAction(i,front?'continueSlot':'load','Play',here?'Load latest':'Load'):''}
    ${d&&canShare?slotAction(i,'saveLink:prepare','Link2','Share link','share-link'):''}
    ${!front&&!here?slotAction(i,'copy','Save','Save here'):''}
    ${value==null?'':slotAction(i,'export','Download','Export','export-save')}
    ${front?slotAction(i,'import','Upload','Import'):''}
    ${slotAction(i,'newGame','Plus','New game')}</div></div>`
  }).join('')
  const foot=front?btn('mainTitle','Main menu','secondary'):
   (!this.autosave?btn('exportCurrent','Export current game','gold'):'')+
    btn('import',ico('Upload',16)+'Import save','secondary')+btn('saveNow',conflict?'Replace slot':'Save now',conflict?'secondary':'gold')
  const used=entries.filter(e=>e.value!=null).length
  this.dialog('saves','Save files',(note?'<p class="note">'+esc(note)+'</p>':'')+rows+
   '<input id="restore" type="file" accept="application/json,.json" data-opt="restore" hidden>',
   {back,foot,width:810,cls:'save-list',label:used+' of '+entries.length+' slots used'})
  const selected=front?saved?.slot:this.slot
  if(selected>1&&!note)this.modal.querySelectorAll('.save-row')[selected-1]?.scrollIntoView({block:'nearest'})
 },
 onInput(el){
  if(this.page==='musicRoom')return musicInput(this,el)
  const k=el.dataset.opt
  if(Object.hasOwn(audioChannels,k)){
   const value=+el.value,text=percent(value)
   this.settings[k]=value
   el.setAttribute('aria-valuetext',text)
   el.nextElementSibling.value=text
   this.audio.toggle();this.options()
  }
  else this.customInput?.(el)
 },
 async onChange(el){
  const k=el.dataset.opt
  if(!k)return
  if(k==='calls'){
   this.settings.calls=callFrequency(el.value)
   this.modal.querySelector('#calls-hint').textContent=callHint(this.settings.calls)
   this.options()
  }else if(['speed','difficulty','quality','autoCatch'].includes(k)){
   this.settings[k]=k==='speed'?+el.value:el.value
   if(k==='difficulty'&&this.b&&!this.clubMatch){
    this.b.difficulty=el.value
    if(this.ctx?.opening&&this.resume?.b)this.resume.b.difficulty=el.value
   }
   this.options();this.stage.resize();this.save()
  }else if(k==='restore'){
   const file=el.files[0];if(!file)return
   try{
    if(file.size>maxSaveBytes){this.toast('This file exceeds the 32 MiB backup limit. Your current save is safe.');return}
    const data=restoreSave(JSON.parse(await file.text()))
    if(!data)throw Error()
    const slot=this.front?this.importSlot:this.slot
    const old=getSlot(slot)
    const target=occupied(slot)?'Replace slot '+slot+(old?' ('+saveTitle(old)+')':'')+' with ':'Use slot '+slot+' for '
    this.confirmedSlot=observeSlot(slot)
    this.pendingLoad=data
    this.confirm('Import this save?',target+saveTitle(data)+'? '+progressText(data)+'.','restoreSlot')
   }catch{this.toast('Choose a Kanto save from the combat update. Earlier saves cannot be imported. Your current progress is safe.')}
  }else await this.customChange?.(el)
 },
 confirm(title,text,action,back='saveMenu'){
  this.dialog('confirm',title,'<p>'+esc(text)+'</p>',{width:460,back,foot:btn('back','Cancel','secondary')+btn(action,'Confirm','gold')})
 },
 async extra(cmd,args){
  const [a]=args,i=+a
  if(cmd!=='bind')this.keyPending=null
  switch(cmd){
   case 'listen':musicRoom(this,a);break
   case 'menu':this.showMenu();break
   case 'settings':this.settingsMenu(this.front?'mainTitle':['menu','modes'].includes(this.page)?this.page:this.editor?'editorMenu':this.page==='world'?'world':'game');break
   case 'switch':
    this.settings[a]=!this.settings[a]
    if(a==='rememberView'&&!this.settings[a])delete this.settings.camera
    if(a==='compact')document.body.classList.toggle('compact-field',this.settings.compact)
    this.options();this.settingsMenu();this.paint();this.audio.toggle();break
   case 'bind':this.keyPending=a;this.settingsMenu();break
   case 'resetKeys':this.settings.keys={};this.options();this.settingsMenu();this.paint();break
   case 'saveMenu':this.saveMenu();break
   case 'saveLink':return saveLinkAction(this,args)
   case 'saveNow':{
    watchSlot(this)
    if(!this.autosave){
     this.confirmedSlot=observeSlot(this.slot)
     const file=getSlot(this.slot)
     const note=file?saveTitle(file)+' ('+progressText(file)+')':'the previous file'
     this.confirm('Replace slot '+this.slot+'?','This will replace '+note+' with the game in this tab.','enableSave')
     break
    }
    if(this.save())this.toast('Saved to slot '+this.slot)
    else if(!this.invalidSnapshot&&!this.slotConflict)this.toast('Temporary save only · Export before closing.')
    this.saveMenu();break
   }
   case 'enableSave':{
    const stamp=checkConfirmation(this,this.slot)
    if(!stamp)break
    selectSlot(this,stamp)
    this.save();this.saveMenu();break
   }
   case 'load':case 'loadLatest':{
    if(cmd==='load'&&this.slotConflict){
     this.confirmedSlot=observeSlot(i)
     this.confirm('Load slot '+i+'?','Changes in this tab will be lost. Cancel to export this game first.','loadLatest:'+i)
     break
    }
    const stamp=cmd==='loadLatest'?checkConfirmation(this,i):observeSlot(i)
    if(!stamp)break
    const next=getSlot(i)
    if(next)await this.load(next,false,stamp)
    else this.saveMenu()
    break
   }
   case 'newGame':case 'copy':
    this.confirmedSlot=observeSlot(i)
    if(occupied(i)){
     const old=getSlot(i),name=old?saveTitle(old)+' ('+progressText(old)+')':'the unreadable file'
     const next=cmd==='newGame'?'a new journey':'your current journey with '+this.c.trainer.name
     this.confirm('Replace slot '+i+'?','This will replace '+name+' with '+next+'.','yesSlot:'+a+':'+cmd)
    }else await this.extra('yesSlot',[a,cmd])
    break
   case 'yesSlot':{
    const stamp=checkConfirmation(this,i)
    if(!stamp)break
    if(args[1]==='newGame')await this.fresh(i,false,stamp)
    else{selectSlot(this,stamp);this.save();this.saveMenu()}
    break
   }
   case 'export':{
    const slot=getSlot(i)
    if(!slot){
     const file=raw(sKey(i))
     if(file!=null)saveJSON('Unreadable-original-'+i,file)
     break
    }
    const value=encodeSave(slot)
    if(value)saveJSON('Kanto-slot-'+i,value)
    else this.toast('Could not verify this backup. Your save is unchanged.')
    break
   }
   case 'exportCurrent':{
    const value=encodeSave(this.snapshot())
    if(value)saveJSON('Kanto-current',value)
    else this.toast('Cannot back up the current game. Your last valid save is safe.')
    return !!value
   }
   case 'import':if(this.front)this.importSlot=i;document.querySelector('#restore').click();break
   case 'restoreSlot':{
    const stamp=checkConfirmation(this,this.front?this.importSlot:this.slot)
    const next=this.pendingLoad
    this.pendingLoad=null
    if(!stamp||!next)break
    if(this.front)await this.enterGame(next,this.importSlot,false,stamp)
    else await this.load(next,false,stamp)
    this.save();break
   }
   default:return this.front?this.modeAction(cmd,args):this.journey(cmd,args)
  }
  return true
 }
}

