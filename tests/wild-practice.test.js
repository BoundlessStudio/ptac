import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {act,ballChoices,battle,captureOdds,catchGuide,itemMove,forecast,projectImpact,where,unit} from '../src/combat.js'
import {createMon,getLearn,species,ids,learnedAt} from '../src/roster.js'
import {balls,moves} from '../src/rules.js'
import {preview,needsWarning} from '../src/planning.js'
import {catchTips,initialSlot,recallMove} from '../src/move-reminder.js'
import {levelMoves,unlockLevels} from '../src/level-moves.js'
import {template} from '../src/workshop.js'
const swipe=moves['False Swipe']
const all=Object.fromEntries(balls.map(k=>[k,1]))
const reference=JSON.parse(readFileSync(new URL('./reference-moves.json',import.meta.url)))
const swipeUsers=reference['False Swipe'].slice(2)
function fixture(){
 const map=template(-1).map
 map.starts=[[48,47],[49]]
 const b=battle({map,team:[4,7],enemy:[19],bag:all,wild:true,weather:'Clear'})
 const [a,second,v]=b.units
 a.moves[1]=swipe.name;a.turns=1;a.at=0;second.at=10;v.at=90;b.time=0;b.cur=a.uid;v.hp=7
 return {a,b,v,t:where(b,v)}
}
test('Compatible partners get False Swipe at Lv. 5 while keeping every previous unlock and all four equipped moves',()=>{
 assert.equal(swipeUsers.length,27)
 for(const id of ids){
  const data=species[id],m=createMon(id,4)
  assert.ok(!getLearn(m).includes(swipe.name))
  assert.deepEqual([...data.levels].sort((a,b)=>a-b),data.levels)
  assert.equal(data.learn.length,data.levels.length)
  for(const [i,k] of levelMoves[id].split('/').entries()){
   const index=data.learn.indexOf(k)
   assert.ok(index>=0&&learnedAt(index,data)===unlockLevels[id][i],data.name+' · '+k)
  }
  m.level++
  const has=swipeUsers.includes(id)
  assert.equal(getLearn(m).includes(swipe.name),has)
  assert.deepEqual(m.moves,data.learn.slice(0,4))
  const chosen=recallMove(m,3,swipe.name)
  if(has)assert.deepEqual(chosen.moves,[...m.moves.slice(0,3),swipe.name])
  else assert.equal(chosen,undefined)
 }
})
test('The wild briefing proposes a catch move only against compatible wild targets, leaving an attack that can finish the fight',()=>{
 const c={box:ids.map(id=>createMon(id,5)),order:ids.map(id=>id-1)}
 const v={id:19,wild:true}
 assert.deepEqual(catchTips(c,[v]).map(t=>t.m.id),swipeUsers)
 for(const f of [[],[{id:19}], [{id:92,wild:true}], [{...v,wild:false,npc:true}]])assert.deepEqual(catchTips(c,f),[])
 c.order=[3]
 const m=c.box[3]
 m.moves=['Ember','Thunder Wave','Harden','Tailwind']
 assert.notEqual(initialSlot(m,swipe,[v]),0)
 m.moves[1]=swipe.name
 assert.deepEqual(catchTips(c,[v]),[])
})
test('False Swipe always leaves at least one HP, even on a rear hit. Ghost immunity and already weakened targets are respected',()=>{
 for(const health of [1,2,7,23,50])for(const dir of [0,1,2,3]){
  const {b,a,v,t}=fixture()
  v.dir=dir;v.hp=health;a.attack=200
  const start=structuredClone(b)
  const p=preview(b,a,swipe,t),row=p.rows.find(r=>r.uid===v.uid)
  assert.equal(row.stopped,swipe.name);assert.equal(row.hp,1)
  assert.ok(!row.ko&&!needsWarning(p))
  assert.deepEqual(b,start)
  assert.ok(act(b,swipe,v.i))
  assert.equal(v.hp,1)
  const [master,best]=ballChoices(b,a,v)
  assert.deepEqual([master.name,master.chance],['Master Ball',100])
  assert.deepEqual(row.afterCatch,{name:best.name,chance:best.chance})
 }
 const {a,b,v,t}=fixture()
 v.types=['Ghost']
 assert.equal(forecast(b,a,swipe,v).mult,0)
 assert.equal(unit(projectImpact(b,a,swipe,t),v.uid).hp,7)
})
test('The preview warns if an otherwise safe hit leaves a wild Pokémon exposed to lethal residual damage',()=>{
 for(const danger of ['burn','poison','lava','scorch']){
  const {b,a,v,t}=fixture()
  v.turns=1
  if(danger==='lava')t.kind='lava'
  else if(danger==='scorch')t.burn=2
  else v.status[danger]=2
  const p=preview(b,a,swipe,t)
  assert.equal(p.rows[0].hp,1)
  assert.equal(p.rows[0].danger,true,danger)
  assert.ok(needsWarning(p))
  assert.equal(p.rows[0].ko,false)
 }
 const {b,a,v,t}=fixture()
 v.hp=v.max;v.status.poison=2
 assert.ok(!needsWarning(preview(b,a,swipe,t)))
})
test('Catch estimates use actual HP, status, time, field, weather and ball rules. Looking ahead never spends a roll',()=>{
 const {a,b,v,t}=fixture()
 for(const condition of ['Clear','Snow','Rain','water','burn','cloud']){
  t.kind=condition==='water'?'water':'grass'
  t.burn=condition==='burn'?2:0;t.cloud=condition==='cloud'?2:0
  b.weather=['Rain','Snow'].includes(condition)?condition:'Clear'
  for(const id of ids){
   const s=species[id]
   Object.assign(v,{id,types:s.types,mode:s.mode,luminous:id%2===0,hp:71,max:117,status:id%3?{}:{snare:1}})
   a.held=id%7?'':'Catching Charm';b.round=1+id%8;b.night=id%4===0
   const seed=b.seed
   for(const k of balls){
    const m=itemMove(k),guide=catchGuide(b,a,v,m)
    assert.equal(guide.chance,captureOdds(b,a,v,m))
    assert.equal(guide.half.chance,captureOdds(b,a,{...v,hp:58},m))
    assert.equal(guide.last,captureOdds(b,a,{...v,hp:1},m))
    if(id%3)assert.equal(guide.withAilment,captureOdds(b,a,{...v,stages:{speed:-2}},m))
    else assert.equal(guide.withAilment,null)
    const bonus=condition==='Clear'||condition==='water'&&v.mode==='swim'?0:.05
    let prior=.22*s.catchRate/255+.62*(1-v.hp/v.max)+(id%3?0:.16)+guide.bonus/100
    if(a.held)prior+=.12
    prior+=bonus
    if(v.luminous)prior-=.06
    assert.equal(guide.chance,k===`Master Ball`?100:Math.min(99,Math.max(5,Math.round(prior*100))))
    assert.equal(b.seed,seed)
   }
  }
 }
 v.wild=false;assert.equal(catchGuide(b,a,v,itemMove('Poké Ball')),undefined)
})

