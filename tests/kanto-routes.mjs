// Alternate which lead is found last, how early the Hideout opens, and
// when the player completes the Rocket story relative to the Gym circuit.
// The transition pass supplies wins. --battles uses the actual combat AI.
import assert from 'node:assert/strict'
import {viridian,clear,champion,save,verify,visit} from './kanto-path.mjs'
import {playJourney} from './kanto-player.mjs'
import {restoreSave} from '../src/saves.js'
import {adviceFor} from '../src/kanto/advice.js'
import {catalogByKey,complete,requests,storyline} from '../src/story.js'
import {leagueNext,goalOptions,pendingChoice,unmet,rocketLeads,leads} from '../src/kanto/progress.js'
import {trailTo} from '../src/kanto/travel.js'
import {difficulties} from '../src/challenges.js'
import {mixSeed} from '../src/wild-odds.js'

const choices=['Research','Rescue','League'],starters=[1,4,7,25]
const clues=rocketLeads.flatMap(a=>rocketLeads.filter(b=>a!==b).map(b=>[a,b,rocketLeads.find(k=>a!==k&&b!==k)]))
const roads=[['beacon'],['tunnel'],['network'],['post'],['warden'],['boulder'],['notebook']]
const all=[...storyline,...requests]
function schedule(stage,[a,b,last],delay){
 const stops=[[],...roads.map(r=>r.slice())]
 const route=[a,b,...delay?[]:[last],'raid','scope','fuji','flute','west','riverside','ship','farewell',
  ...delay?[last]:[],'lift','employees','signal','takeover']
 stops[stage].push(...route)
 const expected=storyline.filter(q=>!q.tutorial&&!q.gym&&q.coach==null&&!['gate','summit'].includes(q.key)).map(q=>q.key)
 assert.deepEqual(stops.flat().toSorted(),expected.toSorted())
 return stops
}
const orderFor=(i,step)=>Array.from({length:7},(_,j)=>(i+step*j)%7)
const restored=c=>{
 const r=restoreSave(JSON.parse(JSON.stringify(save(c))))
 assert.ok(r,'Reload at '+c.place)
 return r.c
}
function followOak(){
 let encounters=0
 for(const starter of starters){
  let c=viridian(starter,2756+starter)
  assert.equal(c.box.length,1)
  for(let step=0;step<=all.length;step++){
   const {q,place,text}=adviceFor(c)
   if(!q){
    if(leagueNext(c)){
     assert.equal(place,'indigo')
     assert.ok(!c.visited.includes('forest'))
     visit(c,place,true)
     champion(c)
     c=restored(c)
     continue
    }
    assert.ok(c.ending)
    assert.deepEqual(all.filter(q=>!complete(c,q)).map(q=>[q.key,unmet(c,q)]),[])
    assert.match(text,/journal is complete/)
    break
   }
   const stepName=starter+' · Oak · '+q.key+' from '+c.place
   assert.equal(q.key,goalOptions(c)[0]?.key)
   assert.equal(unmet(c,q),'',stepName)
   assert.ok(!trailTo(c,q.place).blocked,stepName)
   clear(c,q.key,{check:true})
   encounters++
   c=restored(c)
  }
  assert.equal(c.done.length,storyline.length)
  assert.equal(c.side.length,requests.length)
 }
 console.log(starters.length,'skipped introductions to full journals ·',encounters,'recommended wins and 4 Leagues, reloaded after each')
}
function transitions(){
 const scenarios=new Set(),combinations=new Set()
 let operations=0,reloads=0
 for(let stage=0;stage<=7;stage++)for(const leadsOf of clues)for(const delay of [false,true])for(const starter of starters){
  const ix=scenarios.size
  const plan=schedule(stage,leadsOf,delay)
  const order=orderFor((stage+ix)%7,1+ix%6)
  const path=choices[(ix+stage)%3],group=choices[(Math.floor(ix/3)+stage)%3]
  const expectedLate=delay&&leadsOf[2]==='fossils'
  const target=expectedLate?'signal':'raid'
  let c=viridian(starter,115926+ix)
  scenarios.add([stage,leadsOf.join(' '),delay,starter].join(':'))
  combinations.add([stage,path,group].join(':'))
  function beat(key){
   if(rocketLeads.includes(key)||key==='raid')assert.equal(!!unmet(c,catalogByKey.raid),leads(c)<2||complete(c,'raid'))
   const check=key===target||key==='takeover'
   const old=c.badges.length
   const result=clear(c,key,{check,path,group})
   const {q}=result
   if(q.rocket||q.rival!=null&&q.rival<6)assert.equal(old,stage,stage+' · '+key)
   if(key===target)assert.ok(q.branch)
   if(['raid','signal'].includes(key)&&key!==target)assert.ok(!q.branch)
   if(key==='takeover'){
    assert.equal(c.commitment,group)
    assert.equal(c.bag['Master Ball'],1)
    assert.equal(!!c.lateMoon,expectedLate)
   }
   assert.equal(pendingChoice(c),undefined)
   if(check||key==='fossils'||key==='scope'){
    c=restored(c)
    reloads++
   }
   operations++
  }
  for(let i=0;i<plan.length;i++){
   if(i){beat('coach'+order[i-1]);beat('gym'+order[i-1])}
   for(const k of plan[i])beat(k)
   assert.equal(!!unmet(c,catalogByKey.coach7),i<7)
  }
  for(const key of ['coach7','gym7','gate','summit'])beat(key)
  assert.equal(c.done.length,storyline.length)
  assert.ok(!c.visited.includes('forest'))
  visit(c,'indigo')
  champion(c,{check:false})
  assert.equal(c.ending,group)
  verify(c)
 }
 assert.equal(scenarios.size,8*6*2*starters.length)
 assert.equal(combinations.size,8*3*3)
 console.log(scenarios.size,'nonlinear Rocket paths ·',operations,'missions ·',reloads,'restores ·',combinations.size,'stage and decision pairs')
}
function battles(){
 const issues=[]
 let attempts=0,turns=0,count=0
 const cases=process.argv.filter(s=>s.startsWith('--case=')).map(s=>Number(s.slice(7)))
 for(let stage=0;stage<=7;stage++)for(const [i,id] of starters.entries()){
  const ix=stage*starters.length+i
  if(cases.length&&!cases.includes(ix))continue
  const delay=(stage+i)%2===0,sequence=clues[(stage+2*i)%6]
  const ops={id,seed:mixSeed(217539+ix),order:orderFor((stage+2*i)%7,1+(stage+i)%6),
   profile:'prepared',route:choices[(stage+i)%3],path:choices[(2*stage+i)%3],difficulty:difficulties[(i+stage)%3],
   pick:delay?69:19,compact:true,fieldTips:true,stops:schedule(stage,sequence,delay)}
  try{
   const {log,c}=playJourney(ops)
   assert.deepEqual(c.badges,[...ops.order,7])
   assert.equal(c.ending,ops.route)
   assert.equal(c.flags[catalogByKey.fossils.n],ops.path)
   assert.equal(!!c.lateMoon,delay&&sequence[2]==='fossils')
   assert.equal(c.done.filter(k=>storyline[k].gym&&c.done.indexOf(k)<c.done.indexOf(catalogByKey.takeover.n)).length,stage)
   verify(c)
   attempts+=log.battles.length
   turns+=log.battles.reduce((n,b)=>n+b.turns,0)
   count++
   console.log(ix,'Champion',id,ops.difficulty,'Silph at',stage,log.battles.length,'battles')
  }catch(err){
   issues.push([ix,err.message])
   console.log(ix,err.stack)
  }
 }
 assert.deepEqual(issues,[])
 assert.equal(count,cases.length||8*starters.length)
 assert.ok(turns>attempts)
 console.log(count,'Champions ·',attempts,'real battles ·',turns,'turns')
}
if(process.argv.includes('--battles'))battles()
else{followOak();transitions()}
