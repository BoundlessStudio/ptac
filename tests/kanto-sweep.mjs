// Run independent Gym-order divisions concurrently. A worker always starts
// with an earned save or plays from Oak's lab. Use --sample for one complete
// order per starter, first Gym and difficulty before the full run.
import {execFileSync,spawn} from 'node:child_process'
import {openSync,closeSync,mkdirSync,readFileSync} from 'node:fs'
import {availableParallelism,constants,setPriority} from 'node:os'
import {proof,journeyEvidence} from './journey-evidence.mjs'
import {journeyBuild} from './kanto-build-id.mjs'
import {difficulties} from '../src/challenges.js'
import {gyms} from '../src/kanto/leaders.js'
import assert from 'node:assert/strict'

const args=process.argv.slice(2)
assert.ok(args.every(arg=>/^(--(sample|resume)|--workers=\d+)$/.test(arg)),'Use --sample, --resume or --workers=N')
const workers=Number(args.find(arg=>arg.startsWith('--workers='))?.slice(10)??Math.min(4,availableParallelism()))
assert.ok(Number.isInteger(workers)&&workers>=1&&workers<=Math.min(24,availableParallelism()))
const sample=args.includes('--sample')
const logFolder='.work/kanto/sweep-'+proof.id
mkdirSync(logFolder,{recursive:true})
const tasks=[]
for(const difficulty of [...difficulties].reverse())for(const starter of [1,4,7,25])for(let gym=0;gym<7;gym++){
 const remaining=gyms.slice(0,7).filter(g=>g.id!==gym).map(g=>g.id)
 const offset=(starter+gym)%remaining.length
 const order=''+gym+(sample?[...remaining.slice(offset),...remaining.slice(0,offset)].join(''):'')
 tasks.push({starter,order,difficulty})
}
const failures=[]
let done=0
const count=tasks.length,start=Date.now()
async function worker(){
 while(tasks.length){
  const {starter,order,difficulty}=tasks.shift()
  const id=[difficulty,starter,order].join('-')
  const log=logFolder+'/'+id+'.log'
  const out=openSync(log,'w')
  const cmd=['tests/kanto-champions.mjs','--difficulty='+difficulty,'--starter='+starter,'--order='+order]
  if(args.includes('--resume'))cmd.push('--resume')
  const child=spawn(process.execPath,cmd,{stdio:['ignore',out,out],windowsHide:true})
  closeSync(out)
  try{setPriority(child.pid,constants.priority.PRIORITY_BELOW_NORMAL)}catch{}
  const code=await new Promise((resolve,reject)=>child.once('error',reject).once('close',resolve))
  const progress=(++done)+' / '+count+' · '+id+' · '+Math.round((Date.now()-start)/1000)+'s'
  if(code!==0){
   failures.push(log)
   console.error(progress,'failed',log)
  }else{
   const run=JSON.parse(readFileSync(journeyEvidence(difficulty)+'/'+starter+'-'+order+'.json','utf8'))
   assert.equal(run.totals.champions,sample?1:720)
   assert.equal(run.totals.failures,0)
   console.log(progress,run.totals.battles+' battles')
  }
 }
}
console.log('Build',proof.id,'·',workers,'workers ·',sample?'one order per group':'every order','· logs',logFolder)
await Promise.all(Array.from({length:workers},worker))
assert.equal(journeyBuild().id,proof.id,'Game or test logic changed. Re-run on a consistent build.')
assert.deepEqual(failures,[])
if(!sample)execFileSync(process.execPath,['tests/kanto-results.mjs'],{stdio:'inherit'})
console.log('Verified',count*(sample?1:720),'titles on',proof.id)
