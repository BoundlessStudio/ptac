// Follow the same recommendations as the HUD. Use a real preview and only
// the actions in the current partner's move list. No predetermined wins.
import assert from 'node:assert/strict'
import {fresh,verify} from './kanto-path.mjs'
import {encounter,settle,contract,skipLesson} from '../src/campaign.js'
import {contextOf,catalogByKey} from '../src/story.js'
import {active,actions,move,act,unit,wait,movement,itemMove,reserves,switchPokemon,switchPlan,validTarget} from '../src/combat.js'
import {preview} from '../src/planning.js'
import {auto} from '../src/ai.js'
import {recommendation,noteAction} from '../src/kanto/oak.js'
import {moveInWeather} from '../src/rules.js'

export function follow(b,trace=[]){
 const u=active(b)
 b.events=[]
 if(u.side||u.npc){auto(b);return}
 const a={b,mode:u.moved?'skills':'move',paths:!u.moved?movement(b,u):new Map()}
 function commit(fn){
  const from=u.i,positioned=u.moved
  assert.ok(fn(),'Rejected command '+trace.at(-1))
  noteAction(b,u,b.events,{from,positioned,previewed:a.mode==='aim'&&!!a.projection})
 }
 for(let steps=0;steps<9;steps++){
  const tip=recommendation(a)
  assert.ok(tip,'Missing recommendation for '+a.mode)
  const {cmd,cell}=tip
  trace.push([b.round,u.name,a.mode,cmd||'tile',cell].join(' '))
  if(cmd==='switch'){
   const sub=reserves(b,u).find(m=>!switchPlan(b,u,m).reason)
   assert.ok(sub,'no reserve')
   return commit(()=>switchPokemon(b,sub.uid))
  }
  if(cmd==='wait')return commit(()=>wait(b,false))
  if(cmd==='skills'||cmd==='capture'||cmd==='move'){a.mode=cmd;continue}
  if(cmd.startsWith('aim:')){
   const name=cmd.slice(4)
   const skill=a.mode==='capture'?itemMove(name):actions(u,b).find(m=>m.name===name)
   assert.ok(skill,'missing move '+name)
   a.mode='aim';a.skill=moveInWeather(skill,b.weather);continue
  }
  if(cmd==='confirm')return commit(()=>act(b,a.skill,a.target))
  if(!cmd&&a.mode==='move'&&cell!=null){
   assert.ok(a.paths.has(cell))
   return commit(()=>move(b,cell))
  }
  if(!cmd&&a.mode==='aim'&&cell!=null){
   const t=b.tiles[cell]
   assert.ok(validTarget(b,u,a.skill,t))
   a.target=cell;a.projection=preview(b,u,a.skill,t)
   continue
  }
  throw Error('Inactionable advice · '+tip.text)
 }
 throw Error('Repeated instructions · '+trace.slice(-9))
}
export function opening(starter,seed,pick,difficulty='Standard',check=false,skip=0){
 const c=fresh(starter,seed),trace=[]
 const stats={results:{},battles:[],throws:0,swipes:0,miss:0,swaps:0}
 for(const key of ['duel','catch','catch2','relay']){
  if(key==='catch2')c.grassPick=pick
  if(skip&(1<<catalogByKey[key].n)){
   assert.ok(skipLesson(c,key))
   if(check)verify(c)
   continue
  }
  const ctx=contextOf(catalogByKey[key]),q=contract(c,ctx),b=encounter(c,ctx,difficulty)
  if(q.wild)assert.equal(unit(b,b.mark).id,key==='catch'?16:pick)
  try{
   for(let n=0;!b.end;n++){
    assert.ok(n<150,'Turn budget exceeded')
    if(check)verify(c,b,ctx)
    follow(b,trace)
    for(const e of b.events){
     if(e.type==='capture'){stats.throws++;if(!e.success)stats.miss++}
     if(e.name==='False Swipe'&&e.type==='cast')stats.swipes++
     if(e.type==='recall'&&!unit(b,e.uid)?.side)stats.swaps++
    }
   }
   stats.battles.push({chapter:ctx.main,key,mode:b.mode,map:q.map,label:b.label,level:q.level,objective:b.objective,
    turns:b.actions,rounds:b.round,won:b.end==='win',ko:b.units.filter(v=>!v.side&&!v.hp).length})
   stats.results[key]=b.end
   assert.ok(key==='duel'||b.end==='win',b.reason)
   if(key==='relay')assert.ok(b.coach?.swapped)
   settle(c,b,ctx)
   if(check){verify(c,b,ctx);verify(c)}
  }catch(e){
   throw Error([starter,seed,pick,difficulty,key,e.message,...trace.slice(-10),...b.log.slice(0,4)].join('\n'),{cause:e})
  }
 }
 assert.deepEqual(c.box.map(m=>m.id),[starter,16,pick].filter((_,i)=>!i||!(skip&(1<<i))))
 assert.equal(c.place,'viridian')
 return {stats,c}
}
