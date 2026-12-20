import {cast,catalogByKey} from '../story.js'
import {missionAt} from '../kanto/progress.js'
import {confirmationLine,deskLine} from './phone-stories.js'
import {esc,ico,label,btn} from '../icons.js'
import {person} from '../portraits.js'
import {landmarks} from '../kanto/atlas.js'
import {active} from '../combat.js'
import {checkIn} from '../kanto/check-in.js'
import {battleQuest} from '../kanto/battle-advice.js'
import {questGuide,questTitle,activeGuide} from '../kanto/mission-guide.js'
import {getBook} from './records.js'
import {canRoute,contactRequests,requestJob,followReferral,trackingJob,trackAgain,directory,refreshMessages,reply,rememberCall,pendingMessage,unread,markRead,invitationIndex,accepted,invitationPaused} from './contacts.js'
import {route,grid,sheet,button,note,section,intro,band,tabs,put} from './shell.js'

const options=app=>app.home?{}:{b:app.b,ctx:app.ctx,actor:active(app.b),topic:'Tactics'}
function placeButton(app,place,care=false){
 if(!place||!Object.hasOwn(landmarks,place))return ''
 const allowed=app.home&&canRoute(app.c,place)
 return allowed?button('locate:'+place,(care?'Center · ':'Map · ')+landmarks[place].name,care?'Heart':'MapPin','gold'):note(landmarks[place].name+' · '+(app.home?'Route unavailable':'View the route after battle'))
}
const subject=m=>m.outgoing?cast[m.id][1]:m.subject
function directoryPanel(app,tab){
 delete app.club.requestSource
 const c=app.c
 refreshMessages(c,app.settings?.calls,app.home===true)
 const b=getBook(c)
 const count=unread(c,b)
 const ids=directory(c)
 const list=b.messages.map((m,i)=>({m,i})).filter(({m})=>ids.includes(m.id)).reverse()
 const fresh=list.filter(({m})=>!m.read&&pendingMessage(c,m))
 tab??=fresh.length?'inbox':'people'
 const running=!app.home&&battleQuest(app.b,app.ctx)
 const summary=msg=>route('msg:'+msg.i,cast[msg.m.id][0],subject(msg.m),msg.m.id,
  msg.m.outgoing?'Called':running&&msg.m.mission===running.key?'In battle':invitationPaused(c,msg.m)?'On hold':!pendingMessage(c,msg.m)?'Closed':accepted(msg.m)?trackingJob(c,msg.m.mission)?'Tracking':'Accepted':msg.m.read&&msg.m.mission?'Open':msg.m.reply?'Replied':!msg.m.read?msg.m.call?'Incoming call':'New':'Day '+msg.m.day)
 const rows=tab==='people'?grid(ids.map(id=>route('call:'+id,cast[id][0],cast[id][1],id)).join('')):
  tab==='history'?list.map(summary).join(''):fresh.map(summary).join('')||section(intro('You’re all caught up','Find read messages and invitations in History.'))
 app.club.mailKeys=b.messages.map(m=>m.key)
 app.club.gearTab=tab
 const inbox=tab==='inbox'
 app.club.shownMail=inbox?new Set(fresh.map(({m})=>m.key)):null
 const contactsHint=tab==='people'&&app.home?note((ids.some(id=>contactRequests(c,id).length)?
  'Call to ask about available requests. ':'Call for advice. ')+'Quiet messages stay in History.'):''
 const explain=inbox?note((count?'Read invitations stay in History to accept later. ':'')+'Quiet updates are in History. Change call frequency in Settings.'):contactsHint
 const clear=inbox&&count?button('markRead','Mark all read','Check'):''

 sheet(app,'gear','Pokégear',tabs({people:'Contacts',inbox:count?'Inbox · '+count+' unread':'Inbox · 0',history:'History'},tab,'gear')+
  explain+'<div class="cl-stack">'+rows+'</div>',{eyebrow:'Kanto · Day '+c.day,back:app.club.directGear?'exit':'home',
   foot:clear+button('oak','Ask Professor Oak','BookMarked','gold')})
}
const messageBox=(id,title,text,reply)=>section(band(person(id,78)+'<div>'+label(cast[id][0])+'<h3>'+esc(title)+'</h3></div>')+
 '<p class="cl-quote">'+esc(text)+'</p>'+(reply?'<p class="cl-reply">'+ico('Check',18)+esc(reply)+'</p>':''),'cl-mail')
const topics=items=>items?.length?'<div class="cl-questions">'+items.map(([q,answer])=>
 '<details><summary>'+esc(q)+ico('ChevronDown',17)+'</summary><p>'+esc(answer)+'</p></details>').join('')+'</div>':''
