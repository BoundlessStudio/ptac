import assert from 'node:assert/strict'
import {ids,species,createMon,evolutionPlan} from '../src/roster.js'

// Delaying each evolution to the level cap yields its maximum reachable
// pool, including all moves remembered from earlier stages. A directly
// caught species and every earlier evolution timing are subsets of it.
const predecessors=new Map()
for(const id of ids)for(const path of species[id].evolutions){
 assert.ok(!predecessors.has(path[0]),'multiple paths require separate pools')
 predecessors.set(path[0],{id,path})
}
export function evolved(id,visited=[]){
 assert.ok(!visited.includes(id),'evolution cycle')
 const step=predecessors.get(id)
 if(!step)return createMon(id,55)
 const before=evolved(step.id,visited.concat(id))
 before.bond=100
 if(step.path[1]==='Item')before.held=step.path[2]
 const result=evolutionPlan(before,step.path,{bag:{},badges:ids.slice(0,8),hour:22})
 assert.equal(result?.id,id)
 return result
}
