import {blockedCatch,freeSpaces} from './capacity.js'
import {active,actions,affordable,alive,ballChoices,exposure,gap,itemMove,landingRoute,move,movement,sandImmune,startDamage,timeline,unit,validTarget,where} from './combat.js'
import {needsWarning,preview,reachableEnemies} from './planning.js'
import {capsuleStyles} from './balls.js'

export const catchModes=['Off','Tracked & Shiny','Unregistered','All Wild']
export const throwLimit=3
// Allow up to three preparations per target, even if it heals itself.
const setupLimit=3,minGain=15,strongChance=65

export function catchTarget({b,c,ctx,settings}){
 const mode=catchModes.indexOf(settings.autoCatch)
 if(mode<1||!ctx?.expedition||!b.wild||b.practice||b.objective!=='defeat')return
 const u=active(b)
 if(!u||u.side||u.npc)return
 const known=new Set([...c.caught,...b.captured.map(uid=>unit(b,uid).id)])
 const priority=v=>v.luminous?4:v.uid===b.trailUid?3:mode>=2&&!known.has(v.id)?2:mode===3?1:0
 return b.units.filter(v=>v.wild&&v.side&&v.hp>0&&!v.reserve&&!v.left&&priority(v))
  .sort((a,d)=>priority(d)-priority(a)||a.hp/a.max-d.hp/d.max)[0]
}

// Save specialty balls when a cheaper throw is nearly as likely to work.
// Use the same policy before and after a move. A Master Ball is manual only.
function pickBall(b,u,v){
 const options=ballChoices(b,u,v).filter(o=>o.name!=='Master Ball')
 if(!options.length||v.luminous)return options[0]
 return options.filter(o=>o.chance>=options[0].chance-15)
  .sort((a,d)=>capsuleStyles[a.name].price-capsuleStyles[d.name].price)[0]
}
function hazardous(b,v){
 const tile=exposure(b,v)
 return tile.scorch||tile.poison||startDamage(b,v)>0
}
function setup(app,u,v,pick,steps){
 const {b}=app
 if(v.luminous||v.hp<=1||u.hp*4<=u.max||pick.chance>=strongChance||b.casts.length||b.lightning!=null||
   hazardous(b,v)||(app.autoSetups?.get(v.uid)||0)>=setupLimit)return
 // A teammate can follow up on our move immediately. If a wild Pokémon
 // acts next, favor a decent throw or protect a partner already at half HP.
 const next=timeline(b,2)[1],partner=unit(b,next?.uid)
 if((pick.chance>=40||u.hp*2<=u.max)&&partner?.side)return
 // Diglett is safe in sand. Only set up if the target is immune and
 // another throw is possible before anyone takes the next sand damage.
 if(b.weather==='Sandstorm'&&(!sandImmune(v)||!partner||partner.side||partner.npc||b.time+next.tick>=b.nextRound))return
 // When outnumbered, avoid lunges and pushes. A ranged hit with no other
 // effect is worth a turn only if it leaves a strong throw.
 const fieldUnits=alive(b)
 const outnumbered=fieldUnits.filter(w=>w.side).length>fieldUnits.length/2
 const moves=actions(u,b).filter(m=>{
  if(!affordable(u,m)||m.delay||m.recharge||m.shape!=='single')return false
  if(m.name==='False Swipe'||!m.p&&m.effect==='paralysis'&&!v.status.paralysis)return true
  if(outnumbered)return m.p>0&&!m.effect&&m.r>=2
  return m.p>0&&['','paralysis','push','dash','chain'].includes(m.effect)
 })
 if(!moves.length)return
 let best,highest=pick.chance+minGain-1
 // A push, dash or uphill approach can change the damage, landing hazards
 // and ball bonus. Preview each legal approach without touching the live roll.
 for(const i of steps){
  const legal=moves.filter(m=>validTarget(b,u,m,where(b,v),b.tiles[i]))
  if(!legal.length)continue
  const field=i===u.i?b:structuredClone({...b,events:[],log:[]})
  if(field!==b&&(!move(field,i)||field.end||active(field)?.uid!==u.uid||active(field).hp<u.hp))continue
  if(hazardous(field,active(field)))continue
  for(const m of legal){
   let after
   const shot=preview(field,active(field),m,field.tiles[v.i],null,v.uid,state=>{after=state})
   if(!shot||needsWarning(shot)||shot.rows.some(r=>r.ko||r.uid!==v.uid&&(r.delta<0||r.added.length)))continue
   // Thunderbolt can arc to another foe or conduct through water. Only
   // use a chain when the actual preview affects the intended target alone.
   if(m.effect==='chain'&&shot.rows.some(r=>r.uid!==v.uid))continue
   const target=unit(after,v.uid),actor=unit(after,u.uid)
   if(hazardous(after,target)||hazardous(after,actor))continue
   const chance=pickBall(after,actor,target)?.chance
   if(outnumbered&&m.p&&m.name!=='False Swipe'&&chance<strongChance)continue
   // At equal odds, paralysis leaves more HP and slows the target.
   if(chance>highest||chance===highest&&best?.m.p>0&&!m.p){
    best={i,m,target:v.i,setupUid:v.uid}
    highest=chance
   }
  }
 }
 return best
}

