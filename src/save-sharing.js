import {btn,esc,ico,label,pad} from './icons.js'
import {drawQR} from './community/png.js'
import {saveSlots,sameSave} from './save-slots.js'
import {slotEntry,saveTitle,progressText,storeTransfer} from './save-files.js'
import {createTransfer,openTransfer,removeTransfer,linkToken,sharingSupported} from './save-transfer.js'

const action=(id,text,style='secondary')=>btn('saveLink:'+id,text,style)
const cancel=action('close','Cancel')
const summary=d=>`<div class="transfer-summary">${ico('Save',22)}<div><h3>${esc(saveTitle(d))}</h3><p>${esc(progressText(d))}</p></div></div>`
const status='<p class="transfer-status" role="status"></p>'
function showStatus(app,text){
 const line=app.modal.querySelector('.transfer-status')
 line.textContent=text
 line.scrollIntoView({block:'nearest'})
}

function dialog(app,title,body,foot,options={}){
 app.dialog(app.saveTransfer.receiving?'receiveSave':'shareSave',title,body+status,
  {back:'saveLink:close',cls:'save-transfer',width:500,foot,...options})
}

function clearTransfer(app){
 const state=app.saveTransfer
 state?.controller?.abort()
 app.saveTransfer=null
 if(state?.receiving&&state.hash===location.hash){
  try{history.replaceState(history.state,'',location.pathname+location.search)}catch{}
 }
}

function prepare(app,slot){
 if(app.page!=='saves'||!saveSlots.includes(slot)||!sharingSupported())return
 const entry=slotEntry(slot)
 if(!entry.data){app.saveMenu();app.toast('This save is no longer available.');return}
 app.saveTransfer={entry,scroll:app.modal.querySelector('.dialog-body').scrollTop}
 dialog(app,'Share a save',summary(entry.data)+
  '<p>Create an encrypted copy on the server. The link works for up to 24 hours. Open it on your other device and enter the separate code to choose a slot.</p>'+
  '<p class="transfer-hint">Your original stays here. Later progress and Community League records stay on this device.</p>',
  cancel+action('create','Create link','gold'),{label:'Slot '+pad(slot)})
}

function linkReady(app,state){
 const {link,code,expires}=state.sent
 const expiry=new Date(expires).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
 const share=typeof navigator.share==='function'?action('share','Share link','gold'):''
 dialog(app,'Transfer your save',`<div class="transfer-send">
   <canvas width="360" height="360" aria-label="QR code for the save link"></canvas>
   <div><p>Scan with your other device or send the link. Enter this code there.</p>
    <div class="transfer-digits">${label('Transfer code')}<strong>${code.slice(0,3)} ${code.slice(3)}</strong></div>
    ${action('code','Copy code','mini')}</div>
   </div>
   <input readonly aria-label="Save link" value="${esc(link)}" class="transfer-url">
   <div class="transfer-expiry"><p class="transfer-hint">Send the code separately. The link expires ${esc(expiry)} or after import.</p>
    ${action('revoke','Disable link','mini')}</div>`,
  action('close','Done')+action('copy','Copy link',share?'secondary':'gold')+share,
  {label:'Slot '+pad(state.entry.slot)+' · '+saveTitle(state.entry.data)})
 const canvas=app.modal.querySelector('canvas')
 drawQR(canvas.getContext('2d'),link,0,0,canvas.width)
 const input=app.modal.querySelector('.transfer-url')
 input.addEventListener('click',()=>input.select())
}

// Opening a link is read-only. Never interrupt a battle, lesson or new-game
// introduction. An outstanding link is picked up on return to the title.
export function openSaveLink(app){
 const hash=location.hash
 if(app.saveTransfer?.receiving&&app.saveTransfer.hash!==hash){
  clearTransfer(app)
  app.mainTitle()
  return
 }
 if(!hash.startsWith('#save=')||app.page==='newVersion'||app.entering)return
 if(!app.front||!['title','saves','modes'].includes(app.page)){
  app.toast('Return to the main menu to open this save link.',6000)
  return
 }
 const token=linkToken(hash)
 app.saveTransfer={receiving:true,token,hash}
 if(!token||!sharingSupported()){
  const why=token?'Open this link in a current browser on the secure game site.':'This link is incomplete. Copy the full link from the other device.'
  dialog(app,'Can’t open save link','<p>'+why+'</p>',action('close','Main menu','gold'))
  return
 }
 dialog(app,'Open shared save',`<p>Enter the six-digit code shown on the device that created the link.</p>
  <label class="transfer-input">Transfer code
   <input id="transfer-code" type="text" autocomplete="one-time-code" inputmode="numeric" enterkeyhint="go"
    maxlength="12" placeholder="000 000" spellcheck="false" aria-describedby="transfer-help">
  </label><p id="transfer-help" class="transfer-hint">Use the browser where you play. You’ll choose a slot next. Nothing changes until you confirm.</p>`,
  cancel+action('unlock',ico('KeyRound',18)+'Unlock save','gold'))
 const input=app.modal.querySelector('#transfer-code')
 input.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.repeat&&!e.isComposing){
   e.preventDefault()
   app.modal.querySelector('[data-act="saveLink:unlock"]')?.click()
  }
 })
 input.focus({preventScroll:true})
}

