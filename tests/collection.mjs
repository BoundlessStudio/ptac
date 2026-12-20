// Carry an actual campaign save through the rest of the Pokédex. This is
// a trainer strategy test. Every move, item and legal target gets resolved
// by the ordinary battle engine, and the save is reloaded between battles.
import fs from 'node:fs'
import {visit,save} from './kanto-path.mjs'
import {homeTown,landmarks,whereabouts,localPool} from '../src/kanto/atlas.js'
import {travelPlan} from '../src/kanto/travel.js'
import {evolve,canEvolve} from '../src/roster.js'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {trade,capacity} from '../src/mart.js'
import {recallMove} from '../src/move-reminder.js'
import assert from 'node:assert/strict'
import * as C from '../src/campaign.js'
import * as E from '../src/combat.js'
import {ids,species} from '../src/roster.js'
import {requests} from '../src/story.js'
import {pinTrail,trackable,progress,trailGoal} from '../src/trails.js'
import {plan,auto} from '../src/ai.js'
import {setOrder} from '../src/matchups.js'
import {validSave,restoreSave} from '../src/saves.js'
import {balls,moves} from '../src/rules.js'

const arg=(k,otherwise)=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3)??otherwise
const dir=join('.work','collection',arg('run','standard'))
fs.mkdirSync(dir,{recursive:true})
const archive=(k,obj)=>fs.writeFileSync(join(dir,k+'.json'),JSON.stringify(obj))
const defaultFile='.work/trainer/reports/journeys-all/1-Standard-Research-postgame.json'
const from=arg('from',defaultFile)
if(from===defaultFile&&!process.argv.includes('--resume')){
 execFileSync(process.execPath,['tests/campaign.mjs','Research','--all','--snapshots'],{stdio:'inherit',windowsHide:true})
}
const difficulty=arg('difficulty','Standard')
const source=restoreSave(JSON.parse(fs.readFileSync(from,'utf8')))
assert.ok(source?.home&&source.c.ending&&source.c.badges.length===8)
let c=source.c
const profile=arg('style','balanced')
const bulk=['bulk','catcher'].includes(profile)
const report={profile,difficulty,orders:0,gifts:0,swipes:0,from:c.caught.length,start:c.coins,lost:0,evolved:[],buy:0,earned:0,turns:0,thrown:{},caught:{},wins:0,losses:0,trails:0,tracks:0,shiny:0,lostShiny:0,visits:[]}
const partyOrder=c.order.slice()
if(profile==='catcher'){
 for(const i of partyOrder){
  const next=recallMove(c.box[i],3,'False Swipe')
  if(next)c.box[i]=next
 }
 assert.ok(partyOrder.some(i=>c.box[i].moves.includes('False Swipe')))
}
const plus=(o,k)=>o[k]=(o[k]||0)+1
const home=()=>save(c)
const data=(b,ctx)=>save(c,b,ctx)
const reload=()=>{
 const fresh=restoreSave(JSON.parse(JSON.stringify(home())))
 assert.ok(fresh)
 assert.deepEqual(fresh.c.caught,c.caught)
 assert.deepEqual(fresh.c.order,c.order)
 c=fresh.c
}
const shop=()=>{
 for(const [k,n] of [['Poké Ball',14],['Great Ball',5],['Quick Ball',2],['Net Ball',2],['Dusk Ball',2],['Timer Ball',1],['Ultra Ball',2]]){
  while((c.bag[k]||0)<n&&c.coins>=C.price(c,k)){
   const count=bulk?Math.min(10,capacity(c,k,true)):1
   const receipt=trade(c,k,true,count)
   assert.ok(receipt);report.buy+=receipt.total;report.orders++;report.gifts+=receipt.bonus
  }
 }
}
function goal(b){
 return b.units.filter(v=>v.hp&&v.wild&&!v.reserve&&(v.luminous||!c.caught.includes(v.id)))
 .sort((a,d)=>Number(d.luminous)-Number(a.luminous)||Number(d.id===c.trail)-Number(a.id===c.trail)||a.hp/a.max-d.hp/d.max)[0]
}
function coach(b,u){
 const v=goal(b)
 if(!v||!balls.some(k=>b.bag[k]>0))return plan(b)
 const options=E.ballChoices(b,u,v)
 const top=options[0]
 // Prefer affordable throws on long trips. An expensive ball is worth it
 // when a shiny is at risk, or the player still has money to spare.
 const buyable=options.filter(o=>C.price(c,o.name)<=35||v.luminous||c.coins>950)
 const best=buyable[0]||top
 let chosen=profile==='best'?top:buyable.find(o=>o.chance>=Math.max(50,best.chance-15)&&o.name==='Poké Ball')||best
 // A high-level party may always have a specialty ball with better odds.
 // Exercise an earned Premier Ball deliberately, without risking a shiny.
 if(bulk){
  const premier=options.find(o=>o.name==='Premier Ball')
  if(premier&&(chosen.name==='Poké Ball'||!report.caught['Premier Ball']&&!v.luminous&&premier.chance>=50))chosen=premier
 }
 // Use a Timer Ball after its round bonus has started. Quicker KOs can
 // otherwise finish an entire collection with no successful Timer throws.
 if(profile==='catcher'&&!v.luminous&&b.round>1&&!report.caught['Timer Ball']){
  const timer=options.find(o=>o.name==='Timer Ball'&&o.chance>=50)
  if(timer)chosen=timer
 }
 const m=E.itemMove(chosen.name),t=E.where(b,v)
 const swipe=moves['False Swipe']
 if(profile==='catcher'&&u.moves.includes(swipe.name)&&E.affordable(u,swipe)&&v.hp/v.max>.5&&chosen.chance<65){
  const next=[u.i,...E.movement(b,u).keys()].find(i=>E.validTarget(b,u,swipe,t,b.tiles[i])&&E.forecast(b,u,swipe,v,b.tiles[i]).power>0)
  if(next!=null)return {i:next,target:v.i,m:swipe}
 }
 const src=[u.i,...E.movement(b,u).keys()].find(i=>E.validTarget(b,u,m,t,b.tiles[i]))
 if(src!=null&&(chosen.chance>=50||v.luminous||v.hp/v.max<.64||b.round>=6))return {i:src,target:v.i,m}
 // Consult the existing capture AI for a nonlethal approach. Planning uses
 // its own goal. Resolve on the untouched expedition with all foes present.
 const a=plan({...b,objective:'capture',mark:v.uid})
 if(a.m?.target==='wild')a.m=m
 return a
}
function fight(ctx){
 const q=C.contract(c,ctx)
 assert.equal(q.region,c.region)
 assert.equal(C.need(c,q),'')
 const b=C.encounter(c,ctx,difficulty)
 const hunted=c.trail
 if(ctx.expedition&&progress(c)>=trailGoal)assert.equal(E.unit(b,b.trailUid)?.id,hunted)
 if(b.trailUid)report.tracks++
 if(!report.shiny&&b.units.some(v=>v.wild&&v.luminous))archive('shiny',data(b,ctx))
 assert.ok(validSave(data(b,ctx)))
 let turns=0,throwState,returnState,guardianState
 while(!b.end&&turns++<460){
  const u=E.active(b)
  const choice=!u.side&&!u.npc&&ctx.expedition?coach(b,u):plan(b)
  const distinct=new Set([...c.caught,...b.captured.map(uid=>E.unit(b,uid).id)])
  if(distinct.size===150){
   if(q.edict&&!u.side&&!u.npc)guardianState={save:structuredClone(data(b,ctx)),actor:u.uid,target:b.mark}
   if(choice.m?.target==='wild'){
    const target=E.occupant(b,b.tiles[choice.target])
    if(target&&!distinct.has(target.id))throwState={save:structuredClone(data(b,ctx)),actor:u.uid,target:target.uid,step:choice.i,ball:choice.m.name}
   }
  }
  if(!returnState&&distinct.size===151&&c.caught.length<151&&C.canRun(b,ctx))returnState=structuredClone(data(b,ctx))
  if(!u.side&&choice.m?.name==='False Swipe')report.swipes++
  auto(b,choice)
  for(const ev of b.events)if(ev.type==='capture')plus(report.thrown,ev.name)
  b.events=[];report.turns++
  if(turns%8===0)assert.ok(validSave(data(b,ctx)))
 }
 assert.ok(b.end,'Turn limit on '+q.title)
 const before=c.caught.length
 const r=C.settle(c,b,ctx)
 if(b.end==='win'){
  report.wins++;report.earned+=r.coins
  for(const uid of b.captured){
   const v=E.unit(b,uid),m=r.arrivals.map(a=>c.box[a.index]).find(m=>m.id===v.id)
   assert.ok(m&&c.caught.includes(v.id))
   for(const key of ['nature','iv','luminous','level'])assert.deepEqual(m[key],v[key],species[v.id].name+' '+key)
   assert.deepEqual(m.moves,v.original?.moves||v.moves,'A catch should keep its own moves')
   if(m.id===132)assert.deepEqual(m.moves,['Transform'])
   assert.equal(m.met.ball,v.caughtIn)
   assert.equal(m.met.map,q.map)
   if(m.luminous)report.shiny++
   plus(report.caught,m.met.ball)
  }
 }else{
  // A blackout costs a tenth of your money and sends you to the last
  // Center next morning. A new hunt cannot use the defeated field.
  report.losses++;report.lost+=r.blackout
  assert.equal(c.caught.length,before)
  assert.equal(r.arrivals.length,0)
  assert.equal(c.place,c.lastCenter)
  assert.equal(c.hour,7)
  assert.ok(!c.hunt)
  assert.ok(restoreSave(JSON.parse(JSON.stringify(data(b,ctx)))))
 }
 report.lostShiny+=b.units.filter(v=>v.wild&&v.luminous&&(!v.captured||b.end!=='win')).length
 if(before<151&&c.caught.length===151){
  archive('last',data(b,ctx))
  // Keep both possible endings in the same fixture format so the browser
  // always sees the final partner from the current run.
  const finale=guardianState||throwState
  if(finale)archive('final-turn',{...finale,returnState})
  report.finale=guardianState?'guardian':throwState?'wild':'other'
  if(throwState)archive('last-throw',throwState)
  if(returnState)archive('last-return',returnState)
 }
 assert.ok(validSave(data(b,ctx)))
 assert.equal(c.coins,report.start+report.earned-report.buy-report.lost)
 assert.equal(new Set(c.caught).size,c.caught.length)
 report.visits.push({region:c.region,target:hunted,group:q.enemy,won:b.end==='win',arrivals:r.arrivals.map(a=>c.box[a.index].id),registered:c.caught.length,turns,coins:c.coins})
 reload()
 if(before<100&&c.caught.length>=100)archive('hundred',home())
 if(c.caught.length===150)archive('almost',home())
 if(report.visits.length%20===0){
  archive('progress',report);archive('checkpoint',home())
  console.log(report.visits.length,'battles ·',c.caught.length,'caught ·',c.coins,'coins ·',report.losses,'losses')
 }
}

