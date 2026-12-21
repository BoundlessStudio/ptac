// A TAP exit code alone cannot prove detection. Match the predeclared test
// and its assertion within the same failure block, and require a complete run.
export function classify(child,expected,signature,check){
 const log=child.stdout+'\n'+child.stderr
 if(child.error?.code==='ETIMEDOUT')return 'timeout'
 if(child.error||child.signal)return 'subprocess error'
 if((log.match(/^# BATTLE_FAULT_LOADED\r?$/gm)||[]).length!==1)return 'setup error'
 if(!complete(log))return 'incomplete or skipped'
 if(child.status===0)return 'survived'
 if(child.status!==1)return 'unexpected exit'
 const rows=[...log.matchAll(/^not ok \d+ - (.+?)\r?\n([\s\S]*?)^  \.\.\.\r?$/gm)]
 if(rows.length!==1||rows.length!==Number(log.match(/^# fail (\d+)/m)?.[1]))return 'invalid TAP'
 if(rows.some(([,name,body])=>!body.includes("code: 'ERR_ASSERTION'")||!body.includes("failureType: 'testCodeFailure'")))return 'unexpected exception'
 const failure=rows.find(([,name])=>name===expected)
 if(!failure)return 'unrelated assertion'
 if(signature&&!failure[2].includes(signature))return 'wrong assertion details'
 if(check){
  // Several faults share a test with many assertions. Require the actual
  // failing expression, even if other assertions use the same message.
  // Inserting unrelated lines above it may change the stack's line number.
  // doesNotThrow reports the original exception first. The outer stack
  // belongs to the test assertion and must still point to its exact call.
  const stack=failure[2].split(/\n  stack: \|-?\r?\n/)
  const frame=stack.length>1&&stack.at(-1).match(/^[^\n]*?(file:\/\/[^\s]+?):(\d+):(\d+)\)?\r?$/m)
  if(!frame||frame[1]!==check.url)return 'unrelated assertion source'
  const source=expressionAt(check.lines,Number(frame[2]),Number(frame[3]))
  if(!check.expression||source!==check.expression)return 'wrong assertion expression'
 }
 return 'caught'
}
// A line can check multiple independent outcomes. Use the stack column
// to distinguish those without binding a reference to the line number.
export function expressionAt(lines,row,column){
 const line=lines[row-1]
 if(!line||column<1||column>line.length)return
 const start=line.lastIndexOf('assert.',column-1)
 return start<0?undefined:line.slice(start).split(/;\s*assert\./)[0].trimEnd()
}
export function complete(log){
 const n=key=>{
  const rows=[...log.matchAll(new RegExp('^# '+key+' (\\d+)\\r?$','gm'))]
  return rows.length===1?Number(rows[0][1]):NaN
 }
 const plans=[...log.matchAll(/^1\.\.(\d+)\r?$/gm)]
 const tests=n('tests')
 return plans.length===1&&tests>0&&n('skipped')===0&&n('cancelled')===0&&n('todo')===0&&
  tests===n('pass')+n('fail')&&tests===Number(plans[0][1])&&!/^Bail out!/m.test(log)
}
