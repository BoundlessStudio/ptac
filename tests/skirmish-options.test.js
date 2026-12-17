import test from 'node:test'
import assert from 'node:assert/strict'
import {accountFor,actualId,optionId,setupForIndex,optionCount} from './skirmish-options.mjs'
import {setup,customBattle} from '../src/challenges.js'

test('the setting sweep covers the product without repeats or omissions, including both Capture inputs',()=>{
 const inputs=new Uint8Array(optionCount),fields=new Uint8Array(optionCount)
 for(let i=0;i<optionCount;i++){
  const q=setupForIndex(i)
  const n=optionId(q)
  assert.equal(inputs[n]++,0)
  fields[optionId({...q,wild:q.wild||q.objective==='capture'})]++
 }
 assert.equal(inputs.includes(0),false)
 assert.equal(fields.filter(n=>n>0).length,432000)
 assert.equal(fields.filter(n=>n===2).length,17280)
 assert.equal(fields.some(n=>n>2),false)
 assert.throws(()=>setupForIndex(-1))
 assert.throws(()=>setupForIndex(optionCount))
 assert.throws(()=>optionId({...setupForIndex(50),level:2}))
})

test('skirmish coverage checks what the engine applied and rejects duplicate or malformed worker results',()=>{
 const options=new Uint8Array(optionCount)
 for(const wild of [true,false])for(const objective of ['duel','capture']){
  const q={...setup('skirmish','Expert',22),level:5,weather:'Snow',night:true,wild,objective}
  const field=customBattle(q)
  assert.equal(actualId(field,q),optionId(q))
  assert.throws(()=>actualId({...field,wild:!field.wild},q))
  assert.throws(()=>actualId({...field,fieldLimit:3},q))
  const part=Buffer.alloc(optionCount)
  part[optionId(q)]=1
  const encoded=part.toString('base64')
  assert.equal(accountFor(options,encoded),1)
  assert.throws(()=>accountFor(options,encoded),/Duplicate setting/)
 }
 assert.equal(options.filter(Boolean).length,4)
 assert.throws(()=>accountFor(options,''))
})
