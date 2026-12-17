import {battle} from '../src/combat.js'
import {at} from '../src/boards.js'

export function battlefield({team=[25,50],enemy=[9,20],objective='defeat',options={}}={}){
 const b=battle({team,enemy,level:25,objective,manual:true,weather:'Clear',wild:false,...options})
 for(const t of b.tiles)Object.assign(t,{kind:'grass',prop:'',h:1})
 const [a,g,v,w]=b.units
 b.time=0;b.nextRound=95;b.cur=a.uid;b.actions=0
 b.units.forEach((u,i)=>Object.assign(u,{at:i?85+i*10:0,i:at(b,2+3*(i>=team.length),2+2*(i%team.length)).i,dir:u.side?2:0}))
 return {b,a,g,v,w}
}

export function incomingBattle(){
 const {b,a,g,v,w}=battlefield()
 a.moves=['Thunder Shock','Thunder Wave','Tackle']
 a.passive='Static'
 v.passive='Torrent'
 Object.assign(a,{i:at(b,3,3).i})
 Object.assign(v,{i:at(b,5,3).i})
 Object.assign(g,{i:at(b,3,5).i,at:12})
 Object.assign(w,{i:at(b,6,5).i,at:65})
 b.casts=[
  {uid:v.uid,name:'Hydro Pump',at:16,i:a.i,first:true,full:true},
  {uid:w.uid,name:'Thunder',at:45,i:g.i,momentum:false}
 ]
 return {b,a,g,v,w}
}