function openMessage(app,i){
 const source=app.club.requestSource
 const {result:m}=put(app,b=>{
  const m=b.messages[i]
  if(!m||app.club.mailKeys?.[i]!==m.key)throw Error('Your messages changed. Open Pokégear again.')
  if(!m||!directory(app.c).includes(m.id))throw Error('This contact is unavailable.')
  m.read=true
  return m
 })
 app.club.reading=m.key
 const current=pendingMessage(app.c,m)
 const respond=!m.outgoing&&current&&!m.reply&&!accepted(m)&&!m.thanked
 const offer=app.home&&current&&m.mission&&!m.outgoing&&!accepted(m)
 const linked=m.also?.length?m.also.map(t=>section('<details><summary>Also from '+esc(cast[t.id][0])+' · Day '+t.day+'</summary><p>'+esc(t.text)+'</p></details>')).join(''):''
 const answer=accepted(m)&&m.thanked?'Thanks for the update! '+m.reply:m.reply
 const q=current&&m.mission?missionAt(app.c,catalogByKey[m.mission]):null
 const now=q&&!app.home&&battleQuest(app.b,app.ctx)?.key===q.key
 const plan=now?activeGuide(app.b):q&&app.home?'<div class="cl-questions"><details><summary>What’s the objective?'+ico('ChevronDown',17)+'</summary>'+label(checkIn(app.c,q)+' · Lv. '+q.level)+questGuide(app.c,q)+'</details></div>':''
 const response=m.mission&&accepted(m)&&confirmationLine(m.id,m.mission)
 const tracking=current&&app.home&&response&&trackingJob(app.c,m.mission)
 const resume=current&&app.home&&response&&!tracking
 const answerBack=response?'<p class="cl-confirmation" role="status">'+esc(cast[m.id][0])+' · '+esc(response)+
  (tracking?'<br><strong>Tracking in your Journal.</strong>':'')+'</p>':''
 const body=(now?plan+label('Original invitation'):'')+messageBox(m.id,subject(m),m.text,answer)+answerBack+topics(m.questions)+(now?'':plan)+linked+
  (!current?note(invitationPaused(app.c,m)?'Return to the map after your current challenge or choice to follow this invitation.':
   'This invitation is no longer active. Call again for a current assignment.'):'')+
  band(button('call:'+m.id,'Call '+cast[m.id][0],'UserRound')+(respond?button('reply:'+i,'Thank them','Check'):''))
 sheet(app,'msg',m.outgoing?'Call history':m.call?'Incoming call':'Message',body,
  {eyebrow:'Pokégear · Day '+m.day,back:source&&source.key===m.mission?'requests:'+source.id:'gear:'+app.club.gearTab,
   foot:(current?placeButton(app,m.place):'')+(offer?button('accept:'+i,'Accept & track','Flag','gold'):resume?button('trackAgain:'+i,'Track again','Flag','gold'):'')})
}
function call(app,id){
 // A call from a letter is a quick question. Return to that same letter
 // even if opening it just removed it from the unread list.
 const from=app.page==='club-msg'?app.club.reading:null
 if(!from)delete app.club.requestSource
 const {result:info,book}=put(app,b=>rememberCall(app.c,b,id,{...options(app),from}))
 if(!info)throw Error('That contact is unavailable.')
 const {job}=info
 app.club.mailKeys=book.messages.map(m=>m.key)
 const previous=from?app.club.mailKeys.indexOf(from):-1
 const i=job?invitationIndex(book,job.key,app.c):-1
 const extra=i>=0&&directory(app.c).includes(book.messages[i].id)&&pendingMessage(app.c,book.messages[i])?
  section(intro('Invitation · '+job.title,checkIn(app.c,job)+' · '+cast[book.messages[i].id][0])+
   button('msg:'+i,'View invitation','Flag')):''
 const jobs=app.home?contactRequests(app.c,id):[]
 const lead=jobs.length&&(!extra||jobs.length>1)?
  route('requests:'+id,boardTopic(id),jobs.length+' available · Ask about a request before you commit','BookMarked'):''
 sheet(app,'call',info.name,messageBox(id,info.role,info.text)+topics(info.questions)+lead+extra,{eyebrow:'Pokégear · On a call',
  back:previous>=0?'msg:'+previous:'gear:people',foot:(info.rescue?btn('rescueCall',ico('HeartPulse',17)+'Call Rescue','gold'):placeButton(app,info.place,info.care))+(id===0?button('oak','Advice & lessons','BookMarked','gold'):'')})
}
function boardTopic(id){
 if(id===0)return 'What could I research?'
 if(id===1)return 'Who’s looking for a match?'
 if(id===2)return 'Who needs a hand?'
 if(id===3)return 'Can I follow another lead?'
 if(id===12)return 'Any new projects?'
 if(id===13)return 'Who could use a little company?'
 return 'What’s happening around town?'
}
function requestsPanel(app,id){
 if(!app.home||!directory(app.c).includes(id))return
 const jobs=contactRequests(app.c,id)
 const last=app.club.requestSource
 delete app.club.requestSource
 const rows=jobs.map(q=>{
  const state=trackingJob(app.c,q.key)?'Tracking':q.gym?'Gym':q.org==='Research'?'Research':q.org==='Rescue'?'Rescue':q.org==='League'?'League':''
  return route('askJob:'+id+':'+q.key,q.title,landmarks[q.place].name+' · '+questTitle(app.c,q),
   q.org==='Research'?'BookMarked':q.org==='Rescue'?'Heart':'Flag',state)
 })
 const voice='<div class="cl-banner cl-desk">'+person(id,66)+'<div>'+label(cast[id][0])+'<p>'+esc(deskLine(id,jobs))+'</p></div></div>'
 const copy=rows.length?voice+grid(rows.join(''))+note('You can ask about any request. Your route changes only when you choose to follow one.'):
  section(intro('No open requests','Call again after your next discovery.'))
 sheet(app,'requests',boardTopic(id),copy,{eyebrow:'Pokégear · Available requests',back:'call:'+id})
 if(last?.id===id&&jobs.some(q=>q.key===last.key)){
  const body=app.modal.querySelector('.dialog-body')
  const row=body.querySelector('[data-act="club:askJob:'+id+':'+last.key+'"]')
  body.scrollTop=last.top
  row?.focus({preventScroll:true})
  // A tracked mission can rise to the top and the window may have rotated.
  row?.scrollIntoView({block:'nearest'})
 }
}
function askJob(app,id,key){
 if(!app.home||app.page!=='club-requests')return
 const {result,book}=put(app,b=>requestJob(app.c,b,id,key))
 if(!result){requestsPanel(app,id);return}
 app.club.requestSource={id,key,top:app.modal.querySelector('.dialog-body').scrollTop}
 if(!result.referral){
  app.club.mailKeys=book.messages.map(m=>m.key)
  return openMessage(app,result.index)
 }
 // Some local challenges have a trainer in town, not a phone contact.
 // Quote the actual request board and leave the phone directory alone.
 const q=result.q,tracked=trackingJob(app.c,q.key)
 sheet(app,'referral',q.title,messageBox(q.speaker,landmarks[q.place].name,q.details)+
  note(landmarks[q.place].name+' · Lv. '+q.level)+questGuide(app.c,q)+(tracked?note('Tracking in your Journal.'):''),{
  eyebrow:'Referred by '+cast[id][0],back:'requests:'+id,
  foot:placeButton(app,q.place)+(tracked?'':button('followJob:'+id+':'+q.key,'Follow in Journal','Flag'))})
}
export function gearAction(app,action,arg,key){
 if(!app.c?.trainer||app.front||app.clubMatch||app.editor)return
 switch(action){
  case 'gear':return directoryPanel(app,arg)
  case 'markRead':{
   if(app.page!=='club-gear'||app.club.gearTab!=='inbox'||!app.club.shownMail)return
   const {result:n}=put(app,b=>markRead(app.c,b,app.club.shownMail))
   directoryPanel(app,'inbox')
   if(n&&!app.club.warning)app.toast('Marked '+n+' message'+(n===1?'':'s')+' as read. Invitations stay in History.')
   return
  }
  case 'msg':return openMessage(app,+arg)
  case 'call':return call(app,+arg)
  case 'requests':return requestsPanel(app,+arg)
  case 'askJob':return askJob(app,+arg,key)
  case 'followJob':
   if(!app.home||app.page!=='club-referral')return
   if(followReferral(app.c,+arg,key))app.save()
   return requestsPanel(app,+arg)
  case 'trackAgain':{
   if(!app.home||app.page!=='club-msg')return
   const key=app.club.mailKeys?.[+arg],b=getBook(app.c)
   if(!key||key!==b.messages[+arg]?.key||!trackAgain(app.c,b,key))throw Error('That invitation has changed. Check your Pokégear.')
   app.save()
   return openMessage(app,+arg)
  }
  case 'accept':case 'reply':{
   const accept=action==='accept'
   if(accept&&!app.home)return
   const key=app.club.mailKeys?.[+arg]
   const {result:ok}=put(app,b=>key&&key===b.messages[+arg]?.key&&reply(app.c,b,key,accept))
   if(!ok)throw Error('That invitation has changed. Check your Pokégear.')
   if(accept)app.save()
   return openMessage(app,+arg)
  }
  case 'locate':
   if(app.home&&canRoute(app.c,arg))app.world(arg,true)
   return
  case 'oak':return app.oak()
 }
}
