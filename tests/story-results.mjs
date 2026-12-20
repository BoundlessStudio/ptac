// Keep first clears, retries and optional expeditions distinct. Count selected
// attacks and support moves separately from using an item, waiting or switching.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {moves,altersStats} from '../src/rules.js'
import {currentName} from '../src/move-names.js'
import {storyline} from '../src/story.js'

const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)))
const original=new Set(read('./learnsets-v28.json').flatMap(row=>row.split('/').map(currentName)))
const familiar=read('./reference-modern.json')
const blank=()=>({repetitions:0,firstWins:0,fights:0,paths:0,training:0})
const selections=()=>({used:0,familiar:0,stat:0,new:0,statOnly:0})

export function storyResults(seed){
 const samples={},di={},modes={},player=selections(),trainer=selections()
 const chapters=storyline.map(()=>({tally:0,first:0,maxLosses:0,stage:'',paths:0}))
 const distinct=[new Set(),new Set()]
 let paths=0,all=0,turns=0,storyWins=0,allWins=0,maxRound=0

 function record(row,log){
  assert.equal(log.seed,seed)
  assert.equal(log.battles.reduce((n,f)=>n+f.turns,0),row.turns)
  const groups=[di[log.difficulty]??=blank(),samples[log.profile]??=blank()]
  for(const group of groups)group.paths++
  paths++
  for(const [side,totals] of [player,trainer].entries()){
   for(const [name,n] of Object.entries(side?log.enemyMoves:log.moves)){
    if(!Object.hasOwn(moves,name))continue
    distinct[side].add(name)
    totals.used+=n
    if(familiar[name])totals.familiar+=n
    if(!original.has(name))totals.new+=n
    if(altersStats(moves[name])){
     totals.stat+=n
     if(!moves[name].p)totals.statOnly+=n
    }
   }
  }
  const done=new Set(),failures=new Map()
  for(const f of log.battles){
   all++
   modes[f.mode]=(modes[f.mode]||0)+1
   turns+=f.turns
   if(f.won)allWins++
   maxRound=Math.max(maxRound,f.rounds)
   assert.ok(f.rounds>0&&f.rounds<48,'Unexpected round count for '+f.label+' in '+[log.profile,log.difficulty,log.id,log.route].join('/'))
   if(f.mode!=='Story'){
    for(const group of groups)group.training++
    continue
   }
   const chapter=f.chapter,losses=failures.get(chapter)||0
   assert.ok(storyline[chapter]&&!done.has(chapter),'Repeated chapter '+chapter)
   const current=chapters[chapter]
   current.stage||=f.label
   current.tally++
   if(!losses)current.paths++
   for(const group of groups)group.fights++
   if(f.won){
    if(!losses){
     current.first++
     for(const group of groups)group.firstWins++
    }
    done.add(chapter)
    storyWins++
   }else{
    failures.set(chapter,losses+1)
    current.maxLosses=Math.max(current.maxLosses,losses+1)
    for(const group of groups)group.repetitions++
   }
  }
  assert.equal(done.size,row.chapters)
 }
 function summary(){
  assert.equal(storyWins,storyline.length*paths)
  assert.ok(chapters.every(row=>row.paths===paths))
  assert.ok(player.new&&player.statOnly&&trainer.new&&trainer.stat)
  const stats={paths,all,turns,allWins,storyWins,distinctPlayer:distinct[0].size,distinctEnemy:distinct[1].size,player,trainer}
  return {seed,stats,modes,maxRound,di,samples,chapters}
 }
 return {record,summary}
}
