import test from 'node:test'
import assert from 'node:assert/strict'
import {classify,complete,expressionAt} from './contract/mutations.mjs'
const child={
 status:1,stderr:'',stdout:`TAP version 13
# BATTLE_FAULT_LOADED
not ok 1 - Flail
  ---
  failureType: 'testCodeFailure'
  message: 'expected 18'
  code: 'ERR_ASSERTION'
  ...
1..1
# tests 1
# pass 0
# fail 1
# cancelled 0
# skipped 0
# todo 0
`
}
const verdict=(overrides={})=>classify({...child,...overrides},'Flail','expected 18')
const edit=(a,b)=>verdict({stdout:child.stdout.replace(a,b)})
test('A fault counts only if its named assertion and expected details fail',()=>{
 assert.equal(verdict(),'caught')
 assert.equal(edit('Flail','Tackle'),'unrelated assertion')
 assert.equal(edit('expected 18','expected 30'),'wrong assertion details')
 assert.equal(edit('ERR_ASSERTION','ERR_MODULE_NOT_FOUND'),'unexpected exception')
 assert.equal(edit('testCodeFailure','hookFailed'),'unexpected exception')
 assert.equal(edit('  ...','broken'),'invalid TAP')
 assert.equal(verdict({status:0,stdout:child.stdout.replace('not ok','ok').replace('# pass 0','# pass 1').replace('# fail 1','# fail 0')}),'survived')
})
test('A stale replacement, timeout, skipped test or incomplete child cannot count as detection',()=>{
 assert.equal(edit('BATTLE_FAULT_LOADED','old text no longer matches'),'setup error')
 assert.equal(verdict({stderr:'# BATTLE_FAULT_LOADED'}),'setup error')
 assert.equal(verdict({error:{code:'ETIMEDOUT'}}),'timeout')
 assert.equal(verdict({signal:'SIGTERM'}),'subprocess error')
 assert.equal(verdict({status:2}),'unexpected exit')
 for(const pair of [['skipped 0','skipped 1'],['cancelled 0','cancelled 1'],['todo 0','todo 1'],['1..1','1..2'],['# tests 1',''],['# fail 1','# fail 2']]){
  assert.equal(edit(...pair),'incomplete or skipped')
 }
 assert.equal(complete(child.stdout+child.stdout),false)
 assert.equal(complete(child.stdout+'Bail out!\n'),false)
})

test('Only the intended assertion within a long test counts, even with a shared message',()=>{
 const url='file:///tests/tactics.test.js'
 const check={url,lines:["assert.equal(hp,18,label)"," assert.equal(power,18,label)"],expression:"assert.equal(power,18,label)"}
 const result=(line,file=url)=>classify({...child,stdout:child.stdout.replace('  ...',
  '  stack: |-\n    TestContext.<anonymous> ('+file+':'+line+':6)\n  ...')},'Flail','expected 18',check)
 assert.equal(result(2),'caught')
 assert.equal(result(1),'wrong assertion expression')
 assert.equal(result(2,'file:///tests/other.test.js'),'unrelated assertion source')
 assert.equal(classify(child,'Flail','expected 18',check),'unrelated assertion source')
 check.lines.unshift('// another test')
 assert.equal(result(3),'caught')
 const two=["assert.ok(turn);assert.equal(hp,18)"]
 assert.equal(expressionAt(two,1,8),'assert.ok(turn)')
 assert.equal(expressionAt(two,1,24),'assert.equal(hp,18)')
 const nested={...child,stdout:child.stdout.replace('  ...',
  '  stack: |-\n    noHit (file:///src/ui.js:5:8)\n  operator: \'doesNotThrow\'\n  stack: |-\n    TestContext.<anonymous> ('+url+':3:6)\n  ...')}
 assert.equal(classify(nested,'Flail','noHit',check),'caught')
 assert.equal(classify(nested,'Flail','wrong exception',check),'wrong assertion details')
})
