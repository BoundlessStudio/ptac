// Repeatable field reports. Drive the same scheduled actors and commands
// as the game. Build the opponent group before choosing a tactic.
import {huntParty,withParty} from './kanto-fixtures.mjs'
import {prepareExpedition,revealExpedition,expedition,encounter} from '../src/campaign.js'
import {active,alive,wait,move,act,actions,validTarget,where,unit,movement,gap} from '../src/combat.js'
import {strictAction} from './battle-runner.mjs'
import {plan,auto} from '../src/ai.js'
import {approachForAttack} from '../src/strategy.js'
import {save} from './kanto-path.mjs'
import {restoreSave} from '../src/saves.js'
import assert from 'node:assert/strict'

export const reports=[
 ['fuchsia',43],['rock',77,true],['victory',43],['fishing',43],
 ['r23',43,true,'surf',[121,1,7,4]],['r20',337,false,'play'],['r17',43,false,'play'],
 ['forest',331,false,'play',[1,16,19]],['r9',331,false,'play',[1,16,19]],
 ['rock',369,false,'play',[92,74,16,43],'Relaxed']
]
export function wildCase(place,seed,full=false,policy='guard',team,difficulty='Standard',{track=false,level,matchHabitat=false}={}){
 const c=huntParty(seed,place,full)
 if(full||team)withParty(c,team||[6,9,3,26],full?50:5)
 c.expeditions=1
 // A recorded combat regression may need a specific pre-update move set.
 // Ordinary habitat sweeps always use the campaign's actual local levels.
 const rolled=level?expedition(c,{level}):prepareExpedition(c)
 if(matchHabitat&&rolled.wildRange)for(const index of c.order)c.box[index].level=rolled.level
 if(track)c.trail=rolled.enemy.at(-1)
 revealExpedition(c,level?rolled:expedition(c))
 const ctx={expedition:expedition(c)}
 const b=encounter(c,ctx,difficulty)
 return {c,b,ctx,policy}
}
export function runWild(state,{limit=170,check=false,each,detour=false}={}){
 const {c,b,ctx,policy}=state,trace=[]
 for(let n=0;n<limit&&!b.end;n++){
  const u=active(b)
  b.events=[]
  if(!u.side){
   if(policy==='play')auto(b)
   else if(policy==='surf'&&u.id===121){
    if(u.i!==38&&movement(b,u).has(38))move(b,38)
    const surf=actions(u,b).find(m=>m.name==='Surf')
    const t=alive(b).find(v=>v.side&&v.id===68&&surf&&validTarget(b,u,surf,where(b,v)))
    if(!t||!act(b,surf,t.i))wait(b)
   }else wait(b)
   continue
  }
  const a=plan(b)
  let copy
  if(check===true||typeof check==="function"&&check(u,n)){
   const restored=restoreSave(JSON.parse(JSON.stringify(save(c,b,ctx))))
   assert.ok(restored,b.place+' invalid save before '+u.name+' turn '+u.turns)
   copy=restored.b
   const next=plan(copy)
   assert.deepEqual(next,a)
   strictAction(copy,next)
  }
  const row={uid:u.uid,id:u.id,name:u.name,style:u.style,turn:u.turns,from:u.i,hp:u.hp,ep:u.energy,to:a.i,move:a.m?.name,aim:a.target,
   distance:Math.min(...alive(b).filter(v=>!v.side).map(v=>gap(b,u,v))),reason:a.intent,round:b.round}
  if(detour&&!a.m&&a.i===u.i)row.detour=approachForAttack(b,u,movement(b,u),alive(b).filter(v=>!v.side),new Set())
  const before=alive(b).map(v=>({id:v.uid,hp:v.hp,asleep:v.status.sleep}))
  each?.(b,u,a)
  if(copy)auto(b,a)
  else strictAction(b,a)
  if(copy)assert.deepEqual(JSON.parse(JSON.stringify(copy)),JSON.parse(JSON.stringify(b)))
  for(const hp of before){
   const v=unit(b,hp.id)
   if(v.side&&v!==u&&v.hp<hp.hp)(row.harm??=[]).push([v.name,hp.hp-v.hp,v.hp])
   if(!v.side&&v.hp<hp.hp)(row.hits??=[]).push([v.name,hp.hp-v.hp,v.hp,hp.asleep||0])
  }
  trace.push(row)
 }
 return trace
}
