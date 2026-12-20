// Resume the same champion five ways. Record only aggregate outcomes here.
// The collection test checks equipped moves, species, origin, nature, IVs,
// level, variant and ball received on each capture, using normal campaign funds.
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {balls} from '../src/rules.js'
import {validSave} from '../src/saves.js'
import {ids} from '../src/roster.js'

const run=(args,extra={})=>execFileSync(process.execPath,args,{stdio:'inherit',windowsHide:true,env:{...process.env,...extra}})
const read=path=>JSON.parse(readFileSync(path+'.json'))
const seed=483,from='.work/trainer/reports/journeys-all/1-Standard-Research-postgame'
run(['tests/campaign.mjs','Research','--all','--snapshots'])
// Freeze the same earned Champion for all five approaches. Running the
// full journey again per profile lets unrelated tests replace its file.
mkdirSync('.work/collection',{recursive:true})
const origin='.work/collection/starting-champion'
writeFileSync(origin+'.json',readFileSync(from+'.json'))
const initial=read(origin).c
const tally=()=>Object.fromEntries(balls.map(k=>[k,0]))
const summary={seed,startedWith:initial.caught.length,battles:0,turns:0,thrown:tally(),caught:tally(),profiles:[]}
for(const profile of ['balanced','best','bulk','catcher','reverse']){
 const name='combat-'+profile,dir='.work/collection/'+name+'/'
 run(['tests/collection.mjs','--from='+origin+'.json','--style='+profile,'--run='+name])
 const {visits,...result}=read(dir+'report'),done=read(dir+'completed')
 assert.equal(result.profile,profile)
 assert.equal(result.from,summary.startedWith)
 assert.equal(result.start,initial.coins)
 assert.equal(visits.length,result.wins+result.losses)
 assert.equal(visits.reduce((n,b)=>n+b.turns,0),result.turns)
 assert.ok(validSave(done)&&done.home)
 assert.deepEqual(done.c.caught.toSorted((a,b)=>a-b),ids)
 assert.equal(done.c.coins,initial.coins+result.earned-result.buy-result.lost)
 for(const ball of balls){
  const attempts=result.thrown[ball]??0,caught=result.caught[ball]??0
  assert.ok(attempts>=caught)
  assert.equal(done.c.box.slice(initial.box.length).filter(m=>m.met?.ball===ball).length,caught,profile+' '+ball)
  summary.thrown[ball]+=attempts
  summary.caught[ball]+=caught
 }
 summary.battles+=visits.length;summary.turns+=result.turns
 summary.profiles.push(result)
 if(process.argv.includes('--browser'))run(['tests/finish-dex.cjs'],{COLLECTION_RUN:name})
}
for(const ball of balls)assert.ok(summary.caught[ball]>0,'Missing a successful catch using '+ball)
writeFileSync('.work/collection/combat-results.json',JSON.stringify(summary,null,2)+'\n')
console.log('All',summary.profiles.length,'approaches completed the Pokédex in',summary.battles,'battles.',summary.caught)
