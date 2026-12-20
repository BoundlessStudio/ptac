// Play, settle and reload the smallest possible opening team. Keep losses and
// expended balls. No staged knockouts, inventory edits or rerolling a save.
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {save,viridian} from './kanto-path.mjs'
import {follow} from './kanto-guide.mjs'
import {contextOf} from '../src/story.js'
import {restoreSave} from '../src/saves.js'
import {canRun,encounter,prepareExpedition,revealExpedition,expedition,leaveWild,settle,healAtCentre,missedCatch,need} from '../src/campaign.js'
import {offerReturn} from '../src/kanto/oak.js'
import {balls,ballCount} from '../src/balls.js'
import {trade} from '../src/mart.js'
import {pinTrail} from '../src/trails.js'
import {auto} from '../src/ai.js'
import {catchTurn} from '../src/auto-catch.js'
import {difficulties} from '../src/challenges.js'

const n=Number(process.argv.slice(2).find(a=>/^\d+$/.test(a))||12)
assert.ok(Number.isSafeInteger(n)&&n>=1)
const modes=['Unregistered','Tracked & Shiny']
const rows=[]
// Test the other choice on the very same save after an unsuccessful first
// hunt. Spend ordinary supplies only on the independent wild branch.
function askOak(original,difficulty,second){
 let c=structuredClone(original)
 healAtCentre(c)
 let turns=0
 for(const routeCatch of [16,second]){
  const q=missedCatch(c)
  assert.ok(q)
  const ctx={...contextOf(q),routeCatch}
  assert.ok(!need(c,{...q,routeCatch}))
  const b=encounter(c,ctx,difficulty)
  for(let i=0;!b.end;i++){
   assert.ok(i<100,'Oak catch-up stalled')
   follow(b)
   turns++
  }
  assert.equal(b.end,'win')
  assert.equal(settle(c,b,ctx).arrivals.length,1)
  const data=restoreSave(JSON.parse(JSON.stringify(save(c))))
  assert.ok(data)
  c=data.c
  assert.equal(c.box.at(-1).id,routeCatch)
  for(const k of ['bag','coins','day','hour','expeditions','losses','wins','seed','done'])assert.deepEqual(c[k],original[k],k)
 }
 assert.ok(!missedCatch(c))
 assert.deepEqual(c.order.map(i=>c.box[i].id),[original.box[0].id,16,second])
 return turns
}
function play(starter,seed,difficulty,mode,afterFirst=false){
 const report={starter,seed,difficulty,mode,hunts:0,matches:[],blackouts:0,oak:0,turns:0,reloads:0,throws:0,pauses:0,rescued:0}
 let c=viridian(starter,seed)
 const reload=(b,ctx)=>{
  const data=restoreSave(JSON.parse(JSON.stringify(save(c,b,ctx))))
  assert.ok(data,'Unusable checkpoint '+JSON.stringify(report))
  report.reloads++
  c=data.c
  return data
 }
 // The Viridian Mart will let a trainer spend their last coin after selling
 // the starter balls. Leave all purchased supplies in the Bag.
 for(const k of balls)if(c.bag[k])assert.ok(trade(c,k,false,c.bag[k]))
 assert.ok(trade(c,'Sitrus Berry',true,9))
 assert.ok(trade(c,'Revive',true,1))
 assert.equal(c.coins,0)
 assert.equal(ballCount(c.bag),0)
 assert.equal(c.box.length,1)
 reload()
 while(c.box.length===1){
  // A tracked rare species can take longer than 24 outings. Check Oak's
  // safety net again at that mark and keep the same rolling campaign.
  if(report.hunts===24){
   assert.equal(mode,'Tracked & Shiny')
   report.oakAfter24=askOak(c,difficulty,19)
  }
  assert.ok(report.hunts<96,'Unusually long hunt '+JSON.stringify(report))
  assert.equal(c.place,'viridian')
  healAtCentre(c)
  while(ballCount(c.bag)<3&&trade(c,'Poké Ball',true,1)){}
  if(mode==='Tracked & Shiny'&&!c.trail){
   // Use the advertised track, never a hidden member or an unrevealed roll.
   const track=prepareExpedition(c).enemy[0]
   report.target=track
   assert.ok(pinTrail(c,track))
  }
  const q=prepareExpedition(c)
  revealExpedition(c,q)
  const ctx={expedition:expedition(c)}
  const start=c.expeditions
  const loan=!!ctx.expedition.emergency
  if(!start)assert.ok(loan)
  const game=reload(encounter(c,ctx,difficulty),ctx)
  let b=game.b
  report.hunts++
  assert.equal(b.difficulty,difficulty)
  assert.equal(b.units.filter(u=>!u.side&&u.nickname==='Oak’s Pidgey').length,1)
  if(loan){
   assert.equal(ballCount(c.bag),0)
   assert.equal(ballCount(b.bag),3)
  }
  const app={b,c,ctx:game.ctx,settings:{autoCatch:mode},autoThrows:new Map()}
  for(let t=0;!b.end;t++){
   assert.ok(t<300)
   if(offerReturn(c,b,app.ctx)){
    assert.ok(canRun(b,app.ctx))
    const before=c.coins
    assert.ok(leaveWild(c,b,app.ctx))
    assert.equal(c.coins,before)
    assert.ok(b.captured.length)
    report.rescued++
    break
   }
   const choice=catchTurn(app)
   if(choice?.pause){
    report.pauses++
    assert.ok(canRun(b,app.ctx))
    assert.ok(leaveWild(c,b,app.ctx))
    break
   }
   b.events=[]
   auto(b,choice)
   report.turns++
   if(choice?.catchUid!=null&&b.events.some(e=>e.type==='capture')){
    report.throws++
    app.autoThrows.set(choice.catchUid,(app.autoThrows.get(choice.catchUid)||0)+1)
   }
   if(b.captured.length===1&&!b.end&&!app.recovered){
    // The ball has landed, but a safe return may have to wait for our turn.
    const data=reload(b,app.ctx)
    b=data.b
    Object.assign(app,{b,c,ctx:data.ctx,recovered:true})
   }
  }
  if(b.end!=='escaped')settle(c,b,app.ctx)
  assert.ok(b.reward)
  assert.equal(c.expeditions,start+1)
  if(loan)assert.equal(ballCount(c.bag),0)
  if(b.end==='loss')report.blackouts++
  report.matches.push(b.end)
  const keep=b.end==='loss'?[]:b.captured.map(uid=>b.units.find(u=>u.uid===uid).id)
  assert.deepEqual(c.box.slice(1).map(m=>m.id),keep)
  assert.ok(!c.box.some(m=>m.nickname==='Oak’s Pidgey'))
  reload()
  assert.equal(c.box.length,1+keep.length)
  assert.equal(c.order.length,c.box.length)
  if(afterFirst){
   assert.equal(b.end,'loss')
   assert.equal(c.box.length,1)
   assert.equal(c.coins,0)
   assert.equal(ballCount(c.bag),0)
   assert.equal(c.trail,83)
   return save(c)
  }
  if(c.box.length===1&&start===0)report.oak=askOak(c,difficulty,mode===modes[0]?19:69)
  for(const id of keep)assert.ok(c.caught.includes(id))
 }
 assert.ok(c.order.length>=2)
 // Oak's loan ends as soon as a second permanent partner joins.
 healAtCentre(c)
 const q=prepareExpedition(c)
 revealExpedition(c,q)
 const ctx={expedition:expedition(c)}
 const next=reload(encounter(c,ctx,difficulty),ctx).b
 assert.ok(!next.units.some(u=>u.nickname==='Oak’s Pidgey'))
 assert.equal(next.units.filter(u=>!u.side).length,c.order.length)
 return report
}

