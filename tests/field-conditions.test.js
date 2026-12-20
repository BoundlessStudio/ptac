import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,MeshBasicMaterial,Vector3,OrthographicCamera,Quaternion} from 'three'
import {Meadow,grassBrush} from '../src/grass.js'
import {stepFX,statusFX} from '../src/pose-fx.js'
import {conditionMarks} from '../src/status-ui.js'
import {changes} from '../src/battle-stats.js'
import {rng,statusText} from '../src/rules.js'

function field(){
 const p=new Meadow(),r=rng(336),scene=new Group(),grass=[]
 p.tuft(r,.5,0,.087,'#5ed511',1)
 p.tuft(r,.5,0,-.084,'#4aab12',1)
 p.tuft(r,.5,.365,.07,'#498d20',1)
 p.tuft(r,.53,0,1.62,'#619f44',1)
 p.add('flat','#ffeaa2',.5,.13,0,.05,.05,.05)
 const m=p.leaves(scene,{mat:new MeshBasicMaterial()},grass)
 const actor={foot:.42,root:new Group()}
 actor.root.position.set(.5,0,0)
 const pos=m.geometry.attributes.position
 const path=[new Vector3(),new Vector3(1,0,0)]
 return {scene,grass,actor,path,pos,stand:pos.array.slice()}
}

test('Grass bends away on each side, keeps both roots, returns exactly to rest and leaves neighbouring plants alone',()=>{
 const {grass,actor,path,pos,stand}=field()
 const brush=grassBrush(grass,path,actor)
 brush.paint(0)
 assert.deepEqual(pos.array,stand)
 brush.paint(.5)
 assert.equal(pos.updateRanges.length,2)
 for(const [i,{start}] of grass.slice(0,2).entries()){
  const side=i?-1:1
  for(let j=0;j<5;j++){
   const o=start+j*27
   for(const root of [o,o+6,o+9])assert.deepEqual(pos.array.slice(root,root+3),stand.slice(root,root+3))
   assert.ok(pos.array[o+22]<stand[o+22]&&pos.array[o+22]>0)
   const tip=pos.array[o+23]-stand[o+23],joint=pos.array[o+5]-stand[o+5]
   assert.ok(tip*side>0&&joint*side>0&&Math.abs(joint)<Math.abs(tip)*.5)
   // No split triangles along the hinge.
   for(const [a,b] of [[3,12],[3,18],[15,24]])assert.deepEqual(pos.array.slice(o+a,o+a+3),pos.array.slice(o+b,o+b+3))
  }
 }
 assert.deepEqual(pos.array.slice(grass[2].start),stand.slice(grass[2].start))
 const bent=pos.array.slice()
 brush.paint(.5)
 assert.deepEqual(pos.array,bent)
 actor.root.position.y=.365
 brush.paint(.5)
 assert.deepEqual(pos.array,stand)
 actor.root.position.y=0
 brush.paint(.5)
 brush.paint(1)
 assert.deepEqual(pos.array,stand)
 brush.paint(.5)
 brush.dispose()
 assert.deepEqual(pos.array,stand)
})

test('Grass deformation is part of the paid visual step only, skips flight, warp and reduced motion, and cleans up on interruption',()=>{
 const {grass,actor,path,pos,stand,scene}=field()
 const stage={garden:{grass},settings:{reduced:true},scene}
 assert.equal(stepFX(stage,['grass'],path,actor),undefined)
 stage.settings.reduced=false
 assert.equal(stepFX(stage,[''],path,actor),undefined)
 assert.equal(grassBrush([],path,actor),undefined)
 assert.deepEqual(pos.array,stand)
 const fx=stepFX(stage,['grass'],path,actor)
 fx.paint(.5)
 assert.notDeepEqual(pos.array,stand)
 assert.deepEqual(scene.getObjectByName('Footfall').userData.surfaces,['grass'])
 fx.dispose()
 assert.equal(scene.children.length,1)
 assert.deepEqual(pos.array,stand)
})

test('Every concurrent condition is visible in the strip, with individual stat names instead of hidden counts',()=>{
 const status=Object.fromEntries(Object.keys(statusText).filter(k=>!changes[k]).map(k=>[k,2]))
 const marks=conditionMarks({status})
 for(const key of Object.keys(status))assert.ok(marks.includes('data-condition="'+key+'"'),key)
 for(const dir of [-1,1]){
  const entries=Object.entries(changes).filter(([,d])=>d.up===(dir>0))
  const mixed=conditionMarks({status,stages:Object.fromEntries(entries.map(([,d])=>[d.stat,dir*3]))})
  for(const [k,d] of entries){
   assert.ok(mixed.includes('data-condition="'+k+'"'))
   assert.ok(mixed.includes(d.short.split(' ')[0]+(dir>0?'+3':'−3')))
  }
 }
 assert.match(marks,/Burn · 2 turns/)
 assert.match(marks,/Recharging · skips next turn/)
 assert.match(marks,/Inspect this Pokémon/)
 assert.equal(conditionMarks({status:{poison:0}}),'')
})

test('Many simultaneous condition accents stay together at any camera angle and reduced-motion time, and disappear on cure',()=>{
 const status={sleep:1,paralysis:2,recharge:1,guard:1,burn:2,poison:3,snare:1,aquaRing:3}
 const u={status,stages:{attack:2,defense:-1},hp:10,max:100},original=structuredClone(u)
 const a={u,root:new Group(),height:.62,radius:.36,rest(p){this.pose=p}}
 const camera=new OrthographicCamera()
 statusFX(a,false)
 assert.equal(a.pose,'doze')
 const g=a.root.getObjectByName('Conditions'),marks=g.getObjectByName('Condition stack')
 assert.equal(g.children.length,1)
 assert.deepEqual(marks.userData.kinds,['sleep','daze','recharge','guard','burn','poison','snare','regen','up','down','low'])
 const pos=marks.geometry.attributes.position.array.slice()
 assert.ok(pos.length>0&&pos.every(Number.isFinite))
 for(const [t,yaw] of [[.36,0],[2.7,1],[6.4,-.8],[14,.9],[.36,2.3]]){
  a.root.rotation.y=t
  camera.rotation.set(-.78,yaw,0,'YXZ')
  a.accents.paint(t,camera)
  assert.equal(g.visible,true)
  assert.ok(g.getWorldQuaternion(new Quaternion()).angleTo(camera.quaternion)<1e-6)
  assert.deepEqual(marks.geometry.attributes.position.array,pos)
 }
 a.walking=true;a.accents.paint(.36,camera);assert.equal(g.visible,false)
 a.walking=false;a.root.userData.fainted=true;a.accents.paint(.36,camera);assert.equal(g.visible,false)
 assert.deepEqual(u,original)
 a.root.userData.fainted=false
 let retired=false
 marks.geometry.addEventListener('dispose',()=>{retired=true})
 u.status={guard:1};delete u.stages;u.hp=100
 statusFX(a,false);a.accents.paint(.36,camera)
 assert.equal(retired,true)
 assert.equal(a.accents.key,'guard')
 u.status={}
 statusFX(a,false)
 assert.equal(a.accents,null)
 assert.equal(a.root.children.length,0)
})
