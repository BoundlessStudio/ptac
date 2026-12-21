import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,mkdtempSync,readFileSync,rmdirSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {EventEmitter} from 'node:events'
import {candidateIdentity,requireCandidate,digest,archivedPhoto,failureEvidence} from './ipad-evidence.mjs'
import {assertTouch} from './ipad-checks.mjs'
import {requireCheckpoints} from './ipad-checkpoints.mjs'

test('Tablet shards must use the same game, stylesheet, shell and approved samples',()=>{
 const expected=candidateIdentity('.')
 requireCandidate('tablet',structuredClone(expected),expected)
 assert.deepEqual(Object.keys(expected),['index.html','assets/game.js','assets/game.css','references'])
 for(const file of Object.keys(expected)){
  const other={...expected,[file]:digest('different file')}
  assert.throws(()=>requireCandidate('tablet',other,expected),/wrong or missing candidate/)
 }
 assert.throws(()=>requireCandidate('tablet',undefined,expected),/wrong or missing candidate/)
})

test('A stale or substituted tablet image cannot stand in for a verified capture',()=>{
 const file=new URL('../assets/atlas.webp',import.meta.url)
 const sample=readFileSync(file),identity=digest(sample)
 assert.deepEqual(archivedPhoto(file,identity),sample)
 assert.throws(()=>archivedPhoto(new URL('../assets/atlas-night.webp',import.meta.url),identity),/Changed or unverified/)
 assert.throws(()=>archivedPhoto(file,undefined),/Changed or unverified/)
 const shots=[{phase:'range',reference:'range-range',board:true},{phase:'ember',reference:'range-ember',board:true}]
 requireCheckpoints('range',null,false,shots)
 for(const stale of [[],shots.slice(1),shots.toReversed(),[...shots,shots[1]],[shots[0],{...shots[1],board:false}]]){
  assert.throws(()=>requireCheckpoints('range',null,false,stale),/range visual checkpoints/)
 }
})

test('A board tap is trusted, lands once on the canvas and never clicks the new menu',()=>{
 const tap=['pointerdown','pointerup','touchend'].map(type=>({type,device:'touch',tag:'CANVAS',trusted:true}))
 const check=log=>assertTouch(log,'Slowpoke',true)
 check(tap)
 assert.throws(()=>check([...tap,{type:'click',action:'tryMove:1',trusted:true}]),/unintended click/)
 assert.throws(()=>check([...tap,tap[1]]),/pointerup/)
 assert.throws(()=>check(tap.map(e=>({...e,trusted:false}))),/synthetic input/)
 assert.throws(()=>check(tap.map(e=>({...e,device:'mouse'}))),/Slowpoke/)
})

test('A deliberate second tap must land on the intended button for the whole touch',()=>{
 const option=['pointerdown','pointerup','touchend','click'].map(type=>({type,device:'touch',tag:'SPAN',action:'tryMove:0',trusted:true}))
 assertTouch(option,'tryMove:0')
 assert.throws(()=>assertTouch([{...option[0],action:'tryMove:1'},...option.slice(1)],'tryMove:0'),/wrong control/)
 assert.throws(()=>assertTouch(option.toReversed(),'tryMove:0'),/control events/)
})

test('An empty browser frame cannot count as evidence or erase the original failure',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'tablet-frame-'))
 t.after(()=>{
  for(const file of ['timeout-failure.json','timeout-error.png'])rmSync(join(dir,file),{force:true})
  rmdirSync(dir)
 })
 const page=new EventEmitter()
 page.screenshot=async()=>Buffer.alloc(0)
 page.locator=()=>({innerText:async()=>'Starting the game'})
 const save=failureEvidence(page,dir,'timeout')
 page.emit('request',{url:()=> 'http://localhost/assets/game.js'})
 page.emit('pageerror',new Error('Render failed'))
 await save(new Error('Missing Continue'))
 const report=JSON.parse(readFileSync(join(dir,'timeout-failure.json'),'utf8'))
 assert.match(report.error,/Missing Continue/)
 assert.equal(report.screen,'Starting the game')
 assert.deepEqual(report.pending,['/assets/game.js'])
 assert.deepEqual(report.history[0].slice(1),['pageerror','Render failed'])
 assert.match(report.imageError,/empty screenshot/)
 const png=join(dir,'timeout-error.png')
 assert.ok(!existsSync(png))
 writeFileSync(png,'')
 assert.throws(()=>archivedPhoto(png,digest('')),/Empty capture/)
})
