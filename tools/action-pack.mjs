// Build optional motions against the exact shipped bone list. All field
// travel belongs to the board. Do not bake a second translation into the gait.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {strict as assert} from 'node:assert'
import {decodeMotions,extraNames} from '../src/motion-library.js'
import {fieldSetup,tileFit} from '../src/framing.js'
import {Quaternion} from 'three'
import {fieldPoses} from '../src/field-poses.js'
import {motionAdjustments} from './action-fixes.mjs'
const raw='.work/actions/',out='assets/motions/'
mkdirSync(out,{recursive:true})
const json=f=>JSON.parse(readFileSync(f,'utf8')),models=json('assets/manifest.json')
const subset=process.argv.slice(2).map(Number)
const catalog=subset.length?json('tools/action-sources.json'):{}
const types=['translation','rotation','scale']
const dot=(v,w)=>v.reduce((n,x,i)=>n+x*w[i],0)
const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
const normalize=a=>{const n=Math.hypot(...a);return a.map(x=>x/n)}
// Keep a key whenever interpolation would move a joint visibly. Measure
// distance in tiles after the individual species' actual scale is applied.
function reduce(values,epsilon,rotation){
 const error=rotation?(a,b)=>Math.sqrt(Math.max(0,2-2*Math.abs(dot(a,b)))):distance
 const last=values.length-1
 if(values.every(v=>error(values[0],v)<epsilon*.15))return [0]
 const kept=[0]
 function between(a,b){
  if(a+1>=b)return
  const x=values[a],y=values[b]
  const angle=rotation?Math.acos(Math.max(-1,Math.min(1,dot(x,y)))):0
  if(angle>1.55){
   const at=(a+b)>>1
   between(a,at);kept.push(at);between(at,b)
   return
  }
  let worst=epsilon,index
  for(let i=a+1;i<b;i++){
   const t=(i-a)/(b-a)
   const u=angle>.001?Math.sin(angle*(1-t))/Math.sin(angle):1-t
   const v=angle>.001?Math.sin(angle*t)/Math.sin(angle):t
   let sample=x.map((q,j)=>q*u+y[j]*v)
   if(rotation)sample=normalize(sample)
   const delta=error(sample,values[i])
   if(delta>worst){worst=delta;index=i}
  }
  if(index!=null){between(a,index);kept.push(index);between(index,b)}
 }
 between(0,last)
 kept.push(last)
 return kept
}
// These rigs model two alternate shapes on the same skeleton. Blender
// leaves the stowed joints at unit scale on actions without visibility
// keys. Match the existing GLB idle scale for this set of ground motions.
function tuckedScales(id,base,doc){
 const selected=id===1?['left_feeler_01','right_feeler_01']:
  [16,17,18,21].includes(id)?['LArm','RArm']:id===92?['tongue_01']:[]
 const result=new Map()
 const idle=doc.animations.find(c=>c.name==='idle')
 for(const c of idle.channels){
  const index=c.target.node
  if(c.target.path!=='scale'||!selected.includes(doc.nodes[index].name))continue
  const acc=doc.accessors[idle.samplers[c.sampler].output]
  assert.equal(acc.type,'VEC3')
  assert.equal(acc.componentType,5126)
  const offset=28+base.readUInt32LE(12)+(doc.bufferViews[acc.bufferView].byteOffset||0)+(acc.byteOffset||0)
  const scale=[0,4,8].map(i=>base.readFloatLE(offset+i))
  assert.ok(scale.every(x=>x>0&&x<.2))
  result.set(index,scale)
 }
 assert.equal(result.size,selected.length)
 return result
}
function pack(id){
 const source=json(raw+id+'.json')
 const {names}=source
 const model=models[id]
 assert.equal(source.id,id)
 assert.equal(source.rig,model.skeleton)
 const base=gunzipSync(Buffer.from(readFileSync(model.path,'utf8').split('"')[1],'base64'))
 const doc=JSON.parse(base.subarray(20,20+base.readUInt32LE(12)))
 assert.equal(names.length,model.rig)
 assert.deepEqual(names,doc.nodes.slice(0,names.length).map(n=>n.name))
 const factor=tileFit(fieldPoses[id]?.fit||doc.scenes[0].extras.fit,fieldSetup({id})).factor
 const stowed=tuckedScales(id,base,doc)
 const stream=[],clips=[],sources={}
 const vine=id===3?readFileSync(raw+'3-eat.bin'):null
 for(const [label,row]of Object.entries(source.clips)){
  assert.ok(extraNames.includes(label))
  // Only this rig's base model. No alternate hats, genders or forms.
  assert.ok(row.name.startsWith('pm'+String(id).padStart(4,'0')+'_00_'),row.name)
  const adjust=motionAdjustments(id,label)
  if(adjust.skip)continue
  const buf=readFileSync(raw+id+'-'+label+'.bin')
  assert.equal(buf.length,row.frames*names.length*10*4)
  const frames=new Float32Array(buf.buffer,buf.byteOffset,buf.length/4)
  const start=Math.floor((row.frames-1)*(adjust.start||0))
  const count=row.frames-start
  const tracks=[],chunks=[]
  for(const [joint,name] of names.entries())for(const [type,prop] of types.entries()){
   const rest=doc.nodes[joint][prop],rotation=type===1
   const epsilon=rotation?.00078:type===0?.00018/factor:.00025
   const values=[]
   for(let i=start;i<row.frames;i++){
    const offset=(i*names.length+joint)*10+[0,3,7][type]
    let v=Array.from(frames.subarray(offset,offset+rest.length))
    // Gastly extends its tongue intentionally while eating and attacking.
    if(type===2&&stowed.has(joint)&&!(id===92&&['eat','strike'].includes(label)))v=stowed.get(joint)
    // Fold Venusaur's long whip into its stowed pose. The field VFX owns
    // the vine's contact point. This avoids unstable authored scale curves.
    if(vine&&/^(left|right)_feeler_d_/.test(name)&&['shake','strike','release','windup'].includes(label)){
     const off=(joint*10+[0,3,7][type])*4
     v=v.map((_,k)=>vine.readFloatLE(off+k*4))
    }
    // Retain the ooze animation but bound the translation of the drip
    // and Grimer's central joint to the length of the body.
    if(id===88&&label==='doze'&&name==='tail_02'&&type===0)v[0]*=.085
    if(id===89&&name==='left_feeler_i_02'&&type===0)v[0]=Math.min(v[0],.36)
    // The airborne lunge has a second forward translation in the hips.
    // Shorten the stride while keeping the dive and the full wing motion.
    if(id===145&&name==='waist'&&type===0&&label==='strike')v[2]*=.62
    if(rotation){
     // Spread a gentle curve over the tail so the ribbon stays behind
     // Articuno without losing its length or its vertical undulation.
     if(id===144&&/^tail_\d+$/.test(name)&&['flight','glide'].includes(label)){
      v=new Quaternion().fromArray(v).multiply(new Quaternion(0,0,.06,Math.sqrt(1-.06**2))).toArray()
     }
     if(id===95&&fieldPoses[id].rotations[name]){
      v=new Quaternion().fromArray(v).premultiply(new Quaternion().fromArray(fieldPoses[id].rotations[name])).toArray()
     }
     v=normalize(v)
     if(dot(v,values.at(-1)||rest)<0)v=v.map(x=>-x)
    }
    if(type===0&&/^origin$/i.test(name)){
     v[0]=rest[0];v[2]=rest[2]
     v[1]+=(adjust.y||0)/factor
    }
    assert.ok(v.every(Number.isFinite))
    values.push(v)
   }
   if(values.every(v=>distance(v,rest)<epsilon*.25))continue
   const selection=reduce(values,epsilon,rotation)
   const bytes=Buffer.alloc(selection.length*rest.length*(rotation?2:4))
   let at=0
   for(const i of selection)for(const x of values[i]){
    if(rotation)at=bytes.writeInt16LE(Math.round(x*32767),at)
    else at=bytes.writeFloatLE(x,at)
   }
   chunks.push(Buffer.from(selection),bytes)
   tracks.push([joint,type,selection.length])
  }
  if(!tracks.length||!tracks.some(t=>t[2]>1))continue
  clips.push([label,row.duration*(count-1)/(row.frames-1),count,tracks])
  stream.push(...chunks)
  sources[label]=row.name
 }
 const header=Buffer.from(JSON.stringify([1,id,names,clips])),len=Buffer.alloc(4)
 len.writeUInt32LE(header.length)
 const data=Buffer.concat([len,header,...stream])
 const actions=decodeMotions(id,data)
 for(const clip of actions)assert.ok(clip.validate(),id+' '+clip.name)
 const binary=gzipSync(data,{level:9})
 const file=out+String(id).padStart(3,'0')+'.js'
 writeFileSync(file,'document.currentScript.motion="'+binary.toString('base64')+'";\n')
 return {file,bytes:binary.length,sources}
}
for(let id=1;id<=151;id++){
 if(subset.length&&!subset.includes(id))continue
 catalog[id]=pack(id)
 if(id%10===0)console.log('Bound',id)
}
writeFileSync('tools/action-sources.json',JSON.stringify(catalog,null,1)+'\n')
const all=Object.values(catalog)
console.log('Packed',all.length,'rigs',all.reduce((n,x)=>n+Object.keys(x.sources).length,0),'actions',all.reduce((n,x)=>n+x.bytes,0),'compressed bytes')
