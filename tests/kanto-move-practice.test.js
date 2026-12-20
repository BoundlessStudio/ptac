import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {practicePlan,moveAwards} from '../src/kanto/move-practice.js'
import {growth} from '../src/rewards.js'
import {ids,species,createMon,getLearn,levelUp,evolve} from '../src/roster.js'
import {recallMove} from '../src/move-reminder.js'
import {restoreSave} from '../src/saves.js'
import {teachTM} from '../src/kanto/care.js'
import {viridian,save} from './kanto-path.mjs'

const gain=(m,from,index=0)=>{
 const old=getLearn({...m,level:from})
 return {index,from,xp:140,choices:0,moves:getLearn(m).filter(k=>!old.includes(k))}
}

test('Actual unlocks never stack and spotlights stay at least three levels apart across 8,305 species/levels',()=>{
 const library=[]
 let pairs=0,largest=0
 for(const id of ids){
  const group=[],plan=practicePlan(id)
  assert.equal(new Set(plan.map(p=>p.k)).size,plan.length)
  assert.equal(plan.length===0,[10,13,14,129,132].includes(id))
  let prev=0
  for(const {k,level,available} of plan){
   assert.ok(level-prev>=3&&level>=6&&level<=55)
   assert.equal(species[id].levels[species[id].learn.indexOf(k)],available)
   assert.ok(!species[id].learn.slice(0,4).includes(k)&&k!=='False Swipe')
   assert.equal(level,available)
   prev=level
  }
  for(let level=1;level<=55;level++){
   const m=createMon(id,level),known=getLearn(m)
   group.push(known)
   assert.equal(m.moves.length,Math.min(4,species[id].learn.length))
   if(level===1){
    assert.deepEqual(known,m.moves)
    continue
   }
   const g=gain(m,level-1)
   assert.ok(g.moves.length<=1,species[id].name+' · Lv. '+level+' · '+g.moves.join(', '))
   largest=Math.max(largest,g.moves.length)
   const {lessons,options}=moveAwards(m,g)
   assert.equal(lessons.length,plan.some(o=>o.level===level)?1:0)
   assert.deepEqual(options,g.moves)
   if(lessons.length)assert.deepEqual(options,[lessons[0].k])
   for(const k of options){
    assert.ok(known.includes(k))
    const proposed=recallMove(m,0,k)
    assert.equal(proposed.moves.length,4)
    assert.equal(new Set(proposed.moves).size,4)
    assert.equal(proposed.moves[0],k)
    assert.deepEqual(recallMove(proposed,0,m.moves[0]),m)
   }
  }
  assert.deepEqual(group.at(-1),species[id].learn)
  pairs+=group.at(-1).length
  library.push(group)
 }
 // Fingerprint the current free Reminder independently of the lesson display.
 assert.equal(largest,1)
 assert.equal(pairs,2982)
 assert.equal(createHash('sha256').update(JSON.stringify(library)).digest('hex'),'46e581d291009bb5eaf197b4ab71bfc9e0e9f1c9816bed39be104c1b00d5c1c3')
 const prior=library.map(levels=>levels.map(known=>known.filter(k=>k!=='Haze'&&k!=='Clear Smog')))
 assert.equal(createHash('sha256').update(JSON.stringify(prior)).digest('hex'),'9412d3446ead5965e1ba660e2978d3919a895fd3f93231faaeb4f34b2315a1e1')
})

test('At level five each starter has four equipped moves and just one spare, then a new lesson at level six',()=>{
 for(const [id,extra,next] of [[1,'False Swipe','Sleep Powder'],[4,'False Swipe','Iron Tail'],[7,'False Swipe','Rain Dance'],[25,'Iron Tail','Trailblaze']]){
  const m=createMon(id,5),original=m.moves.slice()
  assert.equal(m.moves.length,4)
  assert.deepEqual(getLearn(m),[...original,extra])
  levelUp(m,100,6)
  assert.deepEqual(getLearn(m),[...original,extra,next])
  assert.deepEqual(m.moves,original)
 }
 assert.deepEqual(getLearn(createMon(132,55)),['Transform'])
 assert.equal(getLearn(createMon(151,55)).length,58)
})

