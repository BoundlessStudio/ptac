// Exercise the *actual* opponent factory and the battle at each checkpoint.
// Keep checkpoints independent: a defeat can't hide later opponents from QA.
// kanto-sweep covers full journeys with carried damage and normal retries.
import assert from 'node:assert/strict'
import {battleRun} from './battle-runner.mjs'
import {viridian,eight,clear,clearBattle,visit,helper,save,verify} from './kanto-path.mjs'
import {withParty} from './kanto-fixtures.mjs'
import {guardians,sanctuaries,guardianProgress} from '../src/collection.js'
import {contract,opponentsFor,need,encounter,settle} from '../src/campaign.js'
import {contextOf} from '../src/story.js'
import {leagueContext,enterLeague} from '../src/kanto/league.js'
import {getLearn,species} from '../src/roster.js'
import {moves} from '../src/rules.js'
import {healTeam} from '../src/kanto/care.js'
import {difficulties} from '../src/challenges.js'
import {teamTips,recallMove,initialSlot,applyLineup} from '../src/move-reminder.js'
import {opponents} from '../src/kanto/counters.js'
import {validSave,restoreSave} from '../src/saves.js'

const play=process.argv.includes('--play')
const run=battleRun()
let teamCount=0,memberCount=0
const repeat=battleRun(),zapdos={ordinary:0,reminder:0,prepared:0},preparedWins=new Set()
// The unmodified party has no Ice or Rock attack. Keep that measurement.
// Try the same save after acting on the advice in the actual Move Reminder,
// and separately try a party prepared for Electric and Flying attacks.
function rematch(c,ctx,difficulty,key){
 const copy=structuredClone(c),prior=JSON.stringify(c)
 if(key==='reminder'){
  const b=encounter(copy,ctx,difficulty),foes=opponents(b),draft=new Map()
  const tips=teamTips(copy,foes,b.weather).filter(t=>t.hits[0].boss)
  assert.deepEqual(tips.map(t=>[t.m.id,t.move.name]),[[31,'Ice Beam'],[143,'Ice Punch'],[9,'Ice Beam']])
  for(const {index,m,move} of tips){
   const next=recallMove(m,initialSlot(m,move,foes),move.name)
   assert.ok(next&&new Set(next.moves).size===4)
   draft.set(index,next)
  }
  assert.ok(applyLineup(copy,{order:copy.order.slice(),draft}))
  assert.deepEqual(copy.order,c.order)
  assert.equal(c.coins,copy.coins)
 }else withParty(copy,[112,76,91,87,135,142],55)
 const d=restoreSave(JSON.parse(JSON.stringify(save(copy,encounter(copy,ctx,difficulty),ctx))))
 assert.ok(d)
 repeat.play(d,'quickest')
 const before=d.c.box.length
 const award=settle(d.c,d.b,d.ctx)
 if(d.b.end==='win'){
  zapdos[key]++
  wins.add('legend145b')
  if(key==='prepared')preparedWins.add(difficulty)
  assert.equal(guardianProgress(d.c,145).wins,2)
  assert.equal(d.c.box.length,before+1)
 }else assert.equal(d.c.box.length,before)
 const once=JSON.stringify(d.c)
 assert.equal(settle(d.c,d.b,d.ctx),award)
 assert.equal(JSON.stringify(d.c),once)
 assert.ok(validSave(save(d.c)))
 assert.equal(JSON.stringify(c),prior)
}
const wins=new Set(),seen=new Set()
function audit(c,ctx){
 const q=contract(c,ctx)
 const label=c.trainer.first+' / '+q.key+(ctx.rematch?' rematch':'')
 const next=q.key+(ctx.rematch?' rematch':'')
 seen.add(next)
 assert.equal(need(c,q),'',label)
 const team=opponentsFor(c,ctx)
 assert.deepEqual(team.map(m=>m.id),q.enemy,label)
 assert.equal(new Set(q.enemy).size,q.enemy.length,label)
 if(ctx.league===4)assert.equal(q.enemy.at(-1),({1:6,4:9,7:3,25:135})[c.trainer.first],label)
 for(const m of team){
  const allowed=getLearn(m)
  assert.ok(m.moves.length>0&&m.moves.length<=4&&new Set(m.moves).size===m.moves.length,label)
  assert.ok(m.level>=1&&m.level<=55,label)
  for(const key of m.moves)assert.ok(moves[key]&&allowed.includes(key),label+' Lv. '+m.level+' '+species[m.id].name+' cannot learn '+key)
  if(m.id===132)assert.deepEqual(m.moves,['Transform'])
  else assert.ok(m.moves.some(k=>moves[k].p>0&&k!=='False Swipe'&&moves[k].c===1),label+' needs an affordable attack for '+species[m.id].name)
 }
 for(const difficulty of difficulties){
  const copy=structuredClone(c)
  const b=encounter(copy,ctx,difficulty)
  const data=save(copy,b,ctx)
  const restored=restoreSave(JSON.parse(JSON.stringify(data)))
  assert.ok(restored,label)
  const enemies=restored.b.units.filter(u=>u.side&&u.index!=null)
  assert.equal(enemies.length,team.length,label)
  for(const v of enemies){
   const m=team[v.index]
   assert.equal(v.id,m.id,label)
   assert.equal(v.passive,species[m.id].passive,label)
   assert.deepEqual(v.moves,m.moves,label)
   memberCount++
  }
  teamCount++
  if(!play)continue
  try{
   run.play(restored,'quickest')
   if(next==='legend145b'){
    if(restored.b.end==='win')zapdos.ordinary++
    for(const strategy of ['reminder','prepared'])rematch(c,ctx,difficulty,strategy)
   }
   const {b:result,c:after,ctx:context}=restored
   const award=settle(after,result,context)
   if(result.end==='win'){
    wins.add(next)
    if(q.edict){
     const id=q.enemy[0]
     assert.equal(guardianProgress(after,id).wins,guardianProgress(c,id).wins+1)
     assert.equal(after.box.length,c.box.length+Number(guardianProgress(c,id).wins===1))
    }else if(ctx.league===4)assert.ok(after.ending&&!after.league)
    else assert.equal(after.league.n,ctx.league+1)
   }else if(ctx.league!=null)assert.ok(!after.league)
   assert.ok(validSave(save(after)),label)
   const prior=JSON.stringify(after)
   assert.equal(settle(after,result,context),award)
   assert.equal(JSON.stringify(after),prior,label+' paid twice')
  }catch(error){console.error(label,difficulty,run.history);throw error}
 }
 clearBattle(c,ctx,{check:false})
}
for(const starter of [1,4,7,25]){
 const c=eight(withParty(viridian(starter,43),[starter,16,6,31,65,9],40),{check:false})
 withParty(c,[26,143,6,31,65,9],55)
 healTeam(c.box);verify(c)
 for(const rematch of [false,true]){
  assert.ok(enterLeague(c))
  for(let n=0;n<5;n++){
   assert.deepEqual(leagueContext(c),{league:n,rematch})
   audit(c,leagueContext(c))
  }
  healTeam(c.box)
 }
 for(const key of ['warden','notebook','casefile','pallet0','pallet1','pallet2','research','trace'])clear(c,key,{check:false})
 for(const id of [95,18])helper(c,id,35)
 for(const id of guardians){
  for(const q of sanctuaries(id)){
   visit(c,q.place)
   audit(c,contextOf(q))
  }
  assert.equal(guardianProgress(c,id).wins,2)
 }
 verify(c)
 console.log('Starter',starter,'·',teamCount,'teams ·',memberCount,'opponents')
}
assert.equal(seen.size,20)
assert.equal(teamCount,240)
if(play){
 console.log('Zapdos return battle, wins in 12 per plan',zapdos,'prepared difficulties',...preparedWins)
 assert.equal(repeat.report.battles,24)
 assert.ok(zapdos.reminder>0,'A legal move change should give the original party a path to victory')
 assert.deepEqual(preparedWins,new Set(difficulties))
 console.log(run.report,'Distinct matches won',wins.size,'of',seen.size)
 assert.equal(run.report.battles,teamCount)
 assert.ok(run.report.reloaded>=teamCount)
 assert.deepEqual([...seen].filter(k=>!wins.has(k)),[],'Some matchups never won')
}