if(process.argv.includes('--write-checkpoint')){
 const firstLoss=play(1,87350,'Relaxed','Tracked & Shiny',true)
 mkdirSync('.work/kanto',{recursive:true})
 writeFileSync('.work/kanto/solo-first-loss.json',JSON.stringify(firstLoss))
}else{
 for(const mode of modes)for(const difficulty of difficulties){
  const group=[]
  for(const id of [1,4,7,25])for(let i=1;i<=n;i++)group.push(play(id,i*1747,difficulty,mode))
  rows.push(...group)
  const sum=k=>group.reduce((a,b)=>a+b[k],0)
  console.log(mode,difficulty,group.length,'caught a partner,',group.filter(x=>x.hunts===1).length,'first outing,',Math.max(...group.map(x=>x.hunts)),'longest,',sum('blackouts'),'losses,',sum('hunts'),'hunts')
 }
 assert.equal(rows.length,4*modes.length*difficulties.length*n)
 assert.equal(rows.filter(r=>r.hunts>1).length,rows.filter(r=>r.oak>0).length)
 assert.equal(rows.filter(r=>r.hunts>24).length,rows.filter(r=>r.oakAfter24>0).length)
 const totals=Object.fromEntries(['hunts','oak','blackouts','throws','turns','pauses','rescued','reloads'].map(k=>[k,rows.reduce((s,r)=>s+r[k],0)]))
 totals.tripsToOak=rows.filter(r=>r.oak>0).length
 totals.lateChecks=rows.filter(r=>r.oakAfter24>0).length
 mkdirSync('.work/kanto',{recursive:true})
 writeFileSync('.work/kanto/first-recovery-'+n+'.json',JSON.stringify({n,totals,rows}))
 console.log(rows.length,'teams',totals)
}
