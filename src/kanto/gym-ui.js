import {btn,ico,esc,label} from '../icons.js'
import {person} from '../portraits.js'
import {medal} from '../badges.js'
import {badge} from '../ui.js'
import {getLearn} from '../roster.js'
import {rainPartner,rainLevel} from '../rain-advice.js'
import {gymFocus} from '../move-reminder.js'
import {color} from '../rules.js'
import {catalogByKey,complete} from '../story.js'
import {gyms,missionAt,unmet,worldOpen,capFor,gymHint,currentStep} from './progress.js'
import {gymPlaces,landmarks} from './atlas.js'
import {trailTo} from './travel.js'

const strategies=[
 'Take the ridge to break a sturdy defense.',
 'Control the banks and the current.',
 'Watch the turn order as Speed changes.',
 'Spread out to stay clear of vines.',
 'Switch partners before poison wears them down.',
 'Leave room to escape a surprise teleport.',
 'Change the weather or race the heat.',
 'Keep a safe distance between partners.'
]
export const secretLeader=(c,i)=>i===7&&!complete(c,'takeover')
export const secretMission=(c,q)=>secretLeader(c,q.gymId??q.mentor??q.rematch)
export const publicTitle=(c,q)=>q.key==='silphTest'?missionAt(c,q).title:secretMission(c,q)&&q.rematch===7?'Viridian Gym rematch':q.title
export const gymLabel=c=>!c.badges.length?'Choose a Gym':c.badges.length===7?'Final Gym':'Gym guide'
const nextTask=(c,i)=>catalogByKey[(c.badges.includes(i)?complete(c,'mentor'+i)?'rematch':'mentor':complete(c,'coach'+i)?'gym':'coach')+i]

// Give the player a preparation option before committing to a trip.
// Keep the more detailed lesson in the battle briefing.
function strategy(c,i){
 if(c.badges.length||i!==2&&i!==6)return strategies[i]
 const party=c.order.map(index=>c.box[index]).filter(m=>m.condition!==0)
 const focus=gymFocus(i,party)
 if(i===2)return focus?focus.name+' can slow Electric foes.':'Diglett is immune to Electric moves.'
 if(party.some(m=>getLearn(m).includes(focus.name)))return 'Use Rain Dance to weaken Fire moves.'
 const rain=rainPartner(c)
 if(rain?.ready)return 'A partner in your PC can use Rain Dance.'
 if(rain)return rain.m.level<rainLevel?'Train your Psyduck to Lv. '+rainLevel+' for Rain Dance.':'Heal your Psyduck for Rain Dance.'
 return 'Psyduck in Cerulean learns Rain Dance at Lv. '+rainLevel+'.'
}
function gymCard(c,g){
 const i=g.id,id=gymPlaces[i],p=landmarks[id],q=nextTask(c,i),won=c.badges.includes(i)
 const hidden=secretLeader(c,i),lock=unmet(c,q),done=complete(c,q)
 const {steps,blocked}=trailTo(c,id)
 const pinned=c.focus===q.key
 const route=p.id===c.place?'You are here':blocked||steps.length+' stop'+(steps.length===1?'':'s')
 const text=hidden?'Earn the other seven Badges and end the Silph Co. takeover.':lock&&!won?lock:strategy(c,i)
 const leader=hidden?'Unknown Leader':g.name
 const status=won?g.badge+' Badge earned':hidden||lock?'Closed':'Ace · Lv. '+(missionAt(c,catalogByKey['gym'+i]).level+1)
 const icon=won?medal(i,28,'guide'):pinned||hidden?'':ico(lock?'Lock':'ChevronRight',18)
 const face=hidden?'<span class="k-hidden-leader">'+ico('Lock',25)+'</span>':person(g.npc,60)
 const info=hidden?'':badge(g.type)
 const next=won?done?'Complete':!lock?q.rematch!=null?'Rematch':'Leader request':'Training':pinned?'Following':route
 return btn('gymGuide:'+i,`<span class="k-coach" style="--t:${hidden?'#b1cae8':color(g.type)}">${face}<span>
   ${label(p.name)}<b>${leader} ${info}</b><small>${esc(text)}</small>
  </span>${icon}</span><span class="k-gym-status"><span>${status}</span><span>${ico(pinned?'Flag':won?'Medal':'Route',14)}${esc(next)}</span></span>`,
  'k-gym-card'+(won?' won':'')+(pinned?' pinned':''),'',hidden||lock&&!won?'disabled':'')
}
export function gymBoard(c){
 const remaining=7-Math.min(7,c.badges.length)
 const blocked=c.badges.length===7&&secretLeader(c,7)
 const high=Math.max(...c.order.map(i=>c.box[i].level))
 const intro=!c.badges.length&&high<missionAt(c,catalogByKey.gym0).level+1?
  'Choose any of seven Gyms. Each Badge makes the next Gym tougher. Your party’s highest level is '+high+'. Try a wild expedition for EXP and new partners.':
  remaining?gymHint(c)+' The Leaders get stronger with each Badge you earn. Set a route now and change it whenever you like.':
  blocked?'Only Viridian Gym remains. Help Officer Jenny end the Silph Co. takeover to open its doors.':
  c.badges.length===7?'Viridian Gym is open. Giovanni is ready for your final Badge challenge.':
  !c.ending?'All eight Badges are yours. Choose a Leader for a personal request or a rematch after the League.':
  gyms.every(g=>complete(c,'rematch'+g.id))?'You won all eight rematches. Choose a Gym to revisit its city.':
  'Welcome back, Champion! Complete each Leader’s request to open their rematch.'
 const order=gyms.slice().sort((a,b)=>Number(c.badges.includes(a.id))-Number(c.badges.includes(b.id)))
 const link=blocked?btn('casebook:gyms',ico('Search',17)+'Follow the investigation'+ico('ChevronRight',16),'k-continue k-case-link'):''
 return '<p class="k-gym-note">'+intro+'</p>'+link+'<div class="k-gym-list">'+order.map(g=>gymCard(c,g)).join('')+'</div>'
}
export function showGyms(app){
 const c=app.c
 if(!app.home||c.league||!worldOpen(c))return
 const back=app.page==='journal'?'journal:story':'world'
 app.dialog('gyms',gymLabel(c),gymBoard(c),{width:860,back,label:c.badges.length+' / 8 Badges · Level limit '+capFor(c)})
}
export function followGym(app,i){
 const c=app.c
 if(app.page!=='gyms'||!gyms[i]||secretLeader(c,i))return
 const q=nextTask(c,i)
 if(unmet(c,q))return app.local(q.place)
 // Taking a detour to earn a required Badge keeps the long-term goal.
 const keep=currentStep(c)?.gyms&&!c.badges.includes(i)
 if(!keep)c.focus=q.key
 if(keep&&c.place!==q.place)c.destination=q.place
 else delete c.destination
 app.world(q.place,true)
}
