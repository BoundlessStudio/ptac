// Exercise all story routes for each first partner and difficulty,
// with the same wild rolls across different training decisions.
import {spawnSync} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
import {storyResults} from './story-results.mjs'
import assert from 'node:assert/strict'
import {starters as openingTeam} from '../src/trainer.js'
import {difficulties} from '../src/challenges.js'
import {storyline} from '../src/story.js'
const profiles=['prepared','natural','trained','berries','casual']
const seed=process.argv.find(s=>s.startsWith('--seed='))?.slice(7)??'483'
assert.match(seed,/^[0-9]+$/)
const run='combat-'+seed
const stats=storyResults(Number(seed))
const failures=[],paths=new Set()
let battles=0,turns=0,won=0
const used=new Set()
for(const profile of profiles){
 console.log('Starting',profile,'campaigns with seed',seed)
 const start=Date.now()
 const result=spawnSync(process.execPath,['tests/campaign-matrix.mjs','--short','--profile='+profile,'--seed='+seed,'--run='+run],{stdio:'inherit'})
 if(result.error)throw result.error
 if(result.status!==0)failures.push(profile)
 const path='.work/trainer/reports/'+run+'-'+profile
 const read=name=>JSON.parse(readFileSync(path+'/'+name+'.json'))
 const rows=read('summary')
 for(const difficulty of difficulties)for(const id of openingTeam)for(const route of ['Research','Rescue','League']){
  const rowsHere=rows.filter(row=>row.difficulty===difficulty&&row.id===id&&row.path===route&&row.seed===Number(seed))
  assert.equal(rowsHere.length,1,'Expected one result for '+[profile,difficulty,id,route].join(' / '))
  const [row]=rowsHere
  paths.add([profile,difficulty,id,route].join('/'))
  const log=read([id,difficulty,route].join('-'))
  assert.deepEqual([log.id,log.difficulty,log.route,log.profile],[id,difficulty,route,profile])
  stats.record(row,log)
  battles+=log.battles.length;turns+=row.turns
  if(row.champion&&row.chapters===storyline.length)won++
  for(const m of Object.keys(log.moves))if(m!=='Switch'&&m!=='Wait or Guard')used.add(m)
 }
 console.log(profile,'took',Math.round((Date.now()-start)/1000),'seconds')
}
console.log('Story totals',{paths:paths.size,won,battles,turns,actionsUsed:used.size})
assert.equal(paths.size,profiles.length*openingTeam.length*difficulties.length*3)
assert.deepEqual(failures,[],'incomplete paths')
assert.equal(won,paths.size)
const output=stats.summary()
assert.deepEqual([output.stats.paths,output.stats.all,output.stats.turns],[paths.size,battles,turns])
writeFileSync('.work/trainer/reports/'+run+'-results.json',JSON.stringify(output,null,2)+'\n')
