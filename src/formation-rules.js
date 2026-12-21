import {alive,unit,where,occupant,affordable,movement,validTarget,area,effectiveness,timeline} from './combat.js'
import {valid,dist} from './boards.js'
import {contract,encounter,need} from './campaign.js'
import {moves} from './rules.js'

export const squad=b=>alive(b).filter(u=>!u.side&&!u.npc)
export const lineup=b=>squad(b).map(({uid,i,dir})=>({uid,i,dir}))
export const canArrange=app=>app.b&&app.ready&&!app.home&&!app.acting&&!app.b.end&&!app.b.actions&&!app.b.units.some(v=>v.moved)
 &&!!contract(app.c,app.ctx)&&app.b.round===1&&!app.b.practice

// Each unit may start in the home columns or on a designated initial
// anchor. A swap must be legal at both ends.
export function placement(b,u,t,initial){
 if(!u||!t||u.side||u.npc||u.reserve||!u.hp||t.i===u.i)return
 const partner=occupant(b,t,u)
 if(partner&&(partner.side||partner.npc||partner.i!==t.i))return
 const check=(actor,anchor)=>{
  if(anchor.x>3&&!initial.some(p=>p.i===anchor.i))return false
  // A friendly loading gate is open ground. A defender can cover it
  // before fast foes use a leap to get behind the front line.
  if(!valid(anchor)||anchor.kind==='lava'||(anchor.i===b.goal&&b.objective!=='block'))return false
  if(['control','rescue'].includes(b.objective)&&dist(anchor,b.tiles[b.goal])<=1&&!initial.some(v=>v.uid===actor.uid&&v.i===anchor.i))return false
  return true
 }
 if(!check(u,t)||partner&&!check(partner,where(b,u)))return
 return partner?[{uid:u.uid,i:t.i},{uid:partner.uid,i:u.i}]:[{uid:u.uid,i:t.i}]
}
export function applyLineup(b,changes){
 for(const p of changes)Object.assign(unit(b,p.uid),p)
}

// Count partners in a single legal Earthquake, including an indirect aim
// after walking. Three individually reachable tiles need not share a blast.
export function openingQuake(b){
 if(b.place!=='viridian'||b.mode!=='Story')return
 const m=moves.Earthquake,team=squad(b).filter(v=>effectiveness(m,v))
 if(team.length<2)return
 for(const {uid} of timeline(b,alive(b).length)){
  const v=unit(b,uid)
  if(!v.side&&!v.npc)break
  if(!v.side||!v.moves.includes(m.name)||!affordable(v,m))continue
  const starts=[where(b,v),...[...movement(b,v).keys()].map(i=>b.tiles[i])]
  let count=0
  for(const t of b.tiles){
   if(!starts.some(src=>validTarget(b,v,m,t,src)))continue
   const cells=area(b,v,m,t)
   count=Math.max(count,team.filter(u=>cells.includes(where(b,u))).length)
   if(count===team.length)break
  }
  if(count>1)return {foe:v.name,count}
 }
}

// A loss rerolls the encounter. Check the actual rematch and only offer
// a placement a healthy starter can make to reduce the opening overlap.
export function formationRetry(c,b,ctx){
 if(b.end!=='loss'||!b.reward||ctx?.main==null||ctx.replay||b.place!=='viridian'||c.league)return
 const q=contract(c,ctx)
 if(!['coach7','gym7'].includes(q?.key)||need(c,q))return
 const retry=encounter(c,ctx,b.difficulty),risk=openingQuake(retry)
 if(risk?.count!==3)return
 const start=lineup(retry)
 for(const v of squad(retry)){
  const from=where(retry,v),edge=retry.tiles.find(t=>!t.x&&t.z===from.z)
  const step=placement(retry,v,edge,start)
  if(step?.length!==1)continue
  applyLineup(retry,step)
  if((openingQuake(retry)?.count||0)<risk.count){
   return risk.foe+' can hit all three starters with Earthquake. Move '+v.name+' '+from.x+' tiles back to the edge, away from the other team.'
  }
  applyLineup(retry,start)
 }
}
