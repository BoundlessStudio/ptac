import {wildGesture} from './wild-sense.js'
import {friendlyCondition} from './wild-risk.js'
// Wild encounters share movement, forecasts and the turn queue with trainers.
// They only remember their own last turn and the number of companions lost.
import {actions,affordable,alive,affected,exposure,ferryPlan,flank,forecast,gap,missedTurn,movement,occupant,passengers,unit,validTarget,where} from '../combat.js'
import {dist,near,valid} from '../boards.js'

export const inHabitat=(b,u)=>b.mode==='Expedition'&&u.side===1&&u.wild&&!b.tutorial

export function rememberWild(b,u,decision){
 if(!u.wild||!inHabitat(b,u))return
 const cue=wildGesture(b,u,decision)
 if(cue)b.events.push({type:'response',uid:u.uid,i:u.i,to:decision.i,...cue})
 delete u.notice
 const past=u.wildTurn
 u.wildTurn={
  from:u.i,hp:u.hp,caught:b.captured.length,
  quiet:decision.m?.p>0?0:Math.min(3,1+(past?.quiet||0)),
  fled:decision.intent==='retreat',
  built:['vines','wall'].includes(decision.m?.effect)
 }
}
export function wildPurpose(b,u,decision,intent){
 if(!intent.roaming||decision.m&&decision.m.effect!=='warp')return decision
 const tile=b.tiles[decision.m?.effect==='warp'?decision.target:decision.i]
 const away=tile.i!==u.i&&gap(b,u,intent.focus,tile)>gap(b,u,intent.focus)
 if(intent.retreat&&away)return {...decision,intent:'retreat'}
 if(intent.ward&&gap(b,u,intent.ward,tile)===1)return {...decision,intent:'protect',ward:intent.ward.uid}
 if(intent.style==='keeper'&&dist(intent.den,tile)<=2)return {...decision,intent:'defend'}
 return decision
}

// Include empty aim tiles. A cone can pass between companions and a line
// can hit its target before the end of the ray. validTarget checks sight.
export function wildAims(b,m,others){
 if(m.target!=='tile'||!['cone','line','burst','cross'].includes(m.shape))return
 const radius=m.shape==='cross'?1:m.shape==='burst'?2:0
 if(radius&&m.type!=='Electric')return b.tiles.filter(t=>others.some(v=>dist(where(b,v),t)<=radius))
 return b.tiles
}
const clearTile=(b,u,t,hazards)=>{
 if(!t||!valid(t)||hazards.has(t.i))return false
 const risk=exposure(b,u,t)
 return !risk.scorch&&!risk.poison
}
const distance=(b,others,t)=>Math.min(...others.map(v=>dist(t,where(b,v))))

