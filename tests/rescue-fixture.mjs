import {at} from '../src/boards.js'
import {encounter} from '../src/campaign.js'
import {catalogByKey,contextOf} from '../src/story.js'
import {fieldParty} from './kanto-fixtures.mjs'
import {visit,save} from './kanto-path.mjs'
export function rescueSetup({clear=false,guest=false}={}){
 const c=fieldParty(483),ctx=contextOf(catalogByKey.fossils)
 if(guest)c.bond.Rescue=15
 visit(c,'moon')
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
 return save(c,b,ctx)
}

