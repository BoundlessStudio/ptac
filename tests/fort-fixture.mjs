import {encounter} from '../src/campaign.js'
import {clear as finish,rocketRoute,visit,save} from './kanto-path.mjs'
import {fieldParty,withParty,postgame} from './kanto-fixtures.mjs'
import {at} from '../src/boards.js'
import {storyline,requests,catalogByKey,contextOf,complete} from '../src/story.js'
export const forts=[...storyline.filter(q=>q.barrier).map(q=>({main:q.n})),...requests.filter(q=>q.barrier).map(q=>({side:q.n}))]
export function fortSetup({ctx=contextOf(catalogByKey.notebook),squad=[9,26,3,6,18,134],clear=true,difficulty='Standard',seed=0}={}){
 const q=ctx.main!=null?storyline[ctx.main]:requests[ctx.side]
 const c=q.post?postgame(483+seed):fieldParty(483+seed)
 // Use the cave only after the championship. Earn Blaine's
 // Badge in the third slot to make his optional request available.
 const keys=q.post?q.requires.filter(k=>!complete(c,k)):[0,1,q.mentor??2].flatMap(i=>['coach'+i,'gym'+i])
 if(rocketRoute.includes(q.key))keys.push(...rocketRoute.slice(0,rocketRoute.indexOf(q.key)))
 for(const k of keys)finish(c,k,{check:false})
 visit(c,q.place)
 withParty(c,squad,q.post?52:23)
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
 return save(c,b,ctx)
}

