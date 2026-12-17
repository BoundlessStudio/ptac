import {rate,recordings} from './recordings.js'
import {jingles} from './catalog.js'

async function read(key,retry){
 const path='assets/music/'+key
 if(typeof __HOSTED__!=='undefined'&&__HOSTED__){
  const response=await fetch(path+'.mp3?v='+recordings[key].hash,{cache:retry?'reload':'default'})
  if(!response.ok)throw Error('Audio '+key+' returned '+response.status)
  return response.arrayBuffer()
 }
 // Classic scripts also work with the offline ZIP opened via file://.
 const payload=await new Promise((resolve,reject)=>{
  const el=document.createElement('script')
  el.src=path+'.js'
  el.onload=el.onerror=()=>{
   el.remove()
   if(el.audio)resolve(el.audio)
   else reject(Error('Missing recording '+key))
   el.audio=null
  }
  document.head.appendChild(el)
 })
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(payload).buffer
 const raw=atob(payload),bytes=new Uint8Array(raw.length)
 for(let i=0;i<bytes.length;i++)bytes[i]=raw.charCodeAt(i)
 return bytes.buffer
}

// Recreate the studio WAV's 56 ms smoothstep on the decoded recording.
// The last sample leads into the exact first sample of the repeat, even
// after a device resamples the MP3. Never touch the listening copy.
export function joinLoop(pcm,song){
 const hz=pcm.sampleRate
 const a=Math.round(hz*song.loop),b=Math.min(pcm.length,Math.round(hz*song.duration))
 // The two combat-only masters already have the full blend, so just
 // repair the very end after compression.
 const {frames,loopEnd}=recordings[song.key]
 const blendSeconds=frames===loopEnd ? .005 : .056
 const n=Math.min(a,Math.round(hz*blendSeconds))
 for(let c=0;c<pcm.numberOfChannels;c++){
  const ch=pcm.getChannelData(c)
  for(let i=0;i<n;i++){
   const t=i/(n-1),w=t*t*(3-2*t)
   ch[b-n+i]=ch[b-n+i]*(1-w)+ch[a-n+i]*w
  }
 }
}

// Keep the current and previous long takes, plus the three short effects.
// Cache promises too, so seeking while a recording loads never decodes it twice.
export class Library{
 constructor(ctx){
  this.ctx=ctx
  this.music=new Map()
  this.effects=new Map()
 }
 async decode(song){
  for(let attempt=0;;attempt++){
   try{
    const data=await read(song.key,attempt)
    const pcm=await this.ctx.decodeAudioData(data)
    if(pcm.numberOfChannels!==2||Math.abs(pcm.duration-recordings[song.key].frames/rate)>.08)
     throw Error('Incomplete recording '+song.key)
    if(song.loop!=null)joinLoop(pcm,song)
    return pcm
   }catch(err){
    if(attempt)throw err
    await new Promise(resolve=>setTimeout(resolve,280))
   }
  }
 }
 get(song){
  const cache=jingles.includes(song.id)?this.effects:this.music
  const key=song.key+(song.loop==null?'':'/loop')
  let job=cache.get(key)
  if(job)cache.delete(key)
  else{
   job=this.decode(song)
   job.catch(()=>{if(cache.get(key)===job)cache.delete(key)})
  }
  cache.set(key,job)
  if(cache===this.music&&cache.size>2)cache.delete(cache.keys().next().value)
  return job
 }
}

