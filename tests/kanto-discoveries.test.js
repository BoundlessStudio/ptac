import assert from 'node:assert/strict'
import test from 'node:test'
import {charmParty,fieldParty,postgame} from './kanto-fixtures.mjs'
import {save,verify,visit,viridian,clear,helper} from './kanto-path.mjs'
import {restoreSave} from '../src/saves.js'
import {encounter,expedition,leaveWild,returnPlan,settle,travel,prepareExpedition} from '../src/campaign.js'
import {unit,act,itemMove} from '../src/combat.js'
import {ids,createMon,getLearn,species} from '../src/roster.js'
import {guideFor} from '../src/traversal.js'
import {discoveries,discoveriesAt,foundHere,claimDiscovery,homeLetter,discoveryStory,discoveryLock,noteSurvey,discoveryReward,revisit,quarryView,quarryMove,harborSpecies,safariLoan} from '../src/kanto/discoveries.js'
import {storeTMs,ownedTMs,tmFor,tmEligible,tmPrice,buyTM,teachTM,bagCeiling} from '../src/kanto/care.js'
import {departments} from '../src/kanto/field-data.js'
import {landmarks,routes,adjacent,localPool} from '../src/kanto/atlas.js'
import {setPlace,travelPlan,trailTo,ferryWait} from '../src/kanto/travel.js'
import {rareTrail} from '../src/wild-odds.js'

const read=c=>restoreSave(JSON.parse(JSON.stringify(save(c)))).c
function reject(c,alter){
 const data=structuredClone(c)
 alter(data)
 assert.equal(restoreSave(save(data)),null)
}
const go=c=>{const ctx={expedition:expedition(c)};return {ctx,b:encounter(c,ctx)}}
const resumed=c=>{const data=read(c);assert.deepEqual(data,JSON.parse(JSON.stringify(c)));return data}
const obs=(c,place,id,info={},end='win')=>{
 const r={extras:[]},v={id,side:1,uid:5,wild:true,...info}
 noteSurvey(c,{end,units:[v],captured:[5]},{place},r)
 return r.extras.length
}
function catchOne(b,name,unhurt=false,round=1){
 const lead=b.units.find(v=>!v.side&&!v.npc&&!v.reserve)
 b.round=round;b.cur=lead.uid
 const v=unit(b,b.mark)
 v.i=lead.i+1
 Object.assign(b.tiles[v.i],{kind:'grass',prop:'',h:b.tiles[lead.i].h})
 if(!unhurt)v.hp=1
 b.seed=1972
 assert.ok(act(b,itemMove(name),v.i))
 assert.ok(v.captured)
 assert.equal(v.caughtRound,round)
 assert.equal(v.caughtUnhurt,unhurt)
 b.cur=lead.uid
}

