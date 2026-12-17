// A continuous playthrough starting from the actual new-game roster and wallet.
// Defeats, supplies, travel, growth and optional training all use the live rules.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {canTraverse} from '../src/traversal.js'
import * as C from '../src/campaign.js'
import * as E from '../src/combat.js'
import {requests,storyline,choices,passes} from '../src/story.js'
import {plan,auto} from '../src/ai.js'
import {skillPoints,canEvolve,evolve,species,getLearn} from '../src/roster.js'
import {moves} from '../src/rules.js'
import {validSave} from '../src/saves.js'

fs.mkdirSync('.work',{recursive:true})
const completionist=process.argv.includes('--all')
const path='.work/journey-'+(process.argv[2]||'Commons')+(completionist?'-all':'')+'.log'
fs.writeFileSync(path,'')
const report=(...a)=>fs.appendFileSync(path,a.join(' ')+'\n')
// This scripted party needs an Eevee from the opening throw to learn Surf.
// The campaign matrix also plays varied fresh saves with no guaranteed catches.
const c=C.newCampaign(483)
const faction=process.argv[2]||'Commons'
let turns=0
function play(ctx){
 const q=C.contract(c,ctx)
 assert.equal(c.region,q.region)
 assert.equal(C.need(c,q),'')
 const b=C.encounter(c,ctx)
 // A real pre-battle save for the audio and phase-transition checks.
 const finale=ctx.main===31&&process.argv.includes('--encore')?JSON.stringify({version:2,c,b,ctx,home:false}):null
 const validate=()=>assert.ok(validSave(JSON.parse(JSON.stringify({version:2,c,b,ctx,home:false}))),'Invalid save in '+q.title)
 validate()
 let n=0,trace=[]
 while(!b.end&&n++<500){
  const u=E.active(b)
  let action=plan(b)
  if(ctx.main===0&&n===1)action={i:49,m:E.itemMove('Ultra Ball'),target:51}
  if(!u.side&&b.objective==='capture'&&q.level>4){
   const marked=E.unit(b,b.mark),orb=b.bag['Ultra Ball']?'Ultra Ball':'Great Ball'
   const item=E.itemMove(orb)
   const spots=[u.i,...E.movement(b,u).keys()]
   const i=spots.find(i=>E.validTarget(b,u,item,E.where(b,marked),b.tiles[i]))
   if(i!=null&&b.bag[orb]>0)action={i,m:item,target:marked.i}
  }
  trace.push([u.name,u.i+'→'+action.i,action.m?.name||'Guard',action.target].join(' '))
  auto(b,action);b.events=[];validate()
 }
 assert.ok(b.end&&b.round<48,b.label)
 if(finale&&b.end==='win'){
  fs.mkdirSync('.work/anthem',{recursive:true})
  fs.writeFileSync('.work/anthem/chapter-32.json',finale)
 }
 const result=C.settle(c,b,ctx)
 validate()
 turns+=n
 report(c.done.length,b.label,b.weather,b.end,n,'turns',b.reason,'|',C.party(c).map(m=>species[m.id].name+' '+m.level).join(', '),result.names.join(', '))
 if(b.end==='loss')report(trace.join(' | '),'\n'+b.log.slice(0,12).join(' | '))
 return b.end==='win'
}
function buy(k){
 const amount=C.price(c,k)
 if(c.coins<amount)return false
 C.add(c,k);c.coins-=amount
 return true
}
function management(q){
 C.heal(c)
 if(q.objective==='capture')while((c.bag['Ultra Ball']||0)<4&&buy('Ultra Ball')){}
 for(const [j,m] of C.party(c).entries()){
  const evolution=species[m.id].evolutions[0]
  if(evolution){
   const [,method,v]=evolution
   if(method==='Item'&&!c.bag[v])buy(v)
   if(canEvolve(m,evolution,c)){assert.ok(evolve(m,evolution,c));C.register(c,m.id)}
  }
  while(skillPoints(m))m.skills.push([1,2,5,7][m.skills.length])
  const held=j===0?'Sailcloth':j===2?'Amber bell':'Fang bead'
  if(!m.held&&(c.bag[held]>0||buy(held))){c.bag[held]--;m.held=held}
  const pick={26:['Thunderbolt','Thunder Wave','Storm Bolt','Quick Attack'],134:['Surf','Hydro Pump','Ripple cure','Ferry'],6:['Flamethrower','Fly','Fire Spin','Ember'],9:['Surf','Hydro Pump','Water Gun','Bubble']}
  if(pick[m.id])m.moves=[...new Set([...pick[m.id].filter(k=>getLearn(m).includes(k)),...m.moves])].slice(0,4)
  // A Water-heavy party needs coverage for the trial of trust. Use a
  // move this partner can already equip, such as Ice Beam against Zapdos.
  if(q.edict){
   const guardian=species[q.enemy[0]]
   const best=getLearn(m).map(k=>moves[k]).filter(v=>v.p>0&&E.effectiveness(v,guardian)>1)
    .sort((a,b)=>b.p-a.p||b.r-a.r)[0]
   if(best&&!m.moves.includes(best.name))m.moves[2]=best.name
  }
 }
}
assert.ok(play({main:0}));assert.ok(c.caught.includes(133))
management(requests[0])
assert.ok(play({side:0}))
for(let n=1;n<storyline.length;n++){
 const q=C.chapterFor(c)
 assert.equal(q.n,n)
 if(q.region!==c.region){
  const ambush=C.travel(c,q.region)
  if(ambush)play({expedition:C.expedition(c,{rare:true})})
 }
 let win=false
 for(let attempt=0;attempt<8;attempt++){
  management(q)
  if(play({main:n})){win=true;break}
  if(attempt>=1){
   const optional=requests.find(k=>!C.need(c,k)&&!c.side.includes(k.n)&&k.region===c.region&&k.objective==='defeat')
   if(attempt===1&&optional)play({side:optional.n})
   else play({expedition:C.expedition(c)})
  }
  c.order.push(c.order.shift())
 }
 assert.ok(win,'Could not clear '+q.title)
 if(choices[n])assert.ok(C.decide(c,n,faction))
}
assert.equal(c.done.length,32)
assert.equal(c.badges.length,8)
assert.equal(c.ending,faction)
assert.ok(c.seen.includes(150)&&!c.caught.includes(150),'The finale alone earns Mewtwo’s respect')
if(completionist){
 // Earn Mewtwo's trust in the capital first so it can use Teleport on
 // the return to Lantern Fen. Train the quarry catch until it learns Dig.
 const team=c.order.slice()
 const capital=requests.find(q=>q.edict==='quake')
 for(const q of [capital,...requests]){
  if(c.side.includes(q.n))continue
  c.order=team.slice()
  if(c.region!==q.region&&C.travel(c,q.region)){
   management({});assert.ok(play({expedition:C.expedition(c,{rare:true})}))
  }
  if(C.need(c,q)&&q.gate){
   let index=c.box.findIndex(m=>canTraverse(m,q.gate))
   if(index<0&&q.gate!=='climb'){
    index=c.box.findIndex(m=>species[m.id].learn.includes(passes[q.gate]))
    assert.ok(index>=0,'Missing a learner for '+passes[q.gate])
    if(!c.order.includes(index))c.order[c.order.length-1]=index
    for(let n=0;n<15&&!canTraverse(c.box[index],q.gate);n++){
     management({})
     assert.ok(play({expedition:C.expedition(c)}))
    }
    assert.ok(canTraverse(c.box[index],q.gate))
   }
   assert.ok(index>=0,'Missing '+q.gate+' for '+q.title)
   if(!c.order.includes(index))c.order[c.order.length-1]=index
  }
  // The electric trial has instant Thunder and multiple Electric allies.
  // Lead with the Ground type we trained for Dig instead of two Water types.
  if(q.enemy[0]===145){
   const ground=c.box.findIndex(m=>species[m.id].types.includes('Ground'))
   if(ground>=0&&!c.order.includes(ground))c.order[0]=ground
  }
  let win=false
  for(let attempt=0;attempt<5&&!win;attempt++){
   management(q)
   assert.equal(C.need(c,q),'',q.title)
   win=play({side:q.n})
   if(!win)c.order.push(c.order.shift())
  }
  assert.ok(win,'Could not clear '+q.title)
 }
 assert.deepEqual([...c.side].sort((a,b)=>a-b),requests.map(q=>q.n))
 const guardians=[...storyline,...requests].filter(q=>q.edict)
 for(const q of guardians)assert.ok(c.caught.includes(q.enemy[0]),q.title)
 assert.equal(new Set(guardians.map(q=>q.edict)).size,10)
 assert.equal(c.ending,faction)
 console.log('All requests and ten guardian encounters cleared with the same save.')
}
assert.ok(validSave({version:2,c,b:null,ctx:null,home:true}))
console.log({ending:c.ending,badges:c.badges.length,missions:c.done.length,side:c.side.length,expeditions:c.expeditions,turns,wins:c.wins,defeats:c.losses,rank:c.rank,coins:c.coins})