// Do not erect barriers that seal the only passage. Keep both sides of
// a line-of-sight break reachable around the obstacle, including on slopes.
// Reuse the normal movement rules for each Pokémon that can use the tile.
export function openAfterWall(b,t){
 if(!valid(t)||occupant(b,t)||t.i===b.goal)return false
 const tiles=b.tiles.slice()
 tiles[t.i]={...t,prop:'wall',duration:4}
 const blocked={...b,tiles}
 for(const v of alive(b)){
  const before=movement(b,v,true)
  if(!before.has(t.i))continue
  const after=movement(blocked,v,true)
  if(!after.size||[...before.keys()].some(i=>i!==t.i&&!after.has(i)))return false
  // The last reachable square beside a burrower or flier may be the
  // very square being walled off. It is also the end of the melee route.
  for(const opponent of alive(b)){
   if(opponent.side===v.side||gap(b,v,opponent)===1||dist(t,where(b,opponent))!==1)continue
   if(!near(b,where(b,opponent)).some(tile=>after.has(tile.i)))return false
  }
 }
 return true
}
function shelter(b,u,src,m,intent,others){
 if(src.i!==u.i||u.wildTurn?.built||intent.stale||b.round>12)return
 // Block a real shot aimed at a wounded partner or at our own position.
 // Avoid blocking a companion's charged attack.
 const target=intent.ward||u
 const protectedTile=where(b,target)
 const threatened=others.filter(v=>!missedTurn(v)).flatMap(v=>actions(v,b).filter(a=>a.p>0&&!a.delay&&a.r>1&&affordable(v,a)&&
  validTarget(b,v,a,protectedTile)&&affected(b,v,a,protectedTile).includes(target)&&forecast(b,v,a,target).power>0).map(a=>({v,a})))
 if(!threatened.length)return
 const nearDanger=threatened.some(({v})=>gap(b,target,v)<=1)
 if(nearDanger)return
 const options=near(b,protectedTile).filter(t=>validTarget(b,u,m,t,src)&&
  !b.casts.some(c=>c.i===t.i&&unit(b,c.uid)?.side===u.side))
 for(const t of options){
  const tiles=b.tiles.slice()
  tiles[t.i]={...t,prop:m.effect,duration:4}
  const field={...b,tiles}
  const blocked=threatened.some(({v,a})=>!validTarget(field,v,a,protectedTile))
  if(!blocked||!openAfterWall(b,t))continue
  if(intent.companions.some(v=>actions(v,b).some(a=>a.p>0&&others.some(w=>
   validTarget(b,v,a,where(b,w))&&!validTarget(field,v,a,where(b,w))))))continue
  return {target:t.i,score:target.hp<target.max*.5||intent.ward?49:16}
 }
}
function escape(b,u,src,m,intent,others,hazards){
 if(!intent.retreat||src.i!==u.i||intent.stale||distance(b,others,src)>3)return
 const start=distance(b,others,src)
 const reach=movement(b,u,true)
 let best
 for(const t of b.tiles){
  if(!clearTile(b,u,t,hazards)||!validTarget(b,u,m,t,src))continue
  const d=distance(b,others,t)
  if(d<start+2||!reach.has(t.i)||!near(b,t).some(k=>clearTile(b,u,k,hazards)&&!occupant(b,k)))continue
  const score=29+4*Math.min(d,6)+t.h
  if(!best||best.score<score)best={target:t.i,score}
 }
 return best
}
// An ambusher can use Shadow Step to cross an obstacle and line up a
// flank. Don't burn the turn to reach a tile we can walk to this turn,
// or when the landing would leave us stranded, exposed or out of EP.
function ambush(b,u,src,m,intent,others,hazards){
 if(intent.style!=='ambush'||intent.stale||intent.past?.quiet)return
 const v=intent.focus,mark=where(b,v)
 const options=actions(u,b).filter(a=>a.p>0&&a.c<=u.energy-m.c+1)
 if(!options.length)return
 const steps=movement(b,u),walk=movement(b,u,true)
 let best
 for(const t of b.tiles){
  if(steps.has(t.i)||!walk.has(t.i)||!clearTile(b,u,t,hazards)||!validTarget(b,u,m,t,src))continue
  const side=flank(mark,v.dir,t)
  if(side==='Front'||dist(t,mark)>=dist(src,mark)||distance(b,others,t)<2)continue
  const hidden=near(b,t).some(n=>n.prop||n.h>t.h+1)
  if(side!=='Rear'&&!hidden)continue
  if(!options.some(a=>validTarget(b,u,a,mark,t)))continue
  const score=22+Number(hidden)*7+Number(side==='Rear')*9
  if(!best||score>best.score)best={target:t.i,score}
 }
 return best
}
function carry(b,u,src,m,intent,others,hazards){
 if(!intent.companions.length||intent.stale||src.i!==u.i)return
 let best
 for(const v of passengers(b,u,src)){
  const from=where(b,v),d=distance(b,others,from)
  const danger=hazards.has(v.i)||exposure(b,v).scorch||exposure(b,v).poison
  if(!danger&&(v.hp>v.max*.50||d>3))continue
  const reachable=movement(b,v,true),home=movement(b,u,true)
  for(const dest of b.tiles){
   if(!home.has(dest.i)||!clearTile(b,u,dest,hazards)||!validTarget(b,u,m,dest,src))continue
   const trip=ferryPlan(b,u,dest,v.uid,src)
   if(!trip||!clearTile(b,v,trip.landing,hazards)||!reachable.has(trip.landing.i))continue
   const gain=distance(b,others,trip.landing)-d
   if(gain<(danger?0:2)||distance(b,others,dest)<2)continue
   const score=(danger?74:41)+Math.min(gain,4)*4
   if(!best||best.score<score)best={score,target:dest.i,passenger:v.uid}
  }
 }
 return best
}
export function wildUtility(b,u,m,intent,others,hazards){
 const src=where(b,u)
 if(m.effect==='warp')return escape(b,u,src,m,intent,others,hazards)??ambush(b,u,src,m,intent,others,hazards)
 if(m.effect==='ferry')return carry(b,u,src,m,intent,others,hazards)
 if(['wall','vines'].includes(m.effect))return shelter(b,u,src,m,intent,others)
}

// The ordinary impact preview includes pushes, conductive water, follow-on
// hazards, interruptions and defensive items. Apply it even on Relaxed.
export function unsafeWildHit(b,u,m,p){
 if(friendlyCondition(b,u,p,m)||p.risks.some(id=>id!==u.uid))return true
 if(p.exposed?.some(hit=>hit.side===u.side&&hit.damage>0))return true
 for(const ally of alive(b)){
  if(ally.side!==u.side||ally.uid===u.uid)continue
  const hit=p.rows.find(r=>r.uid===ally.uid)
  if(hit&&(hit.ko||hit.delta<0||hit.interrupted||hit.removed.includes('sleep')&&m.p>0))return true
  const i=hit?.landing??ally.i
  if(p.changes.ignite?.includes(i)&&!ally.types.includes('Fire'))return true
  if(p.changes.poison?.includes(i)&&!ally.types.includes('Poison')&&!ally.types.includes('Steel'))return true
  if(p.changes.flood?.includes(i)&&ally.mode!=='swim'&&ally.mode!=='fly'&&!ally.types.includes('Water'))return true
 }
 return false
}