test('Discovery ledger covers 26 local activities with no duplicate or unearned rewards after reload',()=>{
 let c=charmParty(33)
 assert.equal(Object.keys(discoveries).length,26)
 assert.deepEqual(discoveriesAt('missing'),[])
 assert.equal(claimDiscovery(c,'constructor'),false)
 assert.equal(claimDiscovery(c,'porch'),false)
 assert.equal(quarryMove(c,'reset'),false)
 const pins=c.trail=16
 for(const [key,d] of Object.entries(discoveries)){
  visit(c,d.place)
  assert.ok(foundHere(c,d.place).includes(key))
  if(d.night){
   c.hour=12
   assert.match(discoveryLock(c,key),/18:00/)
   assert.equal(claimDiscovery(c,key),false)
   c.hour=19
  }
  if(d.goal){
   assert.equal(discoveryLock(c,key),d.goal)
   assert.equal(claimDiscovery(c,key),false)
   const {b,ctx}=go(c)
   if(['bugs','lantern','pool','buoy','quick','quiet'].includes(key)){
    const v=unit(b,b.mark)
    const id=({bugs:10,lantern:41,pool:60,buoy:harborSpecies(c),quick:29,quiet:10})[key]
    assert.ok(localPool(landmarks[c.place]).includes(id))
    v.id=id
    v.caughtIn=key==='pool'?'Net Ball':key==='lantern'?'Dusk Ball':'Great Ball'
    v.caughtRound=3;v.caughtUnhurt=true;v.captured=true;v.left=true;v.hp=0;b.captured.push(v.uid)
   }
   if(key==='chime')unit(b,b.mark).id=92
   b.end='win'
   const r={extras:[]}
   noteSurvey(c,b,ctx.expedition,r);noteSurvey(c,b,ctx.expedition,r)
   assert.equal(r.extras.length,1,key)
   assert.ok(c.observations.includes(key))
   c=resumed(c)
  }
  if(key==='shaft'){
   assert.equal(claimDiscovery(c,key),false)
   assert.equal(quarryView(c).rock,11)
   for(const dir of ['right','up','right','left','left','up']){
    assert.ok(quarryMove(c,dir),dir)
    c=resumed(c)
   }
   assert.equal(quarryView(c).stage,2)
  }
  assert.equal(discoveryLock(c,key),'',key)
  assert.ok(revisit(c).includes(key))
  const before=c.bag[d.item]||0,bond=c.box[c.order[0]].bond
  assert.ok(claimDiscovery(c,key),key)
  if(d.item)assert.equal(c.bag[d.item],before+(d.n||1))
  if(d.bond)assert.equal(c.box[c.order[0]].bond,Math.min(100,bond+d.bond))
  if(d.trail){assert.equal(c.clues[d.trail],2);assert.equal(c.trail,pins)}
  assert.ok(discoveryReward(key).length)
  assert.ok(!foundHere(c,d.place).includes(key))
  assert.equal(revisit(c).includes(key),false)
  c=resumed(c)
  const saved=structuredClone(c)
  assert.equal(claimDiscovery(c,key),false)
  assert.deepEqual(c,saved)
 }
 assert.equal(c.discoveries.length,26)
 assert.deepEqual(revisit(c),[])
 for(const edit of [
  d=>d.observations.push('bugs'),d=>d.observations=['album'],d=>d.discoveries.push('hedge'),
  d=>d.discoveries=['__proto__'],d=>d.discoveries=['log'],d=>delete d.observations,
  d=>d.quarry={stage:2,rock:-1},d=>d.discoveries=[{}]
 ])reject(c,edit)
})
test('Optional boulder chambers, Cut and Surf open three permanent two-way shortcuts without moving an early Gym',()=>{
 assert.equal(routes.length,71)
 const before=fieldParty()
 assert.match(discoveryLock(before,'album'),/Badge/)
 assert.match(discoveryLock(before,'shaft'),/Strength/)
 assert.match(discoveryLock(before,'records'),/Mt. Moon/)
 assert.equal(claimDiscovery(before,'hedge'),false)
 visit(before,'r1')
 assert.equal(claimDiscovery(before,'hedge'),false)
 reject(before,c=>c.discoveries=['hedge'])
 reject(before,c=>c.discoveries=['album'])
 visit(before,'pallet')
 before.bag.Potion=bagCeiling
 assert.equal(claimDiscovery(before,'porch'),false)
 visit(before,'moon')
 assert.equal(quarryMove(before,'right'),false)
 assert.equal(quarryMove(before,'up'),false)
 reject(before,c=>c.quarry={stage:0,rock:11})
 let c=postgame()
 clear(c,'warden')
 for(const [key,a,b] of [['hedge','r1','viridian'],['channel','r19','r20'],['shaft','moon','r5']]){
  visit(c,a)
  assert.notDeepEqual(trailTo(c,b).steps,[b])
  if(key==='shaft'){
   assert.equal(quarryMove(c,'left'),false)
   assert.equal(quarryMove(c,'toString'),false)
   assert.ok(quarryMove(c,'right'))
   assert.ok(quarryMove(c,'reset'))
   assert.equal(quarryView(c).rock,11)
   for(const bad of [null,{stage:2,rock:11},{stage:0,rock:8},{stage:0,rock:0},{stage:3,rock:-1}])reject(c,d=>d.quarry=bad)
   for(const dir of ['right','up','right'])assert.ok(quarryMove(c,dir))
   visit(c,'r3');c=resumed(c);visit(c,'moon')
   assert.equal(quarryView(c).stage,1)
   for(const dir of ['left','left','up'])assert.ok(quarryMove(c,dir))
   assert.equal(quarryMove(c,'up'),false)
  }
  assert.ok(claimDiscovery(c,key))
  assert.deepEqual(trailTo(c,b).steps,[b])
  assert.ok(travel(c,b))
  assert.deepEqual(travelPlan(c,a).steps,[a])
  c=resumed(c)
  assert.ok(travel(c,a))
  verify(c)
 }
 assert.equal(c.quarry,undefined)
})
test('Mom and Oak react to the journey without granting repeat loot',()=>{
 const c=viridian()
 assert.match(homeLetter(c).mom,/Rin, that little one/)
 assert.match(homeLetter(c).oak,/first Pokédex entry/)
 assert.match(homeLetter(c).oak,/habitat/)
 delete c.trainer
 c.badges=[0];c.caught=ids.slice(0,25)
 assert.match(homeLetter(c).mom,/Trainer,.*first Badge/)
 assert.match(homeLetter(c).oak,/caught 25 kinds of Pokémon.*compare/)
 c.badges=[0,1,2,3];c.caught=ids.slice(0,100)
 assert.match(homeLetter(c).mom,/Halfway/)
 assert.match(homeLetter(c).oak,/families/)
 c.badges.push(4,5,6)
 assert.match(homeLetter(c).mom,/last Gym/)
 assert.match(homeLetter(charmParty()).mom,/Champion/)
 assert.match(homeLetter(charmParty()).oak,/Every species/)
})
test('Four daily ferry departures and rotating Vermilion residents keep both directions open at every hour',()=>{
 const shift=new Set()
 for(let hour=0;hour<24;hour++){
  const c=fieldParty()
  visit(c,'vermilion')
  c.hour=hour
  const before=structuredClone(c),plan=travelPlan(c,'cinnabar')
  assert.deepEqual(c,before)
  assert.equal(plan.sailings.length,1)
  assert.equal(plan.sailings[0].wait,ferryWait(hour))
  assert.equal(plan.hours,1+(6-hour%6)%6)
  const target=harborSpecies(c)
  shift.add(target)
  assert.equal(landmarks.vermilion.habitat,'port')
  assert.ok(travel(c,'cinnabar'))
  assert.equal(c.hour,(hour+plan.hours)%24)
  assert.equal(c.day,before.day+Math.floor((hour+plan.hours)/24))
  assert.equal(travelPlan(c,'vermilion').hours,6)
  assert.ok(travel(c,'vermilion'))
  assert.equal(c.hour%6,1)
 }
 assert.equal(shift.size,4)
 const c=fieldParty()
 visit(c,'vermilion')
 for(const hour of [0,6,12,18]){
  c.hour=hour
  const id=harborSpecies(c),counts=Object.fromEntries([...shift].map(i=>[i,0]))
  for(let seed=1;seed<=1500;seed++){
   c.seed=seed
   const q=expedition(c)
   assert.equal(q.rare,rareTrail(c))
   for(const v of q.enemy)if(Object.hasOwn(counts,v))counts[v]++
  }
  for(const v of shift)if(v!==id)assert.ok(counts[id]>counts[v]*1.25,JSON.stringify(counts))
 }
 const early=fieldParty()
 visit(early,'cinnabar');visit(early,'r6')
 assert.ok(travelPlan(early,'cinnabar').sailings[0].from==='vermilion')
})
test('Safari sprint, fishing and gentle capture credit use the actual ball, HP and catch round. Loans never enter inventory.',()=>{
 for(const [id,n] of [['safari',2],['reserve',2],['cerulean',1],['forest',0]]){
  const c=charmParty(92);visit(c,id)
  assert.equal(safariLoan(c,id),n)
  assert.equal(expedition(c).netLoan||0,n)
  const start=structuredClone(c)
  for(const owned of [0,2,undefined])for(const result of ['escaped','win','loss']){
   const d=structuredClone(start)
   if(owned!==undefined)d.bag['Net Ball']=owned
   const {b,ctx}=go(d)
   assert.equal(b.bag['Net Ball']||0,(owned||0)+n)
   verify(d,b,ctx)
   if(n){
    catchOne(b,'Net Ball',true,3)
    assert.ok(restoreSave(structuredClone(save(d,b,ctx))))
    const bad=structuredClone(save(d,b,ctx));unit(bad.b,bad.b.mark).caughtRound=-1
    assert.equal(restoreSave(bad),null)
    if(owned)b.bag['Net Ball']=Math.max(0,b.bag['Net Ball']-n)
   }
   if(result==='escaped'){b.cur=b.units.find(v=>!v.side&&!v.reserve).uid;assert.ok(leaveWild(d,b,ctx))}
   else{b.end=result;settle(d,b,ctx)}
   assert.equal(d.bag['Net Ball'],owned&&n?owned-1:owned)
   assert.equal(!!d.observations?.includes('quick'),id==='safari'&&result!=='loss')
   assert.equal(!!d.observations?.includes('quiet'),id==='reserve'&&result!=='loss')
   verify(d,b,ctx)
  }
 }
 const c=charmParty()
 assert.equal(obs(c,'safari',29,{caughtRound:4}),0)
 assert.equal(obs(c,'reserve',10,{caughtUnhurt:true,caughtIn:'Master Ball'}),0)
 assert.equal(obs(c,'cerulean',60,{caughtIn:'Ultra Ball'}),0)
 assert.equal(obs(c,'cerulean',60,{caughtIn:'Net Ball'},'escaped'),1)
 assert.equal(obs(c,'forest',25,{}),0)
 assert.equal(obs(c,'tower',92,{},'escaped'),0)
 assert.equal(obs(c,'victory',56,{}),0)
 assert.equal(obs(c,'cave',42,{}),0)
})
test('By lantern light needs a kept Mt. Moon Dusk Ball catch. The loan expires and the reward is paid once',()=>{
 const start=fieldParty(219)
 visit(start,'moon')
 start.hour=12;start.coins=0;start.bag={}
 for(const outcome of ['unused','other','loss','win','run']){
  const c=structuredClone(start)
  if(outcome==='other')c.bag['Net Ball']=1
  if(outcome==='win')c.bag['Dusk Ball']=2
  const {b,ctx}=go(c),q=ctx.expedition
  assert.equal(b.night,false)
  assert.equal(q.duskLoan,1)
  assert.equal(q.emergency,undefined)
  assert.match(q.setup,/By lantern light.*Dusk Ball/)
  assert.equal(b.bag['Dusk Ball'],(c.bag['Dusk Ball']||0)+1)
  assert.equal(claimDiscovery(c,'lantern'),false)
  verify(c,b,ctx)
  const bad=structuredClone(save(c,b,ctx))
  bad.ctx.expedition.duskLoan=2
  assert.equal(restoreSave(bad),null)
  if(outcome!=='unused')catchOne(b,outcome==='other'?'Net Ball':'Dusk Ball')
  const stored=restoreSave(JSON.parse(JSON.stringify(save(c,b,ctx))))
  assert.ok(stored)
  const {c:player,b:battle,ctx:context}=stored
  if(outcome==='run'||outcome==='unused')assert.ok(leaveWild(player,battle,context))
  else{battle.end=outcome==='loss'?'loss':'win';settle(player,battle,context)}
  const earned=['run','win'].includes(outcome)
  assert.equal(!!player.observations?.includes('lantern'),earned)
  assert.equal(player.bag['Dusk Ball'],c.bag['Dusk Ball'])
  verify(player,battle,context)
  if(outcome==='loss'){
   assert.equal(expedition(player).duskLoan,undefined)
   visit(player,'moon')
  }
  assert.equal(expedition(player).duskLoan,1)
  if(!earned)continue
  assert.equal(player.box.at(-1).met.ball,'Dusk Ball')
  assert.ok(battle.reward.extras.some(line=>line.includes('By lantern light')))
  const back=resumed(player),before=back.bag.Revive||0
  assert.ok(claimDiscovery(back,'lantern'))
  assert.equal(back.bag.Revive,before+2)
  const again=resumed(back)
  assert.equal(claimDiscovery(again,'lantern'),false)
  assert.equal(expedition(again).duskLoan,undefined)
 }
 // Fields saved before the survey existed still load without a loan.
 const legacy=go(start)
 delete legacy.ctx.expedition.duskLoan
 delete legacy.ctx.expedition.setup
 delete legacy.b.bag['Dusk Ball']
 verify(start,legacy.b,legacy.ctx)
})
test('Dig on a live cave expedition keeps a real catch and costs one hour without extra prizes, even across a reload',()=>{
 const c=charmParty(219)
 const activeOrder=c.order.slice()
 helper(c,50);c.order=activeOrder
 assert.ok(c.order.every(i=>c.box[i].id!==50))
 assert.ok(guideFor(c,'burrow'))
 visit(c,'moon')
 c.hour=23
 const q=prepareExpedition(c),ctx={expedition:q},b=encounter(c,ctx)
 catchOne(b,'Dusk Ball')
 const {exit}=returnPlan(c,b,ctx)
 assert.ok(adjacent('moon').some(r=>r.to===exit))
 const no=structuredClone(c);no.techniques=no.techniques.filter(t=>t!=='burrow')
 assert.equal(leaveWild(no,b,ctx,'dig'),false)
 assert.equal(leaveWild(c,b,ctx,'teleport'),false)
 const here=c.place,oldDay=c.day,oldCash=c.coins,n=c.box.length
 const reload=restoreSave(JSON.parse(JSON.stringify(save(c,b,ctx))))
 assert.ok(reload)
 const {b:rb,c:rc,ctx:rx}=reload
 assert.ok(leaveWild(rc,rb,rx,'dig'))
 assert.equal(rc.place,exit)
 assert.equal(rc.day,oldDay+1);assert.equal(rc.hour,0)
 assert.equal(rc.coins,oldCash)
 assert.equal(rc.box.length,n+1)
 assert.equal(rc.box.at(-1).met.place,here)
 assert.ok(rc.observations.includes('lantern'))
 assert.equal(rc.bag['Dusk Ball'],undefined)
 assert.equal(rc.entrance,undefined)
 assert.equal(rc.hunt,undefined)
 assert.match(rb.reward.text,/Dug out/)
 assert.equal(leaveWild(rc,rb,rx,'dig'),false)
 verify(rc,rb,rx);verify(rc)
 assert.ok(guideFor(rc,'fly')&&guideFor(rc,'phase'))
 assert.equal(travel(rc,'r1','fly'),false)
 assert.ok(travel(rc,'pallet','fly'));assert.ok(travel(rc,'r1'));assert.ok(travel(rc,rc.lastCenter,'teleport'))
 verify(rc)
})
test('Celadon sells permanent compatible coverage, honors recognition, preserves every Badge TM and every four-move loadout',()=>{
 const c=fieldParty()
 assert.equal(buyTM(c,'Swift'),false)
 visit(c,'celadon')
 assert.equal(tmPrice(c,'Earthquake'),0)
 assert.equal(buyTM(c,'Earthquake'),false)
 c.coins=0
 assert.equal(buyTM(c,'Swift'),false)
 c.coins=1000
 assert.deepEqual(storeTMs,['Swift','Fire Punch','Ice Punch','Thunder Punch'])
 for(const k of storeTMs){
  const base=c.coins,price=tmPrice(c,k)
  assert.equal(tmPrice(charmParty(),k),price*.9)
  assert.ok(buyTM(c,k))
  assert.equal(c.coins,base-price)
  assert.equal(buyTM(c,k),false)
  assert.equal(c.coins,base-price)
  let taught=0
  for(const id of ids){
   const m=createMon(id,5),compatible=departments[k].includes(id)||species[id].learn.includes(k)
   assert.equal(tmFor(id,k),compatible)
   const eligible=compatible&&!getLearn(m).includes(k)
   assert.equal(tmEligible(c,m,k),eligible)
   if(eligible)taught++
  }
  assert.ok(taught>20)
  assert.ok(ownedTMs(read(c)).includes(k))
 }
 assert.deepEqual(c.tms,[])
 assert.equal(ownedTMs(c).length,4)
 for(const [k,i] of [['Fire Punch',1],['Ice Punch',2],['Thunder Punch',0]]){
  const m=c.box[c.order[i]],before=m.moves.slice()
  assert.ok(teachTM(c,c.order[i],k))
  assert.deepEqual(m.moves,before)
  assert.ok(getLearn(read(c).box[c.order[i]]).includes(k))
  assert.equal(teachTM(c,c.order[i],k),false)
 }
 reject(c,d=>d.storeTMs.push('Swift'))
 reject(c,d=>d.storeTMs=['Earthquake'])
 reject(viridian(),d=>d.storeTMs=['Swift'])
})

