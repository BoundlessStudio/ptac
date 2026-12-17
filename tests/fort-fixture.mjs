import {newCampaign,encounter} from '../src/campaign.js'
import {createMon} from '../src/roster.js'
import {at} from '../src/boards.js'
import {storyline,requests} from '../src/story.js'
export const forts=[...storyline.filter(q=>q.barrier).map(q=>({main:q.n})),...requests.filter(q=>q.barrier).map(q=>({side:q.n}))]
export function fortSetup({ctx={main:18},squad=[9,26,3,6,18,134],clear=true,difficulty='Standard',seed=0}={}){
 const c=newCampaign(483),q=ctx.main!=null?storyline[ctx.main]:requests[ctx.side]
 c.region=q.region;c.seed+=seed
 c.done=Array.from({length:ctx.main||0},(_,i)=>i)
 c.badges=Array.from({length:Math.floor(c.done.length/4)},(_,i)=>i)
 c.box=squad.map((id,i)=>createMon(id,q.level+1,i*13+9+seed))
 c.caught=[...squad];c.seen=[...squad];c.order=squad.map((_,i)=>i)
 const b=encounter(c,ctx,difficulty)
 if(clear){
  for(const t of b.tiles)Object.assign(t,{kind:'grass',prop:'',h:1})
  b.goal=at(b,8,4).i
  b.weather=q.weather;b.time=0;b.round=1;b.nextRound=105
  b.cur=b.units[0].uid;b.actions=0;b.events=[];b.casts=[]
  for(const v of b.units){
   v.at=(v.uid-1)*10
   if(v.side||v.npc){v.hp=0;v.deployed=true;v.replaced=true;delete v.reserve;delete v.restAt;continue}
   if(v.reserve){v.restAt=0;continue}
   v.i=at(b,4,4+v.uid-1).i
  }
 }
 return {c,b,ctx,home:false,version:2}
}

