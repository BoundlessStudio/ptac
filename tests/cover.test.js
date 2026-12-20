import test from 'node:test'
import assert from 'node:assert/strict'
import {at} from '../src/boards.js'
import {battle,act,projectImpact,validTarget,active,where,unit} from '../src/combat.js'
import {preview,needsWarning} from '../src/planning.js'
import {waveBlocked} from '../src/objectives.js'
import {moves} from '../src/rules.js'

function position(){
 const b=battle({team:[65],enemy:[20],objective:'guard',level:36})
 for(const t of b.tiles)Object.assign(t,{h:1,kind:'grass',prop:''})
 const u=b.units[0],v=b.units[1]
 Object.assign(u,{i:at(b,4,3).i,at:0,moves:['Transpose','Circle Throw','Tackle']})
 Object.assign(v,{i:at(b,9,3).i,at:50})
 b.cur=u.uid;b.time=0
 b.wave.i=u.i
 return {b,u,v,src:where(b,u),t:at(b,7,3),m:moves.Transpose}
}

test('Psychic cover swap transfers exactly one prop and preserves its remaining lifetime',()=>{
 for(const kind of ['vines','wall','rock']){
  const {b,u,src,t,m}=position()
  t.prop=kind
  if(kind!=='rock')t.duration=2
  const original=structuredClone(b)
  assert.ok(validTarget(b,u,m,t))
  const p=preview(b,u,m,t)
  assert.deepEqual(p.relocation,{from:t.i,to:src.i,prop:kind,duration:t.duration})
  assert.ok(!p.changes.break)
  assert.deepEqual(p.landings,[t.i])
  assert.deepEqual(b,original)
  assert.ok(act(b,m,t.i))
  assert.equal(u.i,t.i)
  assert.equal(src.prop,kind)
  assert.equal(src.duration,kind==='rock'?undefined:2)
  assert.equal(t.prop,'')
  assert.equal(t.duration,undefined)
  assert.equal(waveBlocked(b),true)
  assert.ok(b.events.some(x=>x.type==='walk'&&x.style==='warp'))
 }
})

test('ground hazards stay on the ground and damage and poison the landing caster in the preview',()=>{
 const {b,u,src,t,m}=position()
 u.passive='Inner Focus'
 Object.assign(t,{prop:'wall',duration:3,burn:2,cloud:2})
 const p=preview(b,u,m,t)
 assert.ok(needsWarning(p))
 const row=p.rows.find(r=>r.uid===u.uid)
 assert.equal(row.delta,-Math.ceil(u.max*.12))
 assert.deepEqual(row.added,['poison'])
 const projected=projectImpact(b,u,m,t)
 assert.equal(unit(projected,u.uid).hp,row.hp)
 assert.ok(projected.tiles[t.i].burn&&!projected.tiles[src.i].burn)
 assert.ok(act(b,m,t.i))
 assert.equal(active(b).side,1)
 assert.equal(u.hp,row.hp)
 assert.equal(u.status.poison,1)
})

test('rooted trees, occupied cover, mission anchors and damaging throws cannot move an object',()=>{
 const {b,u,v,t,m}=position()
 t.prop='tree'
 assert.equal(validTarget(b,u,m,t),false)
 t.prop='rock'
 const adjacent=b.tiles[u.i+1];adjacent.prop='rock'
 assert.equal(validTarget(b,u,moves['Circle Throw'],adjacent),false)
 adjacent.prop=''
 b.goal=u.i
 assert.equal(validTarget(b,u,m,t),false)
 b.goal=t.i
 assert.equal(validTarget(b,u,m,t),false)
 b.goal=0;v.i=t.i
 assert.equal(validTarget(b,u,m,t),false)
 t.prop=''
 assert.equal(validTarget(b,u,m,t),true)
 const before=u.i
 assert.ok(act(b,m,t.i))
 assert.equal(u.i,t.i)
 assert.equal(v.i,before)
})

test('the preview reports taking the banner or reopening an entry before the turn is committed',()=>{
 const {b,u,t,m}=position()
 t.prop='wall';t.duration=1
 assert.equal(preview(b,u,m,t).entry,'open')
 b.goal=t.i+1;b.objective='control'
 assert.equal(preview(b,u,m,t).banner,'Contested')
 b.units[1].i=0
 assert.equal(preview(b,u,m,t).banner,'Holding')
})

