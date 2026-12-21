// Exhaustive skirmish setup. Sharding changes scheduling only. Every replay
// has the same seed, team and field regardless of which worker handles it.
import {fork} from 'node:child_process'
import {availableParallelism} from 'node:os'
import {fileURLToPath} from 'node:url'
import {writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {optionCount,accountFor} from './skirmish-options.mjs'
import {ids} from '../src/roster.js'
import {moves} from '../src/rules.js'
import {objectives} from '../src/combat.js'

const workers=Number(process.argv.find(s=>s.startsWith('--workers='))?.slice(10)||
 Math.min(5,Math.max(1,Math.floor(availableParallelism()/3))))
assert.ok(Number.isInteger(workers)&&workers>=1&&workers<=12,'Use --workers=1 through --workers=12')
const first=process.argv.find(s=>s.startsWith('--first='))
if(first)assert.ok(Object.hasOwn(objectives,first.slice(8)),'Unknown opening objective')
const file=fileURLToPath(new URL('./battle-stress.mjs',import.meta.url))
const completed=new Uint8Array(optionCount)
const totals={},outcomes=Object.fromEntries(Object.keys(objectives).map(k=>[k,{win:0,loss:0,maxRound:0}])),failed=[],used=new Set(),equipped=new Set(),seen=[new Set(),new Set()]
const progress=Array.from({length:workers},()=>({progress:0,failures:0,turns:0}))
const started=Date.now()
const sum=key=>progress.reduce((t,q)=>t+q[key],0)
const processes=new Set()
let last=0
console.log('Testing',optionCount,'skirmish setups in',workers,'processes.')
if(first)console.log('First objective',first.slice(8),'· full coverage still required')
function run(rank){
 return new Promise((resolve,reject)=>{
  let received=false
  const args=['--settings','--shard='+rank+'/'+workers,'--diagnose']
  if(first)args.push(first)
  const child=fork(file,args,{windowsHide:true})
  processes.add(child)
  child.on('error',reject)
  child.on('message',msg=>{
   if(msg.progress){
    progress[rank-1]=msg
    const n=sum('progress')
    if(n>=last+5000){
     console.log(n,'of',optionCount,'attempted ·',sum('turns'),'turns ·',sum('failures'),'failures ·',Math.round((Date.now()-started)/1000),'seconds')
     last=n
    }
    return
   }
   try{
    assert.equal(received,false,'Worker finished twice')
    received=true
    const n=accountFor(completed,msg.settings)
    assert.equal(n,msg.report.battles)
    assert.equal(n+msg.failures.length,Math.ceil((optionCount-rank+1)/workers))
    failed.push(...msg.failures)
    progress[rank-1]={progress:n+msg.failures.length,failures:msg.failures.length,turns:msg.report.turns}
    for(const key of Object.keys(msg.report))totals[key]=(totals[key]||0)+msg.report[key]
    for(const [key,row] of Object.entries(msg.outcomes)){
     outcomes[key].win+=row.win
     outcomes[key].loss+=row.loss
     outcomes[key].maxRound=Math.max(outcomes[key].maxRound,row.maxRound)
    }
    for(const name of msg.used)used.add(name)
    for(const name of msg.equipped)equipped.add(name)
    for(const [i,group] of msg.seen.entries())for(const id of group)seen[i].add(id)
   }catch(error){reject(error)}
  })
  child.on('exit',(code,signal)=>{
   processes.delete(child)
   if(!received||code!==(progress[rank-1].failures?1:0))reject(Error('Shard '+rank+' stopped with '+(signal||code)))
   else resolve()
  })
 })
}
function stop(){
 for(const proc of processes)proc.kill()
}
process.on('exit',stop)
try{await Promise.all(Array.from({length:workers},(_,j)=>run(j+1)))}
finally{stop()}
const summary={...totals,settings:optionCount,outcomes,unused:Object.keys(moves).filter(k=>!used.has(k)).sort(),failures:failed.sort((a,b)=>a-b),species:seen.map(s=>s.size),equipped:equipped.size,
 movesUsed:[...used].filter(k=>Object.hasOwn(moves,k)).length,others:[...used].filter(k=>!Object.hasOwn(moves,k)).sort()}
mkdirSync('.work',{recursive:true})
writeFileSync(process.env.BATTLE_SETTINGS_REPORT||'.work/battle-settings.json',JSON.stringify(summary,null,2)+'\n')
console.log('Skirmish setup results',summary)
assert.deepEqual(failed,[],'Rerun a failure with node tests/battle-stress.mjs --settings --case=N --trace')
assert.equal(totals.battles,optionCount)
assert.equal(totals.wins+totals.losses,optionCount)
assert.equal(totals.late,0)
for(const [key,row] of Object.entries(outcomes)){
 assert.equal(row.win+row.loss,optionCount/Object.keys(objectives).length,key)
 assert.ok(row.maxRound>0&&row.maxRound<48,key)
}
assert.equal(Object.values(outcomes).reduce((n,row)=>n+row.win,0),totals.wins)
assert.equal(Object.values(outcomes).reduce((n,row)=>n+row.loss,0),totals.losses)
assert.equal(completed.indexOf(0),-1,'Missing skirmish setting')
assert.deepEqual(seen[0],new Set(ids))
assert.deepEqual(seen[1],new Set(ids))
assert.deepEqual(equipped,new Set(Object.keys(moves)))
for(const key of ['wins','losses','throws','switches','prompts','charges','recharges','reloaded'])assert.ok(totals[key]>0,key)
