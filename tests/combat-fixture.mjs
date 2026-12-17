// Empty, walkable 11 by 8 board. A remote observer acts after the longest
// cast but before the next combatant, keeping a single impact observable.
import {battle} from '../src/combat.js'
import {template} from '../src/workshop.js'
import {createMon} from '../src/roster.js'

export function field({team=[25,7,4],enemy=[133,35,19],weather='Clear',seed=417,level=15,...extra}={}){
 const map=template(-1).map
 map.starts=[[48,47,11,14,16,18],[49,38,50,70,71,72]]
 const roster=group=>group.map((id,i)=>typeof id==='number'?createMon(id,level,i+613):id)
 const b=battle({team:roster(team),enemy:roster(enemy),map,weather,seed,level,wild:false,...extra})
 const [u,g,observer]=b.units,[v,w,y]=b.units.slice(team.length)
 Object.assign(b,{time:0,cur:u.uid,round:1,nextRound:105,events:[],log:[],casts:[],lightning:null})
 for(const t of b.tiles)Object.assign(t,{kind:'grass',prop:'',h:1,burn:0,cloud:0})
 for(const a of b.units){
  Object.assign(a,{at:a===u?0:a===observer?56:90,status:{},turns:a===u?1:0,moved:false,hp:a.max,energy:a.cap,dir:a.side?2:0})
  if(a.reserve)a.restAt=0
 }
 u.speed=95
 return {b,u,g,observer,v,w,y}
}
export function plainFight(options){
 const f=field(options)
 for(const a of f.b.units){
  Object.assign(a,{types:['Normal'],passive:'Runaway',hp:320,max:320,cap:8,energy:8,bond:5,
   attack:36,spAttack:42,defense:30,spDefense:24,speed:95})
 }
 return f
}
