// Encounters remember one nearby disturbance until the next decision.
// Observing it never advances a timer, rolls a die or grants a free action.
import {dist,near,wet} from '../boards.js'

const codes=['throw','caught','hit','help','spark']
export function validNotice(n,number,slot){
 return !!n&&codes.includes(n.reason)&&number(n.uid,1)&&slot(n.tile)
}
export function noticeWild(b,attacker,target,action){
 if(b.mode!=='Expedition'||b.tutorial||attacker.side||!target.side||!target.wild)return
 for(const v of b.units){
  if(!v.wild||!v.side||v.reserve||!v.hp)continue
  const own=v===target
  if(!own&&dist(b.tiles[target.i],b.tiles[v.i])>3)continue
  const reason=action==='caught'?'caught':own?action==='throw'?'throw':'hit':
   action==='spark'&&v.id===25?'spark':'help'
  // In a spread attack, a later hit on a companion must not obscure a
  // direct hit on this Pokémon. A subsequent capture always matters.
  if(!own&&reason!=='caught'&&['throw','hit'].includes(v.notice?.reason))continue
  v.notice={uid:attacker.uid,tile:target.i,reason}
 }
}

const sheltered=(b,t)=>near(b,t).some(p=>p.prop||p.h>t.h+1)
const rock=(b,t)=>near(b,t).some(p=>p.prop==='rock'||p.kind==='stone')
const voltage=(b,t)=>b.weather==='Thunder'&&b.tiles[b.lightning]&&
 dist(t,b.tiles[b.lightning])<=3&&t.i!==b.lightning

// Small preferences break close calls. They never create a destination
// or a move. Give them up promptly if a companion has blocked the way.
export function habitatBias(b,u,t,intent){
 if(!intent.roaming||intent.stale)return 0
 const {focus,style,retreat}=intent
 const d=dist(b.tiles[focus.i],t)
 const shelter=sheltered(b,t)
 let value=0
 if(style==='timid'&&shelter&&(retreat||u.hp<u.max*.45))value+=3
 if(u.notice&&t.i!==u.i&&style!=='timid'&&!retreat){
  // Approach the last disturbance when the attacker has left the field.
  const point=b.tiles[u.notice.tile]
  value+=Math.max(0,3-dist(t,point))*.65
 }
 if(u.id===10&&t.kind==='grass'&&d<=4)value+=2
 if(u.id===25&&voltage(b,t)&&!wet(t))value+=2
 if(u.id===41||u.id===92){
  if(shelter)value+=3
  if(d<=3&&u.id===41&&Math.abs(b.tiles[focus.i].x-t.x)&&Math.abs(b.tiles[focus.i].z-t.z))value+=1.8
 }
 if(u.id===74)value+=Math.min(3,t.h)*.75+(rock(b,t)?2:0)
 if(u.id===129&&wet(t))value+=4
 if(u.id===104&&shelter&&u.hp<u.max*.55)value+=3
 if(u.id===130&&intent.provoked)value+=Math.max(0,5-d)*1.4
 if(u.id===19&&retreat&&d>=2&&intent.companions.some(v=>dist(t,b.tiles[v.i])<=1))value-=4
 return value
}

export function signatureValue(u,m,v,intent){
 if(!intent.roaming||intent.stale)return 0
 if(u.id===10&&m.name==='String Shot'&&!(v.stages?.speed<0)&&!v.status.snare)return 6
 if((u.id===11||u.id===14)&&m.name==='Harden'&&!(u.stages?.defense>0))return 5
 if(u.id===143&&m.name==='Rest'&&u.hp<u.max*.4)return 6
 if(u.id===130&&m.p>0&&intent.provoked)return 9
 return 0
}

const weatherBird={144:'Snow',145:'Thunder',146:'Sun'}
export function weatherResponse(u,weather){
 return weatherBird[u?.transformed||u?.id]===weather&&!!weather
}

// Read the decision actually paid for, including a guard or EP recovery.
// This is also used by replays. It never issues a combat command.
export function wildGesture(b,u,decision){
 if(!u?.wild||!u.side||b.mode!=='Expedition'||b.tutorial)return
 const {m,i,intent}=decision
 const id=u.transformed||u.id
 const src=b.tiles[i],moved=i!==u.i
 const threat=u.notice?.reason
 const cue=(pose,text)=>({pose,text})
 if(weatherResponse(u,b.weather)&&u.turns<=1)return cue('snarl',b.weather)
 if(intent==='protect'||u.style==='parent'&&threat==='help')return cue('windup','Protecting a partner')
 if(m?.name==='Transform')return cue('look','Studying a form')
 if(m?.name==='Teleport'||m?.name==='Splash')return cue('spring',m.name==='Teleport'?'Blink away':'Splash away')
 if(m?.name==='Rest')return cue('nap','Resting')
 if(m?.name==='Harden')return cue('windup','Hardening')
 if(m?.name==='String Shot')return cue('notice','Spinning silk')
 if(threat==='caught')return cue('notice','Partner caught')
 if(threat==='throw')return cue(u.style==='timid'?'notice':'shake','On alert')
 if(id===25&&(threat==='spark'||voltage(b,src)))return cue('notice','Sensing electricity')
 if(id===130&&threat)return cue('snarl','Riled up')
 if(id===143&&threat)return cue('shake','Disturbed')
 if(id===104&&u.hp<u.max*.45)return cue('windup','Bracing')
 if(intent==='retreat')return cue('notice',id===19?'Scattering':sheltered(b,src)?'Seeking cover':'Retreat')
 if((id===95||u.style==='keeper')&&(threat||intent==='defend'))return cue('snarl','Defending home')
 if(threat==='help')return cue('notice','Partner under attack')
 if(id===54&&!m)return cue('curious','Looking around')
 if(id===143&&!m&&!moved)return cue('nap','Resting')
 if((id===41||id===92||u.style==='ambush')&&moved&&sheltered(b,src))return cue('look','Taking cover')
 if(u.style==='pack'&&!m&&moved&&b.units.some(v=>v.side===u.side&&v!==u&&v.hp&&!v.reserve&&dist(src,b.tiles[v.i])<=1))
  return cue('notice',id===16?'Flocking':'Regrouping')
 if(!m&&!decision.guard&&[16,19].includes(id)&&src.kind==='grass'&&!threat&&u.energy<u.cap)return cue('eat','Foraging')
 if(!threat&&!m&&moved&&u.turns<=1)return cue('notice','Investigating')
 if(threat||u.turns<=1)return cue('notice',threat?'On alert':'Spotted you')
}
