import {placeDetail} from './place-detail.js'
export {placeDetail}
import {helperNote,missingMove,questTitle} from './mission-guide.js'
import {partnerAlert,partyCare} from './alerts.js'
import {refreshMessages,mailLabel} from '../community/contacts.js'
import {birdSignal} from './sightings.js'
import {fieldServices} from './milestone-ui.js'
import {discoveryAction,discoveryLinks,portLine} from './discovery-ui.js'
import {discoveries,discoveriesAt,discoveryLock,surveyNote} from './discoveries.js'
import {textButton,btn,ib,ico,label,esc,artFace,pad,weatherIcon} from '../icons.js'
import {species,health,derive} from '../roster.js'
import {person} from '../portraits.js'
import {fieldStatus} from '../status-ui.js'
import {bindHub,restoreHub,placePicture} from './hub.js'
import {complete,catalogByKey,passes,contextOf} from '../story.js'
import {record,party,travel,night,climate,expedition,prepareExpedition,missedCatch,opponentsFor} from '../campaign.js'
import {opponentLevels} from './lineup.js'
import {guideFor,travelNote} from '../traversal.js'
import {wildRequirement,fixedRange,habitatLevels,matchesHabitatRange,wildLevelLabel} from './populations.js'
import {expeditionHints,inHabitat} from '../trails.js'
import {studyStep,beginStudy,claimStudy} from './family-study.js'
import {boxFull} from '../capacity.js'
import {fitCount,service} from './care.js'
import {atPlace,placeEnding,landmarks,places,adjacent,localPool,homeTown,whereabouts,gymPlaces,flyRule} from './atlas.js'
import {worldOpen,unmet,standing,honor,missionAt,goalOptions,leagueNext,currentStep,pendingChoice,capFor,canEnterLeague} from './progress.js'
import {access,travelPlan,flyStops,roadOpen,startPuzzle,puzzleMove,puzzles,gateFor} from './travel.js'
import {mapArt,mapLegend,bindMap,workAt,availableAt,placeIcon,pinName} from './map.js'
import {gymLabel,publicTitle} from './gym-ui.js'