// Throwing from further away costs no extra turn or catch chance. Before
// a wild turn, leave room for a miss and for the other wild Pokémon.
function throwTile(b,u,tiles){
 const first=tiles[0]
 if(tiles.length<2||u.status.pursuit||b.casts.length||b.lightning!=null||!unit(b,timeline(b,2)[1]?.uid)?.side)return first
 const wild=alive(b).filter(w=>w.side),wet=exposure(b,u).wet
 const space=i=>wild.reduce((sum,w)=>sum+gap(b,u,w,b.tiles[i]),0)
 let best=first,most=space(first)
 for(const i of tiles.slice(1)){
  const score=space(i)
  if(score<=most)continue // Keep the original throw, including no walk, on a tie.
  const risk=exposure(b,u,b.tiles[i])
  if(risk.scorch||risk.poison||risk.wet&&!wet)continue
  const arriving={...u,i},field={...b,units:b.units.map(w=>w===u?arriving:w)}
  if(reachableEnemies(field,arriving).length)continue
  best=i;most=score
 }
 return best
}

export function catchTurn(app){
 const v=catchTarget(app)
 if(!v)return
 const {b}=app,u=active(b),t=where(b,v)
 if((app.autoThrows?.get(v.uid)||0)>=throwLimit)return {reason:'3 misses',pause:'Auto paused after three misses. Take over to catch '+v.name+'.'}
 if(blockedCatch(b)||app.c.box&&app.c.box.length&&freeSpaces(app.c)<=b.captured.length)return {reason:'PC full',pause:'Auto paused. PC Storage is full. Win or use Run to keep existing catches.'}
 const pick=pickBall(b,u,v)
 if(!pick)return b.bag['Master Ball']?{reason:'Master Ball only',pause:'Auto paused. Use your Master Ball manually or choose another action.'}:
  {reason:'No Poké Balls',pause:'Auto paused. No Poké Balls left for '+v.name+'.'}
 const ball=itemMove(pick.name),paths=u.moved?new Map():movement(b,u)
 const steps=[u.i,...paths.keys()].filter(i=>i===u.i||exposure(b,u,b.tiles[i]).scorch<u.hp)
 const inRange=(i,m)=>validTarget(b,u,m,t,b.tiles[i])
 const improve=setup(app,u,v,pick,steps)
 if(improve)return improve
 const i=throwTile(b,u,steps.filter(i=>inRange(i,ball)))
 if(i!=null)return {i,m:ball,target:v.i,catchUid:v.uid}
 if(u.moved)return {i:u.i,dir:u.dir}
 const destinations=[...movement(b,u,true)].filter(([i])=>inRange(i,ball))
  .sort((a,d)=>a[1].length-d[1].length)
 for(const [i] of destinations){
  const route=landingRoute(b,u,paths,b.tiles[i])
  if(route)return {i:route.i,dir:u.dir}
 }
 return {reason:'No safe route',pause:'Auto paused. No safe route to catch '+v.name+'.'}
}

// Only count actions that actually happened, never a preview or a failed walk.
export function recordCatchTurn(app,choice){
 const {events}=app.b
 if(choice?.catchUid!=null&&events.some(e=>e.type==='capture'&&e.target===choice.catchUid))
  app.autoThrows.set(choice.catchUid,(app.autoThrows.get(choice.catchUid)||0)+1)
 if(choice?.setupUid!=null&&events.some(e=>e.type==='cast'&&e.name===choice.m.name))
  app.autoSetups.set(choice.setupUid,(app.autoSetups.get(choice.setupUid)||0)+1)
}
