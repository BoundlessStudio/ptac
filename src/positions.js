// A position includes the walk and its consequences, but never commits the
// attack. Every result must be reachable through the ordinary Move command.
import {active,alive,unit,where,movement,move,footprint,validTarget,affordable,tooLate,actions,area,
 forecast,missedTurn,ferryPlan} from './combat.js'
import {preview,incoming,routeInfo,needsWarning} from './planning.js'
import {dist} from './boards.js'

export const canCompare=(b,u,m)=>!!(m&&u?.hp&&!b.end&&!u.moved&&b.lesson==null&&
 (m.r||m.shape==='ring')&&affordable(u,m)&&(m.item?b.bag[m.name]>0:actions(u,b).some(k=>k.name===m.name)))

// The walk preview and the position picker must agree about hazards and
// held items. Neither evaluation touches the live party or random stream.
export function afterStep(b,i,route){
 if(route.fatal||route.alarmLoss)return
 const f=structuredClone({...b,events:[],log:[]}),a=active(f)
 if(i!==a.i&&(!move(f,i)||f.end||!a.hp||active(f)!==a))return
 return f
}

export function steppingFields(b,u){
 const fields=[],orders=incoming(b)
 for(const [i,path] of [[u.i,[]],...movement(b,u)]){
  const route=routeInfo(b,u,b.tiles[i],path,orders)
  const f=afterStep(b,i,route)
  if(f)fields.push({i,path,route,field:f,actor:active(f)})
 }
 return fields
}

// Search every legal focal tile including indirect shots, not just portraits.
// One aim per target and origin. Prefer a direct aim when possible, then
// an indirect line with fewer allies caught in it. Free aim remains available.
export function planPositions(b,m,passenger=null,steps=null){
 const u=active(b)
 if(!canCompare(b,u,m))return
 const fields=steps||steppingFields(b,u),tiles=new Map(),byUnit=new Map()
 const add=(map,key,position,t,priority=0)=>{
  if(!map.has(key))map.set(key,new Map())
  const choices=map.get(key)
  if(!choices.has(position.i)||priority>choices.get(position.i).priority)
   choices.set(position.i,{position,aim:t.i,priority})
 }
 for(const pos of fields){
  const {field:f,actor:a}=pos
  const body=new Map()
  for(const v of alive(f))for(const p of footprint(f,v))body.set(p.i,v)
  for(const target of m.r?f.tiles:[where(f,a)]){
   if(!validTarget(f,a,m,target))continue
   if(m.effect==='ferry'&&passenger!=null&&!ferryPlan(f,a,target,passenger))continue
   add(tiles,target.i,pos,target)
   if(m.target==='fallen'||m.target==='empty'&&!m.p)continue
   const hit=new Set(area(f,a,m,target).map(t=>body.get(t.i)).filter(v=>v&&v!==a))
   const friendly=m.target==='ally'||m.effect==='wish'
   const alliesHit=[...hit].filter(v=>v.side===a.side).length
   for(const v of hit){
    if(m.target!=='pokemon'&&(v.side===a.side)!==friendly)continue
    const direct=body.get(target.i)===v
    const rank=(direct?1000:0)+(friendly?0:hit.size-alliesHit*12)-dist(target,where(f,a))*.01
    add(byUnit,v.uid,pos,target,rank)
   }
  }
 }
 const picks=alive(b).filter(v=>byUnit.has(v.uid)).sort((v,w)=>
  Number(w.uid===b.mark)-Number(v.uid===b.mark)||dist(where(b,v),where(b,u))-dist(where(b,w),where(b,u)))
 return {actor:u.uid,from:u.i,m,passenger,tiles,byUnit,picks,cache:new Map()}
}

// Which opponents have a legal damaging attack from their current tile?
// Count each opponent once, respect immunities, area damage and water, and
// leave hypothetical enemy movement to the separate reach overlay.
export function reachableEnemies(f,a){
 const cells=new Set(footprint(f,a))
 const result=[]
 for(const foe of alive(f)){
  if(foe.side===a.side||missedTurn(foe))continue
  for(const m of actions(foe,f)){
   if(m.p<=0||!affordable(foe,m)||tooLate(f,m)||!forecast(f,foe,m,a).power)continue
   const direct=m.shape==='single'&&m.type!=='Electric'&&m.effect!=='chain'
   const aim=!m.r?[where(f,foe)]:direct?[...cells]:f.tiles
   if(!aim.some(t=>validTarget(f,foe,m,t)&&area(f,foe,m,t).some(p=>cells.has(p))))continue
   result.push(foe.uid);break
  }
 }
 return result
}

function rate(plan,item,uid){
 const {m}=plan,{position,aim}=item,{field:f,actor:a,route}=position
 const impact=preview(f,a,m,f.tiles[aim],plan.passenger)
 if(!impact)return
 position.threats??=reachableEnemies(f,a)
 const threats=position.threats
 const rows=impact.rows.filter(r=>unit(f,r.uid).side!==a.side)
 const row=impact.rows.find(r=>r.uid===uid)||rows[0]||impact.rows[0]
 const benefit=impact.rows.reduce((score,r)=>{
  const v=unit(f,r.uid)
  if(r.chance!=null)return score+r.chance
  const delta=v.side===a.side?r.delta:-r.delta
  return score+delta+(v.side!==a.side?(r.ko?18:0)+(r.interrupted?16:0):0)
 },0)+(impact.ownBeacon?-1:1)*(impact.goal||0)
 const alarm=route.alarm&&(a.side===0&&f.progress>1?3:1)
 const danger=route.danger.length+Number(route.poison)+alarm+Number(route.change<0)
 const risk=(needsWarning(impact)?1000:0)+danger*50+threats.length
 const score=benefit-(needsWarning(impact)?1000:0)-(alarm===3?1500:0)-danger*5-threats.length*1.5
 return {i:position.i,aim,position,impact,threats,row,score,risk,benefit}
}

export function comparePositions(plan,uid,tile){
 const key=uid!=null?'unit-'+uid:'tile-'+tile
 if(plan.cache.has(key))return plan.cache.get(key)
 const origins=uid!=null?plan.byUnit.get(uid):plan.tiles.get(tile)
 if(!origins)return
 const options=Array.from(origins.values(),item=>rate(plan,item,uid)).filter(Boolean)
 if(!options.length)return
 const shorter=(a,b)=>a.position.route.cost-b.position.route.cost||a.i-b.i
 options.sort((a,b)=>b.score-a.score||shorter(a,b))
 const now=options.find(e=>e.i===plan.from)
 const safe=options.toSorted((a,b)=>a.risk-b.risk||b.score-a.score||shorter(a,b))[0]
 const reach=options.toSorted((a,b)=>b.benefit-a.benefit||a.risk-b.risk||shorter(a,b))[0]
 const short=options.toSorted(shorter)[0]
 const featured=[...new Set([options[0],safe,now||short,reach,...options])].slice(0,3)
 const byCell=new Map(options.map(o=>[o.i,o]))
 const result={uid,tile,byCell,featured}
 plan.cache.set(key,result)
 return result
}

