import {active,unit,actions,range,where,travelerGuard,terrainCost,groundedInWater,effectiveness,skyborn} from './combat.js'
import {travelPartner} from './objectives.js'
import {routeInfo} from './planning.js'
import {afterStep,reachableEnemies} from './positions.js'
import {readMoves} from './move-reading.js'
import {dist,wet} from './boards.js'
import {esc,ico} from './icons.js'
import {routeHUD} from './tactical-ui.js'

// Describe only effects that apply to this partner on this board. Movement
// cost can differ even for two partners looking at the same stretch of river.
function terrainNotes(b,u,t,route,field,path){
 const notes=[]
 const discount=u.held==='Magic Balloon'?path.find(i=>terrainCost(b,u,b.tiles[i])>1):undefined
 const cost=terrainCost(b,u,t)-Number(discount===t.i)
 if(discount!=null)notes.push('Magic Balloon saved 1 Step')
 if(cost>1)notes.push('Tile cost '+cost)
 if(route.wet&&u.status.burn)notes.push('Clears burn')
 if(wet(t)){
  if(field&&groundedInWater(field,active(field))&&effectiveness({type:'Electric',p:1},u))
   notes.push('Take +15% Electric damage')
  else if(!skyborn(u))notes.push('Conducts electricity')
 }else if(!t.burn&&!t.cloud){
  if(t.kind==='grass')notes.push('Grass can catch fire')
  if(t.kind==='ice')notes.push('Fire melts this crossing')
  if(t.kind==='wood')notes.push('Fire can break this bridge')
  if(t.kind==='lava'&&!route.scorch)notes.push('Ignores scorch')
  if(t.kind==='sand'&&!route.seal)notes.push('Can flood')
 }
 return notes
}

export function stepReading(b,t,path,orders){
 const u=active(b)
 if(!u||!path?.length||t?.i!==path.at(-1))return
 const route=routeInfo(b,u,t,path,orders)
 const field=afterStep(b,t.i,route)
 const notes=terrainNotes(b,u,t,route,field,path)
 const guest=travelPartner(b)
 if(guest&&field){
  const was=travelerGuard(b,guest),next=travelerGuard(field)
  if(was&&!next){route.leaving=true;route.escort='Exposes '+guest.name}
  else if(next?.uid===u.uid)route.escort='Shields '+guest.name+' −35%'
 }
 const result={route,notes,threats:[],tactical:[]}
 if(!field)return result
 const actor=active(field)
 result.threatUids=reachableEnemies(field,actor)
 result.threats=result.threatUids.map(uid=>unit(field,uid).name)
 const option=readMoves(field,null,false)
 const best=option?.best
 if(best){
  const {m,hit}=best
  result.strike={move:m.name,foe:option.v.name,damage:-hit.delta,delay:m.delay,recharge:!!m.recharge,uid:option.v.uid,aim:best.aim}
  if(hit.angle==='Rear')result.tactical.push('Rear +35%')
  if(hit.angle==='Flank')result.tactical.push('Flank +15%')
  if(hit.high)result.tactical.push(hit.high>0?'High ground +'+7*hit.high+'%':'Low ground −'+7*Math.abs(hit.high)+'%')
  if(m.r>1&&dist(t,field.tiles[best.aim])>range(field,actor,m))result.tactical.push('Range +1')
  if(hit.friendship)result.tactical.push('Friendship +10%')
  if(hit.notes?.includes('Charging Charm +20%'))result.tactical.push('Charging Charm +20%')
 }else if(option&&t.h>where(field,option.v).h+1&&actions(actor,field).some(m=>m.p>0&&m.r>1)){
  notes.push('Ranged moves reach 1 tile farther when aimed 2+ levels down')
 }
 return result
}

export function stepReport(info,label,height){
 if(!info)return ''
 const {route,notes,threats,strike,tactical}=info
 const danger=route.fatal||route.alarmLoss
 const count=threats.length
 const opponents=threats.map(esc).join(count===2?' and ':', ')
 const risk=count?'<span class="step-threat">'+ico('Crosshair',14)+opponents+' can hit you</span>':''
 return '<aside class="step-report panel">'+
  '<div class="step-title"><b>'+esc(label)+' · Ht. '+height+'</b>'+routeHUD(route)+'</div>'+
  (notes.length||risk?'<div class="step-effects">'+(notes.length?'<span>'+notes.join(' · ')+'</span>':'')+risk+'</div>':'')+
  (strike&&!danger?'<div class="step-strike">'+ico(strike.delay?'Clock':strike.recharge?'Hourglass':'Swords',14)+
   '<b>'+esc(strike.move)+' → '+esc(strike.foe)+' −'+strike.damage+' HP'+(strike.recharge?' · Recharge':'')+'</b>'+
   (tactical.length?'<span>'+tactical.join(' · ')+'</span>':'')+'</div>':'')+'</aside>'
}

