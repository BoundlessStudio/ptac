// Evaluate the real skin after attaching the new, independently loaded
// tracks. The sampler includes the start, end and every authored frame.
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {gunzipSync} from 'node:zlib'
import {AnimationMixer,LoopOnce,Vector3} from 'three'
import {biteAnchors} from '../src/berry-anchors.js'
import {plantBlend} from '../src/pose-contact.js'
import {fieldIdle} from '../src/field-motion.js'
import {fieldPoses} from '../src/field-poses.js'
import {fieldSetup,tileFit} from '../src/framing.js'
import {decodeMotions} from '../src/motion-library.js'
import {rig} from '../tools/rig-envelope.mjs'
import {publicFiles} from '../tools/server.mjs'
const records=JSON.parse(read('tools/action-sources.json'))
const deep=process.argv.includes('--deep')
const inspect=process.argv.includes('--inspect')
const web=process.argv.includes('--hosted')
const base=web?publicFiles((process.env.TACTICS_SITE_DIR||'.work/kanto/candidate')+'/dist')+'/':''
const models=JSON.parse(read(base+'assets/manifest.json'))
const bytes=file=>web?read(base+file.replace('.js','.bin')):Buffer.from(read(file,'utf8').split('"')[1],'base64')
const results=[],bad=[]
const stats={attachments:0,visibility:0,models:0,clips:0,frames:0,samples:0,bindings:0,blends:0,contacts:0,vertices:0,bytes:0,motions:{}}
const V=new Vector3()
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
const mag=p=>Math.hypot(p.x,p.z)
function scan(meshes,fit,full){
 let lo=Infinity,hi=-Infinity,reach=0,x=0,y=0,z=0,count=0
 let left=Infinity,right=-Infinity,back=Infinity,forward=-Infinity
 for(const m of meshes){
  const n=m.geometry.attributes.position.count
  const step=full?1:Math.max(1,Math.floor(n/160))
  for(let i=0;i<n;i+=step){
   m.getVertexPosition(i,V).applyMatrix4(m.matrixWorld).multiplyScalar(fit.factor)
   V.x+=fit.x;V.y+=fit.y;V.z+=fit.z
   lo=Math.min(lo,V.y)
   hi=Math.max(hi,V.y)
   reach=Math.max(reach,V.x*V.x+V.z*V.z)
   left=Math.min(V.x,left);right=Math.max(V.x,right);back=Math.min(V.z,back);forward=Math.max(V.z,forward)
   x+=V.x;y+=V.y;z+=V.z;count++
  }
 }
 stats.vertices+=count
 return {lo,hi,reach:Math.sqrt(reach),x:x/count,y:y/count,z:z/count,cx:(left+right)/2,cz:(back+forward)/2}
}
const list=process.argv.slice(2).filter(k=>/^\d+$/.test(k)).map(Number)
const ids=list.length?list:Array.from({length:151},(_,i)=>i+1)
for(const id of ids){
 const record=records[id],archive=bytes(record.file)
 const doc=gunzipSync(bytes(models[id].path)),end=20+doc.readUInt32LE(12)
 const data=JSON.parse(doc.subarray(20,end)),g=await rig(data,doc.subarray(end+8),id)
 const binary=gunzipSync(archive)
 const [,,,header]=JSON.parse(binary.subarray(4,4+binary.readUInt32LE()))
 const clips=decodeMotions(id,binary)
 assert.equal(archive.length,record.bytes)
 assert.deepEqual(clips.map(c=>c.name),Object.keys(record.sources))
 const fit=tileFit(fieldPoses[id]?.fit||g.scene.userData.fit,fieldSetup({id}))
 const mixer=new AnimationMixer(g.scene)
 const origin=g.scene.getObjectByName('Origin')||g.scene.getObjectByName('origin')
 const walk=g.animations.find(c=>c.name==='run'),idle=fieldIdle(g.animations.find(c=>c.name==='idle'),fieldPoses[id]?.rotations)
 const meshes=[]
 g.scene.traverse(m=>{if(m.isSkinnedMesh)meshes.push(m)})
 assert.ok(meshes.length)
 const action=clip=>{
  const a=mixer.clipAction(clip).setLoop(LoopOnce,1)
  a.clampWhenFinished=true
  return a.reset().play()
 }
 const pose=(a,time,full=false)=>{
  a.paused=false;a.time=time;mixer.update(0)
  g.scene.updateMatrixWorld(true)
  assert.ok(mag(origin.position)*fit.factor<1e-5,id+' root displacement')
  const r=scan(meshes,fit,full)
  assert.ok(Object.values(r).every(Number.isFinite),id+' invalid pose')
  return r
 }
 const plant=plantBlend(g.scene,meshes,fit)
 const rest=pose(action(idle),0,deep)
 const [joint,...offset]=biteAnchors[id]
 const mouth=g.scene.getObjectByName(joint)
 assert.ok(mouth?.isBone&&offset.length===3&&offset.every(Number.isFinite),'#'+id+' bite socket')
 stats.attachments++
 const hidden=id===1?['left_feeler_01','right_feeler_01']:
  [16,17,18,21].includes(id)?['LArm','RArm']:id===92?['tongue_01']:[]
 const stowed=hidden.map(name=>{
  const bone=g.scene.getObjectByName(name)
  const scale=bone.scale.clone()
  assert.ok(scale.toArray().every(x=>x>0&&x<.2),id+' idle '+name)
  return {bone,scale}
 })
 mixer.stopAllAction()
 stats.models++;stats.bytes+=archive.length
 for(const [i,clip]of clips.entries()){
  const label=clip.name,key=id+' '+label
  const count=header[i][2]
  assert.ok(clip.validate()&&clip.duration>0,key)
  assert.ok(record.sources[label].startsWith('pm'+String(id).padStart(4,'0')+'_00_'),key)
  for(const track of clip.tracks){
   const node=g.scene.getObjectByName(track.name.split('.')[0])
   assert.ok(node?.isBone,key+' '+track.name+' must bind to a bone')
   stats.bindings++
  }
  // Both directions, in-place and running. A midpoint can be much
  // lower than either pose (notably Pikachu's ears when lying down).
  let blend=Infinity,maxLift=0
  for(const [first,second] of [[walk,clip],[idle,clip],[clip,idle]]){
   const from=action(first)
   from.time=first.duration*.86;mixer.update(0)
   action(second).crossFadeFrom(from,.12,false)
   for(const slice of [.024,.024,.012,.012,.024,.024]){
    mixer.update(slice)
    const lift=plant(true,slice)
    maxLift=Math.max(maxLift,lift)
    g.scene.updateMatrixWorld(true)
    blend=Math.min(blend,scan(meshes,fit,deep).lo)
    assert.ok(mag(origin.position)*fit.factor<1e-5,key+' blend displacement')
    stats.contacts++
   }
   plant(false,1)
   assert.equal(g.scene.position.y,0)
   mixer.stopAllAction()
   stats.blends++
  }
  const a=action(clip)
  let min=Infinity,max=-Infinity,high=0,reach=0,off=0,step=0,first,last
  const stride=deep?2:1
  const total=(count-1)*stride
  for(let j=0;j<=total;j++){
   const r=pose(a,clip.duration*j/total,deep)
   for(const {bone,scale} of stowed){
    if(id===92&&(label==='eat'||label==='strike'))continue
    assert.ok(gap(scale,bone.scale)<.0001,key+' second mesh showing at '+j+' '+bone.name)
    stats.visibility++
   }
   if(!j)first=r
   if(j&&j%stride===0)step=Math.max(step,gap(last,r))
   stats.samples++
   min=Math.min(min,r.lo);max=Math.max(max,r.lo)
   high=Math.max(high,r.hi);reach=Math.max(reach,r.reach)
   // Electrode rolls. Its denser face vertices rotate around its center.
   off=Math.max(off,id===101?Math.hypot(r.cx-rest.cx,r.cz-rest.cz):Math.hypot(r.x-rest.x,r.z-rest.z))
   if(j%stride===0){last=r;stats.frames++}
  }
  // Full skin at the contact extremes, including very thin geometry.
  const extremes=[0,.25,.5,.75,1].map(t=>pose(a,clip.duration*t,true))
  min=Math.min(min,...extremes.map(r=>r.lo))
  high=Math.max(high,...extremes.map(r=>r.hi))
  reach=Math.max(reach,...extremes.map(r=>r.reach))
  a.paused=false
  const back=action(idle).crossFadeFrom(a,.12,false)
  mixer.update(.06)
  assert.ok(mag(origin.position)*fit.factor<1e-5,key+' return blend')
  mixer.update(.2)
  assert.ok(back.isRunning()||back.paused,key+' return action')
  assert.ok(mag(origin.position)*fit.factor<1e-5,key+' return to idle')
  stats.blends++
  mixer.stopAllAction()
  const row={id,label,height:fit.height,min,max,high,reach,radius:fit.reach,off,step,seam:gap(first,last),blend,maxLift}
  results.push(row)
  stats.clips++
  stats.motions[label]=(stats.motions[label]||0)+1
  // An airborne water cycle can pass the ordinary reach and floor checks.
  const dry=(label==='paddle'||label==='swim')&&min>.08
  if(dry||blend<-.09||min<-.14||off>.7||step>.5||high>fit.height*2.2+.16||reach>Math.max(fit.reach*1.9,1.5))bad.push(row)
 }
 if(id%10===0)console.log('Skinned',stats.models,stats.clips,'clips',stats.frames,'frames',bad.length,'flags')
}
mkdirSync('.work/actions',{recursive:true})
write('.work/actions/poses'+(web?'-site':list.length?'-some':'')+(deep?'-deep':'')+'.json',JSON.stringify({stats,results,bad},(k,v)=>typeof v==='number'?Math.round(v*10000)/10000:v))
console.log(stats)
if(!inspect)assert.deepEqual(bad.map(r=>r.id+' '+r.label),[])
