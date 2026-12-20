import {journeyEvidence} from './journey-evidence.mjs'
// Win Kanto on every open Gym route, with each of the four starters.
// No fixed victories or generated team. Several orders can share a path
// up to the same Badge. Fork that earned save at the next crossroads.
// Each route starts with Oak and ends after the rival at Indigo Plateau.
import assert from 'node:assert/strict'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {playJourney} from './kanto-player.mjs'
import {replayBranch,checkPlan} from './kanto-adapt.mjs'
import {save,verify} from './kanto-path.mjs'
import {catalogByKey,storyline} from '../src/story.js'
import {gyms} from '../src/kanto/leaders.js'
import {mixSeed} from '../src/wild-odds.js'
import {difficulties} from '../src/challenges.js'

const opt=k=>process.argv.find(o=>o.startsWith('--'+k+'='))?.split('=')[1]
const first=opt('order')||''
const resume=process.argv.includes('--resume')
const starter=Number(opt('starter')||0)
const summary=process.argv.includes('--report')
const free=gyms.slice(0,7).map(g=>g.id),starters=[1,4,7,25]
assert.ok(!starter||starters.includes(starter),'Use --starter=1, 4, 7 or 25')
assert.ok(/^[0-6]{0,7}$/.test(first)&&new Set(first).size===first.length,'Use a prefix of 0123456 with no repeats')
assert.ok(!summary||(!first&&!starter),'--report checks all 28 complete divisions')
const difficulty=opt('difficulty')??'Standard'
assert.ok(difficulties.includes(difficulty),'Choose '+difficulties.join(', '))
const root=journeyEvidence(difficulty)
mkdirSync(root,{recursive:true})
const causes=['Research','Rescue','League']
const factorial=n=>n<2?1:n*factorial(n-1)
const initial=()=>({champions:0,forks:0,battles:0,turns:0,losses:0,returns:0,leagueAttempts:0,failures:0})
const total=initial(),firstTime=Date.now()
const completeOrders=new Set()
const persist=(path,result)=>writeFileSync(path,JSON.stringify(result))
function run(id,gym,prefix){
 const s=starters.indexOf(id),index=s*7+gym
 const scenario={id,pick:(index%2)?19:69,profile:'trained',difficulty,
  path:causes[(gym+s)%3],route:causes[(gym+2*s)%3],late:!!(gym%2),seed:mixSeed(0xbad6e+index)}
 const file=`${root}/${id}-${prefix}.json`
 const previous=resume&&existsSync(file)?JSON.parse(readFileSync(file,'utf8')):null
 const result=previous??{scenario,totals:initial(),titles:[],failed:[],losses:{},games:{},forks:{}}
 assert.deepEqual(result.scenario,scenario)
 const tally=result.totals
 result.failed=[]
 tally.failures=0
 const finished=new Map()
 for(const route of result.titles){
  for(let n=prefix.length;n<=7;n++){
   const key=route.slice(0,n)
   finished.set(key,1+(finished.get(key)||0))
  }
 }
 function branch(checkpoint,order){
  const next=order.join(''),leaf=order.length===7
  const left=free.filter(i=>!order.includes(i))
  if(finished.get(next)===factorial(left.length))return
  // Lexical filler is ignored after stopAfter. No future order influences
  // the current lineup, the opponent AI or the next encounter seed.
  let saved
  try{
   const attempt={...scenario,checkpoint,order:[...order,...left],fieldTips:true,compact:true,stopAfter:leaf?undefined:order.length}
   let journey
   try{
    journey=playJourney(attempt)
   }catch(error){
    const replay=replayBranch(attempt,error)
    journey=replay.journey
    ;(result.replans??={})[next]=replay.record
    console.log('New plan',id,next,replay.record)
   }
   const {c,log}=journey
   verify(c)
   assert.equal(c.trainer.first,id)
   assert.deepEqual(c.badges,leaf?[...order,7]:order)
   assert.deepEqual(c.tms,c.badges.map(i=>gyms[i].tm))
   assert.ok(log.battles.some(b=>b.key==='gym'+order.at(-1)&&b.won))
   assert.ok(log.battles.some(b=>b.key==='coach'+order.at(-1)&&b.won))
   if(leaf){
    assert.equal(c.done.length,storyline.length)
    assert.equal(c.flags[catalogByKey.fossils.n],scenario.path)
    assert.equal(c.commitment,scenario.route)
    assert.equal(c.ending,scenario.route)
    assert.ok(c.hall)
    const finals=log.battles.filter(b=>b.mode==='League')
    assert.deepEqual(finals.slice(-5).map(b=>b.league),[0,1,2,3,4])
    assert.ok(finals.slice(-5).every(b=>b.won))
    tally.leagueAttempts+=finals.filter(b=>b.league===0).length
   }
   saved=JSON.stringify(save(c))
   const digest=createHash('sha256').update(saved).digest('hex')
   if(result.forks[next]){
    // A resumed parent of unfinished routes must replay identically.
    assert.equal(digest,result.forks[next],'Campaign changed. Rerun this division without --resume.')
   }else{
    result.forks[next]=digest
    tally.forks++
    for(const b of log.battles){
     const key=b.key||b.mode
     result.games[key]=(result.games[key]||0)+1
     tally.battles++
     tally.turns+=b.turns
     if(b.escaped)tally.returns++
     else if(!b.won){
      tally.losses++
      result.losses[key]=(result.losses[key]||0)+1
     }
    }
   }
   if(leaf){
    tally.champions++
    result.titles.push(next)
    if(tally.champions%30===0){
     persist(file,result)
     console.log(id,prefix,next,tally.champions,'titles,',tally.battles,'battles,',tally.failures,'errors',Math.round((Date.now()-firstTime)/1000)+'s')
    }
    return
   }
  }catch(e){
   result.failed.push({prefix:next,reason:e.message})
   console.error('Failed',id,next,e.stack.slice(0,720))
   if(++tally.failures>=6)throw Error('Repeated failures, see '+file)
   return
  }
  for(const i of left)if(!prefix[order.length]||+prefix[order.length]===i)branch(saved,[...order,i])
 }
 if(!summary){
  try{branch(null,[gym])}
  finally{persist(file,result)}
 }
 const actual=summary?JSON.parse(readFileSync(file,'utf8')):result
 assert.deepEqual(actual.scenario,scenario)
 assert.deepEqual(actual.failed,[])
 for(const [route,r] of Object.entries(actual.replans||{})){
  if(r.recoveries){
   // This can happen before the seventh Gym. Verify every successor of
   // this actual save, including any path that also replanned the League.
   assert.match(r.first,/^Time limit reached in /)
   assert.match(actual.forks[route],/^[a-f0-9]{64}$/)
   assert.equal(actual.titles.filter(s=>s.startsWith(route)).length,factorial(7-Math.max(route.length,prefix.length)))
   assert.ok(Array.isArray(r.recoveries)&&r.recoveries.length)
   for(const use of r.recoveries){
    assert.ok(actual.games[use.key]>0&&Number.isInteger(use.turn)&&use.turn>=0)
    assert.match(use.tip,/Revive/)
   }
   continue
  }
  if(r.clock){
   assert.ok(actual.losses[r.key]>=1&&actual.games[r.key]>=r.attempts)
   if(r.key==='gym7')assert.equal(route.length,7)
   else assert.equal(+r.key.slice(3),+route.at(-1))
  }
  assert.ok(Number.isInteger(r.attempts))
  assert.equal(actual.titles.filter(s=>s.startsWith(route)).length,factorial(7-Math.max(route.length,prefix.length)))
  assert.match(actual.forks[route],/^[a-f0-9]{64}$/)
  checkPlan(r)
 }
 assert.equal(actual.totals.failures,0)
 assert.ok(actual.totals.leagueAttempts>=actual.totals.champions)
 assert.equal(actual.totals.champions,factorial(7-prefix.length))
 assert.equal(actual.totals.champions,actual.titles.length)
 assert.equal(actual.totals.forks,Object.keys(actual.forks).length)
 assert.equal(actual.totals.battles,Object.values(actual.games).reduce((a,b)=>a+b,0))
 assert.equal(actual.totals.losses,Object.values(actual.losses).reduce((a,b)=>a+b,0))
 for(const key of actual.titles){
  assert.ok(key.startsWith(prefix))
  for(let length=1;length<=7;length++)assert.match(actual.forks[key.slice(0,length)],/^[a-f0-9]{64}$/)
  assert.deepEqual([...key].sort(),[...'0123456'])
  assert.ok(!completeOrders.has(id+'-'+key))
  completeOrders.add(id+'-'+key)
 }
 for(const key of Object.keys(total)){
  assert.ok(Number.isInteger(actual.totals[key]),key)
  total[key]+=actual.totals[key]
 }
 console.log(id,prefix,JSON.stringify(actual.totals))
}
for(const id of (starter?[starter]:starters))
 for(const gym of (first?[+first[0]]:free))run(id,gym,first||String(gym))
assert.equal(total.champions,(starter?1:starters.length)*factorial(7-first.length))
assert.equal(total.champions,completeOrders.size)
if(!first)assert.equal(total.forks,(starter?1:starters.length)*13699)
console.log('Confirmed',difficulty,total,'elapsed',Math.round((Date.now()-firstTime)/1000)+'s')
