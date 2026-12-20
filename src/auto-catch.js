import {blockedCatch,freeSpaces} from './capacity.js'
import {active,actions,affordable,ballChoices,exposure,itemMove,landingRoute,move,movement,unit,validTarget,where} from './combat.js'
import {preview} from './planning.js'
import {capsuleStyles} from './balls.js'

export const catchModes=['Off','Tracked & Shiny','Unregistered','All Wild']
export const throwLimit=3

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

export function catchTurn(app){
 const v=catchTarget(app)
 if(!v)return
 const {b}=app,u=active(b),t=where(b,v)
 if((app.autoThrows?.get(v.uid)||0)>=throwLimit)return {pause:'Auto paused after three misses. Take over to catch '+v.name+'.'}
 if(blockedCatch(b)||app.c.box&&app.c.box.length&&freeSpaces(app.c)<=b.captured.length)return {pause:'Auto paused. PC Storage is full. Win or use Run to keep existing catches.'}
 const options=ballChoices(b,u,v).filter(o=>o.name!=='Master Ball')
 if(!options.length)return {pause:b.bag['Master Ball']?'Auto paused. Use your Master Ball manually or choose another action.':'Auto paused. No Poké Balls left for '+v.name+'.'}
 // Save specialty balls when a cheaper throw is nearly as likely to work.
 const best=options[0]
 const pick=v.luminous?best:options.filter(o=>o.chance>=best.chance-15)
  .sort((a,d)=>capsuleStyles[a.name].price-capsuleStyles[d.name].price)[0]
 const ball=itemMove(pick.name),paths=u.moved?new Map():movement(b,u)
 const steps=[u.i,...paths.keys()].filter(i=>i===u.i||exposure(b,u,b.tiles[i]).scorch<u.hp)
 const inRange=(i,m)=>validTarget(b,u,m,t,b.tiles[i])
 // Preview on the actual landing tile. Never risk a shiny, splash damage,
 // a lethal hit or a knockout from the next tick of poison or terrain.
 if(!v.luminous&&v.hp===v.max&&!v.status.paralysis&&!v.status.flinch&&!v.status.sleep&&!app.autoThrows?.has(v.uid)&&pick.chance<65&&!b.casts.length){
  const moves=actions(u,b).filter(m=>affordable(u,m)&&!m.delay&&!m.recharge&&m.shape==='single'&&
   (m.name==='False Swipe'||(!m.effect&&m.p>0)||m.effect==='paralysis'))
   .sort((a,d)=>Number(d.name==='False Swipe')-Number(a.name==='False Swipe'))
  for(const m of moves){
   const i=steps.find(i=>inRange(i,m))
   if(i==null)continue
   const field=i===u.i?b:structuredClone({...b,events:[],log:[]})
   if(field!==b&&(!move(field,i)||field.end||active(field)?.uid!==u.uid))continue
   const shot=preview(field,active(field),m,field.tiles[v.i],null,v.uid)
   const hit=shot?.rows.find(r=>r.uid===v.uid)
   if(hit?.afterCatch?.chance>best.chance&&!hit.danger&&!shot.rows.some(r=>r.ko||r.friendly||r.uid!==v.uid&&r.hp<unit(field,r.uid).hp))
    return {i,m,target:v.i}
  }
 }
 const i=steps.find(i=>inRange(i,ball))
 if(i!=null)return {i,m:ball,target:v.i,catchUid:v.uid}
 if(u.moved)return {i:u.i,dir:u.dir}
 const destinations=[...movement(b,u,true)].filter(([i])=>inRange(i,ball))
  .sort((a,d)=>a[1].length-d[1].length)
 for(const [i] of destinations){
  const route=landingRoute(b,u,paths,b.tiles[i])
  if(route)return {i:route.i,dir:u.dir}
 }
 return {pause:'Auto paused. No safe route to catch '+v.name+'.'}
}
