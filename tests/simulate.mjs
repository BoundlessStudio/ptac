import assert from 'node:assert/strict'
import {validSave,restoreSave} from '../src/saves.js'
import {plan,auto} from '../src/ai.js'
import * as C from '../src/campaign.js'
import * as E from '../src/combat.js'
import * as S from '../src/story.js'
import {createMon} from '../src/roster.js'
import {newRun,runBattle} from '../src/challenges.js'
import {reachFloor} from './tower-fixture.mjs'
import fs from 'node:fs'
const out=[],errors=[],stalls=[]
const seed=Number(process.argv.find(a=>a.startsWith('--seed='))?.slice(7)??483)
assert.ok(Number.isInteger(seed)&&seed>=0&&seed<=0xffffffff)
console.log('Campaign seed',seed)
const manual=process.argv.includes('--choose')||process.argv.includes('--last')
const last=process.argv.includes('--last')
let decisions=0,double=0,substituted=0
const report=last?'sim-last':manual?'sim-choice':'sim'
fs.mkdirSync('.work',{recursive:true})
function run(b,k,c,ctx){
 const state={version:2,c,b,ctx,home:false}
 let n=0
 try{
  while(!b.end&&n<1000){
   const u=E.active(b);if(!u?.hp)throw Error('fainted turn')
   const action=plan(b)
   if(!manual)auto(b,action)
   else{
    const expected=structuredClone(b)
    E.withReplacementChoice(b,()=>auto(b,action))
    if(b.replacement){
     if(!last)auto(expected,action)
     let count=0
     while(b.replacement){
      const saved=restoreSave(JSON.parse(JSON.stringify(state)))
      assert.ok(saved,'Lost replacement prompt at '+k+' '+n)
      const options=E.replacements(saved.b)
      assert.deepEqual(options,E.replacements(b))
      assert.ok(options.length>1)
      const target=options.at(last?-1:0).uid
      assert.ok(E.withReplacementChoice(b,()=>E.sendReplacement(b,target)))
      assert.ok(++count<=6,'Replacement loop')
      decisions++
     }
     if(count>1)double++
     substituted++
     if(!last){
      assert.deepEqual(b.units,expected.units)
      assert.deepEqual(b.casts,expected.casts)
      assert.equal(b.cur,expected.cur)
      assert.equal(b.time,expected.time)
      assert.equal(b.seed,expected.seed)
      assert.equal(b.end,expected.end)
     }
    }
   }
   b.events.length=0
   if(!validSave(state))throw Error('Save failed '+n)
   const all=E.alive(b).flatMap(v=>E.footprint(b,v))
   if(new Set(all.map(t=>t.i)).size!==all.length)throw Error('overlap')
   if(b.units.some(u=>!Number.isFinite(u.hp)))throw Error('nonfinite')
   n++
  }
  const msg=[k,b.label,b.objective,b.end,b.round,n,b.reason,b.units.filter(u=>u.hp).map(u=>u.name).join(',')].join('|')
  fs.appendFileSync('.work/'+report+'.log',msg+'\n')
  if(!b.end||b.round>=48){stalls.push(k);fs.writeFileSync('.work/stall'+k+'.json',JSON.stringify(b,null,1))}
  out.push(msg)
 }catch(e){errors.push(k+' '+e.stack);fs.writeFileSync('.work/error'+k+'.json',JSON.stringify(b,null,1))}
}
fs.writeFileSync('.work/'+report+'.log','')
for(let [prefix,list] of [['A',S.storyline],['B',S.requests]]){
 const c=C.newCampaign(seed)
 for(let q of list){
  c.region=q.region
  const team=[25,4,7,1,16,133];if(q.level>=9)team.splice(0,6,26,5,8,2,17,134)
  if(q.level>=18)team.splice(0,6,26,6,9,3,18,134)
  c.box=team.slice(0,q.n===0?4:6).map((id,i)=>createMon(id,q.level+1,i*13+9))
  c.order=c.box.map((_,i)=>i)
  let b=C.encounter(c,prefix==='A'?{main:q.n}:{side:q.n})
  run(b,prefix+q.n,c,prefix==='A'?{main:q.n}:{side:q.n})
 }
}
for(const kind of ['tower','tournament']){
 for(let n=0;n<(kind==='tower'?12:4);n++){
  const c=C.newCampaign(seed),r=kind==='tower'?reachFloor(c,n):newRun(c,kind,true)
  r.n=n;run(runBattle(r),kind+n,c,{kind,run:r})
 }
}
if(manual){
 console.log('Send-outs',decisions,'across',substituted,'pauses · multiple',double)
 assert.ok(decisions>10)
}
console.log('Total',out.length,'Wins',out.filter(s=>s.includes('|win|')).length,'Stalled',stalls, 'Turns',out.reduce((n,s)=>n+Number(s.split('|')[5]),0),errors)
if(stalls.length||errors.length||out.length!==S.storyline.length+S.requests.length+16)process.exitCode=1

