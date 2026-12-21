import {communityOpen,leagueHint} from './access.js'
import {btn,ico,esc,label} from '../icons.js'
import {person} from '../portraits.js'
import {newCampaign} from '../campaign.js'
import {startAttempt,finishAttempt,getBook,mutate,currentAttempt,forfeitAttempt} from './records.js'
import {replay,summary} from './match.js'
import {cardId} from './codec.js'
import {requireRule,fixedParty,requireWin,prepared,companion,teamOK} from './design.js'
import {previewField} from './field-preview.js'
import {countText,goalText,resultPNG} from './cards.js'
import {objectiveDetail,editChallenge,challengeLink} from './builder.js'
import {orderPanel,partnerLine} from './teams.js'
import {lounge} from './profile.js'
import {sheet,section,intro,note,button,grid,band,placeholder,saveImage,mount,ownerName,badgeArt,put,monName,faceList} from './shell.js'

const visitTeam=s=>s.owner.order.map(i=>companion(s.owner.box[i]))
const activeTeam=s=>fixedParty(s.open.card)||s.chosen
const uniqueKey=()=>Array.from(crypto.getRandomValues(new Uint32Array(3)),v=>v.toString(36)).join('-')
function inspection(c,row,title){
 return '<details class="cl-squad"><summary>'+esc(title)+' · '+row.length+' Pokémon</summary>'+
  grid(prepared(c,row).map((m,i)=>section(partnerLine(m,i,c.active))).join(''))+'</details>'
}
export function prepareMatch(app,reset=false){
 const s=app.club
 requireRule(communityOpen(s?.owner),leagueHint)
 const {card:c,trial}=s.open,fixed=fixedParty(c)
 if(reset)s.chosen=fixed?null:visitTeam(s)
 const row=activeTeam(s)
 const name=c.author+' · '+c.strategy+' AI'
 const introText=band(person(c.portrait,67)+'<div>'+label(name)+'<h3>'+esc(c.map.name)+'</h3>'+
  note([c.weather,c.night?'Night':'Day',c.specialty==='Open'?'Open type':c.specialty+' specialist'].join(' · '))+'</div>'+
  (c.format==='Gym'?badgeArt(c.badge,68):''))+(c.opening?'<p class="cl-quote">'+esc(c.opening)+'</p>':'')
 const rules=objectiveDetail(c)+
  (c.format==='Gym'?note('Reward · '+c.badge.name+' community Badge'):'')+
  (trial?note('Creator test · No record or Badge. '+(requireWin(c)?'Win to unlock sharing.':'You can share this open team without a test win.')):'')+
  note('A separate match with local AI. No campaign XP, catches, items, money or reputation.')
 const own=c.blind&&fixed?note('Your supplied team will be revealed in battle.'):
  inspection(c,row,c.format==='Mirror'?'Mirrored team':fixed?'Supplied team':'Your team')
 const foe=c.blind?section(intro('Blind match','Defenders will be revealed in battle.')):inspection(c,c.team,'Defenders')
 const running=getBook(s.owner).active
 const rentals=!fixed&&!trial&&!running&&row.length===1
 const adjust=fixed?'':button('team:visit','Prepare team','Users')+
  (rentals?button('partner:visit:loan','Try a rental team','Ball'):'')
 const notice=running?section(intro('A match is already in progress','Resume it or end it before starting another challenge.')+
  band(button('resume','Resume','Play')+button('giveup','End match','LogOut'))):''
 sheet(app,'prepare',c.name,notice+section(introText)+placeholder('arena','Battlefield','cl-terrain')+rules+foe+own,
  {width:770,back:trial?'edit:'+s.editTab:'home',eyebrow:c.format+' · '+(trial?'Test battle':'Edition '+c.revision),
   foot:adjust+button('start',trial?'Start test':'Accept & battle','Play','gold',!!running)})
 mount(app,'arena',()=>previewField(c,s.chosen))
}
const savedKeys=['c','b','ctx','home','front','run','drafting','loadingDraft','editor','preview','resumeEditor','resume','craft','mapSelected','mapCamera','lastJourney','slot','slotVersion','autosave','tool','edHistory','edFuture','folded','mode','auto','isStory','acting','introduce','positions','frame','loadingHome','notice','kbd','ready','switchId','returnSettings','manual','foePick','versus','swapping','formation','target','passenger','hover','skill','back','autoThrows','matchUid','matchRead','aimSubject','noPositions','selected','skillIndex','paths','projection','actionMode','previewPath','modeSetup']
function remember(app){
 return Object.fromEntries(savedKeys.map(k=>[k,app[k]]))
}
// Keep the running journey in memory. Only commands against a fresh,
// deterministic battle go into the separate Community League record.
export async function startCommunity(app,resuming=false){
 const s=app.club
 if(app.clubMatch||app.acting||app.entering)return
 requireRule(communityOpen(s?.owner),leagueHint)
 const pending=resuming?getBook(s.owner).active:null
 if(resuming)requireRule(pending,'There is no match to resume.')
 const state=pending||{key:uniqueKey(),trial:!!s.open.trial,card:s.open.card,chosen:s.chosen,tape:[]}
 const {card,chosen,tape}=state
 requireRule((fixedParty(card)?chosen===null:teamOK(chosen))&&(!pending||pending.id===cardId(card)),'This match cannot be restored. End it from Community League.')
 const battle=replay(card,chosen,tape)
 if(!resuming)put(app,b=>startAttempt(b,card,state))
 app.clockTick?.()
 const origin=remember(app)
 const match=app.clubMatch={...state,origin,owner:s.owner,cursor:tape.length}
 app.entering=true
 clearTimeout(app.autoTimer)
 if(origin.front){
  app.setpiece?.dispose();app.setpiece=null
  document.getElementById('gateway').replaceChildren()
  document.body.classList.remove('in-opening')
 }
 app.c=newCampaign(battle.seed,activeTeam({open:{card},chosen})[0].id)
 app.c.trainer={...s.owner.trainer}
 app.c.caught=[...new Set((fixedParty(card)||chosen).map(m=>m.id))]
 app.c.seen=app.c.caught.slice()
 app.autosave=false;app.front=false;app.loadingHome=false;app.run=app.resume=app.loadingDraft=app.craft=null
 app.drafting=false;app.preview=null;app.passenger=null
 try{
  await app.start(battle,{kind:'community'})
 }catch(error){
  if(app.clubMatch===match)await returnFromMatch(app)
  throw error
 }finally{
  if(app.clubMatch===match)app.entering=false
 }
}
export function checkpoint(app){
 const m=app.clubMatch
 if(!m||m.finished||m.conflict)return false
 const result=mutate(m.owner,b=>{
  if(!currentAttempt(b.active,m))return false
  b.active.tape=m.tape.slice()
  return true
 })
 if(!result.result){
  m.conflict=true
  app.toast('Another tab changed this match. This copy will not overwrite it.',7000)
  return false
 }
 m.cursor=m.tape.length
 if(!result.stored&&!m.temp){m.temp=true;app.toast('Storage full. This match is kept in this tab only.',6200)}
 return result.stored
}
async function returnFromMatch(app){
 const {origin}=app.clubMatch
 app.clockTick?.()
 app.entering=true;clearTimeout(app.autoTimer)
 app.seq++
 app.stage.fxToken++
 app.stage.playing=false
 app.clubMatch=null
 Object.assign(app,origin)
 app.auto=false
 try{
  if(origin.front){await app.launch();return}
  app.modal.innerHTML='';app.page=''
  if(origin.editor){
   await app.enterEditor(origin.editor)
   Object.assign(app,origin)
   app.drawEditor()
  }else if(origin.home){
   app.autosave=false
   await app.stage.bind(origin.b)
   app.world()
   app.autosave=origin.autosave
  }else{
   app.autosave=false
   app.loadingHome=true
   await app.start(origin.b,origin.ctx)
   app.loadingHome=false;app.autosave=origin.autosave
   app.auto=false
   app.battleMusic()
  }
 }finally{app.entering=false}
}
function showResult(app){
 const s=app.club,{card:c,r,trial,award,personal,qr,why,conflict}=s.recent
 const won=r.outcome==='win'
 const report=band(person(c.portrait,61)+intro(c.author+' · '+c.strategy+' AI',won?c.victory:c.loss))+
  (why?note(why):'')+(conflict?note('A different tab changed this match. This result was not recorded.'):'')+
  (award?band(badgeArt(c.badge,70)+intro(c.badge.name+' Badge','Added to your community Badge case.')):'')+
  (personal?note('New personal best · '+countText(r.turns,'turn')):'')+
  (trial&&!conflict?note(won?'Test complete. This edition can now be shared.':'Test battle · Try another approach or adjust the draft.'):'')
 const controls=trial?button('returnDraft','Edit challenge','Brush')+(won&&!conflict?button('shareTest','Share','Download','gold'):''):
  button('again','Rematch','Repeat2')+button('saveResult','Save result','Download','gold')
 sheet(app,'outcome',won?'Victory':'Defeat',section(report)+placeholder('result','Match result')+
  groupSummary(r)+(!trial?band(qr?button('removeQR','Remove return QR','MinusCircle'):button('new:back','Create Challenge Me Back QR','PlusCircle'))+
   note(qr?'This result includes your return challenge.':'The result is a picture only. Create a new challenge to include a playable QR.'):''),
  {eyebrow:c.name,width:775,foot:button('home','Done','Check')+controls})
 mount(app,'result',()=>resultPNG(c,r,ownerName(app),award,qr))
}
function groupSummary(r){
 return section(intro('MVP · '+monName(r.mvp),r.mvp.damage+' damage · '+countText(r.mvp.kos,'knockout')+' · '+countText(r.turns,'total turn'))+
  note(countText(r.effective,'super-effective hit')+' · '+countText(r.combos,'coordinated hit'))+faceList(r.team.filter(v=>v.hp)))
}
export async function finishCommunity(app){
 const m=app.clubMatch,b=app.b
 if(!m||m.finished||!b.end)return
 m.finished=true
 const r=summary(b),s=app.club
 const win=!m.conflict&&put(app,book=>currentAttempt(book.active,m)&&finishAttempt(book,m.card,m.key,r)).result
 s.recent={card:m.card,chosen:m.chosen,r,trial:m.trial,award:!!win?.award,personal:!!win?.personal,conflict:!win,
  why:r.outcome==='win'?goalText(m.card):b.reason||'Your team fell.'}
 app.audio.setScene(r.outcome==='win'?'victory':'defeat',b.region)
 await returnFromMatch(app)
 showResult(app)
}
export function pauseCommunity(app){
 const m=app.clubMatch
 if(!m||m.finished)return
 app.auto=false
 clearTimeout(app.autoTimer)
 const c=m.card
 sheet(app,'pause',c.name,objectiveDetail(c)+band(btn('settings',ico('Settings',18)+'Settings','secondary')+
  btn('help',ico('CircleHelp',18)+'Field guide','secondary')+btn('oak',ico('BookMarked',18)+'Call Oak','secondary'))+
  note('Save & leave pauses the match on this device. Find it in Community League to resume.'),
  {width:625,eyebrow:(m.trial?'Creator test':'Community League')+' · Round '+app.b.round,back:null,
   foot:button('giveup','Forfeit','LogOut')+button('pause','Save & leave','Save')+btn('close','Resume','gold')})
}
export async function playAction(app,action){
 const s=app.club
 switch(action){
  case 'visitor':return prepareMatch(app,true)
  case 'prepare':return prepareMatch(app)
  case 'myTeam':return orderPanel(app,'visit')
  case 'start':return startCommunity(app)
  case 'resume':return startCommunity(app,true)
  case 'outcome':return showResult(app)
  case 'returnDraft':case 'shareTest':
   s.draft=structuredClone(s.recent.card);s.marker='0';keepTest(app)
   return action==='shareTest'?app.dispatch('club:share'):editChallenge(app)
  case 'again':{
   const {card,chosen}=s.recent
   s.open={card,trial:false};s.chosen=chosen
   return prepareMatch(app)
  }
  case 'saveResult':return saveImage(app,'result','Match-Result',s.recent.qr)
  case 'attach':
   requireRule(s.recent&&s.backCard&&s.share===challengeLink(app))
   s.recent.qr=s.share;s.backCard=false;return showResult(app)
  case 'removeQR':delete s.recent.qr;return showResult(app)
  case 'pauseMenu':return pauseCommunity(app)
  case 'giveup':{
   const pending=getBook(s.owner).active
   if(app.clubMatch&&!currentAttempt(pending,app.clubMatch)){
    await returnFromMatch(app)
    lounge(app)
    app.toast('The saved match changed in another tab. Your copy closed without a forfeit.',6500)
    return
   }
   if(!pending)return
   s.confirmed={key:pending.key,tape:pending.tape}
   return sheet(app,'giveup','End this match?',note(pending.trial?'Your draft stays saved. This test will end.':'This will count as a loss. Your campaign team stays unchanged.'),
    {width:470,back:app.clubMatch?'pauseMenu':'home',foot:button(app.clubMatch?'pauseMenu':'home','Cancel')+button('discard','End match','LogOut','gold')})
  }
  case 'discard':{
   const confirmation=s.confirmed
   delete s.confirmed
   const ended=put(app,b=>forfeitAttempt(b,confirmation)).result
   if(app.clubMatch)await returnFromMatch(app)
   if(!ended)app.toast('The saved match changed. Nothing was forfeited.',6000)
   return lounge(app)
  }
  case 'pause':
   if(!app.clubMatch||app.acting||app.b.end)return
   checkpoint(app)
   await returnFromMatch(app)
   return lounge(app)
 }
}
function keepTest(app){
 put(app,b=>{b.draft=app.club.draft})
}
