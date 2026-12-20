import assert from 'node:assert/strict'
import {test} from 'node:test'
import {existsSync} from 'node:fs'
import {board,battlefields} from '../src/boards.js'
import {fieldSite,kantoSkies,fieldSkies,architectureLabel} from '../src/kanto/field-sites.js'
import {features,template,fieldFor} from '../src/workshop.js'
import {riverMap} from '../src/lesson.js'
import {catalogByKey,cast} from '../src/story.js'
import {skyKey} from '../src/weather.js'
import {rng} from '../src/rules.js'
import {Pile} from '../src/sculpt.js'
import {fieldLandmark} from '../src/kanto/scenery.js'
import {siteBlock} from '../src/kanto/field-materials.js'
import {staticFiles} from '../tools/server.mjs'
import {kantoFields,fieldSamples} from './kanto-fields.mjs'

test('All mission, alternate Rocket, wild and League contexts use their actual place. The editor retains its own scenery',()=>{
 const rows=kantoFields()
 assert.equal(rows.length,194)
 assert.equal(new Set(rows.map(row=>row.b.place)).size,59)
 for(const {q,b,site,tag} of rows){
  assert.deepEqual([b.place,b.id,b.region],[q.place,q.map,q.region],tag)
  assert.ok(site&&site.props.length===3&&site.accent)
  assert.ok(!['valley','crown','canyon'].includes(skyKey(b)),tag)
  const expected={plant:'plant',tower:'tower',silph:'silph',hideout:'hideout',diglett:'diglett',
   rock:'rock',moon:'moon',cave:'cave',dojo:'dojo',lab:'lab',mansion:'mansion',seafoam:'seafoam'}
  if(expected[b.place])assert.equal(site.key,expected[b.place],tag)
  if(b.place==='indigo')assert.equal(site.sky,'sky-indigo')
  if(q.league!=null)assert.equal(site.key,['lorelei','bruno','agatha','lance','champion'][q.league])
  if(b.id>=40)assert.ok(site.props.includes('gym'),tag)
  if(b.place==='cave')assert.ok(!site.props.includes('cup'))
 }
 for(const [place,ids] of [['hideout',[13,36,37]],['silph',[35,36,37]],['plant',[36,37]],['cave',[38,39]]])
  assert.deepEqual(new Set(rows.filter(v=>v.b.place===place).map(v=>v.b.id)),new Set(ids))
 assert.equal(new Set(rows.filter(v=>v.q.rematch!=null).map(v=>v.site.key)).size,8)
 assert.equal(fieldSite({...board(0),starts:[[1],[5]]}).key,'meadow')
 assert.equal(fieldSite({...board(0),starts:[[1],[5]],feature:'mill'}),null)
 assert.equal(fieldSite({...board(37),feature:'none'}),null)
 assert.equal(skyKey({...board(37),starts:[[],[]],feature:'cave'}),'cave')
 assert.equal(skyKey({...board(37),starts:[[],[]]}),'sky-silph')
 assert.equal(skyKey({...board(37),starts:[[],[]],feature:'port'}),'sky-saffron')
})

test('The Route 11 ambush belongs to the Grunt and leaves the wild route and Route 1 crossing alone',()=>{
 const rows=kantoFields()
 const ambush=rows.find(row=>row.q.key==='ambush')
 const wild=rows.find(row=>row.tag==='wild-r11')
 assert.equal(cast[catalogByKey.ambush.speaker][0],'Rocket Grunt')
 assert.equal(cast[catalogByKey.bridge.speaker][0],'Rocket Scout')
 assert.deepEqual(ambush.site.props,['truck','trail','truck'])
 assert.equal(wild.site.key,'meadow')
 assert.equal(ambush.b.id,wild.b.id)
 assert.equal(fieldSite(riverMap()).key,'meadow')
 assert.deepEqual(riverMap().tiles,board(0).tiles)
})

test('The editor, practice fields and custom cards share Kanto scenery without changing layout or architecture IDs',()=>{
 const old=['valley','canyon','skyreach','crown']
 for(const {id,name} of battlefields){
  const b=fieldFor(template(id))
  assert.equal(fieldSite(b).key,fieldSite(board(id)).key)
  assert.equal(architectureLabel(id,b.feature),name)
  const geometry=JSON.stringify([b.starts,b.tiles])
  for(const region of [0,1,2,3,4,5,6,7])for(const feature of features){
   const scene={...b,region,feature}
   const sky=skyKey(scene)
   assert.ok(fieldSkies.includes(sky)&&!old.includes(sky))
   assert.ok(architectureLabel(id,feature))
   if(['lab','heart'].includes(feature))assert.ok(fieldSite(scene)?.props.length)
   assert.equal(scene.feature,feature)
  }
  assert.equal(JSON.stringify([b.starts,b.tiles]),geometry)
 }
 for(const offline of [true,false]){
  const files=staticFiles(undefined,{offline})
  for(const key of old)assert.ok(!files.has('assets/'+key+'.webp'))
 }
})

test('Every sky is available on both local servers and in the offline package, including all practice maps',()=>{
 const sources=[...battlefields.map(def=>board(def)),...kantoFields().map(v=>v.b)]
 const active=new Set(sources.map(skyKey))
 for(const key of Object.keys(kantoSkies))assert.ok(active.has(key),key)
 for(const offline of [true,false]){
  const files=staticFiles(undefined,{offline})
  for(const key of active){
   const file='assets/'+key+'.webp'
   assert.ok(files.has(file)&&existsSync(file),file)
  }
 }
})

function checkMesh(p,name){
 assert.ok(p.idx.length>0&&p.idx.length%3===0&&p.p.length===p.n.length&&p.p.length===p.c.length,name)
 assert.ok(p.idx.every(i=>i>=0&&i*3<p.p.length),name)
 assert.ok(p.p.every(Number.isFinite)&&p.n.every(Number.isFinite)&&p.c.every(Number.isFinite),name)
}
test('No Kanto landmarks cross the edge of a playable tile. Solid props fit a single cell',()=>{
 const samples=fieldSamples(),seen=new Set(),blocks=new Set()
 assert.equal(samples.length,99)
 assert.equal(new Set(samples.map(r=>r.b.id)).size,48)
 assert.equal(new Set(samples.map(r=>r.site.key)).size,53)
 for(const {site,b} of samples){
  const r=rng(8734+b.id)
  for(let j=0;j<3;j++){
   const p=new Pile(),name=site.props[j]
   fieldLandmark(p,r,site,j,0,0,0)
   checkMesh(p,name)
   seen.add(name)
   // Stand centers sit 1.25 tiles beyond the nearest outer edge.
   for(let i=0;i<p.p.length;i+=3){
    const inward=j===0?p.p[i]:j===1?p.p[i+2]:-p.p[i]
    assert.ok(inward<1.249,name+' crosses into play by '+(inward-1.25))
   }
  }
  const p=new Pile()
  if(siteBlock(p,r,0,0,0,site)){
   checkMesh(p,site.block)
   blocks.add(site.block)
   for(let i=0;i<p.p.length;i+=3)assert.ok(Math.abs(p.p[i])<.5&&Math.abs(p.p[i+2])<.5,site.block)
  }
 }
 assert.equal(seen.size,47)
 assert.deepEqual(blocks,new Set(['tablet','geode','cell','cargo','stone','bollard']))
})
