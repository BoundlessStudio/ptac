import {alive,unit,where,occupant} from './combat.js'
import {valid,dist} from './boards.js'
import {contract} from './campaign.js'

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
