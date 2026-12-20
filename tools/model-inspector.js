// Development-only inspector. The game bundle never imports this file.
import * as T from 'three'
import {loadModel,createActor,releaseModels} from '../src/models.js'
import {fieldSetup,fieldCrown,viewerSetup,viewerFrame,viewerLens} from '../src/framing.js'
import {species} from '../src/roster.js'
import {formName} from '../src/forms.js'

const side=224
const gfx=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
gfx.setSize(side,side)
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,60)
const panel=document.createElement('canvas'),ctx=panel.getContext('2d',{willReadFrequently:true})
panel.width=panel.height=side
const lights=new T.Group()
scene.add(lights)
function light(field){
 lights.clear()
 const add=(col,p,x,y,z)=>{const l=new T.DirectionalLight(col,p);l.position.set(x,y,z);lights.add(l)}
 if(field){
  lights.add(new T.HemisphereLight(0xfffbf5,0xa4a8e7,1.67))
  add(0xfff5e1,2.17,-6,10,4);add(0xaaccff,.85,5,4,-7)
 }else{
  lights.add(new T.HemisphereLight(0xfff9ef,0xbab0ec,1.53))
  add(0xfff0db,2.46,2,4,4);add(0xffdb92,3.4,-4,3,-3);add(0x93caff,2.27,4,2,-4)
 }
}
const round=n=>Math.round(n*10000)/10000
const vector=new T.Vector3(),matrix=new T.Matrix4()
function bounds(actor){
 const box=new T.Box3()
 let radius=0,inside=true
 actor.root.updateMatrixWorld(true)
 actor.body.traverse(o=>{
  if(!o.matrixWorld.elements.every(Number.isFinite))throw Error('Non-finite rig '+o.name)
  if(!o.isMesh||!o.material.visible||o.material.opacity<.05||!o.visible)return
  if(o.isSkinnedMesh)o.skeleton.update()
  matrix.copy(o.matrixWorld)
  for(let i=0;i<o.geometry.attributes.position.count;i++){
   o.getVertexPosition(i,vector).applyMatrix4(matrix)
   box.expandByPoint(vector)
   radius=Math.max(radius,vector.x**2+vector.z**2)
   if(!Number.isFinite(vector.x+vector.y+vector.z))inside=false
  }
 })
 if(!inside||!Number.isFinite(radius)||box.isEmpty())throw Error('Empty or invalid pose')
 const {min:p,max:q}=box
 return {x0:round(p.x),y0:round(p.y),z0:round(p.z),x1:round(q.x),y1:round(q.y),z1:round(q.z),r:round(Math.sqrt(radius))}
}
function pose(a,name,frac){
 a.mixer.stopAllAction()
 const ac=a.actions[name]
 ac.reset().setLoop(T.LoopOnce,1).setEffectiveWeight(1).play()
 ac.clampWhenFinished=true
 ac.paused=true;ac.time=ac.getClip().duration*frac
 a.mixer.update(0)
}
function render(a,angle,pitch,zoom=1,offset=0,clip=null){
 camera.top=camera.right=zoom;camera.bottom=camera.left=-zoom
 camera.updateProjectionMatrix()
 camera.position.set(0,offset+Math.sin(pitch)*9,Math.cos(pitch)*9)
 camera.lookAt(0,offset,0)
 if(clip)viewerLens(camera,viewerFrame(a,angle,pitch,1,clip),1,1)
 a.root.rotation.y=angle
 gfx.render(scene,camera)
 ctx.clearRect(0,0,side,side);ctx.drawImage(gfx.domElement,0,0)
 const {data}=ctx.getImageData(0,0,side,side)
 let pixels=0,x0=side,x1=0,y0=side,y1=0,white=0,black=0
 for(let i=0;i<data.length;i+=4)if(data[i+3]>85){
  const x=(i/4)%side,y=Math.floor(i/4/side)
  pixels++;if(Math.min(data[i],data[i+1],data[i+2])>249)white++
  if(Math.max(data[i],data[i+1],data[i+2])<9)black++
  x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)
 }
 const edge=Math.min(x0,y0,side-1-x1,side-1-y1)
 if(!pixels||gfx.info.render.triangles<5)return {pixels:0,edge:-1,triangles:gfx.info.render.triangles}
 return {pixels,edge,x0,y0,x1,y1,white,black,triangles:gfx.info.render.triangles}
}

