import test from 'node:test'
import assert from 'node:assert/strict'
import {moves} from '../src/rules.js'
import {act,alive,where,speedDelay,movementBudget,changeWeather,active,wait} from '../src/combat.js'
import {statKeys,stageApplies,stageOf,battleStat,statSummary,signedStage,statWords,statLabels} from '../src/battle-stats.js'
import {preview} from '../src/planning.js'
import {plainFight} from './combat-fixture.mjs'

// Explicit player-facing effects, costs and secondary rates. No engine group
// lookups here, so e.g. turning a two-stage drop into a duration is caught.
const manifest={
 'Growl':[-1,0,0,0,0,1],'Charm':[-2,0,0,0,0,2],'Tail Whip':[0,-1,0,0,0,1],
 'String Shot':[0,0,0,0,-2,1],'Metal Sound':[0,0,0,-2,0,2],'Fake Tears':[0,0,0,-2,0,2],
 'Tailwind':[0,0,0,0,1,2],'Harden':[0,1,0,0,0,1],'Withdraw':[0,1,0,0,0,1],
 'Calm Mind':[0,0,1,1,0,2],'Agility':[0,0,0,0,2,2],'Swords Dance':[2,0,0,0,0,2],
 'Nasty Plot':[0,0,2,0,0,2],'Bulk Up':[1,1,0,0,0,2],'Amnesia':[0,0,0,2,0,2],
 'Growth':[1,0,1,0,0,2],'Dragon Dance':[1,0,0,0,1,2],
 'Trailblaze':[0,0,0,0,1,2],'Flame Charge':[0,0,0,0,1,2],'Steel Wing':[0,1,0,0,0,2,10],
 'Ancient Power':[1,1,1,1,1,3,10],
 'Chilling Water':[-1,0,0,0,0,2],'Breaking Swipe':[-1,0,0,0,0,2],'Lunge':[-1,0,0,0,0,2],
 'Snarl':[0,0,-1,0,0,2],'Mystical Fire':[0,0,-1,0,0,2],'Skitter Smack':[0,0,-1,0,0,2],
 'Acid Spray':[0,0,0,-2,0,2],'Play Rough':[-1,0,0,0,0,2,10],
 'Acid':[0,0,0,-1,0,1,10],'Flash Cannon':[0,0,0,-1,0,3,10],
 'Bug Buzz':[0,0,0,-1,0,3,10],'Energy Ball':[0,0,0,-1,0,3,10],
 'Rock Smash':[0,-1,0,0,0,1,50],'Crunch':[0,-1,0,0,0,2,20],
 'Blizzard':[0,0,0,0,-1,4,10],'Rock Tomb':[0,0,0,0,-1,2],'Stomp':[0,0,0,0,-1,1,30],
 'Bubble Beam':[0,0,0,0,-1,2,10],'Ice Punch':[0,0,0,0,-1,2,10],
 'Ice Beam':[0,0,0,0,-1,3,10],'Low Kick':[0,0,0,0,-1,1,30],
 'Pounce':[0,0,0,0,-1,1],'Bulldoze':[0,0,0,0,-1,2],'Mud Shot':[0,0,0,0,-1,1],
 'Icy Wind':[0,0,0,0,-1,2],'Low Sweep':[0,0,0,0,-1,1],'Electroweb':[0,0,0,0,-1,2]
}
const keys=['attack','defense','spAttack','spDefense','speed']
const signed=(a,k)=>k?{key:a,stage:k}:null
test('All 48 moves match their own signed stage, recipient, energy and chance contract on the field',()=>{
 assert.deepEqual(statKeys,keys)
 assert.deepEqual(Object.values(moves).filter(m=>m.stages).map(m=>m.name).sort(),Object.keys(manifest).sort())
 for(const [name,list] of Object.entries(manifest)){
  const m=moves[name],increase=list.slice(0,5).some(s=>s>0),chance=list[6]||100
  assert.equal(m.c,list[5],name)
  assert.equal(m.stageChance??100,chance,name)
  if(chance<100)assert.ok(statWords(m).includes(chance+'%'))
  for(const applies of chance===100?[true]:[true,false]){
   const {b,u,v,observer}=plainFight()
   u.moves=[name]
   observer.at=1
   const primary=increase?u:v,aim=m.r===0||!m.p&&increase?u:v
   while(stageApplies(b,u,primary,m)!==applies&&b.seed<2000)b.seed++
   assert.ok(b.seed<2000,name)
   const start=structuredClone(b)
   const p=preview(b,u,m,where(b,aim))
   assert.deepEqual(preview(b,u,m,where(b,aim)),p)
   assert.deepEqual(b,start,name+' forecast mutated its inputs')
   assert.ok(act(b,m,aim.i),name)
   assert.equal(b.seed,start.seed,name+' advanced encounter RNG')
   assert.equal(u.energy,u.cap-list[5],name)
   const expected=keys.map((k,i)=>signed(k,applies?list[i]:0)).filter(Boolean)
   const projected=p.rows.find(row=>row.uid===primary.uid)?.stats||[]
   assert.deepEqual(projected.map(({key,stage})=>({key,stage})),expected,name+' forecast')
   for(const [i,k] of keys.entries())assert.equal(stageOf(primary,k),applies?list[i]:0,name+' '+k)
   for(const member of alive(b)){
    const row=p.rows.find(r=>r.uid===member.uid)
    assert.equal(member.hp-member.max,row?.delta??0,name+' actual HP')
    for(const k of keys){
     const stat=row?.stats?.find(s=>s.key===k)
     assert.equal(stageOf(member,k),stat?.stage||0,name+' '+member.name+' '+k)
     if(stat)assert.equal(battleStat(member,k,b),stat.value,name)
    }
   }
  }
 }
})

