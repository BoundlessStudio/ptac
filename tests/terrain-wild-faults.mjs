// node tests/terrain-wild-faults.mjs [--terrain | --wild]
// A fault is an isolated change on import. No files in src are rewritten.
// A different assertion, a crash, a skip or a failure in setup is a failure
// of this check. The expected source expression lives in the 2.1 contract.
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {complete,classify} from './contract/mutations.mjs'

const filter=process.argv[2]
assert.ok([undefined,'--terrain','--wild'].includes(filter))
const loader=new URL('./battle-fault-loader.mjs',import.meta.url).href
const data=readFileSync(new URL('./contract/2.1/field-faults.tsv',import.meta.url),'utf8').trimEnd().split(/\r?\n/)
assert.equal(data.shift(),'fault\tsuite\ttitle prefix\tmodule\toriginal\treplacement\tassertion\tdetail')
const rows=data.map(line=>{
 const fields=line.split('\t')
 assert.equal(fields.length,8,line)
 const [label,suite,title,module,original,replacement,expression,detail]=fields
 assert.match(suite,/^(terrain|wild)-[a-z]+$/)
 assert.ok(label&&title&&module&&original&&replacement&&original!==replacement)
 assert.match(expression,/^assert\./)
 return {label,suite,title,change:[module,...[original,replacement].map(t=>t.replaceAll('\\n','\n'))],expression,detail:detail==='-'?'':detail}
})
assert.equal(new Set(rows.map(r=>r.label)).size,rows.length)
// Guard against losing a whole suite, a fault row or a named control.
// Review these inventories together when changing the 2.1 test contract.
const inventory={
 'terrain-boards':[60,6],'terrain-editor':[9,11],'terrain-effects':[16,29],
 'wild-residents':[63,20],'wild-routes':[14,21],'wild-triggers':[17,20],
 'wild-reactions':[4,6],'wild-capture':[4,7]
}
assert.deepEqual(new Set(rows.map(r=>r.suite)),new Set(Object.keys(inventory)))
for(const [suite,[,count]] of Object.entries(inventory)){
 assert.equal(rows.filter(r=>r.suite===suite).length,count,suite+' fault inventory')
}
const controls=new Map()
function run(url,title,change){
 const env={...process.env}
 delete env.NODE_TEST_CONTEXT
 delete env.BATTLE_FAULT
 const args=['--test','--test-reporter=tap']
 if(change){
  args.push('--test-name-pattern=^'+RegExp.escape(title)+'$','--import',loader)
  env.BATTLE_FAULT=JSON.stringify(change)
 }
 return spawnSync(process.execPath,[...args,fileURLToPath(url)],{
  env,windowsHide:true,timeout:180000,maxBuffer:16*1024*1024,encoding:'utf8'
 })
}
function clean(suite){
 const url=new URL('./'+suite+'.test.js',import.meta.url)
 const child=run(url)
 const log=child.stdout+'\n'+child.stderr
 assert.ifError(child.error)
 assert.equal(child.signal,null)
 assert.equal(child.status,0,log.slice(-1700))
 assert.ok(complete(log)&&!log.includes('BATTLE_FAULT_LOADED'),suite+' incomplete control')
 const names=[...log.matchAll(/^ok \d+ - (.+?)\r?$/gm)].map(m=>m[1])
 assert.equal(new Set(names).size,Number(log.match(/^# tests (\d+)/m)?.[1]))
 assert.equal(names.length,inventory[suite][0],suite+' control inventory')
 console.log(suite+' control passed ('+names.length+' tests)')
 return {url:url.href,lines:readFileSync(url,'utf8').split(/\r?\n/),names}
}
const selected=rows.filter(r=>!filter||r.suite.startsWith(filter.slice(2)+'-'))
assert.ok(selected.length)
for(const {suite} of selected)if(!controls.has(suite))controls.set(suite,clean(suite))
for(const {label,suite,title,change,expression,detail} of selected){
 const {url,names,lines}=controls.get(suite)
 const hits=names.filter(s=>s.startsWith(title))
 assert.equal(hits.length,1,'Missing or ambiguous title for '+label)
 const child=run(url,hits[0],change)
 const outcome=classify(child,hits[0],detail,{url,lines,expression})
 assert.equal(outcome,'caught',label+' · '+outcome+'\n'+(child.stdout+'\n'+child.stderr).slice(-1750))
 assert.match(child.stdout,/^# tests 1\r?$/m,label+' extra results')
 console.log('Caught '+label)
}
console.log(selected.length+' isolated faults caught by their expected assertions')