function chooseSlot(app,state,message=''){
 state.destination=null
 state.entries=saveSlots.map(slotEntry)
 const choices=state.entries.map(({slot,data,value})=>{
  const full=value!=null
  const name=data?saveTitle(data):full?'Unreadable save':'Empty'
  return action('pick:'+slot,`<span>${label('Slot '+pad(slot))}<b>${esc(name)}</b></span>${ico(full?'Save':'Plus',18)}`,
   'transfer-slot'+(full?' occupied':''))
 }).join('')
 dialog(app,'Choose a save slot',summary(state.received.save)+
  (message?'<p class="transfer-warning" role="alert">'+esc(message)+'</p>':'')+
  '<p>Choose where to save this copy on this device.</p><div class="transfer-slots">'+choices+'</div>',
  cancel,{width:610})
}

function confirmSlot(app,state,slot){
 const dest=state.entries.find(entry=>entry.slot===slot)
 if(!dest)return
 if(!sameSave(dest.value,slotEntry(slot).value))return chooseSlot(app,state,'This slot changed. Review the updated slots and choose again.')
 state.destination=dest
 const full=dest.value!=null
 const warning=full?'<p class="transfer-warning">This will replace '+esc(dest.data?saveTitle(dest.data)+' ('+progressText(dest.data)+')':'the unreadable save')+'. This can’t be undone.</p>':''
 dialog(app,(full?'Replace':'Use')+' slot '+pad(slot)+'?',summary(state.received.save)+warning+
  '<p>Import this copy and continue playing here. The original device keeps its save.</p>',
  action('choose','Choose another slot')+action('import',full?'Replace and play':'Import and play',full?'danger':'gold'),{back:'saveLink:choose'})
}

async function copyFrom(app,state,what){
 const text=state.sent[what]
 try{
  await navigator.clipboard.writeText(text)
  if(app.saveTransfer===state)showStatus(app,what==='link'?'Link copied. Send the code separately.':'Code copied.')
 }catch{
  if(app.saveTransfer!==state)return
  if(what==='link'){
   const input=app.modal.querySelector('.transfer-url')
   input.focus();input.select()
  }
  showStatus(app,'Automatic copying is unavailable. Select and copy the '+what+' here.')
 }
}

export async function saveLinkAction(app,[cmd,arg]){
 if(cmd==='prepare')return prepare(app,Number(arg))
 const state=app.saveTransfer
 if(!state||!['shareSave','receiveSave'].includes(app.page))return
 if(cmd==='close'){
  clearTransfer(app)
  if(state.receiving)return app.mainTitle()
  app.saveMenu()
  app.modal.querySelector('.dialog-body').scrollTop=state.scroll
  return
 }
 if(state.controller)return
 if(cmd==='copy'||cmd==='code')return copyFrom(app,state,cmd==='copy'?'link':'code')
 if(cmd==='share'){
  try{await navigator.share({title:'Pokémon Tactics save',url:state.sent.link})}
  catch(error){if(error.name!=='AbortError'&&app.saveTransfer===state)showStatus(app,'Sharing is unavailable. Use Copy link instead.')}
  return
 }
 if(cmd==='choose')return chooseSlot(app,state)
 if(cmd==='pick')return confirmSlot(app,state,Number(arg))
 if(cmd==='import'&&state.destination){
  const {save,access}=state.received
  let stamp
  try{stamp=storeTransfer(state.destination,save)}
  catch(error){return chooseSlot(app,state,error.message)}
  clearTransfer(app)
  // Keep the link usable through cancellation, storage failure or a changed
  // slot. Only retire it once a durable local copy exists.
  const removed=removeTransfer(access).then(()=>true,()=>false)
  await app.enterGame(save,stamp.slot,false,stamp)
  if(!await removed)app.toast('Imported. Couldn’t disable the link. It still expires within 24 hours.',7000)
  return
 }
 const button=app.modal.querySelector('[data-act="saveLink:'+cmd+'"]')
 if(!button)return
 const {signal}=state.controller=new AbortController()
 button.disabled=true
 try{
  if(cmd==='create'){
   showStatus(app,'Creating your link…')
   const sent=await createTransfer(state.entry.data,signal)
   if(signal.aborted)return
   state.sent=sent
   linkReady(app,state)
  }else if(cmd==='unlock'){
   showStatus(app,'Checking the code…')
   const received=await openTransfer(state.token,app.modal.querySelector('#transfer-code').value,signal)
   if(signal.aborted)return
   state.received=received
   chooseSlot(app,state)
  }else if(cmd==='revoke'){
   showStatus(app,'Disabling the link…')
   await removeTransfer(state.sent.access,signal)
   if(signal.aborted)return
   clearTransfer(app)
   app.saveMenu()
   app.toast('Save link disabled.')
  }
 }catch(error){
  if(signal.aborted)return
  showStatus(app,error.message)
  app.modal.querySelector('#transfer-code')?.select()
 }finally{
  button.disabled=false
  state.controller=null
 }
}
