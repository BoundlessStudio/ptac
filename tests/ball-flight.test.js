import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {captureFX,switchFX} from '../src/capture.js'
import {capsuleRadius} from '../src/capsule.js'
import {balls,capsuleStyles} from '../src/balls.js'
import {fadeScene,makeWindow} from '../src/sightline.js'

function view(camera,w,h,angle,pitch){
 Object.assign(camera,{left:-w/2,right:w/2,top:h/2,bottom:-h/2})
 camera.position.setFromSphericalCoords(25,Math.PI/2-pitch,angle)
 camera.lookAt(0,0,0);camera.updateProjectionMatrix();camera.updateMatrixWorld()
}

function setup(reduced=false){
 const camera=new T.OrthographicCamera(-1,1,1,-1,.1,135)
 view(camera,16,9,.507,.58)
 const actor={root:new T.Group(),height:1,hp:{style:{}},ring:{},shadow:{},u:{side:0,index:1},play(){}}
 actor.root.position.set(.8,.25,.5)
 const b={w:11,h:8,tiles:[{x:6,z:4,h:1,kind:'grass'}]}
 const field={camera,b,scene:new T.Scene(),models:new Map([[7,actor]]),settings:{reduced},texture:null,fxToken:1}
 const orb=()=>field.scene.children[0].children[0]
 const screen=()=>orb().position.clone().project(camera)
 const event={uid:1,target:7,to:0,name:'Poké Ball',success:false}
 return {field,camera,actor,orb,screen,event}
}

test('Every ball enters from the trainer, arcs above the target and reaches it at battle scale',async()=>{
 const views=[[16,9,.507,.58],[16,34,-1.1,.32],[6,3.5,2.4,1.52],[24,11,0,.9]]
 for(const name of balls){
  const {field,camera,actor,orb,screen,event}=setup()
  const target=actor.root.position.clone();target.y+=.62
  for(const args of views){
   view(camera,...args)
   // There is deliberately no model or tile for the active partner.
   await captureFX(field,{...event,name},2020,(_,tick)=>{
    assert.equal(field.scene.children[0].visible,false)
    tick(0)
    const start=screen(),radius=capsuleRadius*orb().scale.x/camera.top
    const outside=camera.top>camera.right?start.x-radius*camera.top/camera.right>1:start.y+radius < -1
    assert.ok(start.x>0&&outside&&start.z>-1)
    assert.equal(orb().children[0].material.color.getHexString(),capsuleStyles[name].shell.slice(1))
    tick(.26*.2)
    const near=screen(),scale=orb().scale.x
    assert.ok(near.y>-1&&near.y<1&&near.z>start.z&&scale>.79)
    tick(.26*.6)
    const arc=screen()
    assert.ok(arc.z>near.z&&orb().scale.x<scale)
    tick(.26)
    assert.ok(arc.y>screen().y&&arc.z<screen().z)
    assert.ok(orb().position.distanceTo(target)<1e-7)
    assert.equal(orb().scale.x,.79)
    tick(1)
   },()=>{})
   assert.equal(field.scene.children.length,0)
  }
 }
})

test('Orbit and zoom during a catch keep contact, cues and the resolved result intact',async()=>{
 for(const success of [true,false]){
  const {field,camera,actor,orb,screen,event}=setup()
  const start=actor.root.position.clone(),sounds=[]
  await captureFX(field,{...event,success},2020,(len,tick)=>{
   // Simulate a camera easing step after the tween has already run this frame.
   tick(.05)
   const before=screen()
   view(camera,16,9,.834,.58)
   camera.dispatchEvent({type:'change'})
   assert.ok(Math.abs(screen().x-before.x)<.1)
   const moved=screen()
   tick(.05)
   assert.ok(moved.distanceTo(screen())<1e-7)
   for(let ms=112;ms<520;ms+=16){
    view(camera,16-ms/64,9-ms/128,.507+ms/270,.58+ms/620)
    tick(ms/len)
   }
   tick(.26)
   assert.ok(orb().position.distanceTo(start.clone().add(new T.Vector3(0,.62,0)))<1e-7)
   for(let i=27;i<=100;i++){
    tick(i/100)
    camera.dispatchEvent({type:'change'})
   }
  },cue=>sounds.push(cue))
  assert.deepEqual(sounds,['absorb','clasp','clasp','clasp',success?'catch':'release'])
  assert.equal(actor.root.visible,!success)
  if(!success)assert.deepEqual(actor.root.position,start)
  assert.equal(field.inCapture,null)
  assert.equal(actor.walking,false)
 }
})