const arrow=ico('ChevronRight',15)
const icons={duel:'Swords',escort:'Footprints',capture:'Ball',rescue:'HandHeart',control:'Flag',block:'Shield',siege:'Castle',boss:'Sparkles',escape:'Rabbit',guard:'ShieldHalf',survive:'Hourglass'}
const menu=[['dex','BookOpen','Pokédex'],['bagView','Backpack','Bag'],['journal','NotebookTabs','Journal'],['club:enter:gear','BookMarked','Pokégear']]
function navBtn([cmd,icon,name],c,inbox){
 const dex=cmd==='dex',mail=cmd==='club:enter:gear'&&inbox
 return btn(cmd,ico(icon,20)+'<span>'+name+(dex?' <small class="k-dex">'+c.caught.length+' / 151</small>':'')+'</span>'+(mail?' <em class="k-unread" aria-hidden="true">'+inbox+'</em><span class="k-why" aria-hidden="true">'+mailLabel(inbox)+'</span>':''),
  'k-link'+(mail?' cl-notify':''),name+(dex?' '+c.caught.length+' / 151 caught':mail?' '+inbox+' unread · Open Inbox · Call Professor Oak':cmd==='club:enter:gear'?' · Call Professor Oak':''))
}
const chip=(cmd,icon,title,extra='')=>btn(cmd,ico(icon,16)+'<span>'+esc(title)+'</span>','k-chip '+extra)
export function missionLink(c,q,showPlace=false){
 const done=complete(c,q),lock=unmet(c,q),scene=missionAt(c,q),lv=scene.level
 const cue=done?'':lock||questTitle(c,scene)
 if(q.key==='silphTest')q=scene
 const title=publicTitle(c,q),tag=q.gym?'Gym Leader':q.coach!=null?'Gym trainer':q.rocket?'Team Rocket':q.edict?'Legendary':q.tech?passes[q.tech]:q.org||'Trainer'
 const icon=done?'CircleCheck':lock?'Lock':q.gym?'Medal':q.rocket?'Battle':icons[q.objective]||'Flag'
 const category=showPlace?landmarks[q.place].name:tag
 return textButton('mission:'+q.key,`<i>${ico(icon,18)}</i><span>${label(category+(done?' · Done':lock?'':' · Lv. '+lv))}<b>${esc(title)}</b>${cue?'<small>'+esc(cue)+'</small>':''}</span>${c.focus===q.key?ico('Flag',16):arrow}`,
  'k-task'+(done?' cleared':lock?' unavailable':q.gym?' k-gym':q.rocket?' k-rocket':''),title)
}
function partyRow(c){
 const details=[]
 const lineup=party(c).map((m,index)=>{
  const d=derive(m),hp=health(m,d.max),who=esc(m.nickname||species[m.id].name),status=fieldStatus(m)
  details.push((m.nickname||species[m.id].name)+' '+hp+'/'+d.max+' HP'+(status?' · '+status:''))
  return `<span title="${who} · Lv. ${m.level} · ${hp}/${d.max} HP${status?' · '+esc(status):''}" class="k-partner${hp?'':' down'}">${artFace(m,39)}<i style="--hp:${hp/d.max*100}%;--health:${hp/d.max<.25?'#ff8d79':hp/d.max<.55?'#ffce70':'#78e4b0'}"></i>${partnerAlert(m,index)?.mark||''}</span>`
 }).join('')
 const cap='Level limit '+capFor(c),fit=fitCount(c)+' / '+c.order.length+' fit'
 const message=partyCare(c)
 const info='<span id="party-hp" hidden>'+esc(details.join(', '))+'</span>'+
  (message?'<span class="k-why" id="party-needs">'+message+'</span>':'')
 return btn('partyHome','<span class="k-lineup">'+lineup+'</span><span class="k-ready">Party <small>'+cap+'</small></span>'+info,
  'k-link k-party','Party '+cap+' · '+fit+' · Open party & storage','aria-describedby="party-hp'+(message?' party-needs':'')+'"')
}
function status(c,inbox){
 return `<header class="k-status">
  <div class="k-brand"><img alt="" src="assets/crest.svg"><h1>Kanto</h1></div>
  ${btn('trainer',ico('Medal',19)+c.badges.length+' / 8','k-medals','Gym Badges · '+c.badges.length+' / 8 · View Trainer Card','data-notice')}
  <div class="k-time">${ico(night(c)?'Moon':'Sun',17)}<span>Day ${c.day}</span> ${pad(c.hour)}:00</div>
  <div class="k-money">${ico('Coins',16)}${c.coins.toLocaleString('en-CA')} ₽</div>
  <span class="k-user"><b>${esc(c.trainer?.name||'Trainer')}</b></span>
  ${inbox?btn('menu',ico('Menu',22)+'<em class="k-unread" aria-hidden="true">'+inbox+'</em><span class="k-why" aria-hidden="true">'+mailLabel(inbox)+'</span>','ib k-menu cl-notify','Menu · '+mailLabel(inbox)):ib('menu','Menu','Menu','k-menu',22)}
 </header>`
}
// A locked shortcut can still lead to a reachable town. Explain the
// direct path on its chip before the preview offers an alternate route.
export function roadNotice(c,r){
 const lock=access(c,r.to)
 if(lock)return lock
 if(roadOpen(c,r))return ''
 if(r.gate==='flute')return complete(c,'fuji')?'Wake Snorlax on Route 12.':'Help Mr. Fuji in Pokémon Tower, then wake Snorlax on Route 12.'
 const task=discoveries[r.gate]
 if(!task)return 'Open this connecting path first.'
 return 'Shortcut · '+(discoveryLock(c,r.gate)||'Complete “'+task.title+'” in Discoveries at '+placeEnding(landmarks[task.place]))
}
function roads(c,p){
 return adjacent(p.id).map(r=>{
  const name=pinName(c,landmarks[r.to]),reason=roadNotice(c,r)
  if(reason)return btn('pin:'+r.to,ico('Lock',16)+'<span>'+esc(name)+'<small>'+esc(reason)+'</small></span>','k-chip closed')
  const icon=r.method==='ferry'?'Sailboat':r.method==='water'?'Waves':c.visited.includes(r.to)?'Check':'Footprints'
  return chip('pin:'+r.to,icon,name)
 }).join('')
}
export function navigation(c,p){
 const fly=travelPlan(c,p.id,'fly').to
 const plan=travelPlan(c,p.id)
 const field=plan.blocked&&missingMove(c,p)
 const gate=field&&gateFor(c,p.id==='indigo'?landmarks.victory:p)
 const first=landmarks[plan.to],between=first&&first.id!==p.id,how=plan.puzzle?passes[plan.puzzle]:null
 const main=plan.blocked?'':btn('go:'+p.id,ico(how?'KeyRound':between?'Route':'Footprints',18)+
   (how?'Use '+how:between?'Next · '+first.name:'Travel here')+'<small>'+plan.hours+' h</small>','gold k-go')
 const flyBtn=fly?btn('go:'+p.id+':fly',ico('Feather',16)+'Fly · 1 h',main?'secondary':'gold'):''
 return `<div class="k-trip">
  ${plan.blocked?'<p class="k-lock">'+ico('Lock',16)+esc(plan.blocked)+'</p>':between?'<p>Discover '+first.name+' first. '+plan.rest+' more stop'+(plan.rest===1?'':'s')+' to '+placeEnding(p)+'</p>':''}
  ${plan.sailings?.map(f=>'<p class="port-time">'+ico('Sailboat',15)+'Ferry from '+landmarks[f.from].name+' · '+pad(f.hour)+':00'+(f.wait?' · Includes '+f.wait+' h wait':'')+'</p>').join('')||''}
  <div>${main}${flyBtn}</div>${field?helperNote(c,field):''}${gate?missionLink(c,gate,true):''}
  ${btn('pin:'+c.place,ico('ArrowLeft',15)+'Back<span> to '+esc(whereabouts(c).name)+'</span>','k-return','Back to '+whereabouts(c).name)}
 </div>`
}
function fold(id,icon,title,hint,content,portrait=''){
 return `<details class="k-fold" data-hub="${id}" name="places">
  <summary>${portrait||ico(icon,20)}<span>${title}</span><small>${esc(hint)}</small>${ico('ChevronDown',17)}</summary>
  <div class="k-fold-body">${content}</div></details>`
}

