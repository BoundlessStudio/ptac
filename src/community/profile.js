import {btn,ico,esc,artFace,label} from '../icons.js'
import {person} from '../portraits.js'
import {getBook,looks,qualifications,tiers,viewProfile,featuredIndices,wonBadges} from './records.js'
import {countText,trainerPNG} from './cards.js'
import {section,grid,band,route,button,sheet,cap,pick,portrait,put,faceList,placeholder,mount,saveImage,tabs,group,note,badgeArt,boxOptions,monName,ownerName,intro} from './shell.js'

export function lounge(app){
 const {owner:c,recent}=app.club,b=getBook(c)
 const {active,draft}=b
 const p=viewProfile(c,b)
 const featured=p.selected
 const head=`<div class="cl-banner">${person(b.profile.portrait,82)}
  <div>${label(tiers[p.tier]+' Trainer Card · ID '+c.trainer.number)}<h3>${esc(ownerName(app))}</h3>
  <p>${esc(p.p.title)+' · '+p.hours+' · '+countText(p.counts.wins,'community win')}</p></div>
  <div class="cl-pins">${featured.map(r=>badgeArt(r.badge,46)).join('')}</div></div>`
 const open=active?section(band(intro(active.trial?'Test battle in progress':'Challenge in progress',active.card?.name||'Local match')+button('resume','Resume','Play','gold')+button('giveup','End','LogOut')),'cl-current'):''
 const panel=grid(
  route('new','Create Challenge','Build a duel, Gym or puzzle','Swords')+
  route('import','Open Challenge','Scan a QR, paste a link or load a card','Upload')+
  (draft?route('draft','Continue editing','Your local challenge draft','SquarePen'):'')+
  route('profile','Trainer Card','Choose your partners and share a PNG','UserRound')+
  route('records','Community Badges','Wins, attempts and personal bests','Award',wonBadges(b).length+' earned')+
  (recent?route('outcome','Last result','Review or share this match','Trophy'):'')+
  (!app.front&&!app.editor?route('gear','Pokégear','Contacts and invitations','BookMarked'):''))
 sheet(app,'home','Community League',head+open+panel+
  note('Battle a friend’s team under AI control. These matches have their own supplies and records on this device. Your journey and Battle Tower stay as you left them.'),
  {eyebrow:'Kanto · 2.1',back:'exit'})
}
function featuredPicker(c,p){
 const current=featuredIndices(c,p)
 const [ids,options]=boxOptions(c,current)
 const rows=current.map((i,n)=>{
  const m=c.box[i]
  return band(artFace(m,42)+'<strong>'+esc(monName(m))+' · Lv. '+m.level+'</strong>'+
   button('feature:up:'+n,'Move up','ArrowUp','secondary',!n)+button('feature:remove:'+n,'Remove','MinusCircle','secondary',current.length===1))
 }).join('')
 return intro('Featured partners','Choose up to six. This never changes your party or defending team.')+
  section(rows+(ids.length&&current.length<6?band(pick('featureSlot','Add from your collection',ids,ids[0],options)+button('feature:add','Feature','PlusCircle','gold')):'')+
  band(button('feature:reset','Use my party','RefreshCw')))
}
function pins(b,p){
 const all=wonBadges(b)
 const full=p.show.length===4
 return intro('Community Badges',p.show.length+' / 4 displayed on your Trainer Card. '+(full?'Remove a displayed Badge to choose another.':'Select a Badge to show or hide it.'))+
  (all.length?grid(all.map(r=>{
   const shown=p.show.includes(r.id)
   const action=shown?'Remove from Trainer Card':full?'Remove a displayed Badge first':'Show on Trainer Card'
   return btn('club:pin:'+r.id,badgeArt(r.badge,52)+'<span><b>'+esc(r.badge.name)+'</b><small>'+esc(r.name)+'</small></span>'+ico(shown?'Check':'PlusCircle',19),'nav-btn cl-nav','',`aria-pressed="${shown}" aria-description="${action}" data-notice="${action}"`)
  }).join('')):note('Challenge a player Gym to win your first Badge.'))
}
function styleForm(c,b,tab){
 const {p,titles,tier}=viewProfile(c,b)
 if(tab==='partners')return featuredPicker(c,p)
 if(tab==='badges')return pins(b,p)
 if(tab==='tiers')return intro('Trainer Card progression','Earn each finish in order. Your current tier appears on the card.')+
  section(tiers.map((name,i)=>band(ico(i<=tier?'CircleCheck':'Lock',18)+'<span><b>'+esc(name)+'</b> · '+(i<=tier?'Unlocked':i===tier+1?'Next':'After '+tiers[i-1])+' · '+esc(qualifications[i])+'</span>')).join(''))
 return grid(portrait('profile:portrait',p.portrait)+pick('profile:title','Title',titles,p.title)+
  Object.entries(looks).map(([key,v])=>pick('profile:'+key,cap(key),v.filter(k=>k!=='Champion'||c.ending),p[key])).join(''))
}
export function profile(app,tab='style',keep=false){
 const c=app.club.owner
 const b=getBook(c)
 app.club.profileTab=tab
 sheet(app,'profile','My Trainer Card',placeholder('trainer','Trainer Card')+
  tabs({style:'Appearance',partners:'Featured',badges:'Badges',tiers:'Tiers'},tab,'profile')+styleForm(c,b,tab)+
  note('This image is a profile only. Create a Challenge Card separately for friends to battle your team.'),
  {width:790,back:app.club.fromTrainer?'exit':'home',keep,eyebrow:tiers[viewProfile(c,b).tier]+' · '+ownerName(app),
   foot:button('new','Create Challenge','Swords')+button('saveProfile','Save PNG','Download','gold')})
 mount(app,'trainer',()=>trainerPNG(c,b))
}
export function records(app,filter='gyms'){
 const b=getBook(app.club.owner)
 const all=Object.values(b.records).sort((a,b)=>b.last.localeCompare(a.last))
 const rows=filter==='gyms'?wonBadges(b):all
 const body=rows.map(r=>section(
  band((r.badge?badgeArt(r.badge):person(r.portrait,58))+
   '<div>'+label(r.badge?r.badge.name+' Badge':r.format)+'<h3>'+esc(r.name)+'</h3>'+note(r.author+' · Edition '+r.revision+' · '+r.id)+'</div>')+
  group('Record',band('<b>'+countText(r.wins,'win')+' · '+countText(r.losses,'loss','losses')+'</b><span>'+countText(r.attempts,'attempt')+'</span>'+(r.wins?'<strong>Best · '+countText(r.best,'turn')+'</strong>':''))+
   note('First played '+r.first+' · Last '+r.last)+(r.wins?note('First victory '+r.earned+' · Best team')+faceList(r.team):'')))).join('')
 sheet(app,'records','Community Badges',tabs({gyms:'Badge case',all:'All challenges'},filter,'records')+
  (body?grid(body):section(intro(filter==='gyms'?'Your Badge case is ready':'No matches yet','Open a friend’s Challenge Card to start a local match. Test battles do not count.')))+
  note('Each custom Gym awards one Badge per card version. Community Badges are separate from Kanto’s eight.'),
  {foot:button('import','Open Challenge','Upload','gold')})
}
export function styleChanged(app,k,v){
 put(app,b=>{b.profile[k]=k==='portrait'?+v:v})
 profile(app,app.club.profileTab,true)
}
export function profileAction(app,action,arg,index){
 const c=app.club.owner
 if(action==='home')return lounge(app)
 if(action==='records')return records(app,arg)
 if(action==='profile')return profile(app,arg)
 if(action==='saveProfile')return saveImage(app,'trainer','Trainer-Card')
 put(app,b=>{
  const p=b.profile
  if(action==='pin'){
   if(p.show.includes(arg))p.show=p.show.filter(i=>i!==arg)
   else if(p.show.length<4&&b.records[arg]?.badge)p.show.push(arg)
   else throw Error('Remove a displayed Badge first. You can show four.')
  }else{
   const current=featuredIndices(c,p)
   const n=+index
   if(arg==='reset'){p.featured=[];return}
   if(arg==='remove'&&current.length>1)current.splice(n,1)
   if(arg==='up'&&n>0&&n<current.length)[current[n-1],current[n]]=[current[n],current[n-1]]
   if(arg==='add'&&current.length<6){
    const i=+app.modal.querySelector('[data-club="featureSlot"]').value
    if(c.box[i]&&!current.includes(i))current.push(i)
   }
   p.featured=current
  }
 })
 profile(app,app.club.profileTab,true)
}
