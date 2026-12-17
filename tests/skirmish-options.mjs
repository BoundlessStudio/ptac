// The seven selectors in the skirmish screen. The two capture opponent
// selections resolve to wild battles. Exercise both inputs, retaining
// different deterministic teams, and check the resulting rule as well.
import assert from 'node:assert/strict'
import {skirmishLevels,difficulties} from '../src/challenges.js'
import {battlefields} from '../src/boards.js'
import {objectives,fieldSize} from '../src/combat.js'
import {skies} from '../src/rules.js'

const axes={
 map:battlefields.map(m=>m.id),
 objective:Object.keys(objectives),
 weather:skies,
 difficulty:difficulties,
 level:skirmishLevels,
 night:[false,true],
 wild:[false,true]
}
const columns=Object.entries(axes)
for(const [key,values] of columns)assert.equal(new Set(values).size,values.length,key)
export const optionCount=columns.reduce((n,[,items])=>n*items.length,1)
assert.equal(optionCount,449280)

// Mix neighboring indices so a short prefix already visits the full range
// of levels, terrain, lighting and both kinds of opponent. Invertibility
// is independently checked using the actual settings applied to the field.
export function setupForIndex(i){
 assert.ok(Number.isInteger(i)&&i>=0&&i<optionCount)
 let j=(i*26881+1163)%optionCount
 const q={}
 for(const [key,values] of columns){
  q[key]=values[j%values.length]
  j=Math.floor(j/values.length)
 }
 q.cap=fieldSize(q.level)
 return q
}
export function optionId(settings){
 let result=0
 for(const [key,values] of columns){
  const code=values.indexOf(settings[key])
  assert.notEqual(code,-1,'Unexpected option for '+key)
  result=result*values.length+code
 }
 return result
}
export function actualId(b,rules){
 assert.equal(b.fieldLimit,fieldSize(rules.level))
 assert.equal(b.wild,rules.wild||b.objective==='capture')
 assert.equal(b.level,rules.level)
 assert.equal(b.night,rules.night)
 return optionId({map:b.id,objective:b.objective,weather:b.weather,difficulty:b.difficulty,level:b.level,night:b.night,wild:rules.wild})
}
export function accountFor(options,packed){
 const bytes=Buffer.from(packed,'base64')
 assert.equal(bytes.length,optionCount)
 let n=0
 for(let i=0;i<bytes.length;i++)if(bytes[i]){
  assert.equal(bytes[i],1)
  assert.equal(options[i],0,'Duplicate setting '+i)
  options[i]=1
  n++
 }
 return n
}