test('Only player partners return to the camera and come back from it in their own ball',async()=>{
 for(const release of [false,true]){
  const {field,actor,screen,orb}=setup()
  actor.u.met={ball:'Net Ball'}
  const start=actor.root.position.clone()
  await switchFX(field,actor,release,450,(_,tick)=>{
   if(release){
    assert.ok(actor.root.scale.x<.005)
    assert.equal(actor.hp.style.opacity,'0')
    assert.equal(actor.ring.visible,false)
   }
   tick(0)
   assert.equal(orb().children[0].material.color.getHexString(),capsuleStyles['Net Ball'].shell.slice(1))
   assert.equal(screen().y < -1,release)
   tick(.5)
   assert.ok(screen().y > -1)
   tick(1)
   assert.equal(screen().y < -1,!release)
  })
  assert.equal(actor.ballAnchor,null)
  if(release){
   assert.deepEqual(actor.root.position,start)
   assert.equal(actor.root.scale.x,1)
  }
  assert.equal(field.scene.children.length,0)
 }
 for(const flags of [{side:1},{npc:true},{escort:true},{wild:true},{wisp:true},{reduced:true}]){
  const {field,actor,orb}=setup(flags.reduced)
  Object.assign(actor.u,flags)
  const start=actor.root.position.clone()
  await switchFX(field,actor,true,450,(_,tick)=>{
   for(const t of [0,.15,.4,.7,1]){
    tick(t)
    assert.equal(orb().position.x,start.x)
    assert.equal(orb().position.z,start.z)
   }
  })
 }
})

test('Scenery stays faded over the capture tile through all three shakes and clears afterward',async()=>{
 const {field,camera,actor,event}=setup()
 const mask=makeWindow(),pose={angle:0,pitch:.4}
 const tree={x:.8,z:1.35,top:2.1,rx:.6,rz:.6,fade:0,parts:[]}
 const update=()=>fadeScene([tree],field.models,pose,.016,camera,mask)
 update()
 const initial=mask.actors.value[0].clone()
 assert.equal(tree.target,1)
 await captureFX(field,{...event,success:true},2020,(_,tick)=>{
  for(const t of [.26,.4,.56,.65,.8,.95]){
   tick(t);update()
   assert.equal(mask.count.value,1)
   assert.deepEqual(mask.actors.value[0],initial)
   assert.equal(tree.target,1)
  }
  assert.equal(actor.root.visible,false)
 },()=>{})
 update()
 assert.equal(mask.count.value,0)
 assert.equal(tree.target,0)
})

test('Reduced motion skips the cross-screen throw and cancellation clears the effect',async()=>{
 const {field,actor,orb,event}=setup(true)
 await captureFX(field,event,242,(_,tick)=>{
  tick(0)
  assert.equal(orb().position.x,actor.root.position.x)
  assert.equal(orb().scale.x,.79)
  assert.ok(field.scene.children[0].children.slice(3).every(o=>!o.visible))
  field.fxToken++;field.inCapture=42
  tick(.9)
  assert.equal(field.scene.children[0].visible,false)
 },()=>assert.fail('cancelled effect played a cue'))
 assert.equal(field.scene.children.length,0)
 assert.equal(field.inCapture,42)
})