test('Opposite changes cancel one at a time. Overflows disappear completely on either side of a cap',()=>{
 for(const [name,n,d] of [['Growl',0,-1],['Bulk Up',-1,1],['Swords Dance',-1,2],['Growl',2,-1],['Charm',1,-2],
  ['Swords Dance',5,2],['Swords Dance',6,2],['Charm',-5,-2],['Charm',-6,-2],['Growl',6,-1],['Bulk Up',-6,1]]){
  const {b,u,v,observer}=plainFight()
  const m=moves[name],r=d>0?u:v
  r.stages={speed:4,...n?{attack:n}:{}}
  u.moves=[name];observer.at=1
  const next=Math.max(-6,Math.min(6,n+d)),limited=next!==n+d
  const stat=preview(b,u,m,where(b,r)).rows.find(row=>row.uid===r.uid).stats.find(s=>s.key==='attack')
  assert.deepEqual([stat.prior,stat.stage,stat.capped],[n,next,limited],name)
  assert.equal(statSummary(stat).includes('limit'),limited)
  assert.ok(act(b,m,r.i))
  assert.equal(stageOf(r,'attack'),next)
  assert.equal(r.stages.speed,4)
  assert.equal(b.log.find(line=>line.includes('Attack ')).includes(signedStage(n)+' → '+signedStage(next)),true)
  assert.equal(b.log.some(line=>line.includes('limit')),limited)
  if(!next)assert.equal('attack' in r.stages,false)
 }
})

test('Growth checks the weather on activation and Tailwind only speeds the allies caught in its cross',()=>{
 for(const weather of ['Sun','Rain','Clear']){
  const {b,u,v,g,observer}=plainFight()
  u.moves=['Growth','Tailwind']
  observer.at=2
  changeWeather(b,weather)
  const amount=weather==='Sun'?2:1
  assert.deepEqual(preview(b,u,moves.Growth,where(b,u)).rows[0].stats.map(s=>s.stage),[amount,amount])
  assert.ok(act(b,moves.Growth,u.i))
  assert.deepEqual(u.stages,{attack:amount,spAttack:amount})
  for(let k=0;k<15&&active(b)!==u;k++)assert.ok(wait(b,false))
  assert.ok(act(b,moves.Tailwind,u.i))
  assert.equal(g.stages.speed,1)
  assert.equal(u.stages.speed,1)
  assert.equal(v.stages,undefined)
  assert.equal(observer.stages,undefined)
 }
})

test('Speed, weather and paralysis combine without changing movement or rescheduling an earlier charge',()=>{
 const {b,u,v,observer}=plainFight()
 u.moves=['String Shot'];observer.at=1
 v.passive='Swift Swim';v.status.paralysis=3
 changeWeather(b,'Rain')
 const steps=movementBudget(v)
 b.casts.push({uid:v.uid,name:'Skull Bash',i:u.i,at:52})
 const before=structuredClone(b.casts)
 assert.ok(act(b,moves['String Shot'],v.i))
 assert.deepEqual(b.casts,before)
 assert.equal(v.stages.speed,-2)
 assert.equal(speedDelay(b,v),Math.round(9500/(95*.5*1.35*.5)))
 assert.equal(movementBudget(v),steps)
 assert.equal(v.at,90)
 delete v.status.paralysis
 assert.equal(speedDelay(b,v),Math.round(9500/(95*.5*1.35)))
 changeWeather(b,'Clear')
 assert.equal(speedDelay(b,v),200)
})

test('Tailwind on the last turn of paralysis shows the current delay and the post-cure Speed separately',()=>{
 const {b,u,observer}=plainFight()
 u.status.paralysis=1;u.moves=['Tailwind'];observer.at=1
 const p=preview(b,u,moves.Tailwind,where(b,u))
 const change=p.rows.find(row=>row.uid===u.uid).stats[0]
 assert.deepEqual([change.prior,change.stage,change.before,change.value,change.recovered],[0,1,48,71,143])
 assert.match(statSummary(change),/Speed 48 → 71 .*143 after paralysis/)
 assert.equal(p.turn.ticks,Math.round(9500/(95*.5*1.5)))
 assert.ok(act(b,moves.Tailwind,u.i))
 assert.equal(u.at,p.turn.ticks)
 assert.equal(u.status.paralysis,undefined)
 assert.equal(battleStat(u,'speed',b),change.recovered)
 assert.equal(u.stages.speed,1)
})
