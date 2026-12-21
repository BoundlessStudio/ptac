import {communityOpen,hasTrainer,leagueHint,lessonCount,playerName} from './access.js'
import {artFace,esc,ico,btn} from '../icons.js'
import {startClock,bookKey} from './records.js'
import {prefix} from './codec.js'
import {openCard} from './match.js'
import {lounge,profileAction,styleChanged} from './profile.js'
import {gearAction} from './gear-ui.js'
import {nextPartner,monChanged} from './teams.js'
import {buildAction,builderChanged} from './builder.js'
import {playAction,pauseCommunity,prepareMatch} from './play.js'
import {importImage,scanPixels} from './png.js'
import {button,note,section,grid,band,sheet,alertLine,badgeArt,intro} from './shell.js'

function stopScan(app){
 const v=app.scanning
 if(!v)return
 app.scanning=null
 clearTimeout(v.timer)
 v.stream?.getTracks().forEach(t=>t.stop())
 if(v.video)v.video.srcObject=null
}
function problem(app,error){
 const msg=error?.message||'This card could not be read. Try a complete link or the original image.'
 if(app.page==='club-import'){
  const el=app.modal.querySelector('.cl-import-status')
  if(el){el.textContent=msg;return}
 }
 if(app.page?.startsWith('club-')){
  const body=app.modal.querySelector('.dialog-body')
  body.querySelector('.cl-error')?.remove()
  body.insertAdjacentHTML('afterbegin','<div class="cl-error">'+alertLine(msg)+'</div>')
  body.scrollTop=0
  return
 }
 app.toast(msg,5800)
}
function importer(app,msg=''){
 stopScan(app)
 const upload=`<div class="cl-drop">${ico('Upload',32)}<b>Open a Challenge Card</b><span>Drop or paste a PNG, or choose an image from your gallery.</span>
  <input data-club="file" type="file" accept="image/png,image/jpeg,image/webp" aria-label="Challenge Card image" hidden>
  ${button('file','Choose image','Upload','gold')}</div>`
 const scan=`<div class="cl-drop">${ico('Focus',32)}<b>Scan a QR code</b><span>Point your camera at a friend’s Challenge Card.</span>
  ${button('scan','Use camera','Focus')}</div>`
 sheet(app,'import','Open Challenge','<div class="cl-import-status" role="alert">'+esc(msg)+'</div>'+grid(upload+scan)+
  section('<label class="cl-field"><span>Challenge link</span><textarea rows="2" data-club="paste" maxlength="2192" placeholder="'+prefix+'…" spellcheck="false"></textarea></label>'+
   band(button('read','Preview challenge','Play','gold')))+
  note('Images and video are checked on this device. A Trainer Card is just a profile. Use a Challenge Card to play.'),
  {width:742})
}
function locked(app,c,saved,back){
 const known=hasTrainer(c),count=lessonCount(c)
 const waiting=location.hash.startsWith('#c=')
 // Validate the same card as the playable preview. Do not start a club,
 // read another trainer’s records or reveal a blind lineup while locked.
 let card,invite=''
 if(waiting){
  try{
   card=openCard(prefix+location.hash.slice(3)).card
   const gym=card.format==='Gym'
   invite=section(band((gym?badgeArt(card.badge,66):ico('Swords',34))+
    intro(card.author+' · '+card.map.name,gym?'Win the '+card.badge.name+' Badge':card.format+' · Local AI')))
  }catch{invite=alertLine('This invitation could not be read. Ask for the complete Challenge Card link.')}
 }
 const next=app.front?btn(saved?'continueSlot:'+saved.slot:'firstGame',saved?'Continue journey':card?'Start journey':'New game','gold'):''
 const portrait=known?artFace(c.trainer.first,50):ico('Lock',30)
 const progress=known?'<span>'+count+' of 4 lessons complete</span><span class="cl-steps" aria-hidden="true">'+
  Array.from({length:4},(_,n)=>'<i'+(n<count?' class="done"':'')+'></i>').join('')+'</span>':''
 const banner='<div class="cl-banner cl-unlock">'+portrait+'<div><b>'+esc(known?playerName(c):'Start a journey in Pallet Town')+'</b>'+progress+'</div></div>'
 app.dialog('leagueLocked',card?.name||'Community League',invite+banner+
  '<p>'+(card?(known?'Finish Oak’s lessons to take on this challenge.':'Create your trainer and learn to battle with Professor Oak first.'):leagueHint)+'</p>'+
  note(card?'Your challenge link will be waiting when you reach the Kanto map.':'Your challenges and community Badges stay with your trainer.'),
  {label:card?'Community League · Invitation':'Locked',cls:'cl-panel',width:card?580:510,back,
   foot:btn(back,app.front?'Main menu':'Back','secondary')+next})
}
function enter(app,what,quiet=false){
 // The title always uses Continue's slot. Never borrow a different trainer
 // just because that save is further along.
 const saved=app.front?app.titleSlots().saved:null
 const c=app.front?saved?.data?.c:app.c
 const back=app.page==='modes'?'modes':app.front?'mainTitle':app.editor?'editorMenu':app.page==='trainer'?'trainerReturn':app.page==='world'?'world':app.page==='leagueDesk'?'leagueDesk':'menu'
 const gear=what==='gear'
 if(gear&&(app.front||app.editor||!hasTrainer(c)))return false
 if(!gear&&!communityOpen(c)){
  if(!quiet)locked(app,c,saved,back)
  return false
 }
 const path=bookKey(c),old=app.club
 app.club={owner:c,path,back,recent:old?.path===path?old.recent:null,
  fromTitle:!!app.front,fromTrainer:app.page==='trainer',directGear:gear,marker:'0'}
 return true
}
function currentSession(app){
 const s=app.club
 if(!s)return false
 if(app.clubMatch)return s.owner===app.clubMatch.owner
 return app.front?s.fromTitle:s.owner===app.c
}
function accept(app,link){
 stopScan(app)
 const {card}=openCard(link)
 app.club.open={card,trial:false}
 prepareMatch(app,true)
}
async function upload(app,file){
 if(!file||app.page!=='club-import')return
 const current=app.modal.firstElementChild
 current.querySelector('.cl-import-status').textContent='Checking the image…'
 try{
  const link=await importImage(file)
  if(current.isConnected)accept(app,link)
 }catch(error){if(current.isConnected)problem(app,error)}
}
async function camera(app){
 stopScan(app)
 if(!navigator.mediaDevices?.getUserMedia)return importer(app,'Camera unavailable. Choose an image from your gallery or paste a challenge link.')
 sheet(app,'scan','Scan a Challenge Card',section('<video playsinline muted class="cl-camera" aria-label="Camera preview"></video>'+
  note('Center the entire QR in the view. Your camera switches off when you leave this screen.')),
  {width:610,back:'import',foot:button('import','Stop camera','X')})
 const video=app.modal.querySelector('video')
 const state=app.scanning={video}
 try{
  const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280}},audio:false})
  if(app.scanning!==state||!video.isConnected){stream.getTracks().forEach(t=>t.stop());return}
  video.srcObject=state.stream=stream
  await video.play()
  const attempt=()=>{
   if(app.scanning!==state)return
   if(!video.isConnected||document.hidden){stopScan(app);return}
   try{
    const code=scanPixels(video)
    if(code){accept(app,code);return}
   }catch(e){importer(app,e.message);return}
   state.timer=setTimeout(attempt,300)
  }
  attempt()
 }catch{
  if(app.scanning===state)importer(app,'Camera access unavailable. Choose an image or paste a link instead.')
 }
}
function fromLink(app,quiet=false){
 if(!location.hash.startsWith('#c='))return
 if(app.page==='newVersion'||app.entering||app.clubMatch||app.acting||!['title','world','menu','modes','club-home','club-import'].includes(app.page))return
 // Keep the URL intact while locked, including across a reload.
 if(!enter(app,'import',quiet))return
 readLink(app)
}
function readLink(app){
 const link=prefix+location.hash.slice(3)
 try{accept(app,link)}catch(error){importer(app,error.message)}
 try{history.replaceState(history.state,'',location.pathname+location.search)}catch{}
}
export function installClub(app){
 startClock(app)
 app.openChallengeHash=quiet=>fromLink(app,quiet===true)
 fromLink(app)
 window.addEventListener('hashchange',app.openChallengeHash)
 window.addEventListener('pagehide',()=>stopScan(app))
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)stopScan(app)
  else if(app.page==='club-scan'&&!app.scanning)importer(app,'Camera stopped when you left the game. Start it again to scan.')
 })
 const change=(e,typing)=>{
  const el=e.target
  if(!el.dataset.club||!app.modal.contains(el)||!currentSession(app)||!communityOpen(app.club.owner))return
  const [k,v,i]=el.dataset.club.split(':')
  try{
   if(k==='file'&&!typing){upload(app,el.files[0]);el.value='';return}
   if(typing!==(el.type==='text'))return
   const value=el.type==='checkbox'?el.checked:el.value
   if(k==='profile')styleChanged(app,v,value)
   if(k==='card'||k==='badge')builderChanged(app,k,v,value,typing)
   if(k==='mon')monChanged(app,v,i,value)
  }catch(error){problem(app,error)}
 }
 app.modal.addEventListener('change',e=>change(e,false))
 app.modal.addEventListener('input',e=>change(e,true))
 // Native details toggles cover mouse, touch and keyboard. Move only if
 // the answer is clipped, leaving focus on the question for the next key.
 app.modal.addEventListener('toggle',e=>{
  const row=e.target
  if(!row.matches('.cl-questions details[open]'))return
  const box=row.closest('.dialog-body').getBoundingClientRect(),r=row.getBoundingClientRect()
  if(r.top>=box.top&&r.bottom<=box.bottom)return
  row.scrollIntoView({block:r.height>box.height?'start':'nearest',inline:'nearest',
   behavior:app.settings?.reduced?'auto':'smooth'})
 },true)
 document.addEventListener('dragover',e=>{
  if(app.page==='club-import'){e.preventDefault();e.dataTransfer.dropEffect='copy'}
 })
 document.addEventListener('drop',e=>{
  if(app.page!=='club-import')return
  e.preventDefault()
  upload(app,e.dataTransfer.files[0])
 })
 document.addEventListener('paste',e=>{
  if(app.page!=='club-import'||!e.clipboardData)return
  const file=e.clipboardData.files[0]
  if(file){e.preventDefault();upload(app,file);return}
  const link=e.clipboardData.getData('text/plain').trim()
  if(!link.startsWith(prefix))return
  e.preventDefault()
  try{accept(app,link)}catch(error){problem(app,error)}
 })
}
export async function handleClub(app,args){
 let [action,arg,i,j]=args
 try{
  if(app.clubMatch&&!['pause','pauseMenu','giveup','discard'].includes(action))return
  if(app.acting||app.entering)return
  if(action==='enter'){
   if(app.page==='leagueDesk'?arg!=='gear':!['menu','modes','trainer','world','editorMenu'].includes(app.page))return
   if(arg==='home'&&app.page!=='modes')return
   if(!enter(app,arg))return
   if(arg==='home'&&location.hash.startsWith('#c='))return readLink(app)
   action=arg;arg=i
  }else if(!app.clubMatch&&!app.page?.startsWith('club-'))return
  if(!currentSession(app))return
  // Pokégear shares contact history with the profile. It stays available
  // during Oak's lessons without exposing any of the League commands.
  if(action!=='exit'&&!communityOpen(app.club.owner)){
   if(app.club.directGear)return gearAction(app,action,arg,i)
   return
  }
  if(action!=='scan')stopScan(app)
  switch(action){
   case 'exit':return await app.dispatch(app.club.back)
   case 'home':return lounge(app)
   case 'import':return importer(app)
   case 'file':return app.modal.querySelector('[data-club="file"]').click()
   case 'read':return accept(app,app.modal.querySelector('[data-club="paste"]').value)
   case 'scan':return await camera(app)
   case 'profile':case 'feature':case 'pin':case 'saveProfile':case 'records':return await profileAction(app,action,arg,i)
   case 'gear':case 'call':case 'markRead':case 'msg':case 'accept':case 'reply':case 'locate':case 'oak':
   case 'requests':case 'askJob':case 'followJob':case 'trackAgain':return gearAction(app,action,arg,i)
   case 'team':case 'partner':case 'mon':case 'savePartner':return nextPartner(app,action,arg,i,j)
   case 'new':case 'replace':case 'draft':case 'edit':case 'useMap':case 'marker':case 'clearStarts':case 'tile':
   case 'test':case 'share':case 'copy':case 'saveChallenge':return await buildAction(app,action,arg)
   default:return await playAction(app,action)
  }
 }catch(error){problem(app,error)}
}
export function matchGuard(app,cmd){
 if(!app.clubMatch)return false
 if(cmd==='menu'){
  if(!app.acting&&!app.b.replacement)pauseCommunity(app)
  return true
 }
 return ['retire','finishMode','modes','world','returnTitle','leave','gameMode','editor','riverLesson','saveMenu','snap','party','storage','trainer','trainerReturn','leagueDesk','openDraft','restart','mainTitle'].includes(cmd)
}
