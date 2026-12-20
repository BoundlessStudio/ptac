import assert from 'node:assert/strict'
import test from 'node:test'
import {trainingReserves} from './public-dex.mjs'
import {ids,species} from '../src/roster.js'
import {trackable} from '../src/trails.js'

test('The full Pokédex browser route keeps training previously boxed partners until their actual evolution level',()=>{
 let families=0
 for(const id of ids)for(const [to,method,level] of species[id].evolutions){
  if(method!=='Level'||trackable(to))continue
  const c={caught:ids.filter(n=>n!==to),box:[{id,level:5},{id,level:level-1}]}
  assert.deepEqual(trainingReserves(c),[1])
  c.box.shift()
  assert.deepEqual(trainingReserves(c),[0])
  c.box[0].level=level
  assert.deepEqual(trainingReserves(c),[])
  c.box[0].level--
  c.caught.push(to)
  assert.deepEqual(trainingReserves(c),[])
  families++
 }
 assert.equal(families,8)
 const c={caught:ids.filter(n=>![3,6,9].includes(n)),box:[{id:2,level:24},{id:5,level:22},{id:8,level:23}]}
 assert.deepEqual(trainingReserves(c),[0,1])
 c.caught.push(3)
 assert.deepEqual(trainingReserves(c),[1,2])
})
