// Bake a small support map for each motion. A projected bound can then be
// computed at any camera angle without CPU skinning during gameplay.
import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {prepareMotion} from '../src/model-motion.js'
import {floatsAtRest} from '../src/framing.js'

const word=n=>{const b=Buffer.alloc(4);b.writeUInt32LE(n);return b}
export function encodeGLB(j,buffer){
 const meta=Buffer.from(JSON.stringify(j),'utf8'),pad=Buffer.alloc((4-meta.length%4)%4,32)
 const length=meta.length+pad.length
 return Buffer.concat([Buffer.from('glTF'),word(2),word(28+length+buffer.length),word(length),Buffer.from('JSON'),meta,pad,word(buffer.length),Buffer.from('BIN\0'),buffer])
}
const include=m=>!['Yuka','clearEye'].includes(m.name)&&m.pbrMetallicRoughness?.baseColorFactor?.[3]!==.03
export async function rig(j,buf,key){
 const d={...j,images:[],textures:[],materials:[],samplers:[],meshes:j.meshes.map(m=>({...m,
  primitives:m.primitives.filter(p=>include(j.materials[p.material])).map(({material,...p})=>p)}))}
 const file=encodeGLB(d,buf)
 const g=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),'')
 prepareMotion(g,key)
 return g
}
// Indices are the 26 neighbours of the centre of a 3 × 3 × 3 cube.
function extend(max,x,y,z){
 const pair=(i,d)=>{
  if(d>max[13+i])max[13+i]=d
  if(-d>max[13-i])max[13-i]=-d
 }
 pair(1,x);pair(2,y-x);pair(3,y);pair(4,y+x)
 pair(5,z-y-x);pair(6,z-y);pair(7,z-y+x)
 pair(8,z-x);pair(9,z);pair(10,z+x)
 pair(11,z+y-x);pair(12,z+y);pair(13,z+y+x)
}
function contactVertices(meshes){
 const result=[]
 for(const mesh of meshes){
  const {skinIndex,skinWeight}=mesh.geometry.attributes
  const joints=mesh.skeleton.bones.map(b=>/foot|toe|ankle|paw/i.test(b.name))
  for(let v=0;v<skinIndex.count;v++){
   let weight=0
   for(let i=0;i<4;i++)if(joints[skinIndex.getComponent(v,i)])weight+=skinWeight.getComponent(v,i)
   result.push(weight>.31)
  }
 }
 return result
}
function fieldExtents(key,sample,contact){
 const fly=floatsAtRest({id:key})
 const n=sample.length/3
 const x=new Float32Array(n),y=new Float32Array(n),z=new Float32Array(n)
 for(let i=0;i<n;i++){x[i]=sample[i*3];y[i]=sample[i*3+1];z[i]=sample[i*3+2]}
 x.sort();y.sort();z.sort()
 const mid=(array,p)=>(array[Math.floor(p*n)]+array[n-1-Math.floor(p*n)])/2
 // The origin of a long tail is a poor pivot for turning. Keep the main
 // body over its ring, with a little clearance for the widest extremes.
 let floor=y[0],top=y[n-1],cx=.6*mid(x,.13)+.4*mid(x,.018),cz=.6*mid(z,.13)+.4*mid(z,.018)
 const heights=top-floor
 let fx0=Infinity,fx1=-Infinity,fz0=Infinity,fz1=-Infinity
 const feet=floor+.12*(top-floor)
 // Count actual foot joints where present. A low tail is not a foot.
 let planted=false
 for(let i=0;i<n;i++)if(contact[i%contact.length]&&sample[i*3+1]<=feet){planted=true;break}
 const grounded=i=>sample[i*3+1]<=feet&&(!planted||contact[i%contact.length])
 for(let i=0;i<sample.length;i+=3)if(grounded(i/3)){
  fx0=Math.min(fx0,sample[i]);fx1=Math.max(fx1,sample[i])
  fz0=Math.min(fz0,sample[i+2]);fz1=Math.max(fz1,sample[i+2])
 }
 if(!fly){
  const clamp=(d,b)=>Math.max(-b,Math.min(d,b))
  cx+=clamp((fx0+fx1)/2-cx,heights*.17)*.57
  cz+=clamp((fz0+fz1)/2-cz,heights*.17)*.57
 }
 let base=0
 const r=new Float32Array(n)
 for(let i=0;i<n;i++){
  r[i]=Math.hypot(sample[i*3]-cx,sample[i*3+2]-cz)
  if(grounded(i))base=Math.max(base,r[i])
 }
 r.sort()
 if(!planted)base=Math.min(base,r[Math.floor(.94*n)])
 return [cx,floor,cz,top,base,r[Math.floor(.94*n)],r[n-1]]
}
// Keep low limbs clear of a higher adjacent tile. Each slice includes the
// complete triangles which cross its upper surface, even on a sparse rig.
// Sixteen directions let the field choose an idle stance without posing
// the skeleton again. Values are relative to the planted foot pivot.
function ledgeProfile(meshes,points,field,verts){
 const [cx,bottom,cz,top]=field
 const angles=16,tiers=12,stride=verts*3
 const sx=Array.from({length:angles},(_,k)=>Math.sin(k*2*Math.PI/angles))
 const sz=Array.from({length:angles},(_,k)=>Math.cos(k*2*Math.PI/angles))
 const table=Array(angles*tiers).fill(-Infinity)
 const triangles=[]
 let start=0
 for(const mesh of meshes){
  for(const i of mesh.geometry.index.array)triangles.push(start+i)
  start+=mesh.geometry.attributes.position.count
 }
 const cut=new Uint8Array(verts)
 for(let base=0;base<points.length;base+=stride){
  cut.fill(tiers-1)
  for(let j=0;j<triangles.length;j+=3){
   const a=triangles[j],b=triangles[j+1],c=triangles[j+2]
   const y=Math.min(points[base+3*a+1],points[base+3*b+1],points[base+3*c+1])
   const band=Math.max(0,Math.floor((y-bottom)/(top-bottom)*tiers))
   if(band<cut[a])cut[a]=band
   if(band<cut[b])cut[b]=band
   if(band<cut[c])cut[c]=band
  }
  for(let i=0;i<verts;i++){
   const j=base+3*i,x=points[j]-cx,z=points[j+2]-cz,row=cut[i]*angles
   for(let k=0;k<angles;k++){
    const d=x*sx[k]+z*sz[k]
    if(d>table[row+k])table[row+k]=d
   }
  }
 }
 for(let i=angles;i<table.length;i++)table[i]=Math.max(table[i],table[i-angles])
 if(!table.every(Number.isFinite))throw Error('Incomplete ledge profile')
 return table
}
// Fast wing beats, coils and leaf tips extend farthest between keys in
// these idle clips. Sample the interpolated skinned surface at subframes.
const subframes=new Map([[22,5],[24,5],[34,6],[41,24],[42,24],[49,5],[69,5],[118,5],[129,5],[130,6],[142,5]])
export async function measureRig(j,buf,key,prepare){
 const g=await rig(j,buf,key)
 prepare?.(g)
 const mixer=new T.AnimationMixer(g.scene)
 const meshes=[],vec=new T.Vector3(),motion={}
 let field,profile,n=0,verts=0
 g.scene.traverse(o=>{if(o.isMesh){meshes.push(o);verts+=o.geometry.attributes.position.count}})
 const primitives=j.meshes[0].primitives.filter(p=>include(j.materials[p.material]))
 if(primitives.length!==meshes.length)throw Error('Missing primitives for '+key)
 for(const [i,mesh] of meshes.entries()){
  const pos=primitives[i].attributes.POSITION
  if(j.accessors[pos].count!==mesh.geometry.attributes.position.count)throw Error('Mesh order changed '+key)
 }
 for(const clip of g.animations){
  const {duration,name}=clip
  if(!(duration>0)||!Number.isFinite(duration))throw Error(key+' has no duration for '+name)
  const a=mixer.clipAction(clip)
  a.reset().setLoop(T.LoopOnce,1).play()
  a.clampWhenFinished=true;a.paused=true
  const count=Math.max(17,...clip.tracks.map(t=>t.times.length))
  const steps=name==='idle'?1+Math.max(32,count-1)*(subframes.get(key)||1):count
  const samples=name==='idle'?new Float32Array(steps*verts*3):null
  const h=motion[name]=Array(27).fill(-Infinity)
  h[13]=0
  let write=0
  for(let i=0;i<steps;i++){
   a.time=duration*i/(steps-1)
   mixer.update(0);g.scene.updateMatrixWorld(true)
   for(const mesh of meshes){
    mesh.skeleton.update()
    for(let v=0;v<mesh.geometry.attributes.position.count;v++){
     mesh.getVertexPosition(v,vec).applyMatrix4(mesh.matrixWorld)
     extend(h,vec.x,vec.y,vec.z)
     if(samples){vec.toArray(samples,write);write+=3}
    }
   }
   n++
  }
  if(!h.every(Number.isFinite))throw Error('Bad animated bounds '+key+' '+name)
  if(samples){
   field=fieldExtents(key,samples,contactVertices(meshes))
   if(key<=151)profile=ledgeProfile(meshes,samples,field,verts)
  }
  a.stop()
 }
 mixer.uncacheRoot(g.scene)
 for(const m of meshes){m.skeleton.dispose();m.material.dispose();m.geometry.dispose()}
 const factor=10000/Math.max(field[3]-field[1],field[6])
 const motionBounds={}
 for(const [name,h] of Object.entries(motion))motionBounds[name]=h.map(x=>Math.ceil(x*factor))
 const fit={factor,field:field.map(x=>Math.round(x*factor)),motion:motionBounds}
 if(profile)fit.rim=profile.map(x=>Math.ceil(x*factor))
 return {fit,n}
}

