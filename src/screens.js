import {catchModes,throwLimit} from './auto-catch.js'
import {btn,esc,ico,label,artFace,ib,pad} from './icons.js'
import {canRun,newCampaign,openField,party} from './campaign.js'
import {species} from './roster.js'
import {recordSightings} from './collection.js'
import {battle,unit,active,where} from './combat.js'
import {regions,battlefields} from './boards.js'
import {screensExtra} from './journey.js'
import {canArrange} from './formation.js'
import {restoreSave,resumeHunt} from './saves.js'
import {audioChannels} from './audio-options.js'
import {musicRoom,musicInput} from './music/room.js'

const percent=level=>Math.round(level*100)+'%'
const sKey=n=>'pwt-story-v2-'+n
// Keep a session copy for export when file:// storage is disabled or full.
const temporary=new Map()
const raw=k=>{if(temporary.has(k))return temporary.get(k);try{return localStorage.getItem(k)}catch{return null}}
const occupied=i=>raw(sKey(i))!=null
export const read=k=>{try{return JSON.parse(raw(k))}catch{return null}}
const write=(k,data)=>{
 const value=JSON.stringify(data)
 try{localStorage.setItem(k,value);temporary.delete(k);return true}
 catch{temporary.set(k,value);return false}
}
const getSlot=n=>restoreSave(read(sKey(n)))
const title='Pokémon Tactics'
export const select=(id,values,current,labels=values)=>`<select data-opt="${id}" aria-label="${esc(id)}">${values.map((v,i)=>`<option value="${esc(v)}" ${String(current)===String(v)?'selected':''}>${esc(labels[i])}</option>`).join('')}</select>`
export const saveJSON=(name,d)=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([typeof d==='string'?d:JSON.stringify(d,null,1)],{type:'application/json'}))
 a.download=name+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
}
const keys={move:'Move',skills:'Moves',capture:'Catch',bag:'Items',guard:'Guard',switch:'Switch',left:'Rotate left',right:'Rotate right',top:'Tactical view',threat:'Enemy reach',orders:'Turn order',log:'History',resetView:'Reset view',grid:'Grid',menu:'Menu'}
const navBtn=(c,i,h,t)=>btn(c,`${ico(i,23)}<span><b>${esc(h)}</b><small>${esc(t)}</small></span>${ico('ChevronRight',16)}`,'nav-btn')
export const screens={
 ...screensExtra,
 titleSlots(){
  const current=read('pwt-slot')
  const entries=[1,2,3].map(slot=>({slot,data:getSlot(slot),value:raw(sKey(slot))}))
  const valid=entries.filter(s=>s.data)
  const saved=valid.find(s=>s.slot===current)||valid.sort((a,b)=>b.data.saved-a.data.saved)[0]
  const empty=entries.find(e=>e.value==null)
  return {saved,entries,empty,current:entries.find(e=>e.slot===current)||entries[0],corrupt:entries.some(e=>!e.data&&e.value!=null)}
 },
 async load(d,hold=false){
  resumeHunt(d)
  this.drafting=false;this.run=null;this.swapping=null;this.towerReset=!!d.towerReset
  this.loadingDraft=d.towerDraft
  this.c=d.c;this.home=d.home;this.resume=d.resume;this.autosave=!hold;this.preview=null;this.resumeEditor=null;this.craft=null
  const b=d.b||openField(this.c,this.settings.difficulty)
  if(d.home){this.autosave=false;this.loadingHome=true}
  await this.start(b,d.ctx||{main:0})
  if(d.home){this.autosave=true;this.loadingHome=false;this.world()}
  this.loadingDraft=null
  if(this.towerReset)this.towerResetNotice()
  else if(d.towerDraft)this.openDraft(d.towerDraft)
 },
 save(){
  // Loading the restart prompt must not replace the old slot. The player
  // can still go back to the title or close the tab without accepting.
  if(!this.autosave||!this.b||this.editor||this.towerReset)return
  if(!this.home&&(this.ctx?.main!=null||this.ctx?.side!=null||this.ctx?.expedition)){
   recordSightings(this.c,this.b)
  }
  const data=this.snapshot()
  const saved=write(sKey(this.slot),data)
  write('pwt-slot',this.slot)
  if(!saved&&!this.storageWarning){this.toast('Browser storage unavailable. Export your progress from Menu → Save files before closing.',6500);this.storageWarning=true}
  if(saved)this.storageWarning=false
  return saved
 },
 snapshot(){
  const draft=this.drafting?{picks:this.run.squad.map(m=>m.slot),preview:this.run.phase==='preview'}:this.loadingDraft
  return {version:2,c:this.c,home:this.home,ctx:this.home?null:this.ctx,b:this.home?null:this.b,resume:this.home?null:this.resume,saved:Date.now(),
   ...(draft?{towerDraft:draft}:{}),...(this.towerReset?{towerReset:true}:{})}
 },
 showMenu(){
  if(this.editor){this.editorMenu();return}
  const c=this.c,home=this.home
  const nav=[
   [home?'world':'close',home?'Map':'Play',home?'World map':'Resume battle',home?regions[c.region].name:this.b.label],
   ...(canArrange(this)?[['formation','Grid2x2','Formation','Choose starting tiles and facing']]:[]),
   ['modes','Gamepad2','Game modes','Skirmish, tower & more'],
   ['trainer','Award','Trainer Card',(c.trainer?.name||'Trainer')+' · '+c.badges.length+' / 8 badges'],
   !home&&this.b.fieldLimit&&this.player()?['partyNow','Ball','Battle party','Current HP, energy and switches']:['team','Users','Party & storage',c.order.length+' in your party · '+c.box.length+' total'],
   ['dex','BookOpen','Pokédex',c.caught.length+' caught · '+c.seen.length+' seen'],
   ['journal','ScrollText','Quest journal',c.done.length+' missions · '+c.side.length+' requests'],
   ['bagView','Backpack','Bag','Medicine, held items & stones'],
   ['saveMenu','Save','Save files','Slot '+this.slot+(!this.autosave?' · Saving paused':temporary.has(sKey(this.slot))?' · Temporary':' · Autosave on')],
   ['settings','Settings','Settings','Audio, graphics & controls'],
   ['help','CircleHelp','How to play','Field guide & shortcuts'],
   ['editor','Brush','Battlefield editor','Build and test a scenario'],
   ...(!this.acting?[['returnTitle','DoorOpen','Main menu',this.autosave?'Save and return to the title':'Save this game first']]:[])
  ]
  this.dialog('menu',title,`<div class="nav-grid">${nav.map(a=>navBtn(...a)).join('')}</div>`,{width:750,label:'Legends of the Wild',back:this.editor?'close':home?'world':'game',foot:home?'':this.editor?btn('close','Return to editor','gold'):(this.ctx.expedition?btn('retire','Discard hunt','secondary')+btn('runWild',ico('LogOut',17)+'Run','secondary','Run from the expedition on your turn',canRun(this.b,this.ctx)&&this.player()?'':'disabled'):btn('retire',ico('LogOut',17)+(this.ctx.main!=null||this.ctx.side!=null?'Back to world map':'Leave encounter'),'secondary'))+btn('close','Resume battle','gold')})
 },
 settingsMenu(back){
  this.returnSettings=back||this.returnSettings||'game'
  const scroll=this.page==='settings'?this.modal.querySelector('.dialog-body')?.scrollTop:0
  const s=this.settings
  const row=(i,k,body)=>`<div class="setting-row"><span>${ico(i,19)}${k}</span>${body}</div>`
  const toggle=k=>btn('switch:'+k,(s[k]?'On':'Off')+'<i></i>','switch '+(s[k]?'on':''),k+' '+(s[k]?'on':'off'))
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
   <div><div class="sound-mix" role="group" aria-label="Sound">
    ${row('Volume2','Sound',toggle('sound'))}${mixer}
    ${row('Volume2','Auto cries',toggle('autoCries'))}</div>
    ${row('Layers','Graphics',select('quality',['High','Balanced','Low'],s.quality))}
    ${row('Grid2x2','Show grid',toggle('grid'))}${row('Eye','Reduce motion',toggle('reduced'))}
    ${row('FastForward','Battle speed',select('speed',[.7,1,1.6,2.5],s.speed,['0.7×','1×','1.6×','2.5×']))}
    ${row('Award','Difficulty',select('difficulty',['Relaxed','Standard','Expert'],s.difficulty))}
    ${row('Ball','Choose after fainting',toggle('askNext'))}
    ${row('Ball','Auto Catch',select('autoCatch',catchModes,s.autoCatch))}
    <p>Off leaves expedition catches to you. Otherwise, Auto uses your balls for shinies and tracked Pokémon first. Unregistered adds missing Pokédex entries. All Wild includes duplicates. Auto pauses after ${throwLimit} misses per Pokémon.</p>
   </div>
   <div><h3>Keyboard</h3><p>Click a key to reassign it.</p>
    <div class="binds">${Object.entries(keys).map(([k,v])=>btn('bind:'+k,esc(v)+`<kbd>${this.keyPending===k?'…':this.key(k)}</kbd>`,'bind')).join('')}</div>
    ${btn('resetKeys',ico('RotateCcw',15)+'Reset keys','mini')}</div>
   </div>`,{width:800,cls:'game-settings',back:this.returnSettings,foot:btn('back','Done','gold')})
  if(scroll)this.modal.querySelector('.dialog-body').scrollTop=scroll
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
  if(this.front){
   const {entries,empty,saved}=this.titleSlots()
   this.importSlot=empty?.slot||saved?.slot||1
   const rows=entries.map(({slot:i,data:d,value})=>{
    const description=d?d.c.badges.length+' badges · '+d.c.caught.length+' caught · '+new Date(d.saved).toLocaleString():
     value==null?'Available for a new game.':'Export the original file to preserve it.'
    return `<div class="save-row"><div>${label('Slot '+pad(i)+(temporary.has(sKey(i))?' · Temporary':''))}<h3>${d?esc(d.b?.label||regions[d.c.region].town):value==null?'Empty':'Unreadable'}</h3>
      <p>${description}</p></div><div class="row">
      ${d?btn('continueSlot:'+i,'Load','mini'):''}
      ${value==null?'':btn('export:'+i,ico('Download',16)+'Export','mini')}
      ${btn('import:'+i,'Import','mini')}${btn('newGame:'+i,'New game','mini')}</div></div>`
   }).join('')
   this.dialog('saves','Save files',rows+'<input id="restore" type="file" accept="application/json,.json" data-opt="restore" hidden>'+
    '<p class="note">Choose a slot to import a backup or start over. You’ll be asked before an existing file is replaced.</p>',
    {back:'mainTitle',foot:btn('mainTitle','Main menu','secondary')})
   return
  }
  this.dialog('saves','Save files',[1,2,3].map(i=>{
   let d=getSlot(i)
   const here=i===this.slot,invalid=!d&&occupied(i),temp=temporary.has(sKey(i))
   return `<div class="save-row"><div>${label('Slot '+pad(i)+(here?' · Current':'')+(temp?' · Temporary':''))}<h3>${d?esc(d.b?.label||regions[d.c.region].town):invalid?'Unreadable':'Empty'}</h3><p>${d?d.c.badges.length+' badges · '+d.c.caught.length+' caught · '+new Date(d.saved).toLocaleString():invalid?'Export to preserve the original file.':''}</p></div>
    <div class="row">${d&&!here?btn('load:'+i,'Load','mini'):''}
    ${!here?btn('copy:'+i,'Save here','mini'):''}
    ${d||invalid?btn('export:'+i,ico('Download',16)+'Export','mini'):''}
    ${btn('newGame:'+i,'New game','mini')}</div></div>`
  }).join('')+`<input id="restore" type="file" accept="application/json,.json" data-opt="restore" hidden><p class="note">${!this.autosave?'Autosave is paused to preserve old files. Export this game or choose a slot to overwrite.':temporary.size?'Temporary saves last only until this tab closes. Export a backup before reloading or closing.':'Progress saves after every action. Export a backup to keep it when you move the game or switch browsers.'}</p>`,{back:'menu',foot:(!this.autosave?btn('exportCurrent','Export current game','gold'):'')+btn('import',ico('Upload',16)+'Import save','secondary')+btn('saveNow','Save now','gold')})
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
  if(['speed','difficulty','quality','autoCatch'].includes(k)){
   this.settings[k]=k==='speed'?+el.value:el.value
   if(k==='difficulty'&&this.b){
    this.b.difficulty=el.value
    if(this.ctx?.opening&&this.resume?.b)this.resume.b.difficulty=el.value
   }
   this.options();this.stage.resize();this.save()
  }else if(k==='restore'){
   const file=el.files[0];if(!file)return
   try{
    if(file.size>2000000)throw Error()
    const data=restoreSave(JSON.parse(await file.text()))
    if(!data)throw Error()
    const slot=this.front?this.importSlot:this.slot
    this.pendingLoad=data;this.confirm('Import this save?',(occupied(slot)?'Replace slot '+slot+' with':'Use slot '+slot+' for')+' the selected backup.','restoreSlot')
   }catch{this.toast('This file is not a valid Legends of the Wild save.')}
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
   case 'settings':this.settingsMenu(this.front?'mainTitle':this.page==='menu'?'menu':this.editor?'editorMenu':this.page==='world'?'world':'game');break
   case 'switch':this.settings[a]=!this.settings[a];this.options();this.settingsMenu();this.paint();this.audio.toggle();break
   case 'bind':this.keyPending=a;this.settingsMenu();break
   case 'resetKeys':this.settings.keys={};this.options();this.settingsMenu();this.paint();break
   case 'saveMenu':this.saveMenu();break
   case 'saveNow':if(!this.autosave){this.confirm('Replace the previous file?','The unreadable file in this slot will be replaced.','enableSave');break}this.toast(this.save()?'Saved to slot '+this.slot:'Temporary save only · Export before closing.');this.saveMenu();break
   case 'enableSave':this.autosave=true;this.save();this.saveMenu();break
   case 'load':this.slot=i;await this.load(getSlot(i));break
   case 'newGame':case 'copy':
    if(occupied(i))this.confirm('Replace slot '+i+'?','The previous progress in this slot will be replaced.','yesSlot:'+a+':'+cmd)
    else await this.extra('yesSlot',[a,cmd])
    break
   case 'yesSlot':if(args[1]==='newGame')await this.fresh(i);else{this.slot=i;this.autosave=true;this.save();this.saveMenu()}break
   case 'export':{
    const slot=getSlot(i)
    saveJSON('Wild-slot-'+i,slot?.towerReset?read(sKey(i)):slot||raw(sKey(i)))
    break
   }
   case 'exportCurrent':saveJSON('Wild-current',this.snapshot());break
   case 'import':if(this.front)this.importSlot=i;document.querySelector('#restore').click();break
   case 'restoreSlot':
    if(this.front)await this.enterGame(this.pendingLoad,this.importSlot)
    else await this.load(this.pendingLoad)
    this.pendingLoad=null;this.save();break
   default:return this.journey(cmd,args)
  }
  return true
 }
}