test('All four starters, signature milestones and a party-wide jump produce one visible recommendation',()=>{
 const c=viridian(),rows=[]
 c.box=[1,4,7,25,16,132].map((id,i)=>{
  const m=createMon(id,5)
  levelUp(m,20000,24)
  assert.equal(m.level,24)
  assert.equal(m.xp,0)
  rows.push(gain(m,5,i))
  return m
 })
 assert.deepEqual(c.box.map(m=>practicePlan(m.id)[0]?.k),['Sleep Powder','Iron Tail','Rain Dance','Trailblaze','Wing Attack',undefined])
 for(const [id,k,level] of [[1,'Solar Beam',24],[4,'Flamethrower',15],[7,'Hydro Pump',18],[25,'Thunder',21],[6,'Blast Burn',39],[130,'Hyper Beam',33]]){
  assert.equal(practicePlan(id).find(p=>p.k===k)?.level,level)
 }
 const snapshot=structuredClone({c,rows})
 const html=growth(c,{growth:rows})
 assert.equal(html.match(/class="move-moment"/g).length,1)
 assert.equal(html.match(/class="move-library"/g).length,1)
 assert.equal(html.match(/class="xp-row"/g).length,6)
 assert.doesNotMatch(html,/class="move-library" open|newMove:5:|newMove:\d+:False Swipe/)
 const shown=Array.from(html.matchAll(/data-act="newMove:(\d+):([^"]+)"/g),m=>m[1]+':'+m[2])
 assert.deepEqual(shown.sort(),rows.flatMap(g=>moveAwards(c.box[g.index],g).options.map(k=>g.index+':'+k)).sort())
 assert.deepEqual({c,rows},snapshot)
 for(const [i,m] of c.box.entries()){
  levelUp(m,50000,24)
  const g=gain(m,24,i)
  assert.deepEqual(moveAwards(m,g),{lessons:[],options:[]})
  assert.doesNotMatch(growth(c,{growth:[g]}),/class="new-moves"/)
 }
})

test('Deferred comparisons, inherited moves and TMs stay free. An earlier unlock is never advertised as new twice',()=>{
 for(const id of [1,4,7,25]){
  const c=viridian(id),m=c.box[0]
  levelUp(m,200,6)
  const g=gain(m,5),before=structuredClone(c)
  const html=growth(c,{growth:[g]})
  assert.match(html,/New move · Lv. 6/)
  assert.deepEqual(c,before)
  const slot=restoreSave(JSON.parse(JSON.stringify(save(c))))
  assert.deepEqual(slot.c.box[0].moves,m.moves)
  for(const k of g.moves)assert.equal(recallMove(slot.c.box[0],0,k).moves[0],k)
  const paid=c.coins
  const k=practicePlan(id)[0].k
  Object.assign(m,recallMove(m,0,k))
  assert.match(growth(c,{growth:[g]}),/equipped/)
  assert.deepEqual(restoreSave(structuredClone(save(c))).c.box[0].moves,m.moves)
  assert.equal(c.coins,paid)
 }
 const c=viridian(25),m=c.box[0]
 c.storeTMs=['Swift']
 assert.ok(teachTM(c,0,'Swift'))
 assert.ok(getLearn(m).includes('Swift'))
 Object.assign(m,recallMove(m,1,'Swift'))
 levelUp(m,5000,12)
 assert.match(growth(c,{growth:[gain(m,11)]}),/New move · Lv. 12[\s\S]*Agility/)
 assert.ok(!gain(m,5).moves.includes('Swift'))
 const natural=practicePlan(m.id).find(p=>p.k==='Swift').level
 levelUp(m,20000,natural)
 const noRepeat=gain(m,natural-1)
 assert.deepEqual(moveAwards(m,noRepeat),{options:[],lessons:[]})
 assert.doesNotMatch(growth(c,{growth:[noRepeat]}),/Swift|class="new-moves"/)
 assert.equal(m.moves[1],'Swift')
 const b=createMon(1,16),prior=getLearn(b)
 const current=b.moves.slice()
 evolve(b,species[1].evolutions[0],c)
 assert.equal(b.id,2)
 assert.deepEqual(b.moves,current)
 for(const k of prior)assert.ok(getLearn(b).includes(k))
 const report=gain(b,15)
 report.moves.push('Hydro Pump')
 assert.ok(!moveAwards(b,report).options.includes('Hydro Pump'))
})
