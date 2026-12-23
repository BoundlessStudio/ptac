// Check every supplied battle clip through the same Three.js loader used
// to bake the Pokédex camera. Test run -> clip transitions as well as the
// anchor at each key. Moving attack roots are valid if they come home.
import {readFileSync} from 'node:fs'
import {publicFiles} from '../tools/server.mjs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {AnimationMixer,LoopOnce} from 'three'
import {rig,measureRig} from '../tools/rig-envelope.mjs'
import {fieldSetup,tileFit} from '../src/framing.js'
import {ids} from '../src/roster.js'
import {variants} from '../src/variants.js'

const models=JSON.parse(readFileSync('assets/manifest.json'))
const web=process.argv.includes('--hosted')
let clips=0,frames=0,lunges=0,repaired=0,maxBoundsError=0
const offline=path=>Buffer.from(readFileSync(path,'utf8').split('"')[1],'base64')
const corrected=new Map(),repairs=new Map(),stationary=[]
// The packaged builds only expose the playable base roster. Test the
// additional source clips here, without shipping or unlocking the models.
const keys=web?ids:Object.keys(models).map(Number)
if(!web)assert.deepEqual(keys,[...ids,...Object.keys(variants).map(Number)])
const base={clips:0,frames:0,lunges:0}
// In the supplied set only two attack clips have intentional excursions.
// Pin the affected species too, so losing a lunge cannot mask a new drift.
const authored={
 melee:[1,9,27,28,37,38,43,56,58,91,92,103,106,116,117,132,136,137,144,146,150,
  2811,3811,5841,5941,7411,10041,10141,14531,14631,1281251,1281351],
 cast:[91,92,116,117,137,144,146,7411,14631]
}
for(const id of keys){
 const model=models[id],path=model.path
 const packed=web?readFileSync(publicFiles((process.env.TACTICS_SITE_DIR||'sites/legends-of-the-wild')+'/dist')+'/'+path.replace('.js','.bin')):
  offline(path)
 const glb=gunzipSync(packed),end=20+glb.readUInt32LE(12)
 const data=JSON.parse(glb.subarray(20,end)),buf=glb.subarray(end+8)
 const g=await rig(data,buf,id),mixer=new AnimationMixer(g.scene)
 const origin=g.scene.getObjectByName('Origin')||g.scene.getObjectByName('origin')
 const scale=tileFit(g.scene.userData.fit,fieldSetup({id:model.dex})).factor
 const run=g.animations.find(clip=>clip.name==='run')
 const from=run||g.animations.find(c=>c.name==='idle')
 if(!run)stationary.push(id)
 assert.ok(origin&&from&&Number.isFinite(scale)&&scale>0,'missing anchor or fit for #'+id)
 if(run)assert.ok(g.stride>0,'missing stride for #'+id)
 assert.deepEqual(g.animations.map(a=>a.name).sort(),Object.keys(model.clips).sort())
 const displacement=()=>scale*Math.hypot(origin.position.x,origin.position.z)
 for(const clip of g.animations){
  const key='#'+id+' '+clip.name
  const action=mixer.clipAction(clip).setLoop(LoopOnce,1)
  action.clampWhenFinished=true
  const start=mixer.clipAction(from).reset().setLoop(LoopOnce,1).play()
  start.clampWhenFinished=true
  mixer.update(from.duration)
  assert.ok(displacement()<1e-5,key+' '+from.name+' ended off tile')
  if(clip!==from){
   action.reset().play().crossFadeFrom(start,.09,false)
   mixer.update(.045)
   assert.ok(displacement()<1e-4,key+' jumps during blend')
  }
  mixer.stopAllAction()
  action.reset().play()
  const times=new Set([0,clip.duration])
  for(const track of clip.tracks)for(const time of track.times)times.add(time)
  let peak=0,previous=0
  for(const t of [...times].sort((a,b)=>a-b)){
   mixer.update(t-previous)
   previous=t
   const shift=displacement()
   assert.ok(Number.isFinite(shift),key+' invalid displacement')
   if(clip===run||t===0||t===clip.duration)assert.ok(shift<1e-5,key+' is '+shift+' tiles off at '+t+' seconds')
   peak=Math.max(peak,shift)
   frames++
  }
  if(authored[clip.name]?.includes(id)){
   assert.ok(peak>.0001&&peak<1,key+' lunge exceeds a tile or was flattened ('+peak+')')
   lunges++
  }else assert.ok(peak<1e-5,key+' unplanned movement of '+peak+' tiles')
  const raw=data.animations.find(c=>c.name===clip.name)
  const target=raw.channels.find(k=>k.target.path==='translation'&&/^origin$/i.test(data.nodes[k.target.node].name))
  if(target){
   const a=data.accessors[raw.samplers[target.sampler].output],view=data.bufferViews[a.bufferView]
   const off=(view.byteOffset||0)+(a.byteOffset||0)
   const values=clip.tracks.find(t=>/^origin\.position$/i.test(t.name)).values
   let changed=false
   for(let i=0;i<values.length;i++){
    const value=buf.readFloatLE(off+i*4)
    if(value===values[i])continue
    assert.notEqual(i%3,1,key+' changed vertical motion')
    if(clip===run)continue
    assert.equal(a.count,1,key+' removed an authored curve')
    assert.equal(Math.abs(value),g.stride,key+' removed a different offset')
    changed=true
   }
   if(changed){
    corrected.set(id,+(g.stride*scale).toFixed(3))
    if(!repairs.has(id))repairs.set(id,[])
    repairs.get(id).push(clip.name)
    repaired++
   }
  }
  mixer.stopAllAction()
  clips++
 }
 if(id===151)Object.assign(base,{clips,frames,lunges})
 mixer.uncacheRoot(g.scene)
 if(corrected.has(id)){
  // The cached bounds must fit the corrected mesh, or the Pokédex will
  // zoom and pan towards the old run endpoint even with a fixed skeleton.
  const {fit}=await measureRig(data,buf,id)
  const stored=g.scene.userData.fit
  if(!web)assert.deepEqual(fit,stored,'stale clip framing for #'+id)
  else{
   // The hosted GLB keeps the exact original metadata and packs joint
   // rotations into normalized 16-bit values. Compare remeasured bounds
   // in tile coordinates, since each measurement has its own fit factor.
   const source=gunzipSync(offline(path))
   const original=JSON.parse(source.subarray(20,20+source.readUInt32LE(12)))
   assert.deepEqual(stored,original.scenes[0].extras.fit)
   assert.deepEqual(Object.keys(fit.motion),Object.keys(stored.motion))
   for(const [name,directions] of Object.entries(fit.motion)){
    assert.equal(directions.length,stored.motion[name].length)
    for(const [i,d] of directions.entries()){
     const error=scale*Math.abs(d/fit.factor-stored.motion[name][i]/stored.factor)
     assert.ok(error<.00025,'#'+id+' '+name+' camera bounds off by '+error+' tiles')
     maxBoundsError=Math.max(maxBoundsError,error)
    }
   }
  }
 }
}
assert.equal(ids.length,151)
assert.deepEqual(base,{clips:1161,frames:43806,lunges:28})
assert.equal(keys.length,web?151:244)
assert.equal(clips,web?1161:1840)
assert.equal(frames,web?43806:73948)
assert.equal(lunges,web?28:41)
assert.deepEqual(stationary,web?[]:[381,681,981,1281,1901,2001,2581,5281,6881,9481,9981,13181,13381,14381])
assert.deepEqual([...corrected.keys()],[13,122])
for(const clips of repairs.values())assert.deepEqual(clips.sort(),['cast','faint','hit','melee','rest','victory'])
assert.equal(repaired,12)
if(web)console.log('Largest hosted camera bound difference in tiles',maxBoundsError)
if(!web)console.log('Playable roster',base,'plus',keys.length-ids.length,'locked models with',clips-base.clips,'clips')
console.log(web?'Site':'Local library',keys.length,'models',clips,'clips',frames,'frames',lunges,'lunges retained',repaired,'residual offsets cleared',Object.fromEntries(corrected))
