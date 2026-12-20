import {validTrainer} from '../trainer.js'
import {int,isText,requireRule,badgeOK,formats,trims} from './design.js'
import {cardId} from './codec.js'
import {rankAt,ranks} from '../kanto/progress.js'
import {milestoneStates} from '../kanto/milestones.js'
import {complete} from '../story.js'

export const tiers=['Standard','Bronze','Silver','Gold','Platinum','Holographic']
export const qualifications=['Start your journey','Earn all eight Badges','Become Champion','Register all 151 Pokémon','Clear the Battle Tower and defend your title','Reach 40 with your Silph Co. commitment and win all eight Gym rematches']
export const backgrounds={Meadow:'greenway',Plateau:'indigo',Coast:'headland',City:'saffron',Summit:'ridge',Lanterns:'lantern'}
export const looks={background:Object.keys(backgrounds),border:trims,finish:['Satin','Foil','Prism'],ribbon:['Kanto','Research','Rescue','League','Champion','None']}
export const newBook=()=>({version:2,seconds:0,records:{},messages:[],profile:{background:'Plateau',border:'Gold',finish:'Satin',ribbon:'Kanto',portrait:1,title:'Pokémon Trainer',show:[],featured:[]}})
export const bookKey=c=>validTrainer(c?.trainer)?'ptac-community-2-'+c.trainer.number+'-'+c.trainer.first:null
const fallback=new Map()
const storage=()=>{try{return localStorage}catch{return null}}
const messageOK=v=>v&&isText(v.key,90)&&int(v.id,0,23)&&isText(v.text,750)&&isText(v.subject,150)&&int(v.day,1,100000000)&&(!v.place||isText(v.place,36))&&(!v.mission||isText(v.mission,42))&&(!v.reply||isText(v.reply,180))
const entryOK=(v,k)=>v&&/^[a-f0-9]{16}$/.test(k)&&k===v.id&&isText(v.name,28)&&isText(v.author,14)&&int(v.portrait,0,23)&&int(v.version,2,2)&&int(v.revision,1,255)&&formats.includes(v.format)&&int(v.attempts,1,100000000)&&int(v.wins,0,v.attempts)&&int(v.losses,0,v.attempts-v.wins)&&isText(v.first,24)&&isText(v.last,24)&&(!v.badge||v.format==='Gym'&&v.wins>0&&badgeOK(v.badge))&&(!v.wins||int(v.best,1,99999)&&isText(v.earned,24)&&Array.isArray(v.team)&&v.team.length>=1&&v.team.length<=6&&v.team.every(m=>int(m?.id,1,151)&&typeof m.luminous==='boolean'))
export function validBook(b){
 const p=b?.profile
 return b?.version===2&&int(b.seconds,0,1e9)&&p&&Object.entries(looks).every(([k,options])=>options.includes(p[k]))&&
  int(p.portrait,0,23)&&isText(p.title,45)&&Array.isArray(p.show)&&p.show.length<=4&&p.show.every(k=>typeof k==='string'&&/^[a-f0-9]{16}$/.test(k))&&
  Array.isArray(p.featured)&&p.featured.length<=6&&p.featured.every(i=>int(i,0,4999))&&
  b.records&&typeof b.records==='object'&&!Array.isArray(b.records)&&Object.entries(b.records).every(([k,v])=>entryOK(v,k))&&
  Array.isArray(b.messages)&&b.messages.every(m=>messageOK(m)&&(!m.questions||Array.isArray(m.questions)&&m.questions.length<=4&&m.questions.every(a=>Array.isArray(a)&&a.length===2&&isText(a[0],80)&&isText(a[1],600)))&&(!m.also||Array.isArray(m.also)&&m.also.every(messageOK))&&['thanked','accepted'].every(k=>m[k]==null||typeof m[k]==='boolean'))
}
export function getBook(c,db=storage()){
 const key=bookKey(c)
 if(!key)return newBook()
 let raw
 try{raw=db?.getItem(key)}catch{}
 const draft=fallback.get(key)
 if(draft&&draft.base===raw)raw=draft.value
 try{const b=JSON.parse(raw);if(validBook(b))return b}catch{}
 return newBook()
}
export function putBook(c,b,db=storage()){
 requireRule(validBook(b),'Check the format of your local Trainer Card.')
 const key=bookKey(c)
 if(!key)return false
 const value=JSON.stringify(b)
 let base
 try{
  base=db?.getItem(key)
  db.setItem(key,value)
  fallback.delete(key)
  return true
 }catch{fallback.set(key,{value,base});return false}
}
export function mutate(c,update,db=storage()){
 const book=getBook(c,db)
 const result=update(book)
 return {book,result,stored:putBook(c,book,db)}
}
export function honorsFor(c){
 const medals=c.badges.length===8,champion=!!c.ending,completeDex=c.caught.length===151
 const mastered=c.tower===12&&!!c.leagueRematches
 const dedicated=c.bond[c.commitment]===40&&Array.from({length:8},(_,i)=>complete(c,'rematch'+i)).every(Boolean)
 const level=[true,medals,champion,completeDex,mastered,dedicated]
 let tier=0
 while(level[tier+1])tier++
 const standing=Object.keys(ranks).map(org=>({org,score:c.bond[org],rank:ranks[org][rankAt.filter(k=>c.bond[org]>=k).length-1]}))
 const titles=['Pokémon Trainer',...(medals?['Badge Collector']:[]),...(champion?['Kanto Champion']:[]),...(completeDex?['Pokédex Master']:[]),...(mastered?['Tower Master']:[]),...standing.map(t=>t.rank).filter(Boolean)]
 const achievements=milestoneStates(c).filter(m=>m.done)
 return {tier,standing,titles,achievements}
}
export const wonBadges=b=>Object.values(b.records).filter(v=>v.badge).sort((a,b)=>b.earned.localeCompare(a.earned))
// The PC compacts the collection only after a confirmed release. Trainer
// Cards point at live slots, but Challenge Cards already carry team copies.
export function afterRelease(c,index,db=storage()){
 const book=getBook(c,db)
 const chosen=book.profile.featured
 if(!chosen.some(i=>i>=index))return true
 book.profile.featured=chosen.filter(i=>i!==index).map(i=>i>index?i-1:i)
 return putBook(c,book,db)
}
export function featuredIndices(c,p){
 const valid=p.featured.filter(i=>!!c.box[i])
 return valid.length?[...new Set(valid)]:[...c.order]
}
export function viewProfile(c,b){
 const honors=honorsFor(c)
 const p=structuredClone(b.profile)
 if(!honors.titles.includes(p.title))p.title=honors.titles[0]
 if(p.ribbon==='Champion'&&!c.ending)p.ribbon='Kanto'
 const badges=wonBadges(b)
 return {p,...honors,featured:featuredIndices(c,p).map(i=>c.box[i]),selected:p.show.map(k=>badges.find(r=>r.id===k)).filter(Boolean),
  hours:Math.floor(b.seconds/3600)+'h '+String(Math.floor(b.seconds/60)%60).padStart(2,'0')+'m',
  counts:{community:badges.length,wins:Object.values(b.records).reduce((n,v)=>n+v.wins,0),shiny:c.box.filter(m=>m.luminous).length}}
}
export const today=()=>new Date().toISOString().slice(0,10)
export function startAttempt(book,card,match,day=today()){
 const id=cardId(card),prior=book.active
 if(prior?.key===match.key)return false
 requireRule(!prior,'Finish or leave the previous challenge first.')
 if(!match.trial){
  const {name,format,author,portrait,version,revision}=card
  const record=book.records[id]??={id,name,format,author,portrait,version,revision,first:day,last:day,attempts:0,wins:0,losses:0}
  record.last=day;record.attempts++
 }
 book.active={...match,id}
 return true
}
// An older tab can still have its pause or forfeit dialog open while
// a second tab has moved or started another match with the same card.
export function currentAttempt(pending,m){
 return !!pending&&!!m&&!m.conflict&&typeof m.key==='string'&&pending.key===m.key&&
  Array.isArray(pending.tape)&&Array.isArray(m.tape)&&
  pending.tape.length===(m.cursor??m.tape.length)&&pending.tape.every((value,i)=>value===m.tape[i])
}
export function forfeitAttempt(book,confirmed,day=today()){
 const m=book.active
 if(!currentAttempt(m,confirmed))return false
 // Use the same duplicate guard as the end screen. An incomplete local
 // entry may still be closed without affecting any other records.
 if(!m.trial&&book.records[m.id]){
  const r=book.records[m.id]
  if(r.attempts>r.wins+r.losses)r.losses++
  r.last=day
 }
 delete book.active
 return true
}
export function finishAttempt(book,card,key,result,day=today()){
 const pending=book.active,id=cardId(card)
 if(!pending||pending.id!==id||pending.key!==key)return false
 const won=result?.outcome==='win'
 let award=false,personal=false
 if(!pending.trial){
  const r=book.records[id]
  if(won){
   r.wins++
   r.earned??=day
   if(!r.best||r.best>result.turns){
    personal=true
    r.best=result.turns
    r.team=result.team.map(({id,luminous})=>({id,luminous}))
   }
   if(!r.badge&&card.format==='Gym'){
    r.badge=structuredClone(card.badge);award=true
    if(book.profile.show.length<4)book.profile.show.push(id)
   }
  }else r.losses++
  r.last=day
 }else if(won)book.solution={id,tape:pending.tape}
 delete book.active
 return {award,personal}
}
// Count visible active play. A sleeping page does not accrue time.
export function recordClock(c,seconds){
 if(!c?.trainer||!int(seconds,1,60))return
 mutate(c,b=>{b.seconds=Math.min(1e9,b.seconds+seconds)})
}
export function startClock(app){
 let last=performance.now(),owner=null
 const tick=()=>{
  const now=performance.now(),delta=Math.floor((now-last)/1000)
  const c=app.clubMatch?.owner||app.c
  if(owner&&owner===c)recordClock(owner,delta)
  last=now;owner=document.hidden||app.front||!c?.trainer?null:c
 }
 document.addEventListener('visibilitychange',tick)
 window.addEventListener('pagehide',tick)
 setInterval(tick,15000)
 app.clockTick=tick
}
