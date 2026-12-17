import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {synthCry,voiceRate} from '../src/cries.js'
import {ids} from '../src/roster.js'

test('Every base species has a repeatable voice with an attack, level ceiling and quiet release',()=>{
 const fingerprints=new Set()
 for(const id of ids){
  const a=synthCry(id)
  assert.ok(a instanceof Float32Array,'voice for #'+id)
  assert.ok(a.length/voiceRate>.19&&a.length/voiceRate<.89,id)
  assert.ok(a[0]===0&&a.at(-1)===0)
  let peak=0,power=0,dc=0
  for(let i=0;i<a.length;i++){
   const v=a[i]
   peak=Math.max(peak,Math.abs(v))
   power+=v*v;dc+=v
  }
  assert.ok(Math.abs(dc/a.length)<.001,'mean '+id+' '+dc/a.length)
  assert.ok(peak>.28&&peak<.761,'peak '+id+' '+peak)
  const rms=Math.sqrt(power/a.length)
  assert.ok(rms>.114&&rms<.191,'RMS '+id+' '+rms)
  fingerprints.add(createHash('sha256').update(a).digest('hex'))
 }
 assert.equal(fingerprints.size,151)
 for(const id of [25,7,23,95,133,150])assert.deepEqual(synthCry(id),synthCry(id))
})
test('Unknown ids and locked forms have no synthetic fallback voice',()=>{
 for(const value of [NaN,0,-1,7.5,'25',152,651,'map',undefined])assert.equal(synthCry(value),null)
})

