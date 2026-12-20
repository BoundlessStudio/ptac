// Regression for a simulator that traveled to a habitat, healed at a
// Center in another town and then searched the wrong place. Neither
// Diglett's Cave nor Route 5 has a Center. Use real trips from Pallet.
import assert from 'node:assert/strict'
import {playJourney} from './kanto-player.mjs'
import {verify} from './kanto-path.mjs'
import {landmarks,localPool} from '../src/kanto/atlas.js'
import {complete,catalogByKey} from '../src/story.js'

const cases=[
 {seed:1359043346,profile:'trained',path:'Research',route:'Research',order:[3,1,6,0,5,2,4],targets:[[51,'diglett']]},
 {seed:3399000066,profile:'casual',path:'League',route:'Rescue',order:[4,0,3,6,2,5,1],targets:[[52,'r5'],[100,'r5']]}
]
for(const options of cases){
 const found=new Set(),caught=new Set()
 const {c,log}=playJourney({...options,id:1,pick:19,difficulty:'Standard',late:true,
  // Visit each audited habitat even if a new lineup wins without needing a counter.
  fieldTips:true,testTrips:options.targets,compact:true,onBattle({b,q,ctx,stats}){
   if(!ctx.expedition)return
   const place=ctx.expedition.place
   assert.equal(place,b.place)
   assert.equal(place,q.place)
   for(const id of stats.caught){
    caught.add(id)
    const target=options.targets.find(([dex])=>id===dex)
    if(target&&place===target[1])found.add(id)
   }
  }})
 verify(c)
 for(const [id,place] of options.targets){
  assert.ok(!landmarks[place].center&&localPool(landmarks[place]).includes(id))
  assert.ok(found.has(id),'Expected '+id+' in '+place+' for seed '+options.seed+', caught '+[...caught])
 }
 assert.ok(complete(c,catalogByKey.summit))
 assert.equal(c.ending,options.route)
 assert.ok(c.hall)
 assert.deepEqual(c.badges,[...options.order,7])
 console.log(options.seed,'·',log.battles.length,'battles · found',Array.from(found).join(', '),'·',c.ending,'Champion')
}
