// Two actual seventh-Gym orders that had a safe answer to every starter
// but took 16 losses with each of four plans. Play from Pallet Town.
import {playJourney} from './kanto-player.mjs'
import {save,verify} from './kanto-path.mjs'

export function earnedTeam(route='2354601',finish=true){
 const order=[...route].map(Number),results=[]
 let checkpoint,play
 for(let n=1;n<=(finish?7:6);n++){
  play=playJourney({id:4,pick:19,profile:'trained',difficulty:'Expert',path:'Research',route:'Rescue',
   seed:3236464756,order,fieldTips:true,compact:true,checkpoint,stopAfter:n<7?n:undefined,
   onBattle:({c,b,q,ctx,stats})=>{
    if(q.key!=='gym1')return
    verify(c,b,ctx)
    results.push({state:structuredClone(save(c,b,ctx)),won:stats.won})
   }})
  verify(play.c)
  checkpoint=JSON.stringify(save(play.c))
 }
 return {...play,results}
}