window.inspectRig=async({key,id,clips,samples,spin})=>{
 const vr=viewerSetup(key),s=species[id],u={...s},field=fieldSetup(u),g=await loadModel(key)
 const stats={id,key,name:s.name,kind:formName(key),occupancy:1,clips:{},materials:[],orbit:[],issues:[],shader:[]}
 const vrActor=createActor(g,{dex:key,...vr})
 const a=createActor(g,{dex:key,...field})
 stats.height=round(a.height);stats.scale=round(a.scale);stats.dim=a.dim.toArray().map(round)
 stats.ratio=round(vrActor.scale/a.scale)
 const frames={},save=name=>{frames[name]=panel.toDataURL().split(',')[1]}
 const issue=v=>stats.issues.push(v)
 if(!a.fit||!vrActor.fit)issue('Missing animation envelopes')
 if(Object.keys(a.actions).sort().join()!=clips.slice().sort().join())issue('Clip mismatch')
 a.body.traverse(o=>{
  if(!o.isMesh)return
  const m=o.material,t=m.map
  if(t&&!(t.image?.width&&t.image?.height))issue('Texture '+m.name)
  if(m.visible&&!t&&!m.name.match(/clearEye|BodyA01|Fire|smoke/i)&&m.name)issue('Untextured '+m.name)
  const g=o.geometry
  stats.materials.push([m.name,t?.image?.width||0,t?.image?.height||0,g.attributes.position.count,m.opacity])
  if(!o.isSkinnedMesh||!g.attributes.skinIndex||!g.attributes.skinWeight)issue('Skin '+o.name)
  const weights=g.attributes.skinWeight,j=g.attributes.skinIndex
  for(let i=0;i<weights.count;i++){
   const total=weights.getX(i)+weights.getY(i)+weights.getZ(i)+weights.getW(i)
   if(Math.abs(total-1)>.002||Math.max(j.getX(i),j.getY(i),j.getZ(i),j.getW(i))>=o.skeleton.bones.length){issue('Invalid weights '+o.name);break}
  }
 })
 scene.add(a.root)
 for(const [name,action] of Object.entries(a.actions)){
  const clip=action.getClip()
  if(!clip.duration||!clip.tracks.length||!clip.tracks.every(tr=>tr.times.every(Number.isFinite)&&tr.values.every(Number.isFinite)))issue('Bad track '+name)
  const poses=[]
  const n=name==='idle'?Math.max(12,samples):samples
  const root=a.body.getObjectByName('origin')||a.body.getObjectByName('Origin')
  for(let i=0;i<n;i++){
   pose(a,name,.999*i/(n-1))
   if(name==='run'&&(!root||Math.hypot(root.position.x,root.position.z)>.0001))issue('Horizontal run drift')
   poses.push(bounds(a))
  }
  stats.clips[name]={poses}
 }
 a.root.removeFromParent();scene.add(vrActor.root);light(false)
 for(const name of Object.keys(a.actions)){
  // Use the spread-wing phase for the two bat rigs in the contact sheet.
  pose(vrActor,name,name==='idle'?([41,42].includes(id)?.36:.07):.43)
  stats.clips[name].frame=render(vrActor,vr.angle,vr.pitch,1,0,name)
  if(stats.clips[name].frame.edge<2)issue('Cropped front '+name)
  save(name)
  if(spin>8){
   pose(vrActor,name,.86)
   stats.clips[name].side=render(vrActor,vr.angle+1.16,-.18,1,0,name)
   if(stats.clips[name].side.edge<2)issue('Cropped side '+name)
  }
 }
 for(let i=0;i<spin;i++){
  pose(vrActor,'idle',i/spin)
  stats.orbit.push(render(vrActor,vr.angle+(i%8)*Math.PI/4,i<8?vr.pitch:.9,1,0,'idle'))
  if(i===4)save('reverse')
 }
 if(stats.orbit.some(f=>f.edge<2))issue('Cropped during orbit')
 if([4,5,6,77,78,92,126,651,652,10561].includes(key)){
  vrActor.play('idle',null,true,0)
  vrActor.update(0)
  for(const seconds of [0,.28,.53]){
   vrActor.update(seconds)
   pose(vrActor,'idle',.07)
   const f=render(vrActor,vr.angle,vr.pitch,1,0,'idle')
   stats.shader.push(f)
   if(f.edge<1)issue('Effect outside frame')
   save('fx'+stats.shader.length)
  }
  if(frames.fx1===frames.fx2||frames.fx2===frames.fx3)issue('Static flame or smoke')
 }
 vrActor.dispose()
 light(true)
 scene.add(a.root)
 pose(a,'idle',.19)
 // This is the inspector's square camera, separate from the game lens.
 // Preserve the game's exact actor scale and fit the entire idle envelope
 // into the sample, including long tails behind a unit or extended wings.
 const mid=a.height/2
 const dist=Math.max(1.02,...stats.clips.idle.poses.map(p=>
  1.075*Math.hypot(Math.max(Math.abs(p.y0-mid),Math.abs(p.y1-mid)),p.r)))
 stats.fieldSpan=round(2*dist)
 const fieldRender=()=>render(a,-.68,.61,dist,mid)
 stats.full=fieldRender()
 if(stats.full.edge<1)issue('Cropped on field')
 save('field')
 if(key<=151){
  if(stats.clips.idle.poses.some(p=>p.y0<-.003))issue('Below the tile at rest')
  const margin=[]
  for(let i=0;i<8;i++){
   const angle=-.68+i*Math.PI/4,pitch=i<4?.61:1.52
   pose(a,'idle',i/8)
   const f=render(a,angle,pitch,dist,mid)
   const top=fieldCrown(a,{angle:0,pitch})
   const label=side*.5*(1-(top-mid*Math.cos(pitch))/dist)
   if(f.edge<1)issue('Clipped sample at angle '+i)
   if(!f.pixels||!Number.isFinite(label)||f.y0<label-3*Math.min(1,1.02/dist))issue('HP overlaps model at angle '+i)
   margin.push(round(f.y0-label))
  }
  stats.clearance=margin
  pose(a,'idle',.19)
 }
 a.select(true,.018)
 stats.selected=fieldRender()
 if(stats.selected.edge<1)issue('Cropped selection')
 save('selected')
 a.dispose()
 if(key<=151){
  const lit=createActor(g,{dex:key,...vr,shiny:true})
  light(false);scene.add(lit.root)
  pose(lit,'idle',[41,42].includes(id)?.36:.07)
  stats.shiny=render(lit,vr.angle,vr.pitch,1,0,'idle')
  if(stats.shiny.edge<2)issue('Cropped shiny')
  save('shiny')
  lit.dispose()
 }
 releaseModels()
 for(const [label,f] of Object.entries({...Object.fromEntries(Object.entries(stats.clips).map(([k,a])=>[k,a.frame])),...stats.orbit,full:stats.full,selected:stats.selected,shiny:stats.shiny}))if(f&&!f.pixels)issue('Invisible '+label)
 stats.memory={...gfx.info.memory}
 return {stats,frames}
}