test('Pallet homecoming uses the actual first and latest Gyms even on a late first visit',()=>{
 const c=viridian(25)
 assert.match(discoveryStory(c,'porch'),/come tell me about your first Badge/i)
 for(const [n,i] of [2,0,4,5,3,1,6].entries()){
  clear(c,'coach'+i,{check:false});clear(c,'gym'+i,{check:false})
  const go=restoreSave(JSON.parse(JSON.stringify(save(c)))).c
  const message=homeLetter(go).mom
  assert.match(discoveryStory(go,'porch'),/Vermilion City/)
  assert.match(discoveryStory(go,'album'),/Vermilion City/)
  assert.doesNotMatch(message,/up the road|Viridian City/)
  if(n===6)assert.match(message,/Seven.*Cinnabar Island/)
 }
 assert.match(homeLetter({...c,badges:[...c.badges,7]}).mom,/Viridian City.*Eight/)
})
test('Finding the case and reading the notes both precede its recording. Existing keepsakes still load.',()=>{
 for(const first of ['notes','echo']){
  const c=postgame()
  clear(c,'beacon')
  const collect=k=>{
   visit(c,discoveries[k].place)
   if(k==='echo')(c.observations??=[]).push(k)
   assert.ok(claimDiscovery(c,k),k)
   verify(c)
  }
  if(first==='echo')collect('echo')
  for(const k of ['amber','records','notes'])collect(k)
  visit(c,'cave')
  if(first==='notes'){
   assert.match(discoveryLock(c,'log'),/cavern echo/)
   assert.ok(!claimDiscovery(c,'log'))
   const saved=structuredClone(c)
   saved.discoveries.push('log')
   const old=restoreSave(JSON.parse(JSON.stringify(save(saved)))).c
   assert.ok(!claimDiscovery(old,'log'))
   assert.match(discoveryStory(old,'log'),/recording/)
   assert.doesNotMatch(discoveryStory(old,'log'),/case/)
   collect('echo')
  }
  collect('log')
  assert.match(discoveryStory(c,'log'),/recording of Mewtwo inside the case/)
  assert.ok(!claimDiscovery(c,'log'))
 }
})
