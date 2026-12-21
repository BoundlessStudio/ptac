import {invitationLine,talkWith,questions} from './conversation.js'
import {catalogByKey,cast,complete,requests,storyline} from '../story.js'
import {gyms,unmet,pendingChoice,worldOpen,missionAt,investigation,currentStep} from '../kanto/progress.js'
import {landmarks,gymPlaces} from '../kanto/atlas.js'
import {travelPlan,access} from '../kanto/travel.js'
import {adviceFor} from '../kanto/advice.js'
import {species} from '../roster.js'
import {pausedStep} from '../kanto/check-in.js'
import {fieldTalk} from './field-talk.js'
import {teamNow,joyCall} from './team-call.js'
import {collectionLimit} from '../capacity.js'
import {getBook,putBook} from './records.js'
import {signals,silphCase} from '../kanto/silph.js'
import {paceCalls} from './call-frequency.js'

const jobs=[...storyline,...requests]
const rivals=['west','riverside','ship','farewell','lift','summit']
export function directory(c){
 const result=[0,1]
 if(!worldOpen(c))return result
 result.push(2,3)
 if(complete(c,'network')||c.visited.includes('bill'))result.push(12)
 if(complete(c,'fuji'))result.push(13)
 for(const g of gyms)if(c.badges.includes(g.id)||complete(c,'coach'+g.id))result.push(4+g.id)
 return result
}
export function canRoute(c,place){
 if(!Object.hasOwn(landmarks,place)||c.league||c.puzzle||pendingChoice(c)||!worldOpen(c))return false
 if(c.place===place)return true
 return !access(c,place)&&!!travelPlan(c,place).to
}
function contactJobs(c,id,includeLeads=false){
 if(!directory(c).includes(id)||c.league||c.puzzle||pendingChoice(c)||!worldOpen(c))return []
 // Resolve the owner before filtering. Silph’s request keeps its key but
 // the commitment replaces Bill’s placeholder, even when calling back.
 const options=jobs.map(q=>q.key==='silphTest'&&c.commitment?silphCase(q,c.commitment):q).filter(q=>{
  if(q.tutorial&&q.key!=='forestClinic')return false
  // A referral is something the player asks for. It never starts a call,
  // replaces a personal invitation or pretends that a Leader runs the shop.
  if(includeLeads&&referredBy(c,q,id))return true
  if(id>=4&&id<=11)return ['gym','mentor','rematch'].some(prefix=>q.key===prefix+(id-4))
  if(id===3)return q.rocket&&!rivals.includes(q.key)||q.talk?.[0]?.[0]===3||['fossils','bridge','harbor','escapees','intercept'].includes(q.key)
  if(id===1)return rivals.includes(q.key)
  return q.talk?.[0]?.[0]===id
 })
 const weight=q=>q.key===c.focus?9:q.place===c.place?4:c.visited.includes(q.place)?2:0
 return options.sort((a,b)=>weight(b)-weight(a))
}
function referredBy(c,q,id){
 if(id>=4&&id<=11)return q.local===gymPlaces[id-4]||id===9&&['spar','spar2'].includes(q.key)
 if(id===13)return q.local==='lavender'
 if(q.key==='silphTest')return id===12||id===1&&q.org==='League'
 if(id===12)return q.key==='eevee0'
 if(id===1)return q.local&&q.org==='League'&&(q.place==='pallet'||q.place==='viridian'||c.visited.includes(q.place))||
   ['spar','spar2','advanced'].includes(q.key)
 return false
}
export function currentInvitation(c,id){
 const q=contactJobs(c,id).find(q=>!unmet(c,q)&&canRoute(c,q.place))
 return q&&missionAt(c,q)
}
export function contactRequests(c,id){
 const reachable=new Map()
 return contactJobs(c,id,true).filter(q=>{
  if(unmet(c,q))return false
  if(!reachable.has(q.place))reachable.set(q.place,canRoute(c,q.place))
  return reachable.get(q.place)
 }).map(q=>missionAt(c,q))
}
// Re-read availability at the point of selection. A completed errand
// or a pending choice can invalidate an already open list.
export function requestJob(c,b,id,key){
 const q=contactRequests(c,id).find(item=>item.key===key)
 if(!q)return
 const owner=primarySender(q)
 if(!directory(c).includes(owner))return {q,referral:true}
 consolidate(b)
 // contactRequests already checked the current mission, branch and route.
 // Reuse the original letter or return the exact position just inserted.
 const index=invitationIndex(b,key,c)
 if(index!==-1)return {q,index}
 return {q,index:b.messages.push(letterFor(c,q,owner,true))-1}
}
// A journey to the same place still advances this job. A different
// destination temporarily takes priority on the map.
export const trackingJob=(c,key)=>!!key&&key===c.focus&&(!c.destination||catalogByKey[key]?.place===c.destination)
export function followReferral(c,id,key){
 const q=contactRequests(c,id).find(item=>item.key===key)
 if(!q||directory(c).includes(primarySender(q))||trackingJob(c,key))return false
 c.focus=q.key
 delete c.destination
 return true
}
export function callInfo(c,id,options={},request){
 if(!directory(c).includes(id))return
 const party=teamNow(c,options)
 const identity={id,name:cast[id][0],role:cast[id][1]}
 if(options.b?.units){
  const tip=id===0?adviceFor(c,options.topic||'Tactics',options).text:''
  return {...identity,...fieldTalk(c,id,party,options,tip)}
 }
 // Before the starter is picked the preview team belongs to the lab.
 if(!c.trainer&&id===0)return {...identity,text:'Come choose your first partner in my lab in Pallet Town!',
  questions:[['Can I take a look first?', 'Of course! Compare their types and moves before you pick one.']]}
 const pause=pausedStep(c)
 if(pause){
  const leader=id>=4&&id<=11&&c.badges.includes(id-4)
  return {...identity,text:(leader?'You’ve earned my '+gyms[id-4].badge+' Badge. ':'')+pause,questions:[]}
 }
 const job=request||currentInvitation(c,id)
 const contact={...identity,job,place:job?.place}
 if(request?.key==='silphTest'){
  contact.text=request.details
 }else if(id===0&&request){
  contact.text=request.details
 }else if(id===0){
  const advice=adviceFor(c,options.topic||'Journey',options)
  contact.text=advice.text
  contact.place=advice.gyms?undefined:advice.place||advice.q?.place||contact.place
 }else if(id===1){
  contact.text=talkWith(c,id,job)
  if(!job&&worldOpen(c)&&!c.league){
   if(c.ending||complete(c,'summit'))contact.place='indigo'
   else if(complete(c,'farewell')&&!complete(c,'lift'))contact.place=investigation(c).missing[0]?.place
   else if(c.badges.length===8)contact.place=currentStep({...c,focus:undefined})?.place
  }
 }else if(id===2){
  contact.care=!!party.hurt
  contact.rescue=party.rescue
  contact.place=party.center?(party.hurt?party.center.id:job?.place||party.center.id):undefined
  contact.text=joyCall(c,party)
 }else if(id===3){
  contact.text=talkWith(c,id,job)
 }else if(id===12){
  const free=collectionLimit-c.box.length
  contact.text=(request?.details||talkWith(c,id,job))+(free?' You have room for '+free+' more Pokémon.':' Your PC is full. Make room before your next catch.')
 }else if(id===13){
  const lowest=party.group.map(v=>v.m).sort((a,b)=>a.bond-b.bond)[0]
  contact.text=(lowest.nickname||species[lowest.id].name)+' has '+lowest.bond+' friendship.'
  contact.place=request?.place||'lavender'
 }else{
  contact.place=gymPlaces[id-4]
  contact.text=talkWith(c,id,job)
 }
 if(id===0&&(!options.topic||options.topic==='Journey')&&!options.b&&[25,50,100,151].includes(c.caught.length))contact.text+=' '+talkWith(c,id,job)
 if(id===2&&!party.live&&!c.league&&(!party.hurt||request)&&request?.key!=='silphTest')contact.text+=' '+talkWith(c,id,job,!!request)
 if(id===13)contact.text+=' '+(request?.details||talkWith(c,id,job))
 if(c.league||party.live)delete contact.place
 contact.questions=questions(c,id,job,party)
 if(c.league){
  if(id===12)contact.text='Your Pokémon in the PC are safe with me. Your League squad stays together until the challenge ends.'
  if(id===3)contact.text='I’m keeping an eye on the roads. You concentrate on match '+(c.league.n+1)+' of 5.'
  if(id===13)contact.text='Check your partners before the next match. You can see how much HP each one has left.'
 }
 return contact
}
// One assignment, one thread, even when more than one contact can help.
const thanks='Thanks for the update!',tracked='I’ll follow that assignment.'
const acceptLine=m=>m.mission==='west'?'You’re on! See you on Route 22!':'I’m on it!'
export const accepted=v=>v?.accepted===true||v?.reply===tracked
export function primarySender(q){
 if(rivals.includes(q.key))return 1
 if(q.key==='employees')return 2
 if(q.rocket)return 3
 return q.talk?.[0]?.[0]
}
// Two save slots can share the same Trainer Card if the journey was
// exported before choosing a partner at Silph Co. Keep the old letters in
// History, but never accept another branch's invitation in this campaign.
const sameStory=(c,m)=>m.mission!=='silphTest'||signals[c.commitment]?.speaker===m.id
export const invitationIndex=(b,mission,c)=>b.messages.findIndex(m=>!m.outgoing&&m.mission===mission&&(!c||sameStory(c,m)))
// 2.1 initially keyed deliveries by contact. Keep the primary letter and
// retain the other original(s) as correspondence under that one entry.
// Never revive an unread dot if the player acknowledged either copy.
function consolidate(b){
 const groups=new Map()
 for(const m of b.messages){
  if(!m.mission||m.outgoing||!Object.hasOwn(catalogByKey,m.mission))continue
  const group=m.mission==='silphTest'?m.mission+'-'+m.id:m.mission
  const copies=groups.get(group)||[]
  copies.push(m)
  groups.set(group,copies)
 }
 const drop=new Set()
 for(const rows of groups.values()){
  if(rows.length<2)continue
  const owner=primarySender(catalogByKey[rows[0].mission])
  const letter=rows.find(t=>t.id===owner)||rows[0]
  const other=rows.filter(t=>t!==letter)
  const extras=other.flatMap(({id,subject,text,day,key,reply,also=[]})=>[
   {id,subject,text,day,key,...(reply?{reply}:{})},...also])
  letter.also=[...(letter.also||[]),...extras]
  for(const t of other)drop.add(t)
  if(rows.some(t=>t.read||t.reply))letter.read=true
  if(rows.some(t=>t.reply===thanks||t.thanked))letter.thanked=true
  if(rows.some(accepted)){letter.reply=acceptLine(letter);letter.accepted=true}
  else if(letter.thanked)letter.reply=thanks
 }
 if(drop.size)b.messages=b.messages.filter(m=>!drop.has(m))
 return drop.size
}
const incoming=(c,id,key,subject,text,extra={})=>({id,key,subject,text,day:c.day,read:false,...extra})
function invite(c,b,q,quiet=false){
 if(!q||invitationIndex(b,q.key,c)!==-1)return
 const id=primarySender(q)
 if(!directory(c).includes(id)||!canRoute(c,q.place)||unmet(c,q))return
 return letterFor(c,q,id,quiet)
}
function letterFor(c,q,id,quiet){
 const key='invite-'+q.key+(q.key==='silphTest'?'-'+id:'')
 return incoming(c,id,key,q.title,invitationLine(c,q,id),
  {place:q.place,mission:q.key,call:!quiet&&(id===1||id===2||id>=4&&id<=11),read:quiet})
}
export function synchronize(c,b,frequency){
 consolidate(b)
 if(!c?.trainer)return []
 const all=[]
 const known=new Set(b.messages.map(m=>m.key))
 const add=v=>{if(!known.has(v.key)){known.add(v.key);all.push(v)}}
 add(incoming(c,0,'hello','Oak’s line is open','Call me whenever you need advice. In a battle, I can show you what a move will do before you commit.',{call:true}))
 if(worldOpen(c)){
  add(incoming(c,2,'center','Your first stop','The Pokémon Center in Viridian City can heal your partners for free between battles.',{place:'viridian'}))
  if(c.ending)add(incoming(c,1,'champion','Until the rematch','You did it, Champion! I’ll be practicing for our next match at Indigo Plateau.',{place:'indigo',call:true}))
  const n=[151,100,50,25].find(total=>c.caught.length>=total)
  if(n&&!b.messages.some(m=>/^dex-\d+$/.test(m.key)&&Number(m.key.slice(4))>=n)){
   const line={25:'Your first 25 species! Look at the Local page of your Pokédex and see which neighbors you might have missed.',
    50:'Fifty species in one field book. Try pinning an unfamiliar silhouette before your next expedition.',
    100:'A hundred entries! Some of the gaps are evolutions of partners already in your care.',
    151:'The whole Pokédex! Look for your diploma and Shiny Charm.'}
   add(incoming(c,0,'dex-'+n,n+' registered species',line[n]))
  }
  // Only a change in the story should prompt a call. Browsing the map,
  // visiting a town or selecting a request must never create a mail burst.
  // Ordinary jobs remain on the local board and can be requested by phone.
  const prompt=key=>{
   const q=catalogByKey[key]
   if(!q||unmet(c,q))return
   const v=invite(c,b,missionAt(c,q))
   if(v)add(v)
  }
  const next=rivals.find(key=>!complete(c,key))
  if(next)prompt(next)
  if(complete(c,'lift')&&!complete(c,'employees'))prompt('employees')
  else if(complete(c,'employees')&&!complete(c,'signal'))prompt('signal')
  else if(complete(c,'signal')&&!complete(c,'takeover'))prompt('takeover')
  else if(complete(c,'raid')&&!complete(c,'scope'))prompt('scope')
  else if(complete(c,'scope')&&!complete(c,'fuji'))prompt('fuji')
  else if(!complete(c,'raid')&&['fossils','bridge','harbor'].filter(k=>complete(c,k)).length>=2)prompt('raid')
  // Invite the player through the door they just earned. Do not send a
  // queue of past challenges when a returning player opens an older book.
  const recent=storyline.find(q=>q.n===c.done.at(-1))
  if(recent?.coach!=null)prompt('gym'+recent.coach)
 }
 paceCalls(c,b,all,frequency)
 b.messages.push(...all)
 return all
}
export const invitationPaused=(c,v)=>!!(v.mission&&sameStory(c,v)&&Object.hasOwn(catalogByKey,v.mission)&&!complete(c,v.mission)&&(c.league||c.puzzle||pendingChoice(c)))
export const pendingMessage=(c,v)=>!v.mission||sameStory(c,v)&&Object.hasOwn(catalogByKey,v.mission)&&!unmet(c,catalogByKey[v.mission])&&canRoute(c,catalogByKey[v.mission].place)
export function unreadMessages(c,b){
 const ids=directory(c)
 return b.messages.filter(v=>!v.read&&ids.includes(v.id)&&pendingMessage(c,v))
}
export const unread=(c,b)=>unreadMessages(c,b).length
export const mailLabel=n=>n+' unread Pokégear message'+(n===1?'':'s')+' · Open Inbox'
// Batch actions apply only to the visible inbox. Another tab can deliver
// mail between opening the panel and pressing Mark all read.
export function markRead(c,b,shown){
 const active=unreadMessages(c,b).filter(v=>shown.has(v.key))
 for(const v of active)v.read=true
 return active.length
}
export function refreshMessages(c,frequency,deliver=true){
 const b=getBook(c)
 if(!deliver)return unread(c,b)
 const size=b.messages.length
 if(synchronize(c,b,frequency).length||size!==b.messages.length)putBook(c,b)
 return unread(c,b)
}
// A message records one acceptance. Tracking a different accepted job
// only changes the map, without sending a second reply or editing History.
export function trackAgain(c,b,key){
 const m=b.messages.find(v=>v.key===key)
 if(!m||m.outgoing||!m.mission||!accepted(m)||!directory(c).includes(m.id)||!pendingMessage(c,m))return false
 if(trackingJob(c,m.mission))return false
 c.focus=m.mission
 delete c.destination
 return true
}
export function reply(c,b,key,accept=false){
 const v=b.messages.find(m=>m.key===key)
 if(!v||v.outgoing||accepted(v)||!directory(c).includes(v.id)||!pendingMessage(c,v))return false
 if(accept){
  if(!v.mission)return false
  if(v.reply===thanks)v.thanked=true
  v.accepted=true
  c.focus=v.mission
  delete c.destination
 }else{
  if(v.reply||v.thanked)return false
  v.thanked=true
 }
 v.read=true
 v.reply=accept?acceptLine(v):thanks
 return true
}
export function rememberCall(c,b,id,opt){
 consolidate(b)
 // A callback asks about the letter in hand. Resolve the live assignment,
 // not a saved location or the nearest errand. Calling never changes focus.
 const letter=!opt?.b&&opt?.from&&b.messages.find(m=>m.key===opt.from&&!m.outgoing&&m.id===id&&m.mission)
 const request=letter&&pendingMessage(c,letter)&&contactRequests(c,id).find(q=>q.key===letter.mission&&primarySender(q)===id)
 const info=callInfo(c,id,opt,request)
 if(!info)return
 // Never queue an unrelated request when calling from an archived letter.
 if(letter&&!request){
  delete info.job
  delete info.place
  delete info.care
  delete info.rescue
  info.text=invitationPaused(c,letter)?'Let’s talk again once you’re back on the map. I’ll keep your message here.':
   sameStory(c,letter)&&complete(c,letter.mission)?'You finished “'+letter.subject+'”. You can read how it ended in your Journal.':
   'That invitation is no longer active. Check my request board for current work.'
  info.questions=questions(c,id)
 }
 const v=invite(c,b,info.job,true)
 if(v)b.messages.push(v)
 // A second call in the same state opens the same transcript. Keep a
 // changed answer (for instance, after healing) even on the same day.
 const answers=JSON.stringify(info.questions)
 const saved=b.messages.some(m=>m.id===id&&m.outgoing&&m.text===info.text&&m.place===info.place&&JSON.stringify(m.questions)===answers)
 if(!saved){
  let index=b.messages.length,key
  do{key='call-'+id+'-'+c.day+'-'+index++}while(b.messages.some(m=>m.key===key))
  b.messages.push(incoming(c,id,key,info.name,info.text,{read:true,outgoing:true,place:info.place,questions:info.questions}))
 }
 return info
}
