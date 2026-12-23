import {clearMotions,fieldMotions} from './motion-library.js'
import {availablePose} from './action-motion.js'
import {jointPerformance} from './field-gesture.js'
import {plantBlend} from './pose-contact.js'
import * as T from 'three'
import {embeddedImages} from './model-images.js'
import {fireMaterial} from './fire.js'
import {isBaseId} from './forms.js'
import {prepareMotion} from './model-motion.js'
import {tileFit} from './framing.js'
import {fieldPoses,bankPoses} from './field-poses.js'
import {fieldIdle} from './field-motion.js'
import {paletteShader} from './palette.js'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {clone as cloneRig} from 'three/examples/jsm/utils/SkeletonUtils.js'
const cache=new Map(),pending=new Map()
const parser=new GLTFLoader().register(embeddedImages)
async function decodeModel(id,compressed){
 const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'))
 const g=await parser.parseAsync(await new Response(stream).arrayBuffer(),'')
 if(!g.animations.length)throw Error('No animations for #'+id)
 prepareMotion(g,id)
 return g
}
if(typeof __HOSTED__==='undefined'||!__HOSTED__)window.__fieldModel=async(id,payload)=>{
 const job=pending.get(id)
 if(!job||job.started)return
 job.started=true
 try{job.resolve(await decodeModel(id,Uint8Array.from(atob(payload),s=>s.charCodeAt(0))))}
 catch(e){job.reject(e)}
 finally{pending.delete(id)}
}
function scriptModel(id,path,attempt){
 return new Promise((resolve,reject)=>{
  const job={resolve,reject}
  pending.set(id,job)
  const script=document.createElement('script')
  const fail=reason=>{
   script.remove()
   if(pending.get(id)!==job||job.started)return
   pending.delete(id)
   reject(Error(reason+' model '+id))
  }
  script.src=path+'.js'+(attempt?'?retry=1':'')
  script.onerror=()=>fail('Missing')
  script.onload=()=>fail('Invalid')
  document.head.appendChild(script)
 })
}
async function readModel(id){
 const path='assets/models/'+String(id).padStart(3,'0')
 for(let attempt=0;attempt<2;attempt++){
  try{
   if(typeof __HOSTED__==='undefined'||!__HOSTED__)return await scriptModel(id,path,attempt)
   const reply=await fetch(path+'.bin',{cache:attempt?'reload':'default'})
   if(!reply.ok)throw Error('Model '+id+' returned '+reply.status)
   const bytes=new Uint8Array(await reply.arrayBuffer())
   if(bytes[0]!==31||bytes[1]!==139)throw Error('The model download was incomplete. Refresh to retry.')
   return await decodeModel(id,bytes)
  }catch(err){
   if(attempt)throw err
   await new Promise(resolve=>setTimeout(resolve,500))
  }
 }
}
export function loadModel(id){
 if((typeof __MODEL_AUDIT__==='undefined'||!__MODEL_AUDIT__)&&!isBaseId(id))return Promise.reject(Error('Variants are locked.'))
 if(cache.has(id))return cache.get(id)
 const p=readModel(id).catch(e=>{cache.delete(id);throw e})
 cache.set(id,p)
 return p
}
function shading(old,shiny){
 const mat=old.clone()
 mat.roughness=.73
 mat.metalness=0
 const eye=/eye/i.test(mat.name),flame=/flame|fire/i.test(mat.name)
 if(mat.map)mat.map.anisotropy=4
 if(flame&&mat.map){mat.emissiveMap=mat.map;mat.emissive.setRGB(.93,.52,.22)}
 mat.customProgramCacheKey=()=>['paint4',shiny,+eye,+flame].join('.')
 mat.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   float lum=dot(diffuseColor.rgb,vec3(.27,.64,.09));
   diffuseColor.rgb=max(vec3(.0), mix(vec3(lum),diffuseColor.rgb,${eye?'1.07':'1.44'}));
   ${paletteShader(shiny,eye,flame)}`).replace('#include <opaque_fragment>',`
   float rim = pow(1.0 - max(0.,dot(normal,normalize(vViewPosition))),3.);
   vec3 hilite=vec3(1.,.78,.44)*smoothstep(-.12,.94,normal.y);
   outgoingLight = outgoingLight * ${eye?'.90':'1.'} + diffuseColor.rgb*.13 + rim*(hilite*.48+vec3(.04,.045,.085));
   #include <opaque_fragment>`)
 }
 return mat
}
export function createActor(g,opts={}){
 const body=cloneRig(g.scene),root=new T.Group()
 const mixer=new T.AnimationMixer(body),actions={}
 const pose=opts.field&&fieldPoses[opts.dex]
 for(const clip of g.animations)actions[clip.name]=mixer.clipAction(fieldIdle(clip,pose?.rotations))
 const normal=actions.idle||Object.values(actions)[0]
 let idle=normal,raised
 // One rig and one running idle. When the tail changes stance, preserve
 // the point in the breathing cycle, even if the next action is a walk.
 function tuck(needed){
  if(needed===(idle!==normal))return
  if(needed&&!raised)raised=mixer.clipAction(fieldIdle(g.animations.find(c=>c.name==='idle'),bankPoses[opts.dex].rotations))
  const previous=idle
  idle=actions.idle=needed?raised:normal
  if(current===previous){
   const time=previous.time
   previous.stop()
   current=idle.reset().play()
   idle.time=time
   mixer.update(0)
  }
 }
 idle.play()
 mixer.update(.03)
 body.updateMatrixWorld(true)
 const box=new T.Box3().makeEmpty(),clock={value:0}
 body.traverse(o=>{
  if(!o.isMesh)return
  o.frustumCulled=false
  if(o.isSkinnedMesh){o.skeleton.update();o.computeBoundingBox()}
  else if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
  const bb=(o.boundingBox||o.geometry.boundingBox).clone().applyMatrix4(o.matrixWorld)
  box.union(bb)
  o.castShadow=true;o.receiveShadow=false
  o.material=fireMaterial(o,opts.dex,clock,opts.shiny)||shading(o.material,opts.shiny?g.scene.userData.dex||opts.dex:0)
 })
 const dim=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3())
 const size=opts.size||1.07
 const fit=pose?.fit||g.scene.userData.fit
 const field=opts.field&&fit?tileFit(fit,opts):null
 const performance=field?jointPerformance(body,opts.dex):null
 const factor=field?.factor??size/Math.max(dim.y,dim.x*.78,dim.z*.78,.0001)
 const show=new T.Group()
 show.add(body);show.scale.setScalar(factor)
 if(field)show.position.set(field.x,field.y,field.z)
 else show.position.set(-center.x*factor,-box.min.y*factor,-center.z*factor*(opts.center??.48))
 root.add(show)
 let disposed=false,current=idle,resting='idle',settled=true,blend=0
 const height=field?.height??dim.y*factor
 const surfaces=[]
 if(field)body.traverse(o=>{if(o.isSkinnedMesh&&o.material.visible&&o.material.opacity>.04&&!/Yuka|clearEye/i.test(o.material.name))surfaces.push(o)})
 const plant=field&&plantBlend(body,surfaces,field)
 const neutral=body.rotation.clone()
 let fallback=''
 function play(name,seconds,loop=false,fade=.095,base=false){
  if(disposed)return
  performance?.start('')
  const key=availablePose(actions,name)
  if(key==='idle'){seconds=null;loop=true;base=true}
  const a=actions[key]||idle
  settled=base
  if(a===current&&loop&&a.isRunning())return a
  const previous=current
  fade=Math.max(.001,Math.min(fade,seconds?seconds*.34:.2))
  a.reset()
  a.enabled=true;a.clampWhenFinished=!loop
  a.setLoop(loop?T.LoopRepeat:T.LoopOnce,loop?Infinity:1)
  a.timeScale=seconds?a.getClip().duration/seconds:1
  if(previous!==a){
   previous.fadeOut(fade)
   a.fadeIn(fade)
   blend=Math.max(blend,fade)
  }
  a.play()
  current=a
  return a
 }
 function settle(name=resting){
  resting=name
  const key=availablePose(actions,name)
  // Some base exports have a rest action that ends in a sleeping or
  // knocked-down pose. Use the real rest loop only when it exists.
  const pose=key==='rest'?(actions.nap?'nap':'idle'):key
  fallback=pose!==name?name:''
  return play(pose,null,true,.14,true)
 }
 function rest(name){
  if(resting!==name){
   resting=name
   if(settled&&!root.userData.fainted)settle()
  }
 }
 function update(dt){
  performance?.restore()
  clock.value+=dt;mixer.update(dt)
  performance?.sample(dt)
  if(plant){
   // Older rigs without a dedicated condition clip keep an anchored,
   // quieter posture. This is a visual layer and has no turn timer.
   const low=settled&&fallback
   const lean=low==='doze'?.12:low==='windup'?-.047:low==='nap'||low==='rest'?.07:0
   const tilt=low==='daze'?.118:low==='doze'?-.056:0
   const rate=Math.min(1,dt*14)
   body.rotation.x+=(neutral.x+lean-body.rotation.x)*rate
   body.rotation.z+=(neutral.z+tilt-body.rotation.z)*rate
   plant(blend>0,dt)
   blend=Math.max(0,blend-dt)
  }
  if(!settled&&current.paused&&!root.userData.fainted)settle()
 }
 // Optional tracks arrive after the full-detail model. Never interrupt
 // a paid action, and do not retain a replacement or a disposed rig.
 const ready=field?fieldMotions(opts.dex).then(clips=>{
  if(disposed||!clips.length)return false
  const bones=new Set()
  body.traverse(o=>{if(o.isBone)bones.add(o.name)})
  if(clips.some(c=>c.tracks.some(t=>!bones.has(t.name.split('.')[0]))))return false
  for(const clip of clips){
   let cached
   Object.defineProperty(actions,clip.name,{enumerable:true,get:()=>cached??=mixer.clipAction(clip)})
  }
  if(settled&&resting!=='idle'&&!root.userData.fainted)settle()
  return true
 }).catch(()=>false):Promise.resolve(false)
 const outline=[]
 let selected=false
 function select(active,width=.02,tint=0xffe249){
  if(active&&!outline.length){
   const bases=[]
   body.traverse(o=>{if(o.isSkinnedMesh&&!o.material.transparent&&!/eye|fire|smoke|flame/i.test(o.material.name))bases.push(o)})
   const ink=outlineMaterial()
   for(const o of bases){
    const hull=new T.SkinnedMesh(o.geometry,ink)
    hull.bind(o.skeleton,o.bindMatrix)
    hull.frustumCulled=false;hull.renderOrder=1
    o.add(hull);outline.push(hull)
   }
  }
  if(active&&outline.length){
   const {thickness,ink}=outline[0].material.uniforms
   thickness.value=width;ink.value.setHex(tint)
  }
  if(active===selected)return
  selected=active
  for(const m of outline)m.visible=active
 }
 function dispose(){
  disposed=true;mixer.stopAllAction();mixer.uncacheRoot(body)
  const skins=new Set()
  body.traverse(o=>{if(o.isMesh)o.material.dispose();if(o.isSkinnedMesh)skins.add(o.skeleton)})
  for(const s of skins)s.dispose()
  root.removeFromParent()
 }
 return {root,body,mixer,box,dim,fit,actions,tuck,play,gesture:performance?.start,update,select,ready,rest,settle,get settled(){return settled},get resting(){return resting},get fallback(){return settled?fallback:''},get motion(){return current.getClip().name},height,radius:field?.radius,foot:field?.foot,reach:field?.reach,scale:factor,stride:(g.stride||0)*factor,dispose,show}
}
export const modelFor=async(id,options)=>createActor(await loadModel(id),{dex:id,...options})
// A restored WebGL context cannot delete objects allocated before the loss.
// Dispatch Three's dispose events while the old context is still lost. They
// detach the old renderer callbacks but keep the CPU meshes, pixels and pose
// available for the next frame, including models shared with the Pokédex.
export function releaseGraphics(...scenes){
 const resources=new Set()
 function collect(scene){
  scene.traverse(o=>{
   if(o.isInstancedMesh)resources.add(o)
   if(o.geometry)resources.add(o.geometry)
   if(o.skeleton?.boneTexture)resources.add(o.skeleton.boneTexture)
   if(o.shadow?.map)resources.add(o.shadow.map)
   if(!o.material)return
   for(const m of Array.isArray(o.material)?o.material:[o.material]){
    if(resources.has(m))continue
    resources.add(m)
    for(const v of Object.values(m))if(v?.isTexture)resources.add(v)
    for(const u of Object.values(m.uniforms||{}))if(u.value?.isTexture&&!u.value.isRenderTargetTexture)resources.add(u.value)
   }
  })
 }
 for(const scene of scenes)collect(scene)
 for(const res of resources)res.dispose()
 // An inactive model can be evicted from the cache after a later battle.
 for(const task of cache.values())task.then(g=>g.scene.traverse(o=>{
  if(!o.isMesh)return
  if(!resources.has(o.geometry))o.geometry.dispose()
  if(o.material.map&&!resources.has(o.material.map))o.material.map.dispose()
 }),()=>{})
}
export function releaseModels(keep=[]){
 if(cache.size<20)return
 clearMotions(keep)
 for(const [key,p] of cache)if(!pending.has(key)&&!keep.includes(key)){
  cache.delete(key)
  p.then(g=>g.scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose()}})).catch(()=>{})
 }
}

// The active outline uses the rig's joint matrices so it follows the silhouette
// during idle and victory poses. Width is in camera space, independent of asset units.
function outlineMaterial(){
 return new T.ShaderMaterial({
  uniforms:{thickness:{value:.02},ink:{value:new T.Color(0xffe249)}},
  depthWrite:false,side:T.BackSide,
  vertexShader:`uniform float thickness;
  #include <common>
  #include <skinning_pars_vertex>
  void main(){
   #include <beginnormal_vertex>
   #include <skinbase_vertex>
   #include <skinnormal_vertex>
   #include <begin_vertex>
   #include <skinning_vertex>
   vec3 n=normalize(normalMatrix*objectNormal);
   vec4 p=modelViewMatrix*vec4(transformed,1.);
   p.xyz+=thickness*vec3(n.xy,-.35);
   gl_Position=projectionMatrix*p;
  }`,
  fragmentShader:`uniform vec3 ink;
  void main(){
   gl_FragColor=vec4(ink,1.);
   #include <colorspace_fragment>
  }`
 })
}

