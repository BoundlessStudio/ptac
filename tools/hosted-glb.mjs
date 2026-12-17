import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {gunzipSync,gzipSync} from 'node:zlib'
const word=n=>{const a=Buffer.alloc(4);a.writeUInt32LE(n);return a}
const pad=n=>Buffer.alloc((4-n%4)%4)
const glbDoc=bytes=>JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)))

// glTF permits normalized signed shorts for animated joint quaternions.
// Keep the authored poses and timing and bound the maximum angular deviation
// for every key. Copy meshes, skinning, textures and all other channels exactly.
export function hostedModel(key,file){
 const envelope=readFileSync(file,'utf8')
 const matches=/^window\.__fieldModel\((\d+),"([A-Za-z0-9+/=]+)"\);$/.exec(envelope)
 assert.equal(matches[1],key)
 const original=gunzipSync(Buffer.from(matches[2],'base64'))
 const doc=glbDoc(original)
 const source=original.subarray(28+original.readUInt32LE(12))
 const tracks=new Map()
 for(const animation of doc.animations){
  for(const ch of animation.channels){
   if(ch.target.path!=='rotation')continue
   const a=doc.accessors[animation.samplers[ch.sampler].output]
   assert.equal(a.type,'VEC4');assert.equal(a.componentType,5126)
   tracks.set(a.bufferView,a)
  }
 }
 const parts=[]
 let length=0,worst=0,poses=0
 for(const [n,v] of doc.bufferViews.entries()){
  let raw=source.subarray(v.byteOffset,v.byteOffset+v.byteLength)
  const a=tracks.get(n)
  if(a){
   assert.equal(raw.length,a.count*16)
   assert.ok(!v.byteStride&&!a.byteOffset)
   const next=Buffer.allocUnsafe(raw.length/2)
   for(let j=0;j<a.count;j++){
    let dot=0,A=0,B=0
    for(let i=0;i<4;i++){
     const idx=j*4+i
     const value=raw.readFloatLE(4*idx)
     const q=Math.round(Math.max(-1,Math.min(1,value))*32767)
     next.writeInt16LE(q,idx*2)
     const y=q/32767
     dot+=value*y;A+=value*value;B+=y*y
    }
    assert.ok(A>.99&&B>.99)
    worst=Math.max(worst,Math.acos(Math.min(1,Math.abs(dot)/Math.sqrt(A*B)))*360/Math.PI)
    poses++
   }
   a.componentType=5122;a.normalized=true
   raw=next
  }
  v.byteOffset=length;v.byteLength=raw.length
  const padding=pad(raw.length)
  parts.push(raw,padding)
  length+=raw.length+padding.length
 }
 assert.ok(worst<.005,'Pose precision exceeded in '+key)
 doc.buffers[0].byteLength=length
 const json=Buffer.from(JSON.stringify(doc))
 const meta=Buffer.concat([json,pad(json.length).fill(32)])
 const raw=Buffer.concat([Buffer.from('glTF'),word(2),word(28+meta.length+length),word(meta.length),Buffer.from('JSON'),meta,word(length),Buffer.from('BIN\0'),...parts])
 const binary=gzipSync(raw,{level:8})
 assert.ok(gunzipSync(binary).equals(raw))
 return {binary,worst,poses}
}

