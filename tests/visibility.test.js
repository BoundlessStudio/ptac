import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {sightline,advanceFade,fadeScene,occluder,makeWindow} from '../src/sightline.js'

const pose={angle:0,pitch:.45}
function actor(x,z,radius=.44){
 const root=new T.Group()
 root.position.set(x,0,z)
 return {root,height:1,u:{},radius}
}
const tree={x:0,z:1,rx:.51,rz:.51,top:2.3}

test('the same tree responds to the current pose, a moving unit, wide bodies and a second partner',()=>{
 const a=actor(0,0),b=actor(-2,0)
 assert.equal(sightline(tree,[a],pose),1)
 assert.equal(sightline(tree,[a],{angle:Math.PI,pitch:.45}),0)
 assert.equal(sightline(tree,[a],{angle:0,pitch:1.52}),0)
 const samples=[]
 for(let i=-120;i<=120;i++){
  a.root.position.x=i/100
  samples.push(sightline(tree,[a],pose))
 }
 assert.equal(samples[0],0)
 assert.equal(samples.at(-1),0)
 assert.equal(samples[120],1)
 assert.ok(Math.max(...samples.slice(1).map((x,i)=>Math.abs(x-samples[i])))<.05)
 a.root.position.x=1.01
 assert.equal(sightline(tree,[a],pose),0)
 a.radius=.9
 assert.ok(sightline(tree,[a],pose)>.45)
 b.root.position.x=0
 assert.equal(sightline(tree,[a,b],pose),1)
 b.root.userData.fainted=true
 assert.equal(sightline(tree,[a,b],pose),sightline(tree,[a],pose))
})
test('a supporting tile stays solid underfoot and the camera only opens the obstructing ledge',()=>{
 const a=actor(0,0)
 assert.equal(sightline({...tree,z:0,ground:true},[a],pose),0)
 assert.equal(sightline({...tree,top:.1,ground:true},[a],pose),0)
 assert.ok(sightline({...tree,ground:true},[a],pose)>.9)
 a.root.position.y=2.3
 assert.equal(sightline({...tree,ground:true},[a],pose),0)
})
test('fades take the same time at 30, 60 and 144 Hz, and never jump on a late frame',()=>{
 for(const hz of [30,60,144]){
  let t=0,n=0
  while(t<1){t=advanceFade(t,1,1/hz);n++}
  assert.ok(n/hz>=.17&&n/hz<=.22)
  n=0
  while(t>0){t=advanceFade(t,0,1/hz);n++}
  assert.ok(n/hz>=.26&&n/hz<=.31)
 }
 assert.ok(advanceFade(0,1,5)<.19)
 assert.ok(advanceFade(1,0,5)>.87)
})
test('Obstructing tree edges settle to a stump with a 20% shadow. A tiny camera change never leaves a ghost tree',()=>{
 for(const fps of [30,60,144]){
  const a=actor(.85,0),camera=new T.OrthographicCamera(),mask=makeWindow()
  const piece=opacity=>new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial({opacity}))
  const crown=piece(1),shadow=piece(.54),stump=piece(1)
  const oak=occluder('oak',[crown,shadow,stump],{...tree,tree:true,t:{i:44},min:0})
  oak.parts[1].hidden=.2;oak.parts[2].hidden=1
  const tick=(x,highlights=[])=>{
   a.root.position.x=x
   const last=crown.material.opacity
   fadeScene([oak],new Map([[1,a]]),pose,1/fps,camera,mask,highlights)
   assert.ok(Math.abs(crown.material.opacity-last)<.29)
   assert.equal(stump.material.opacity,1)
   assert.equal(stump.material.transparent,false)
   assert.ok(Math.abs(shadow.material.opacity-(.2+.34*crown.material.opacity))<1e-7)
  }
  assert.ok(sightline(oak,[a],pose)>.12&&sightline(oak,[a],pose)<.8)
  for(let i=0;i<fps;i++)tick(.85)
  assert.equal(crown.material.opacity,0)
  assert.equal(crown.material.visible,false)
  for(let i=0;i<fps;i++)tick(.93)
  assert.equal(crown.material.opacity,0)
  for(let i=0;i<fps;i++)tick(1.1)
  assert.equal(crown.material.opacity,1)
  assert.equal(crown.material.transparent,false)
  assert.equal(crown.material.visible,true)
  for(let i=0;i<fps;i++)tick(.93)
  assert.equal(crown.material.opacity,1)
  for(let i=0;i<fps;i++)tick(1.1,[{cell:44,point:new T.Vector3(0,0,1)}])
  assert.equal(crown.material.opacity,0)
 }
})
test('Only party silhouettes open a ledge window. A path fades the tree without cutting a hole in the ground',()=>{
 const a=actor(3,4),camera=new T.OrthographicCamera(),mask=makeWindow()
 const terrain=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial())
 const leaves=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial())
 const baseShader=terrain.material.customProgramCacheKey()
 const ledge=occluder('step',[terrain],{...tree,mask,ground:true})
 assert.notEqual(terrain.material.customProgramCacheKey(),baseShader)
 const oak=occluder('oak',[leaves],{...tree,tree:true,min:0})
 assert.equal(occluder('empty',[null]),undefined)
 const shader={uniforms:{},fragmentShader:T.ShaderLib.standard.fragmentShader}
 terrain.material.onBeforeCompile(shader)
 assert.equal(shader.uniforms.actorCount,mask.count)
 assert.equal(shader.uniforms.actors,mask.actors)
 assert.match(shader.fragmentShader,/diffuseColor\.a=mix/)
 const tick=points=>fadeScene([oak,ledge],new Map([[1,a]]),pose,1/30,camera,mask,points)
 a.root.scale.setScalar(.001)
 // An arriving partner may still be inside its ball without model bounds.
 delete a.radius
 a.ballAnchor=new T.Vector3(0,0,0)
 for(let i=0;i<12;i++)tick([])
 assert.equal(mask.count.value,1)
 assert.equal(mask.actors.value[0].x,0)
 assert.equal(mask.actors.value[0].y,.44)
 assert.ok(Math.abs(mask.actors.value[0].w-.67)<1e-7)
 assert.equal(leaves.material.visible,false)
 assert.ok(terrain.material.opacity<.1)
 a.ballAnchor=null
 for(let i=0;i<12;i++)tick([{point:new T.Vector3(0,0,0),height:.32,radius:.48,cell:12}])
 assert.equal(mask.count.value,0)
 assert.equal(leaves.material.visible,false)
 assert.equal(terrain.material.opacity,1)
 for(let i=0;i<12;i++)tick([])
 assert.equal(leaves.material.visible,true)
 assert.equal(leaves.material.opacity,1)
})
test('all parts follow the fade and recover their own base alpha when the last unit leaves',()=>{
 const data=new Map([[1,actor(0,0)],[2,actor(0,-1)]])
 const model=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial())
 const shadow=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({transparent:true,opacity:.44}))
 const wall=occluder('gate',[model,shadow],tree),camera=new T.OrthographicCamera()
 const mask=makeWindow()
 const step=()=>fadeScene([wall],data,pose,1/60,camera,mask)
 for(let i=0;i<30;i++)step()
 assert.ok(model.visible&&model.material.transparent&&model.material.opacity<.1)
 assert.ok(Math.abs(shadow.material.opacity-.44*model.material.opacity)<1e-6)
 data.get(1).root.position.x=-4
 for(let i=0;i<24;i++)step()
 assert.ok(model.material.opacity<.1)
 data.get(2).root.userData.fainted=true
 step()
 assert.equal(mask.count.value,1)
 assert.ok(model.material.opacity<.14)
 for(let i=0;i<24;i++)step()
 assert.equal(model.material.opacity,1)
 assert.equal(model.material.transparent,false)
 assert.equal(shadow.material.opacity,.44)
 assert.ok(shadow.visible&&shadow.material.transparent)
})
