// One immutable integer per pair / recipient / weather. A shard reports
// every attempted key, including expected refusals. A missing child or
// duplicate key fails the parent even when all other checks pass.
import assert from 'node:assert/strict'
import {availableParallelism} from 'node:os'
import {mkdirSync,writeFileSync,appendFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {fork} from 'node:child_process'
import {pairs,ids,skies,select,version,rules,names} from './reference.mjs'
import {exercise} from './exercise.mjs'

const args=process.argv.slice(2)
for(const k of args)assert.match(k,/^--(?:(?:case|recipient|weather|workers|seed|role|shard)=.+|smoke|sample|full)$/)
function option(key){
 const list=args.filter(v=>v.startsWith('--'+key+'='))
 assert.ok(list.length<=1,key)
 return list[0]?.split('=')[1]
}
const smoke=args.includes('--smoke'),sample=args.includes('--sample')
const wanted=select(),recipient=option('recipient'),weather=option('weather'),role=option('role'),seed=option('seed')
const focus=wanted.length===1||!!recipient||!!weather||!!role||!!seed
const mode=smoke?'smoke':sample?'sample':focus?'replay':'full'
assert.ok([smoke,sample,focus,args.includes('--full')].filter(Boolean).length<=1)
if(recipient)assert.ok(ids.includes(Number(recipient)))
if(weather)assert.ok(skies.includes(weather))
if(seed)assert.ok(Number.isInteger(+seed)&&(+seed>>>0)===+seed)
if(role)assert.ok(['primary','ally'].includes(role))
const copies=pairs.filter(r=>rules[r.move].effect==='copy')
const rows=pairs.concat(copies),stride=ids.length*skies.length,size=rows.length*stride
const out=new URL('../../.work/contract/'+mode+'/',import.meta.url)
const url=fileURLToPath(import.meta.url)
const workers=Number(option('workers')||(focus?1:Math.min(6,availableParallelism())))
const shard=Number(option('shard')??-1)
assert.ok(Number.isInteger(workers)&&workers>=1&&workers<=64)
assert.ok(Number.isInteger(shard)&&shard>=-1&&shard<workers)
const key=(r,id,w)=>r*stride+(id-1)*skies.length+w
function decode(index){
 const r=Math.floor(index/stride),row=rows[r]
 return {pair:row.case,id:Math.floor(index%stride/skies.length)+1,sky:skies[index%skies.length],
  seed:seed?+seed:(Math.imul(index+1,2654435761)+417)>>>0,ally:r>=pairs.length,row}
}
function command({pair,id,sky,seed,ally}){
 return 'node tests/contract/matrix.mjs --case='+pair+' --recipient='+id+' --weather='+sky+' --seed='+seed+' --role='+(ally?'ally':'primary')
}
function* indexes(){
 const first=new Set(names.map(k=>pairs.find(r=>r.move===k)))
 for(const [r,row] of rows.entries()){
  if(focus&&(!wanted.includes(row)||role&&(role==='ally')!==(r>=pairs.length)))continue
  if(smoke){yield key(r,1+(r*17+23)%ids.length,r%skies.length);continue}
  if(sample&&!first.has(row))continue
  for(const id of ids){
   if(recipient&&id!==Number(recipient))continue
   for(const w of skies.keys()){
    if(weather&&skies[w]!==weather)continue
    if(sample&&w!==(r+id)%skies.length)continue
    yield key(r,id,w)
   }
  }
 }
}
function count(bag,k,n=1){bag[k]=(bag[k]||0)+n}
function merge(a,b){for(const [k,n] of Object.entries(b))count(a,k,n)}
function run(){
 const bitmap=new Uint8Array(size),stats={},labels=new Set()
 const file=new URL('failures-'+shard+'.jsonl',out)
 const blocked=new URL('blocked-'+shard+'.jsonl',out)
 writeFileSync(file,'')
 writeFileSync(blocked,'')
 let order=0,n=0
 for(const index of indexes()){
  if(order++%workers!==shard)continue
  const c=decode(index),{row,id,sky,seed,ally}=c
  assert.equal(bitmap[index],0)
  bitmap[index]=1
  count(stats,ally?'copyAlly':row.route);count(stats,sky)
  try{
   const data=exercise(row,id,sky,seed,ally)
   count(stats,'role.'+data.role)
   if(data.blocked){
    count(stats,'blocked.'+data.blocked)
    appendFileSync(blocked,JSON.stringify({index,command:command(c),role:data.role,reason:data.blocked})+'\n')
   }
   else count(stats,'committed')
   for(const k of ['charged','immune','ko','recharge','pivot','healed','warning'])if(data[k])count(stats,k)
  }catch(e){
   count(stats,'failures')
   const line=e.stack?.match(/[\w-]+\.m?js:\d+:\d+/)?.[0]
   const message=e.message.split('\n')[0].slice(0,125),tag=line+' '+message
   const failure={index,command:command(c),message,line}
   if(!labels.has(tag)&&labels.size<60){
    labels.add(tag)
    const state=new URL('failure-'+index+'.json',out)
    let b
    try{exercise(row,id,sky,seed,ally,initial=>b=structuredClone(initial))}catch{}
    writeFileSync(state,JSON.stringify({version,...failure,c,stack:e.stack,b},null,2))
    console.error(failure.command,line,e.message.slice(0,240).replaceAll('\n',' '))
   }
   appendFileSync(file,JSON.stringify(failure)+'\n')
  }
  if(++n%5000===0)process.send({n,failures:stats.failures||0})
 }
 process.send({bitmap,stats,n},()=>process.disconnect())
}
async function main(){
 mkdirSync(out,{recursive:true})
 const start=performance.now(),totals={},seen=new Uint8Array(size)
 let total=0
 for(const index of indexes()){
  assert.equal(seen[index],0)
  seen[index]=1;total++
 }
 if(mode==='full')assert.equal(total,2814942+287202+1812)
 if(mode==='smoke')assert.equal(total,pairs.length+copies.length)
 if(mode==='sample')assert.equal(total,29143)
 assert.ok(total>0&&total>=workers,'Empty test selection or shard')
 const report=new URL('summary.json',out)
 writeFileSync(report,JSON.stringify({mode,version,total,complete:false}))
 const progress=Array(workers).fill(0),errors=Array(workers).fill(0)
 let next=25000
 const sum=a=>a.reduce((s,n)=>s+n,0)
 function child(shard){
  return new Promise((resolve,reject)=>{
   const p=fork(url,[...args,'--shard='+shard],{serialization:'advanced',windowsHide:true})
   let finished=false
   p.on('message',({n,bitmap,stats,failures})=>{
    assert.ok(!finished&&n>=progress[shard])
    progress[shard]=n;errors[shard]=stats?.failures||failures||0
    if(sum(progress)>=next){
     console.log(sum(progress),'of',total,'·',sum(errors),'failures ·',Math.round((performance.now()-start)/1000),'seconds')
     next+=25000
    }
    if(!bitmap)return
    assert.equal(bitmap.length,size)
    let count=0
    for(let i=0;i<size;i++)if(bitmap[i]){
     assert.equal(seen[i],1,'unexpected or duplicate key '+i)
     seen[i]=0;count++
    }
    assert.equal(count,n);assert.ok(n>0);merge(totals,stats);finished=true
   })
   p.on('error',reject)
   p.on('exit',(code,signal)=>code===0&&finished?resolve():reject(Error('Incomplete shard '+shard+' ('+code+', '+signal+')')))
  })
 }
 console.log(mode,total,'cases across',workers,'shards')
 await Promise.all(progress.map((_,i)=>child(i)))
 assert.equal(seen.indexOf(1),-1,'omitted case')
 assert.equal(sum(progress),total)
 assert.equal(Object.entries(totals).filter(([k])=>k==='committed'||k.startsWith('blocked.')||k==='failures').reduce((s,[,n])=>s+n,0),total)
 if(mode==='full'){
  assert.equal(totals.native+totals.inherited,2814942);assert.equal(totals.tm,287202)
  for(const sky of skies)assert.equal(totals[sky],total/6)
  assert.equal(totals.copyAlly,1812)
  assert.equal(totals['blocked.Ditto has no copyable form'],24)
  if(!totals.failures){
   assert.equal(totals.committed,total-24)
   assert.ok(totals.warning>=16,'Expected both Flail users to risk fainting against eight contact abilities')
  }
 }
 if(mode==='sample'&&!totals.failures){
  assert.equal(totals.committed,total-2)
  assert.equal(totals['blocked.Ditto has no copyable form'],2)
 }
 if((mode==='sample'||mode==='full')&&!totals.failures)
  for(const role of ['foe','self','ally','tile','weather','field','reserve'])assert.ok(totals['role.'+role],role)
 const summary={version,mode,total,workers,complete:true,passed:!totals.failures,totals,seconds:Math.round((performance.now()-start)/1000)}
 writeFileSync(report,JSON.stringify(summary,null,2)+'\n')
 console.log(summary)
 if(totals.failures)process.exitCode=1
}
if(shard===-1)await main()
else {assert.ok(process.send,'Use --workers for automatic sharding');run()}
