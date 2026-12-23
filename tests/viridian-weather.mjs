// Itinerary 72. Earn the party, the loss and the counter through gameplay.
import assert from 'node:assert/strict'
import {playJourney} from './kanto-player.mjs'
import {save,verify} from './kanto-path.mjs'
import {register} from '../src/campaign.js'
import {restoreSave} from '../src/saves.js'
import {counterOption} from '../src/matchup-ui.js'

export const sandRoute={id:4,difficulty:'Standard',pick:19,order:[2,6,3,0,4,1,5],
 path:'League',route:'Research',seed:3912431806,late:true,profile:'prepared',compact:true,fieldTips:true}

export function sandRun(){
 const bouts=[]
 const {c,log}=playJourney({...sandRoute,directOpening:true,
  confirmedLevels:{0:{viridian:4,pewter:4,celadon:4},4:{celadon:24},7:{viridian:41}},
  onBattle({c,b,ctx,stats}){
   if(stats.key!=='coach7')return
   verify(c,b,ctx)
   bouts.push(structuredClone(save(c,b,ctx)))
  }})
 assert.ok(c.hall)
 assert.equal(bouts[2].b.end,'loss')
 assert.equal(bouts.at(-1).b.end,'win')
 const loss=restoreSave(bouts[2])
 const advice=counterOption(loss.c,loss.b)
 assert.equal(advice.id,62)
 assert.ok(log.scouted.some(v=>v.key==='coach7'&&v.goal===advice.id&&v.source===advice.place))
 const success=bouts.at(-1)
 const index=success.c.order.find(i=>success.c.box[i].id===advice.id)
 const earned=success.c.box[index]
 assert.ok(earned.moves.includes(advice.move))
 // Same loss with the actual winning catch already owned instead.
 const stored=structuredClone(loss)
 const reserve={...earned,nickname:'Nimbus',condition:1}
 stored.c.box.push(reserve)
 register(stored.c,reserve.id)
 verify(stored.c,stored.b,stored.ctx)
 return {loss,stored,success}
}
