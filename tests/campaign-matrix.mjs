// Compare fresh files under multiple training and lead selection policies.
// The first Gym changes with the starter, difficulty and Silph choice.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {difficulties} from '../src/challenges.js'
import {starters} from '../src/trainer.js'
import {storyline} from '../src/story.js'
import {playJourney} from './kanto-player.mjs'
const arg=(key,def)=>process.argv.find(a=>a.startsWith('--'+key+'='))?.split('=')[1]??def
const profile=arg('profile','trained'),seed=Number(arg('seed',483))
assert.ok(Number.isSafeInteger(seed)&&seed>0&&seed<=0xffffffff)
const out=join('.work/trainer/reports',arg('run','matrix')+'-'+profile)
fs.mkdirSync(out,{recursive:true})
const variants=arg('difficulty',difficulties.join(',')).split(',')
const routes=['Research','Rescue','League']
const groups=arg('route',routes.join(',')).split(',')
const firsts=arg('first',starters.join(',')).split(',').map(Number)
const rows=[]
for(const difficulty of variants)for(const id of firsts)for(const route of groups){
 const j=routes.indexOf(route),type=starters.indexOf(id),d=difficulties.indexOf(difficulty),shift=type*3+d+j
 const order=Array.from({length:7},(_,i)=>(shift+i*(1+j))%7)
 const options={id,seed,profile,difficulty,route,order,late:shift%2===1,path:routes[(j+type)%3],pick:shift%2?19:69,out,
  compact:process.argv.includes('--short'),archive:process.argv.includes('--snapshots'),tipLimit:Number(arg('tipLimit',6))}
 let result,error
 try{result=playJourney(options).log}
 catch(e){
  console.error(id,difficulty,route,e.stack)
  error=e
  result=JSON.parse(fs.readFileSync(join(out,[id,difficulty,route].join('-')+'.json')))
 }
 const {moves,enemyMoves,battles}=result
 const stats={difficulty,id,path:route,seed,chapters:result.done,firstGym:order[0],losses:result.lost,turns:battles.reduce((s,b)=>s+b.turns,0),switches:result.switches,foeSwitches:result.enemySwitches,
  fainted:battles.reduce((s,b)=>s+b.ko,0),bosses:battles.filter(b=>b.objective==='boss').length,moves:Object.keys(moves).length,foeMoves:Object.keys(enemyMoves).length,
  champion:!error&&result.ending===route}
 rows.push(stats)
 console.log(Object.values(stats).join(' '),result.block?.title||'')
 fs.writeFileSync(join(out,'summary.json'),JSON.stringify(rows,null,1))
}
const blocks=rows.filter(r=>r.chapters<storyline.length||!r.champion)
console.log('Completed',rows.length-blocks.length,'of',rows.length,'campaign paths.')
if(blocks.length){
 console.log('Investigate',blocks.map(r=>[r.id,r.difficulty,r.path,r.chapters]))
 process.exitCode=1
}
