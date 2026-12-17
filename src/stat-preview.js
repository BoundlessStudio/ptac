// Compare moves at the current positions. Isolate the stat
// change from HP, movement, charge timing and other effects of the turn.
import {changes} from './battle-stats.js'
import {safeImpact} from './teamwork.js'
import {missedTurn,actions,affordable,alive,affected,area,speedDelay,unit,validTarget,where} from './combat.js'

function impact(b,u,m,v,aim,hits){
 const after=safeImpact(b,u,m,aim,hits)
 if(!after)return
 return v.hp-unit(after,v.uid).hp
}

// An unchanged move from the same partner makes the physical/special
// distinction concrete. Only compare instant, single-recipient attacks.
function alternative(b,field,u,v,category){
 const actor=unit(field,u.uid),target=unit(field,v.uid)
 for(const m of actions(u,b)){
  if(m.category===category||m.p<=0||m.delay||m.recharge||!affordable(u,m))continue
  const aim=where(b,m.r?v:u)
  if(!validTarget(b,u,m,aim))continue
  const hits=affected(b,u,m,aim)
  if(hits.length!==1||hits[0]!==v)continue
  if(b.goalHP&&area(b,u,m,aim).some(t=>t.i===b.goal))continue
  const damage=impact(b,u,m,v,aim,hits)
  if(damage>0&&damage===impact(field,actor,m,target,aim,[target])){
   return {move:m.name,category:m.category,damage}
  }
 }
}

export function statExample(b,row,follow){
 if(!row.stats?.length||row.ko)return
 const focus=unit(b,row.uid),status={...focus.status}
 for(const change of row.stats){
  for(const [token,d] of Object.entries(changes))if(d.stat===change.key)delete status[token]
  if(change.token)status[change.token]=change.turns
 }
 const changed={...focus,status}
 const field={...b,units:b.units.map(v=>v===focus?changed:v)}
 let best
 for(const {key,before,value} of row.stats){
  if(value===before)continue
  if(key==='speed'){
   const old=speedDelay(b,focus),now=speedDelay(field,changed)
   if(old!==now&&!best)best={timing:true,old,now,score:0}
   continue
  }
  const physical=key==='attack'||key==='defense',category=physical?'Physical':'Special'
  const dealing=key==='attack'||key==='spAttack'
  for(const other of alive(b)){
   if(other.side===focus.side)continue
   const u=dealing?focus:other,v=dealing?other:focus
   if(missedTurn(u))continue
   for(const m of actions(u,b)){
    if(m.category!==category||m.p<=0||m.delay||m.recharge||!affordable(u,m))continue
    const aim=where(b,m.r?v:u)
    if(!validTarget(b,u,m,aim))continue
    const hits=affected(b,u,m,aim)
    if(!hits.includes(v))continue
    const old=impact(b,u,m,v,aim,hits)
    const now=impact(field,unit(field,u.uid),m,unit(field,v.uid),aim,hits.map(a=>unit(field,a.uid)))
    if(!(old>=0&&now>=0))continue
    const score=Math.abs(now-old)
    if(!score)continue
    const example={user:u.name,target:v.name,move:m.name,old,now,score}
    if(follow?.uid===u.uid&&follow.move===m.name&&follow.targets?.length===1&&
       follow.targets[0]===v.uid&&!follow.risk&&follow.damage===now){
     const same=alternative(b,field,u,v,category)
     return {...example,linked:true,...(same?{category,unchanged:same}:{})}
    }
    if(!best||score>best.score)best=example
   }
  }
 }
 return best
}
