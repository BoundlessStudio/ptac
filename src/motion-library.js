// Optional, field-only motions from the supplied rigs. The original model
// carries every required action, so no load or retry holds up a battle.
import {AnimationClip,QuaternionKeyframeTrack,VectorKeyframeTrack} from 'three'
import {isBaseId} from './forms.js'

export const extraNames=['walk','land','eat','doze','nap','daze','notice','snarl','shake','refresh','look','curious','windup','strike','release','flinch','spring',
 'glide','flight','paddle','swim','launch','brake','nibble','rise','blast']
const TYPE=['position','quaternion','scale']
const libraries=new Map()

// Keys are sorted sample indices on each clip's own clock. Quaternions
// store four signed normalized shorts. Translations and scales stay floats.
export function decodeMotions(id,bytes){
 if(!isBaseId(id)||bytes.byteLength>4_000_000)throw Error('Invalid motion pack')
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
 let offset=4+view.getUint32(0,true)
 const [version,dex,names,clips]=JSON.parse(new TextDecoder().decode(bytes.subarray(4,offset)))
 if(version!==1||dex!==id||!Array.isArray(names)||!names.length||names.length>512||new Set(names).size!==names.length||
  !names.every(n=>typeof n==='string'&&/^[a-zA-Z0-9_]+$/.test(n))||
  !Array.isArray(clips)||!clips.length||clips.length>extraNames.length)throw Error('Incorrect rig')
 const seen=new Set(),result=[]
 for(const [label,duration,count,tracks] of clips){
  if(!extraNames.includes(label)||seen.has(label)||!(Number.isFinite(duration)&&duration>0&&duration<60)||!Array.isArray(tracks)||!tracks.length||!Number.isInteger(count)||count<2||count>64)throw Error('Invalid clip')
  seen.add(label)
  const bound=new Set(),parts=[]
  for(const [joint,type,n] of tracks){
   const name=names[joint]+'.'+TYPE[type]
   if(!Number.isInteger(type)||!Number.isInteger(joint)||!TYPE[type]||!names[joint]||bound.has(name)||!Number.isInteger(n)||n<1||n>count)throw Error('Invalid key group')
   bound.add(name)
   const rotation=type===1
   const times=new Float32Array(n),values=new Float32Array(n*(rotation?4:3))
   for(let k=0;k<n;k++){
    const sample=view.getUint8(offset++)
    times[k]=duration*sample/(count-1)
    if(sample>=count||k===0&&sample||k&&times[k]<=times[k-1])throw Error('Invalid key time')
   }
   for(let k=0;k<values.length;k++){
    values[k]=rotation?view.getInt16(offset,true)/32767:view.getFloat32(offset,true)
    offset+=rotation?2:4
    if(!Number.isFinite(values[k]))throw Error('Invalid pose')
   }
   const Track=rotation?QuaternionKeyframeTrack:VectorKeyframeTrack
   const track=new Track(name,times,values)
   if(rotation){
    for(let k=0;k<values.length;k+=4){
     const length=Math.hypot(values[k],values[k+1],values[k+2],values[k+3])
     if(Math.abs(length-1)>.001)throw Error('Invalid rotation')
     for(let i=0;i<4;i++)values[k+i]/=length
    }
   }
   parts.push(track)
  }
  if(parts.length)result.push(new AnimationClip(label,duration,parts))
 }
 if(offset!==view.byteLength||!result.length)throw Error('Incomplete motion pack')
 return result
}
function localBytes(path){
 return new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.src=path+'.js'
  script.onload=()=>{
   script.remove()
   try{resolve(Uint8Array.from(atob(script.motion),c=>c.charCodeAt(0)))}
   catch(error){reject(error)}
  }
  script.onerror=()=>{script.remove();reject(Error('Optional motion file unavailable'))}
  document.head.appendChild(script)
 })
}
async function read(id){
 const path='assets/motions/'+String(id).padStart(3,'0')
 let input
 if(typeof __HOSTED__==='undefined'||!__HOSTED__)input=await localBytes(path)
 else{
  const response=await fetch(path+'.bin?v='+__MOTION_VERSIONS__[id])
  if(!response.ok)throw Error('Optional motion file unavailable')
  input=await response.arrayBuffer()
 }
 const stream=new Blob([input]).stream().pipeThrough(new DecompressionStream('gzip'))
 return decodeMotions(id,new Uint8Array(await new Response(stream).arrayBuffer()))
}
export function fieldMotions(id){
 if(!isBaseId(id))return Promise.resolve([])
 if(libraries.has(id))return libraries.get(id)
 const pending=read(id).catch(()=>{
  // A later encounter or a context restore can retry after a lost connection.
  if(libraries.get(id)===pending)libraries.delete(id)
  return []
 })
 libraries.set(id,pending)
 return pending
}
export function clearMotions(keep=[]){
 for(const id of libraries.keys())if(!keep.includes(id))libraries.delete(id)
}
