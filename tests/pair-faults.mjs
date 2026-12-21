// node tests/pair-faults.mjs
// Exercise each named first-use test against a known bad calculation. Only
// subprocess imports are changed. Never count a crash or an unrelated failure.
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {rules} from './contract/reference.mjs'
import {complete,classify} from './contract/mutations.mjs'
import {routes} from './pair-arithmetic.mjs'

const file=fileURLToPath(new URL('./pair-calculations.test.js',import.meta.url))
const matchups=fileURLToPath(new URL('./pair-matchups.test.js',import.meta.url))
const shim=new URL('./battle-fault-loader.mjs',import.meta.url).href
const pairs=new Map(routes.map(({row})=>[row.case,rules[row.move]]))
const titles=new Map()
function run(fault,title,suite=file){
 const args=['--test','--test-reporter=tap']
 const env={...process.env}
 delete env.NODE_TEST_CONTEXT
 if(title)args.push('--test-name-pattern=^'+RegExp.escape(title)+'$')
 if(fault){
  args.push('--import',shim)
  env.BATTLE_FAULT=JSON.stringify(fault)
 }
 const child=spawnSync(process.execPath,[...args,suite],{
  env,encoding:'utf8',windowsHide:true,timeout:180000,maxBuffer:32*1024*1024
 })
 const log=child.stdout+'\n'+child.stderr
 assert.ifError(child.error)
 assert.equal(child.signal,null)
 assert.equal(child.status,Number(!!fault),log.slice(-850))
 assert.ok(complete(log),log.slice(-850))
 assert.equal((log.match(/^# BATTLE_FAULT_LOADED\r?$/gm)||[]).length,Number(!!fault))
 return {child,log}
}
const effect=/^(?:terrain prop|actual HP [12]|effects [125] status|stat stages [15]|landing [125]|weather after action|first scheduled turn|delayed heal)$/
function verify(label,fault,shouldFail,reason){
 const {log}=run(fault)
 const seen=new Set()
 let rejected=0
 for(const [,state,name,body] of log.matchAll(/^(ok|not ok) \d+ - (.+?)\r?\n([\s\S]*?)^  \.\.\.\r?$/gm)){
  const id=name.split(' ')[0]
  assert.ok(pairs.has(id)&&!seen.has(id),'unknown or duplicate case '+name)
  seen.add(id)
  if(!fault)titles.set(id,name)
  assert.equal(titles.get(id),name)
  assert.equal(state==='not ok',shouldFail(pairs.get(id)),label+' · '+name+'\n'+body.slice(0,420))
  if(state==='ok')continue
  assert.ok(body.includes("code: 'ERR_ASSERTION'")&&body.includes("failureType: 'testCodeFailure'"),label+' · '+name)
  const message=body.match(/error: (?:\|-\s*)?([^\r\n]+)/)?.[1]
  assert.match(message,reason,label+' · '+name+' · '+message)
  rejected++
 }
 assert.equal(seen.size,3107,label+' · missing result')
 assert.equal(Number(log.match(/^# fail (\d+)/m)?.[1]),rejected)
 console.log(label,'·',seen.size-rejected,'passed ·',rejected,'expected assertions')
 return rejected
}
assert.equal(verify('Unmodified game',null,()=>false),0)
assert.equal(verify('One extra HP of raw damage',
 ['combat','result.power=power','result.power=power+1'],m=>m.p>0,/^independent damage power$/),2050)
// Leave previews, animation events and energy costs intact. The applied
// action must produce an observable effect on an appropriate recipient.
const atCast='if(!immediate&&m.p>0&&!struck.length&&!hitsBeacon){'
assert.equal(verify('Missing committed support effect',
 ['combat',atCast,'if(m.p<=0&&!reports)return\n '+atCast],m=>m.p<=0,effect),1057)
for(const offset of ['+1','-1']){
 assert.equal(verify('Secondary chance '+offset+' percentage point',
  ['battle-stats','%100<m.stageChance','%100<m.stageChance'+offset],
  m=>!!m.stageChance,/^(?:stat stages [15]|preview recovery)$/),265)
}

const defects=[
 ['001-growth','visible stat attack','battle-stats','statSummary=q=>statLabels[q.key]',"statSummary=q=>'Defense'"],
 ['001-swords-dance','visible stat attack','battle-stats',"' → '+q.value+' ('","' → '+(q.value+1)+' ('"],
 ['001-tackle','visible turn order','tactical-ui',"'They get '+foes+' turn'","'They get '+(foes+1)+' turn'"],
 ['001-skull-bash','visible charge recovery','tactical-ui',"let text='Ready in '+ticks+' ticks'","let text='Ready in '+(ticks+1)+' ticks'"],
 ['001-tackle','melee reach -3','combat','Math.abs(p.h-t.h)>2&&!skyborn(u)','Math.abs(p.h-t.h)>3&&!skyborn(u)'],
 ['021-peck','melee reach -3','combat','Math.abs(p.h-t.h)>2&&!skyborn(u)','Math.abs(p.h-t.h)>2'],
 ['150-chilling-water','independent damage power','combat','Math.round(n+Math.abs(n)*Number.EPSILON*8)','Math.round(n)'],
 ['129-flail','independent damage power','combat',"if(m.name==='Flail')factor*=1+1.5*(1-u.hp/u.max)","if(m.name==='Flail')factor*=1+1.125*(1-u.hp/u.max)"],
 ['129-flail','independent damage power','field-moves',"['Flail','Normal','Physical',12,1,1]","['Flail','Normal','Physical',11,1,1]"],
 ['025-thunder-wave','preview EP','combat','u.energy=Math.max(0,u.energy-m.c)','u.energy=Math.max(0,u.energy-m.c+1)'],
 ['001-false-swipe','independent damage power','combat','if(stopped)power=v.hp-1','if(stopped)power=v.hp'],
 ['025-thunder-wave','effects 5 status','combat','duration+Number(v===u&&immediate)','duration+1+Number(v===u&&immediate)'],
 ['025-thunder-wave','actual HP 5','combat','harm(b,v,-Math.max(1,Math.floor(v.max/4)),ability)','harm(b,v,-Math.max(1,Math.floor(v.max/5)),ability)'],
 ['001-swords-dance','stat stages 1','battle-stats','Math.min(stageLimit,Math.max','Math.min(7,Math.max'],
 ['132-transform','non-copyable target','combat',"if(m.effect==='copy')return canCopy(u,v)&&","if(m.effect==='copy')return !!v&&"],
 ['001-vine-wall','terrain duration','combat','t.prop=e;t.duration=4','t.prop=e;t.duration=3'],
 ['001-synthesis','support forecast power','combat','Math.floor(v.max*ratio)','Math.floor(v.max*ratio)-1'],
 ['001-synthesis','actual HP 1','combat','const lost=harm(b,v,power,mult>1?','const lost=harm(b,v,power<0&&!reports?power+1:power,mult>1?'],
 ['036-wish','Wish amount and due time','combat','at:b.time+50,hp:Math.ceil(u.max/2)','at:b.time+50,hp:Math.ceil(u.max/2)-1'],
 ['019-quick-attack','preview recovery','combat','(wait?6600:9500)','(wait?7500:9500)'],
 ['001-growth','stat stages 1','combat','stageChange(b,v,key,count)&&','stageChange(b,v,key,count+1)&&'],
 ['002-vine-whip','m.legacy.includes(move)','roster','legacy:getLearn(m)','legacy:[]']
]
function checkFault(suite,title,signature,fault){
 assert.ok(title,'missing baseline test')
 const {child,log}=run(fault,title,suite)
 assert.match(log,/^# tests 1\r?$/m)
 const outcome=classify(child,title,signature)
 assert.equal(outcome,'caught',title+' · '+outcome+'\n'+log.slice(0,800))
 console.log(title,'· caught ·',signature)
}
for(const [id,signature,...fault] of defects)checkFault(file,titles.get(id),signature,fault)

// Require each independent sweep to reject a specific change of its own.
const baseline=run(null,null,matchups).log
const names=[...baseline.matchAll(/^ok \d+ - (.+?)\r?$/gm)].map(m=>m[1])
assert.equal(names.length,8)
const extra=[
 ['The live','native moves 1','level-moves','Vine Whip/Vine Wall/Synthesis/Tackle/False Swipe','Vine Whip/Vine Wall/Synthesis/Tackle/Ember'],
 ['The live','native levels 1','level-moves','1:[1,1,1,1,5,6,9,10,12,15,18,21,24,27,28,31,33,35,38,40,43,45,48,50,53,55]','1:[1,1,1,1,5,6,9,10,12,15,18,21,24,27,28,31,33,35,38,40,43,46,48,50,53,55]'],
 ['Independent Bold','1 Lv. 3 attack','roster','s.atk+Math.floor(1.2*l)','s.atk+Math.round(1.2*l)'],
 ['· Clear ·','"key":"power"','combat','if(same)factor*=1.18','if(same)factor*=1.15'],
 ['· Rain ·','"key":"power"','combat',"angle==='Flank'?1.15:1","angle==='Flank'?1:1"],
 ['· Sun ·','"key":"weather"','combat',"weather==='Rain'?.7:weather==='Sun'?1.25:1","weather==='Rain'?.7:weather==='Sun'?1.2:1"],
 ['· Snow ·','"key":"power"','combat','if(v.status.guard){factor*=.5','if(v.status.guard){factor*=.6'],
 ['· Sandstorm ·','"key":"power"','combat','1+high*.07','1+high*.06'],
 ['· Thunder ·','"key":"power"','combat',"v.held==='Focus Sash'?'Focus Sash':''","false?'Focus Sash':''"]
]
for(const [key,signature,...fault] of extra){
 const selected=names.filter(name=>name.includes(key))
 assert.equal(selected.length,1,key)
 checkFault(matchups,selected[0],signature,fault)
}
console.log('All 3,107 pairs rejected their assigned fault and',defects.length+extra.length,'focused faults were caught.')