// The scouted group belongs to this particular outing. The complete
// habitat is a separate, read-only view shared with map previews.
export function habitatRoster(c,p,here=p.id===c.place){
 const pool=localPool(p)
 if(!pool.length||!here&&!c.visited.includes(p.id)&&standing(c,'Research')<2&&!inHabitat(c.trail,p.region,p.id))return []
 return pool.map(id=>({
  id,name:species[id].name,state:c.caught.includes(id)?'Caught':c.seen.includes(id)?'Seen':'Undiscovered',
  lock:wildRequirement(c,id),pinned:c.trail===id
 }))
}
function residents(rows){
 const missing=rows.filter(r=>r.state!=='Caught').length
 const count=(rows.length-missing)+' / '+rows.length+' caught'
 const countNow=rows.filter(r=>!r.lock).length
 const controls=missing?btn('hubMissing',ico('Check',15)+'Show missing only','k-missing','','aria-pressed="false"'):''
 const tiles=rows.map(({id,name,state,lock,pinned})=>{
  const status=state==='Caught'?'caught':state==='Seen'?'seen':'new'
  const marker=state==='Caught'?ico('Check',13):state==='Seen'?ico('Eye',13):'?'
  const gate=lock?'<span class="k-hab-lock">'+ico('Lock',12)+(lock==='Become Champion'?'League':lock.split(' ')[0])+'</span>':''
  const detail=name+' · '+state+(pinned?' · Tracking':'')+' · '+(lock?'Needs '+(lock==='Become Champion'?'Champion title':lock):'Available now')
  return btn('entry:'+id,artFace(id,39)+'<span class="k-hab-state">'+marker+'</span>'+gate,
   'k-resident is-'+status+(pinned?' pinned':''),detail+' · Open Pokédex','data-detail="'+esc(detail)+'"')
 }).join('')
 return `<section class="k-section k-guidebook" aria-label="Local habitat">
  <h3>Local habitat <small>${count}</small></h3>
  <div class="k-resident-count"><b>${countNow} available now</b>${controls}</div>
  <div class="k-hab-key">${ico('Check',13)} Caught ${ico('Eye',14)} Seen <b>?</b> Undiscovered</div>
  <div class="k-habitat">${tiles}</div>
  <p class="k-hab-caption" aria-live="polite">${missing?'Choose a portrait to view or track a species.':'All caught! Open any entry to plan another hunt.'}</p>
  ${rows.some(r=>r.lock)?'<p class="k-hab-unlock">'+ico('Lock',14)+' '+(rows.some(r=>r.lock&&r.lock!=='Become Champion')?'Number shows Badges needed. ':'')+(rows.some(r=>r.lock==='Become Champion')?'League needs the Champion title.':'')+'</p>':''}
 </section>`
}
export function wildCard(c,p,here=p.id===c.place){
 const rows=habitatRoster(c,p,here)
 if(!rows.length)return ''
 const q=here?expedition(c):null
 if(!q)return fold('wild','PawPrint','Habitat',rows.filter(r=>r.state==='Caught').length+' / '+rows.length+' caught',residents(rows))
 const {tracks,pin}=expeditionHints(c,q)
 const level='Lv. '+opponentLevels(opponentsFor(c,{expedition:q}))
 const samples=q.enemy.map(id=>artFace(id,36)).join('')
 return fold('wild','PawPrint','Wild expedition',tracks,`<section class="k-section k-outing">
  <h3>${q.locked?'Confirmed group':'This outing'} <small>${pin?level+' · ':''}${q.enemy.length} Pokémon</small></h3>
  ${q.locked&&!matchesHabitatRange(p,q)?'<p class="note">This group keeps its original levels. The local range applies to the next group.</p>':''}
  ${textButton('explore','<span class="k-specimens">'+samples+'</span><span><b>'+tracks+'</b><small>'+(pin||level+' · '+q.enemy.length+' wild Pokémon')+'</small></span>'+arrow,'k-wild'+(q.rare?' rare':''),tracks)}
  ${rows.some(r=>r.pinned)?btn('showTrail',ico('Footprints',15)+species[c.trail].name+' · '+pin,'k-trail'):''}
 </section>${residents(rows)}`,artFace(q.enemy[0],38))
}
const exploreLabel=p=>p.id==='pallet'?'Explore town':p.kind==='town'?'Explore city':p.kind==='route'?'Explore route':'Explore area'
const servicesLabel=p=>p.id==='indigo'?'League services':p.center?'City services':'Field services'
export function surveyGuide(place,extras){
 const k=discoveriesAt(place).find(key=>discoveries[key].goal&&extras?.includes(surveyNote(key)))
 if(!k)return
 const p=landmarks[place]
 return {note:surveyNote(k),html:`<p class="gain survey-guide"><b>Field note · ${esc(discoveries[k].title)}</b><br>
  Claim ${esc(atPlace(p))} → <span>${exploreLabel(p)} → </span>${servicesLabel(p)} → Discoveries</p>`}
}
function services(c,p,priority){
 let links=[]
 if(p.center){
  if(priority?.action!=='gyms'&&c.badges.length<8)links.push(['gyms','Medal',gymLabel(c)])
  links.push(['centre','HeartPulse','Center'],['shop','ShoppingBag','Mart'],['team:box','Layers','PC'])
  if(p.id==='viridian')links.push(['reminder','BookMarked','Move Reminder'])
  links.push(['rest','Bed',c.hour<7?'Rest to 07:00':'End day'])
 }
 if(p.id==='celadon')links.push(['department','ShoppingBag','Department Store'])
 discoveryLinks(c,p,links)
 fieldServices(c,p,links)
 const canFly=flyStops(c).length>0
 if(canFly)links.push(['destinations:fly','Feather','Fly'])
 if(studyStep(c))links.push(['familyStudy','Heart','Eevee research'+(c.familyStudy?' · '+c.familyStudy.length+'/2':'')])
 if(p.cave&&guideFor(c,'burrow')&&c.entrance)links.push(['go:'+c.entrance+':dig','Pickaxe','Dig out'])
 if(guideFor(c,'phase')&&p.id!==c.lastCenter)links.push(['go:'+c.lastCenter+':teleport','Orbit','Teleport'])
 if(p.id==='lavender'&&honor(c,p.id))links.push(['visitFuji','Heart','Friendship'])
 if(p.id==='cinnabar'&&honor(c,p.id))links.push(['visitLab','FlaskRound','Lab training'])
 if(!links.length)return ''
 const injured=party(c).some(m=>{const {max}=derive(m);return m.fieldAilments||health(m,max)<max})
 const hint=p.center?injured?'Heal for free':p.id==='celadon'?'Department Store':'Center · Mart · PC':
  links.length===1?links[0][2]:links.length+' options'
 let tip=p.id==='viridian'?'The Center heals your party for free. Change moves at the Move Reminder.':p.center?'The Pokémon Center heals your party for free.':''
 if(p.id==='indigo'&&canFly)tip+=' You can fly from Indigo Plateau, but you can’t fly back here.'
 const teleport=guideFor(c,'phase')&&p.id!==c.lastCenter?'<p class="note">Teleport returns you to '+homeTown(c).name+'.</p>':''
 return fold('services',p.center?'HeartPulse':'Compass',servicesLabel(p),hint,
  (tip?'<p class="k-detail">'+tip+'</p>':'')+'<div class="k-chips k-services">'+links.map(row=>chip(...row)).join('')+'</div>'+portLine(c,p)+teleport)
}
// Show the chosen journey first, then the selected mission. A free choice
// between seven Gyms must not look like a requirement to battle Brock.
export function mapPriority(c){
 const q=c.focus&&catalogByKey[c.focus]
 const step=currentStep(c),chosen=step?.q
 const goal=q&&!complete(c,q)?publicTitle(c,q):''
 // An explicit trip may take a detour. Never resurrect a locked trip
 // from a saved map when a technique or a report is still missing.
 const trip=c.destination&&c.destination!==c.place&&travelPlan(c,c.destination).to?c.destination:''
 const to=trip||step?.place
 if(to&&to!==c.place){
  const destination=pinName(c,landmarks[to])
  const tag=step?.place!==to?'Travel':step.helper?'Find a '+passes[step.helper]+' helper':step.league?'Pokémon League':publicTitle(c,chosen)
  return {action:'pin:'+to,icon:'Route',tag,line:'Continue to '+destination,path:true}
 }
 if(step?.helper)return {action:'explore',icon:'PawPrint',tag:'Find a '+passes[step.helper]+' helper',line:step.hint.split('. ')[1]}
 if(chosen)return {action:'mission:'+chosen.key,icon:'Flag',tag:goal&&chosen.key!==q.key?'First step · '+goal:goal?'Following':'Next challenge',line:publicTitle(c,chosen)}
 if(step?.gyms)return {action:'gyms',icon:'Medal',tag:'For '+goal,line:'Choose an open Gym'}
 if(leagueNext(c))return {action:c.place==='indigo'?'leagueDesk':'locate:indigo',icon:'Trophy',tag:'Pokémon League',line:c.place==='indigo'?'Face the Elite Four':'Go to Indigo Plateau'}
 const next=goalOptions(c)[0]
 const gym=next&&(next.gym||next.coach!=null)
 if(gym&&c.badges.length<7&&next.place!==c.place){
  const count=7-c.badges.length
  return {action:'gyms',icon:'Medal',tag:count+' open',line:count===7?'Choose your first Gym':count>1?'Choose your next Gym':'View the remaining open Gym'}
 }
 if(!next)return {action:'journal',icon:'BookMarked',tag:'Champion',line:'Review your journey'}
 const local=next.place===c.place
 const tag=gym?'Gym challenge':next.side?'Suggested request':next.rocket?'Team Rocket':'Suggested mission'
 return {action:local?'mission:'+next.key:'locate:'+next.place,icon:gym?'Medal':next.side?'ScrollText':'BookMarked',
  tag:local?tag:tag+' · '+pinName(c,landmarks[next.place]),line:publicTitle(c,next)}
}
function priorityLink(goal){
 // Keep the explicit travel shortcut and the same action for each hop.
 return btn(goal.action,ico(goal.icon,20)+'<span>'+(goal.action==='gyms'?'<span class="overline k-next-gym">'+esc(goal.tag)+'</span>':label(goal.tag))+'<b>'+esc(goal.line)+'</b></span>'+arrow,
  'k-priority'+(goal.path?' k-continue':''),goal.action==='gyms'?goal.line+' · '+goal.tag:'')
}
function notice(c,p){
 // Book once on arrival. Rendering the resident guide never writes to a save.
 if(p.id===c.place&&localPool(p).length)prepareExpedition(c)
 const id=p.id,here=c.place===id,local=workAt(id),active=availableAt(c,id)
 const gym=gymPlaces.indexOf(id)
 const priority=here&&mapPriority(c)
 const upcoming=active.find(q=>priority?.action==='mission:'+q.key)||active.find(q=>q.key===c.focus)||active.find(q=>q.gym||q.coach!=null)||active[0]
 const scene=upcoming&&missionAt(c,upcoming)
 const leader=scene?.speaker??(gym!==-1&&gym!==7?gym+4:0)
 const lock=local.find(q=>!complete(c,q)&&!active.includes(q))
 const placeWeather=climate(c,p.region,p.id)
 const tasks=active.filter(q=>q!==upcoming)
 const remaining=local.filter(q=>!complete(c,q)).length
 const missed=here&&missedCatch(c),sign=here&&birdSignal(c)
 const promoted=upcoming&&priority?.action==='mission:'+upcoming.key
 const featured=upcoming?textButton('mission:'+upcoming.key,person(leader,61)+'<span>'+label((upcoming.gym?'Gym Leader':upcoming.rocket?'Team Rocket':upcoming.tutorial?'Oak’s lesson':scene.org||'Trainer')+' · Lv. '+scene.level)+'<b>'+esc(publicTitle(c,upcoming))+'</b><small class="task-line">'+esc(questTitle(c,scene))+'</small></span>'+arrow,'k-feature',publicTitle(c,upcoming)):''
 const count=active.length-(promoted?1:0)
 const missionHint=count?count+' ready':!remaining?'Complete':remaining>(promoted?1:0)?'See requirements':'All missions'
 const missions=local.length?fold('missions','ScrollText','Local missions',missionHint,`<section class="k-section">
    ${upcoming?promoted?'':featured:lock?missionLink(c,lock):'<p class="k-solved">'+ico('CircleCheck',17)+'All missions complete</p>'}
    ${tasks.map(q=>missionLink(c,q)).join('')}
    ${btn('local:'+id,'View all missions'+arrow,'k-more')}
   </section>`,upcoming?person(leader,38):''):''
 const exits=adjacent(id).length
 const paths=fold('paths','Route','Connecting paths',exits===1?'1 exit':exits+' exits',
  (here?'<p class="k-detail">'+esc(placeDetail(c,p))+'</p>':'')+'<div class="k-chips">'+roads(c,p)+'</div>')
 const explore=exploreLabel(p)
 const mood=night(c)?' k-evening':''
 return `<aside class="k-side${here?'':' k-remote'}" aria-label="Location details">
  <div class="k-scroll">
   <div class="k-local-nav">${btn('hubMap',ico('ArrowLeft',17)+'Kanto map','k-nav-back')}${btn('hubPaths','Routes'+ico('Route',16),'k-nav-paths')}</div>
  <div class="k-local-head">
   <div class="k-scene${mood}" style="${placePicture(c,p)}" aria-hidden="true"></div>
   <div class="k-location">
   <div>${label(here?'You are here':'From '+pinName(c,whereabouts(c)))}<h2>${esc(pinName(c,p))}</h2></div>
   <span class="k-conditions"><span title="Local weather">${ico(weatherIcon[placeWeather],17)}${placeWeather}</span>${p.habitat?'<small>'+ico('PawPrint',13)+wildLevelLabel(c,p)+'</small>':''}</span>
  </div>
  </div>
   ${here?promoted?'<div class="k-first-task">'+featured+'</div>':priorityLink(priority):''}
   ${here?'':navigation(c,p)}
   ${btn('hubLocation',(here?explore:'Preview area')+ico('ArrowRight',17),'k-explore','','aria-expanded="false" aria-controls="k-hub-groups"')}
   <div id="k-hub-groups">${here?'':'<p class="k-detail">'+esc(placeDetail(c,p))+'</p>'}
   ${missed?btn('oakTrip',ico('Ball',18)+'Catch a partner with Oak'+arrow,'k-continue'):''}
   ${sign?btn('birdNote',ico(sign.emblem,17)+sign.title+arrow,'k-continue'):''}
   ${id==='indigo'&&here&&priority.action!=='leagueDesk'&&canEnterLeague(c)?btn('leagueDesk',ico('Trophy',20)+(c.ending?'League rematch':'Enter the League'),'gold k-challenge'):''}
   <div class="k-options">
    ${here?services(c,p,priority):''}
    ${missions}
    ${wildCard(c,p,here)}
    ${paths}
   </div>
  </div>
  </div>
 </aside>`
}
// Only the boulder moves in this pass. The path through the original
// starting marker is usable ground, not a second piece to control.
function victoryPass(p,s){
 const rock=`<svg class="pass-rock" aria-hidden="true" viewBox="0 0 48 48">
  <ellipse cx="24" cy="40" rx="21" ry="5" fill="#0b1e2c" opacity=".55"/>
  <path d="M4 29 10 13 24 5 38 11 45 28 38 39 17 42 5 36Z" stroke="#37271f" stroke-width="2.5" stroke-linejoin="round" fill="#9c5b37"/>
  <path d="M4 29 10 13 24 5 38 11 26 15 16 27Z" fill="#ffe399"/>
  <path d="M16 27 26 15 38 11 35 26 24 36Z" fill="#eaa557"/>
  <path d="M4 29 16 27 24 36 17 42 5 36Z" fill="#c58347"/>
  <path d="M24 36 35 26 45 28 38 39 17 42Z" fill="#774631"/>
  <path d="m10 22 4-7 9-5" fill="none" stroke="#fff5cb" stroke-width="3" stroke-linecap="round"/>
 </svg>`
 const plate='<span class="pass-plate">'+ico('Target',32)+'</span>'
 const position=i=>'row '+(Math.floor(i/5)+1)+', column '+(i%5+1)
 const cells=Array.from(p.rows.join(''),(tile,i)=>{
  const piece=i===s.rock?rock:i===p.hole?plate:''
  const name=i===s.rock?'Boulder':i===p.hole?'Pressure plate':tile==='#'?'Wall':'Path'
  return '<span class="k-square '+(tile==='#'?'wall':'road')+'" role="img" aria-label="'+name+', '+position(i)+'">'+piece+'</span>'
 }).join('')
 const arrows=['left','up','down','right'].map(k=>ib('puzzle:'+k,'Arrow'+k[0].toUpperCase()+k.slice(1),'Push boulder '+k,'mini '+k,28)).join('')
 return `<div class="k-pass">
  <div class="k-board" role="group" aria-label="Victory Road · 5 by 5">${cells}</div>
  <div class="pass-hand">
   <div class="pass-key"><span>${rock}Boulder</span><span>${plate}Pressure plate</span></div>
   <div class="k-control" role="group" aria-label="Boulder at ${position(s.rock)}. Pressure plate at ${position(p.hole)}.">${arrows}</div>
  </div>
 </div>`
}
export const worldScreens={
 world(select,focus=false){
  const c=this.c
  if(!this.home){
   this.seq++;this.stage.fxToken++;this.stage.playing=false;this.acting=false
   this.mapSelected=c.place;this.openActivity=null;this.hubLocal=false
  }
  this.home=true;this.auto=false;clearTimeout(this.autoTimer);this.editor=null
  this.float.innerHTML='';this.hud.innerHTML='';this.preview=null;this.introduce=[]
  this.modalState(true);this.hideViewer?.()
  this.page='world';this.previous='';this.locked=true
  this.save()
  if(pendingChoice(c))return this.choice()
  if(c.league)return this.leagueDesk()
  if(c.puzzle)return this.fieldPuzzle()
  if(!worldOpen(c))return this.introduction()
  if(c.cityStep!=null&&c.cityStep<5&&c.place==='viridian')return this.cityLesson()
  this.audio.setScene('world',c.region,night(c))
  if(this.lastJourney!==c){this.mapCamera=null;this.mapSelected=c.place;this.lastJourney=c;this.openActivity=null;this.hubLocal=false;this.allPlaces=false}
  if(!select)restoreHub(this,landmarks)
  const id=landmarks[select]?select:landmarks[this.mapSelected]?this.mapSelected:c.place
  if(id!==this.mapSelected||this.hubAt!==c.place){this.hubLocal=false;this.openActivity=null}
  this.hubAt=c.place;this.mapSelected=id
  const selected=landmarks[id],inbox=refreshMessages(c,this.settings?.calls)
  const target=mapPriority(c).action.match(/^(?:pin|locate):(.+)$/)?.[1]
  this.modal.innerHTML=`<main class="k-world" aria-label="Kanto region">
    ${status(c,inbox)}
    ${notice(c,selected)}
    <footer class="k-dock"><nav aria-label="Trainer tools">${partyRow(c)+menu.map(row=>navBtn(row,c,inbox)).join('')}</nav></footer>
    <div class="k-viewport">${mapArt(c,id,night(c),this.settings,this.allPlaces,target)}</div>
  </main>`
  const release=bindHub(this,id)
  bindMap(this,focus?id:null)
  const unbind=this.releaseMap
  this.releaseMap=()=>{release();unbind()}
  // Save the booked trail, so inspecting its lineup survives a reload.
  if(id===c.place&&c.hunt)this.save()
  this.openChallengeHash?.(true)
 },
 route(i){
  const p=landmarks[i]||landmarks[gymPlaces[+i]]
  if(!p)return
  if(!this.home){this.toast('Return to the map to travel.');return}
  this.world(p.id,true)
 },
 destinations(fly=false){
  const c=this.c
  if(fly&&(!this.home||!worldOpen(c)||pendingChoice(c)))return
  const stops=fly?flyStops(c):places
  if(!stops.length)return
  const buttons=stops.map(p=>{
   const lock=!fly&&access(c,p.id),here=p.id===c.place
   const status=fly?'Fly · 1 h':here?'You are here':lock||(c.visited.includes(p.id)?'Visited':'First visit')
   const levels=!fly&&wildLevelLabel(c,p)
   const note=levels?status+' · '+levels:status
   return btn(fly?'go:'+p.id+':fly':'locate:'+p.id,ico(lock?'Lock':here?'LocateFixed':placeIcon(p),18)+'<span><b>'+esc(pinName(c,p))+'</b><small>'+esc(note)+'</small></span>'+arrow,'k-place',pinName(c,p)+(lock?' · '+lock:'')+(levels?' · '+levels:''),'data-stop="'+p.id+'" data-destination="'+esc(p.name.toLowerCase()+(p.number?' route '+p.number:''))+'"')
  }).join('')
  const rule=fly?'<p class="note">'+flyRule+' Flights are free.</p>':
   '<p class="note">Route 1 stays at Lv. '+fixedRange(landmarks.r1).join('–')+'. Route 22 scales with your party and Badges. Search for <b>fixed</b>, <b>scaled</b> or a level like <b>Lv. 5</b>.</p>'
  this.dialog('destinations',fly?'Fly to a Pokémon Center':'Find a place',`${rule}<label class="k-filter">${ico('Search',18)}<input type="search" id="atlasFind" aria-label="Search Kanto" placeholder="${fly?'Town or city':'Town, route, landmark or Lv. 5'}" autocomplete="off"></label><div class="k-places">${buttons}</div><p class="note k-noresults" hidden>No locations found.</p>`,{width:760,back:'world',label:fly?travelNote(c,'fly'):c.visited.length+' / '+places.length+' visited'})
  const search=this.modal.querySelector('input')
  search.oninput=()=>{
   const query=search.value.trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'')
   const mode=!fly&&query.match(/^(fixed|scaled)\b/)?.[1]
   const term=mode?query.slice(mode.length).trim():query
   const level=!fly&&term.match(/^(?:lv\.?|level)\s*(\d+)$/)
   let count=0
   for(const el of this.modal.querySelectorAll('[data-destination]')){
    const p=landmarks[el.dataset.stop],range=level&&habitatLevels(c,p)
    const match=level?range&&+level[1]>=range[0]&&+level[1]<=range[1]:el.dataset.destination.normalize('NFD').replace(/\p{Diacritic}/gu,'').includes(term)
    el.hidden=!match||!!mode&&(!p.habitat||!!fixedRange(p)!==(mode==='fixed'))
    if(!el.hidden)count++
   }
   this.modal.querySelector('.k-noresults').hidden=!!count
  }
  if(matchMedia('(pointer:fine)').matches)search.focus()
 },
 fieldPuzzle(){
  const c=this.c,s=c.puzzle,p=puzzles[s?.id]
  if(!p)return this.world()
  const show=(body,width=450)=>this.dialog('fieldPuzzle',p.title,`<p>${esc(p.hint)}</p>${body}<p class="note">${esc(travelNote(c,p.gate))}</p>`,{label:landmarks[s.id].name,width,lock:true,foot:btn('puzzle:cancel','Back to map','secondary')+btn('puzzle:reset',ico('RotateCcw',16)+'Reset','secondary')})
  if(s.id==='victory')return show(victoryPass(p,s),620)
  const action=p.gate==='cut'?btn('puzzle:cut','Cut','gold','Cut the selected tree',s.step?'':'disabled'):p.gate==='flash'?btn('puzzle:light','Flash','gold','Light the tunnel',s.lit?'disabled':''):['left','up','down','right'].map(k=>ib('puzzle:'+k,'Arrow'+k[0].toUpperCase()+k.slice(1),'Push '+k,'mini')).join('')
  const cells=Array.from(p.rows.join(''),(tile,i)=>{
   const chosen=p.path?.[s.step]===i&&s.lit,select=p.answer===i&&s.step
   const type=i===s.rock?'Pickaxe':tile==='T'?'Trees':tile==='O'?'Target':chosen?'Sparkles':tile==='@'?'Ball':''
   const state=tile==='#'?'wall':select?'chosen':p.path?.slice(0,s.step).includes(i)?'walked':'road'
   return btn('puzzle:'+i,type?ico(type,22):'','k-square '+state,({Pickaxe:'Boulder',Trees:'Small tree',Target:'Pressure plate',Sparkles:'Glint',Ball:'You'})[type]||'Path',tile==='#'||p.rock!=null?'disabled':'')
  }).join('')
  show(`<div class="k-board${p.gate==='flash'&&!s.lit?' dark':''}">${cells}</div><div class="k-control">${action}</div>`)
 },
 moveTo(id,how='walk'){
  const c=this.c
  if(!this.home||!worldOpen(c)||!landmarks[id]||pendingChoice(c)||c.league)return
  const plan=travelPlan(c,id,how)
  if(plan.puzzle&&startPuzzle(c,plan.to)){c.destination=id;this.save();return this.fieldPuzzle()}
  if(!travel(c,id,how)){this.toast(plan.blocked||'This path is closed.');return}
  if(c.place===id)delete c.destination
  else c.destination=id
  this.world(c.place,true)
 },
 atlasAction(cmd,args){
  const [a,y]=args,c=this.c
  switch(cmd){
   case 'hubMissing':case 'hubLocation':case 'hubMap':case 'hubPaths':case 'hubPlaces':
    if(this.page==='world'&&this.home)this.hubView?.(cmd)
    break
   case 'pin':if(this.home)this.world(a);break
   case 'locate':if(this.home)this.world(a,true);break
   case 'destinations':this.destinations(a==='fly');break
   case 'mapLegend':case 'mapOption':{
    if(!this.home||this.page!==(cmd==='mapOption'?'mapLegend':'world'))break
    if(cmd==='mapOption'){
     if(!['mapRequests','mapCleared'].includes(a))break
     this.settings[a]=!this.settings[a];this.options()
    }
    this.dialog('mapLegend','Map symbols',mapLegend(this.settings),{width:440,back:'world',label:'Kanto',foot:btn('world','Back to map','gold')})
    if(a)this.modal.querySelector('[data-act="mapOption:'+a+'"]')?.focus({preventScroll:true})
    break
   }
   case 'atlasZoom':this.mapZoom?.(a);break
   case 'region':this.route(a);break
   case 'go':this.moveTo(a,y);break
   case 'puzzle':{
    if(this.page!=='fieldPuzzle'||!c.puzzle)break
    const id=c.puzzle.id
    if(a==='cancel'){delete c.puzzle;delete c.destination;this.world();break}
    if(a==='reset')startPuzzle(c,id)
    else{
     const moved=puzzleMove(c,a)
     if(moved==='open'){this.moveTo(c.destination||id);break}
     if(!moved){this.toast(id==='victory'?'A wall blocks the boulder. Try another arrow.':'Try another spot. You can reset the puzzle at any time.');break}
    }
    this.save();this.fieldPuzzle()
    break
   }
   case 'birdNote':{
    const signal=this.home&&birdSignal(c)
    if(!signal)break
    const key=signal.stage==='near'?'locate:'+signal.home:signal.stage==='end'?'entry:'+signal.id:'mission:'+signal.mission
    const title=signal.stage==='near'?'View '+landmarks[signal.home].name:signal.stage==='end'?'Open Pokédex':'View encounter'
    this.dialog('birdNote',signal.title,
     '<div class="region-title">'+person(0,71)+'<p>'+esc(signal.text)+'</p></div>'+
     (signal.stage==='later'&&!c.ending?'<p class="note">You’ve earned its respect. Return as Champion to earn its trust.</p>':''),
     {back:'world',width:480,label:whereabouts(c).name+' · Call from Oak',foot:btn(key,title+arrow,'gold')})
    break
   }
   case 'familyStudy':{
    const step=this.home&&studyStep(c)
    if(!step)break
    const sites=c.familyStudy?.map(id=>landmarks[id].name).join(' and ')
    this.dialog('familyStudy','An adaptable partner',
     artFace(133,76)+'<p>Oak needs field notes on two different habitats. Win a wild expedition in each, then return to Pallet Town to take an Eevee home. You can do this study again.</p>'+
     (sites?'<p>Recorded · '+esc(sites)+'</p>':''),
     {label:'Professor Oak · Family research',back:'world',width:450,foot:step==='observe'?btn('world','Continue study','secondary'):btn('familyReward:'+step,step==='start'?'Start research':'Welcome Eevee','gold')})
    break
   }
   case 'familyReward':{
    if(!this.home||this.page!=='familyStudy'||a!==studyStep(c))break
    if(a==='collect'){
     if(!claimStudy(c)){this.toast(boxFull);break}
     record(c,'Eevee joined after your habitat study.');this.toast('Eevee joined you!');this.audio.fx('catch')
    }else if(!beginStudy(c))break
    this.save();this.world()
    break
   }
   case 'visitFuji':if(!service(c))this.toast('Come back tomorrow.');else{this.save();this.toast('Party friendship +8');this.audio.fx('heal')}break
   case 'visitLab':this.dialog('lab','Cinnabar training',`<p>One partner may gain a level each day, up to your Badge limit of ${capFor(c)}.</p>${c.order.map(i=>btn('labTrain:'+i,artFace(c.box[i],34)+'<span><b>'+esc(c.box[i].nickname||species[c.box[i].id].name)+' · Lv. '+c.box[i].level+'</b></span>','k-task','',c.labDay===c.day||c.box[i].level>=capFor(c)?'disabled':'')).join('')}`,{back:'world',width:450});break
   case 'labTrain':if(this.page==='lab'&&service(c,+a)){this.world();this.toast('Training complete. Check the Move Reminder for new options.')}break
   case 'partyHome':this.showTeam();break
   default:return discoveryAction(this,cmd,a)
  }
  return true
 }
}
