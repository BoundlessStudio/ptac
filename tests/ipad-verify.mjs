// Aggregate actual journeys by key. A sharded run has exactly the same
// obligations as a single run, including photos, original taps and starters.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import sharp from 'sharp'
import {flows,defaultStarter,starters,rotating,requireCheckpoints} from './ipad-checkpoints.mjs'
import {tabletSizes,reduced} from './ipad-devices.mjs'
import {assertTouch,delta,traces,traceTargets} from './ipad-checks.mjs'
import {candidateIdentity,requireCandidate,archivedPhoto} from './ipad-evidence.mjs'

const [mode,...dirs]=process.argv.slice(2)
const candidate=candidateIdentity()
assert.ok(['all','core','rotate','reduced'].includes(mode))
if(!dirs.length)dirs.push(process.env.IPAD_OUTPUT||'.work/ipad-qa/checks')
const rotate=mode==='rotate',all=mode==='all',compact=mode==='reduced'
const input=file=>JSON.parse(readFileSync(file,'utf8'))
const references=input(new URL('./contract/2.1/ipad-regions.json',import.meta.url))
assert.equal(Object.keys(references).length,370)
assert.deepEqual(tabletSizes,['768x1024','810x1080','820x1180','834x1194','1024x1366',
 '1024x768','1080x810','1180x820','1194x834','1366x1024'])
const short=reduced.map(d=>d.join('x'))
assert.deepEqual(short,['1024x680','1080x710','768x910','820x1060'])
const sizes=compact?short:mode==='core'?['810x1080','1080x810']:tabletSizes
const engines=['chromium','webkit']
const key=(engine,size,flow,starter)=>[engine,size,flow].join('-')+
 (starter&&starter!==defaultStarter[flow]?'-starter'+starter:'')+(rotate?'-rotate':'')
const expected=new Set()
for(const e of engines)for(const size of sizes)for(const flow of compact?['targets']:rotate?rotating:flows){
 const picks=all&&defaultStarter[flow]?starters:[defaultStarter[flow]||null]
 for(const starter of picks)expected.add(key(e,size,flow,starter))
}
assert.equal(expected.size,compact?8:all?340:rotate?80:44)
const seen=new Set(),byDevice={},versions={}
let images=0,boards=0,originalTaps=0,maxGap=0,otherTaps=0
for(const dir of dirs){
 const files=readdirSync(dir).filter(file=>file.startsWith('results---candidate')&&file.endsWith('.json')&&
  file.includes('---reduced')===compact&&
  !file.includes('record-samples')&&file.includes('---rotate')===rotate&&file.includes('---starters')===all&&
  !/---(?:flow|starter|layout)-/.test(file))
 assert.ok(files.length,'No completed '+mode+' run in '+dir)
 for(const file of files){
  const rows=input(resolve(dir,file))
  assert.ok(rows.length,'Empty shard '+file)
  for(const {engine,version,layout,size,flow,starter,error,draft,rotate:turned,build} of rows){
   const id=key(engine,size.join('x'),flow,starter)
   requireCandidate(id,build,candidate)
   assert.ok(expected.has(id)&&!seen.has(id),'Unknown or repeated journey '+id)
   assert.equal(draft,false,id)
   assert.equal(turned,rotate,id)
   assert.equal(layout,size[0]>size[1]?'landscape':'portrait')
   assert.equal(error,undefined,id+' '+error?.slice(0,220))
   assert.equal(starter??null,defaultStarter[flow]?(all?starter:defaultStarter[flow]):null)
   if(defaultStarter[flow])assert.ok(starters.includes(starter))
   assert.ok(version)
   versions[engine]??=version
   assert.equal(versions[engine],version)
   seen.add(id)
   const device=engine+'-'+size.join('x')
   byDevice[device]??={journeys:0,images:0,boards:0}
   const report=byDevice[device]
   report.journeys++
   const path=suffix=>resolve(dir,id+'-'+suffix)
   const photos=input(path('checks.json'))
   requireCheckpoints(flow,starter,rotate,photos)
   let flipped=false
   for(const {phase,view,board,reference,visible,area,scene,region,sha256} of photos){
    if(phase.endsWith('-rotated'))flipped=!flipped
    assert.deepEqual([view.width,view.height],flipped?size.slice().reverse():size)
    const ref=references[view.width+'x'+view.height+'/'+reference]
    assert.ok(ref)
    assert.ok(visible.mean>1.4&&visible.fraction>.008)
    assert.ok(scene.mean<15&&region.mean<17&&scene.fraction<.24&&region.fraction<.24)
    if(board){
     assert.ok(board.fraction>=.08&&board.terrain>=75)
     boards++;report.boards++
    }
    // The driver compares the lossless capture. Reopen the archived JPEG
    // to guard against a stale summary, missing file or swapped screenshot.
    const jpg=sharp(archivedPhoto(path(phase+'.jpg'),sha256))
    const meta=await jpg.metadata()
    assert.deepEqual([meta.width,meta.height],[view.width,view.height])
    for(const [name,drift,picture] of [['scene',scene,jpg.clone().resize(12,12,{fit:'fill'})],
      ['region',region,jpg.clone().extract(area).resize(10,6,{fit:'fill'})]]){
     const measured=delta(Buffer.from(ref[name],'base64'),await picture.removeAlpha().raw().toBuffer())
     assert.ok(Math.abs(measured.mean-drift.mean)<4,id+' '+phase+' archived '+name+' differs')
    }
    images++;report.images++
   }
   if(flow!=='targets')continue
   const taps=input(path('touch.json')),second=input(path('fast.json'))
   const original=size[0]*size[1]===810*1080
   if(original){
    const list=traces[layout][engine==='webkit'?'WebKit':'Chromium']
    assert.deepEqual(taps.map(t=>t.xy),list.map(t=>t.xy))
    assert.deepEqual(taps.map(t=>t.target),traceTargets[layout])
    originalTaps+=taps.length
   }else{
    assert.equal(taps.length,2)
    assert.deepEqual(taps.map(t=>t.target),['Magikarp','Slowpoke'])
    otherTaps+=taps.length
   }
   for(const {xy,log} of taps){
    assertTouch(log,xy.join(','),true)
    for(const e of log.slice(0,2))assert.deepEqual([e.x,e.y],xy,'touch coordinates')
   }
   assert.ok(second.gap>=0&&second.gap<500)
   const cut=second.log.findIndex((e,i)=>i>0&&e.type==='pointerdown')
   assert.ok(cut>0)
   assertTouch(second.log.slice(0,cut),'first fast tap',true)
   assertTouch(second.log.slice(cut),'tryMove:0')
   assert.equal(second.gap,second.log[cut].time-second.log[1].time)
   assert.deepEqual([second.log[0].x,second.log[0].y],taps[1].xy)
   maxGap=Math.max(maxGap,second.gap)
  }
 }
}
assert.deepEqual([...seen].sort(),[...expected].sort())
assert.equal(originalTaps,rotate||compact?0:20)
assert.equal(otherTaps,compact?16:all?32:0)
const summary={mode,candidate,versions,journeys:seen.size,images,boards,originalTaps,otherTaps,maxGap,byDevice}
mkdirSync('.work/ipad-qa',{recursive:true})
writeFileSync('.work/ipad-qa/verified-'+mode+'.json',JSON.stringify(summary,null,2)+'\n')
console.log(mode,seen.size,'journeys ·',images,'checked screenshots ·',boards,'visible battlefields ·',originalTaps,'original taps')
