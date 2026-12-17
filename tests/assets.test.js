import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {ids} from '../src/roster.js'
import {fieldSetup,tileFit,viewerFrame} from '../src/framing.js'
import {fieldPoses} from '../src/field-poses.js'
import {variants} from '../src/variants.js'
import {prepareMotion} from '../src/model-motion.js'
const manifest=JSON.parse(readFileSync('assets/manifest.json'))
test('The end of a run may leak on both axes without losing a vertical bounce or an authored lunge',()=>{
 const clip=(name,...values)=>({name,tracks:[{name:'Origin.position',values}]})
 const run=clip('run',0,0,0,1,3,-2,3,0,-4)
 const cast=clip('cast',3,0,-4,3,.7,-4,3,0,-4)
 const hit=clip('hit',3,1,-4)
 const melee=clip('melee',3,.2,-4,1,2,-3,0,0,0)
 const rest=clip('rest',.15,.2,-4)
 const idle={name:'idle',tracks:[]}
 const g={animations:[run,cast,hit,melee,rest,idle]}
 prepareMotion(g,122)
 assert.equal(g.stride,5)
 assert.deepEqual(run.tracks[0].values,[0,0,0,0,3,0,0,0,0])
 assert.deepEqual(cast.tracks[0].values,[0,0,0,0,.7,0,0,0,0])
 assert.deepEqual(hit.tracks[0].values,[0,1,0])
 assert.deepEqual(melee.tracks[0].values,[3,.2,-4,1,2,-3,0,0,0])
 assert.deepEqual(rest.tracks[0].values,[.15,.2,-4])
 assert.deepEqual(idle.tracks,[])
})
test('A flight or swimming height adjustment preserves its own motion when the run offset is removed',()=>{
 const waist=(...values)=>({name:'Waist.position',values})
 for(const id of [16,21,118,11801]){
  const run=waist(1,6,3,2,10,-2),rest=waist(7,0,2,2,2,-5)
  const position={name:'origin.position',values:[-2,3,0]}
  const idle=waist(0,4,0,0,6,0)
  const g={animations:[
   {name:'idle',tracks:[idle]},
   {name:'run',tracks:[run,{name:'origin.position',values:[0,0,0,-2,1,0]}]},
   {name:'rest',tracks:[rest,position]}
  ]}
  prepareMotion(g,id)
  assert.equal(g.stride,2)
  assert.deepEqual(position.values,[0,3,0])
  assert.deepEqual(run.values,[1,3,3,2,7,-2])
  assert.deepEqual(rest.values,[7,4,2,2,6,-5])
  assert.deepEqual(idle.values,[0,4,0,0,6,0])
 }
 const idle=waist(0,1,0),still={animations:[{name:'idle',tracks:[idle]}]}
 prepareMotion(still,118)
 assert.deepEqual(idle.values,[0,1,0])
 assert.equal(still.stride,undefined)
})
test('Every manifest record resolves to a skinned GLB with working animation targets',()=>{
 for(const [id,m] of Object.entries(manifest)){
  assert.ok(ids.includes(m.dex))
  const raw=readFileSync(m.path,'utf8')
  assert.equal(raw.length,m.bytes)
  const pack=/^window\.__fieldModel\((\d+),"([A-Za-z0-9+/=]+)"\);$/.exec(raw)
  assert.ok(pack,id)
  assert.equal(pack[1],id)
  const glb=gunzipSync(Buffer.from(pack[2],'base64'))
  assert.equal(glb.toString('ascii',0,4),'glTF')
  assert.equal(glb.readUInt32LE(4),2)
  assert.equal(glb.readUInt32LE(8),glb.length)
  const off=20+glb.readUInt32LE(12)
  const j=JSON.parse(glb.toString('utf8',20,off))
  assert.equal(j.extras.dex,m.dex)
  const fit=j.scenes[0].extras?.fit
  assert.ok(fit?.factor>0&&fit.field.length===7&&fit.field.every(Number.isFinite),id+' field calibration')
  assert.deepEqual(Object.keys(fit.motion).sort(),Object.keys(m.clips).sort())
  for(const [name,h] of Object.entries(fit.motion)){
   assert.ok(h.length===27&&h.every(Number.isFinite))
   const source=/^pm(\d{4})_/.exec(m.clips[name])
   if(source)assert.equal(Number(source[1]),m.dex,'Action assigned to wrong species '+id)
   const data=j.animations.find(a=>a.name===name)
   assert.ok(data.samplers.some(s=>j.accessors[s.input].max[0]>0),id+' static '+name)
  }
  if(+id>151)assert.deepEqual(variants[id],[m.dex,Object.keys(m.clips)])
  else for(const boss of [false,true]){
   const opts=fieldSetup({id:+id,boss})
   const pose=fieldPoses[id]?.fit||fit
   const tile=tileFit(pose,opts)
   assert.ok(tile.height>=.3&&tile.height<=2.16,id+' height '+tile.height)
   assert.ok(tile.radius>0&&tile.radius<1.45&&tile.reach>=tile.radius&&tile.reach<2.25,id+' reach '+tile.reach)
   assert.ok(tile.foot>0&&tile.foot<1.4,id+' stance '+tile.foot)
   assert.ok(Math.abs(tile.height-(pose.field[3]-pose.field[1])*tile.factor/pose.factor)<.0001)
   assert.ok(Math.abs(tile.y+pose.field[1]*tile.factor/pose.factor-.006)<.0001)
  }
  assert.equal(j.skins[0].joints.length,m.rig);assert.ok(m.rig>4)
  assert.equal(j.buffers[0].byteLength,glb.length-off-8)
  assert.ok(j.images?.length>=1,'Textures '+id)
  assert.ok(j.images.every(im=>!im.uri&&im.bufferView!=null),'External dependency '+id)
  for(const v of j.bufferViews)assert.ok((v.byteOffset||0)+v.byteLength<=j.buffers[0].byteLength)
  assert.equal(m.triangles,j.meshes[0].primitives.reduce((n,p)=>n+j.accessors[p.indices].count/3,0))
  for(const p of j.meshes[0].primitives){
   const a=p.attributes
   for(const k of ['POSITION','NORMAL','TEXCOORD_0','JOINTS_0','WEIGHTS_0'])assert.equal(j.accessors[a[k]].count,j.accessors[a.POSITION].count)
   assert.ok(j.accessors[p.indices].count%3===0)
   assert.equal(p.extras?.distantIndices,undefined,'Extra mesh in '+id)
   const ac=j.accessors[p.indices],v=j.bufferViews[ac.bufferView]
   assert.equal(ac.componentType,5123)
   assert.ok(ac.count>0&&ac.count*2<=v.byteLength)
   let maxIndex=0
   const start=off+8+(v.byteOffset||0)+(ac.byteOffset||0)
   for(let i=0;i<ac.count;i++)maxIndex=Math.max(maxIndex,glb.readUInt16LE(start+i*2))
   assert.ok(maxIndex<j.accessors[a.POSITION].count)
  }
  assert.ok(j.animations.some(a=>a.name==='idle'),'Idle '+id)
  for(const a of j.animations)for(const ch of a.channels){
   assert.ok(j.nodes[ch.target.node])
   const samp=a.samplers[ch.sampler]
   assert.equal(j.accessors[samp.input].count,j.accessors[samp.output].count)
  }
 }
})
test('The core game has 151 base models and all required actions apart from the two marked damage fallbacks',()=>{
 assert.equal(Object.keys(manifest).length,244)
 const lacking=[],substitutions=[]
 for(const i of ids){
  const m=manifest[i];assert.equal(m.dex,i)
  for(const key of ['idle','run','melee','cast','hit','faint','victory'])if(!m.clips[key])lacking.push([i,key])
  if(m.clips.hit===m.clips.faint)substitutions.push(i)
  if(m.variants)for(const n of m.variants)assert.equal(manifest[n].dex,i)
 }
 assert.deepEqual(lacking,[])
 assert.deepEqual(substitutions,[14,140])
})
test('Viewer keeps every recorded motion inside the frame at neutral zoom, even after a tilt or spin',()=>{
 for(const m of Object.values(manifest)){
  const glb=gunzipSync(Buffer.from(readFileSync(m.path,'utf8').split('"')[1],'base64'))
  const fit=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12))).scenes[0].extras.fit
  const a={fit,scale:fit.factor,show:{position:{x:0,y:0,z:0}}}
  for(const [clip,h] of Object.entries(fit.motion)){
   // Check the known support planes, not just a finite camera position.
   for(const aspect of [.7,1,1.86]){
    for(const [yaw,pitch,H,V] of [[0,0,1,3],[Math.PI/2,0,9,3],[0,Math.PI/2,1,-9],[Math.PI,0,-1,3]]){
     const {x,y,half}=viewerFrame(a,yaw,pitch,aspect,clip)
     assert.ok(Number.isFinite(half)&&half>0)
     assert.ok(x+half*aspect>=h[13+H]&&x-half*aspect<=-h[13-H])
     assert.ok(y+half>=h[13+V]&&y-half<=-h[13-V])
    }
   }
  }
 }
})

