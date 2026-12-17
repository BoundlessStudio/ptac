import {at} from '../src/boards.js'
import {newCampaign,encounter} from '../src/campaign.js'
export function rescueSetup({clear=false}={}){
 const c=newCampaign(),ctx={main:4}
 c.done=[0,1,2,3];c.region=1;c.flags[2]='Crown';c.badges=[0]
 const b=encounter(c,ctx)
 for(const t of b.tiles)Object.assign(t,{kind:'grass',prop:'',h:1})
 const [first,second]=b.units
 const target=at(b,8,4)
 b.goal=b.rescue.seal=target.i
 b.time=0;b.round=1;b.nextRound=105;b.cur=first.uid
 b.actions=0;b.events=[];b.casts=[]
 Object.assign(first,{i:at(b,5,4).i,at:0})
 Object.assign(second,{i:at(b,6,2).i,at:5})
 let z=0
 for(const v of b.units){
  if(v===first||v===second)continue
  v.at=103+v.uid
  if(v.reserve)v.restAt=0
  if(v.npc){v.i=at(b,1,6).i;continue}
  if(v.side){
   v.i=at(b,9,z++).i
   if(clear){v.hp=0;delete v.reserve;delete v.restAt}
  }
 }
 return {c,ctx,b,version:2,home:false}
}