// Begin with the genuine postgame file, including starter rescues, fossils,
// both Dojo choices, Eevee quests and the two victories for each legendary.
assert.equal(c.side.length,requests.length)
for(const id of [1,4,7,106,107,133,137,138,140,142,144,145,146,150,151])assert.ok(c.caught.includes(id),'Missing gift '+id)
const targets=[2,3,5,6,8,9,139,141,134,135,136,40]
const completeForms=()=>{
 for(const id of targets){
  if(c.caught.includes(id))continue
  const m=c.box.find(m=>m.id===species[id].parent)
  if(!m)continue
  const e=species[m.id].evolutions.find(([to])=>to===id)
  assert.ok(e)
  if(e[1]==='Item'&&!canEvolve(m,e,c)){
   const receipt=trade(c,e[2],true,1)
   assert.ok(receipt,'Stone purchase for '+id)
   report.buy+=receipt.total;report.orders++
  }
  if(!canEvolve(m,e,c))continue
  assert.ok(evolve(m,e,c))
  C.register(c,id)
  assert.ok(c.caught.includes(id))
  report.evolved.push(id)
 }
}
const sequence=ids.filter(trackable)
if(profile==='reverse')sequence.reverse()
sequence.unshift(39)
const spots=Object.values(landmarks).filter(p=>localPool(p).length)
function center(){
 if(!whereabouts(c).center)visit(c,homeTown(c).id)
 C.healAtCentre(c)
}
function habitat(id){
 const sites=spots.filter(p=>localPool(p).includes(id)&&(c.place===p.id||!travelPlan(c,p.id).blocked))
 assert.ok(sites.length,'No habitat for '+id)
 const score=p=>localPool(p).filter(n=>!c.caught.includes(n)).length*5+Number(p.center)+Number(c.place===p.id)
 return sites.sort((a,b)=>score(b)-score(a))[0]
}
let runs=0
for(const id of sequence){
 while(!c.caught.includes(id)){
  if(++runs>800)throw Error('Unable to finish search for '+species[id].name)
  center()
  completeForms()
  // Rotate under-levelled research partners through reserves. EXP,
  // evolution and species registration are earned normally.
  const students=targets.filter(n=>!c.caught.includes(n)).map(n=>c.box.findIndex(m=>m.id===species[n].parent))
   .filter(i=>i>=0&&!partyOrder.includes(i)&&c.box[i].level<55)
  const core=partyOrder.slice()
  if(runs%4===1)core.unshift(...core.splice(4))
  c.order=[...new Set([...core.slice(0,4),...students,...core])].slice(0,6)
  shop()
  const place=habitat(id)
  visit(c,place.id)
  if(c.trail!==id){assert.ok(pinTrail(c,id));report.trails++}
  const group=C.prepareExpedition(c)
  assert.ok(group&&group.trail===id,'Missing trail')
  C.revealExpedition(c,group)
  fight({expedition:C.expedition(c)})
 }
}
center();completeForms()
c.order=partyOrder
reload()
assert.deepEqual(c.caught.slice().sort((a,b)=>a-b),ids)
assert.deepEqual(c.seen.slice().sort((a,b)=>a-b),ids)
assert.ok(c.badges.length===8&&c.ending)
if(bulk){
 assert.ok(report.gifts>0,'Bulk purchases did not earn a Premier Ball')
 assert.ok(report.thrown['Premier Ball']>0,'No Premier Ball thrown')
 assert.ok(report.caught['Premier Ball']>0,'No catch registered with a Premier Ball')
}
if(profile==='catcher')assert.ok(report.swipes)
archive('report',report);archive('completed',home())
const {visits,...summary}=report
console.log('Pokédex complete.',c.box.length,'partners,',c.coins,'coins.',summary)

