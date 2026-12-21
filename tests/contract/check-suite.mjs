// Use the runner's actual TAP results, including skip/cancel counts. Merely
// importing a test file, or a green exit with an empty selection, isn't proof.
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdirSync,writeFileSync} from 'node:fs'
import {pairs,learned} from './reference.mjs'
import {complete} from './mutations.mjs'
const boards=['terrain-boards'],effects=['terrain-editor','terrain-effects']
const groups={
 change:['flail-history','tower-history','ipad-evidence','combat-boundaries','mutation-verdict','community-access','contract-exceptions','oak-forecast','oak-touch','kanto-counters','terrain-effects','banner-coverage'],
 wild:['wild-residents','wild-routes','wild-triggers','wild-reactions','wild-capture'],
 fields:[...boards,'terrain-editor'],
 terrain:[...boards,...effects],
 'terrain-full':boards,
 'terrain-effects':effects,
 progression:['contract/progression.mjs'],
 calculations:['pair-calculations','pair-matchups']
}
const counts={change:71,wild:102,fields:69,terrain:85,'terrain-full':60,'terrain-effects':25}
const [name,...rest]=process.argv.slice(2)
assert.ok(Object.hasOwn(groups,name)&&rest.length===0,'Choose one suite from '+Object.keys(groups).join(', '))
const inputs=groups[name].map(k=>'tests/'+k+(k.endsWith('.mjs')?'':'.test.js'))
// The full custom boards use the same 60 named tests, with six times
// as many move probes. Pass --full to the board file, not the Node CLI.
const full=name==='terrain-full'
const args=full?['--test-reporter=tap',...inputs,'--full']:['--test','--test-concurrency=2','--test-reporter=tap',...inputs]
const child=spawnSync(process.execPath,args,{
 encoding:'utf8',maxBuffer:64*1024*1024,windowsHide:true,timeout:(full?60:20)*60*1000
})
const out=new URL('../../.work/contract/',import.meta.url)
mkdirSync(out,{recursive:true})
const tap=child.stdout+'\n'+child.stderr
writeFileSync(new URL(name+'.tap',out),tap)
assert.ifError(child.error)
assert.equal(child.signal,null)
if(child.status!==0){
 const failures=[...tap.matchAll(/^not ok [^\n]*\n[\s\S]*?^  \.\.\.\r?$/gm)]
 console.error(failures.length?failures.slice(0,5).map(r=>r[0].slice(0,2000)).join('\n'):tap.slice(-2000))
}
assert.equal(child.status,0,'Inspect .work/contract/'+name+'.tap')
assert.ok(complete(tap)&&/^# fail 0\r?$/m.test(tap),'Empty, skipped, cancelled or incomplete tests')
const actual=[...tap.matchAll(/^ok (\d+) - (.+?)\r?$/gm)]
assert.equal(actual.length,Number(tap.match(/^# tests (\d+)/m)[1]))
assert.deepEqual(actual.map(match=>+match[1]),actual.map((_,i)=>i+1))
if(groups[name].includes('terrain-boards')){
 // Both modes have 60 groups. Check the actual visited cells to catch
 // a dropped --full flag, skipped move, missing map or duplicate group.
 const measured=[...tap.matchAll(/^# terrain (\w+) (\d+) probes\r?$/gm)].map(m=>[m[1],+m[2]])
 const expected=Array.from({length:57},(_,i)=>[String(i),192*88*6])
 for(const [kind,n] of [['painted',274],['imported',420]])expected.push([kind,n*192*88*(full?6:1)])
 assert.deepEqual(measured,expected,'Incomplete terrain coverage for '+name)
 console.log(name,measured.reduce((n,[,v])=>n+v,0),'target checks')
}
if(Object.hasOwn(counts,name)){
 assert.equal(actual.length,counts[name],'Review additions or omissions in '+name)
 assert.equal(new Set(actual.map(match=>match[2])).size,actual.length,'Duplicate test name in '+name)
}else{
 const expected=(name==='progression'?pairs:learned).map(row=>row.case)
 const keys=actual.map(match=>match[2].split(' · ')[0]).filter(key=>/^\d{3}-/.test(key))
 assert.deepEqual(keys.sort(),expected.sort(),name+' missing, duplicate, or unexpected test key')
 assert.equal(actual.length,expected.length+(name==='calculations'?8:0))
}
console.log(name,actual.length,'passed · 0 skipped · .work/contract/'+name+'.tap')
