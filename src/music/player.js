import {piece} from './catalog.js'
import {Library} from './library.js'

function fadeOut(voice,time,lift=false){
 if(!voice)return
 const {node,source}=voice
 const g=node.gain
 g.cancelScheduledValues(time)
 g.setTargetAtTime(0,time,lift ? .005 : .026)
 source.stop(time+(lift ? .032 : .15))
}

// Never schedule music on the animation clock. Web Audio repeats the
// marked phrase natively and only the first pass includes the pickup.
export class Player{
 constructor(ctx,out,library=new Library(ctx)){
  this.ctx=ctx;this.out=out;this.library=library
  this.song=null;this.current=null
 }
 get position(){
  if(!this.song)return 0
  if(this.current?.song!==this.song)return this.offset
  const {duration,loop}=this.song
  const elapsed=Math.max(this.offset,this.ctx.currentTime-this.zero)
  if(loop==null||elapsed<duration)return Math.min(duration,elapsed)
  return loop+(elapsed-duration)%(duration-loop)
 }
 play(id,night=false,position=0,once=false){
  const song=this.song=piece(id,night,once)
  this.offset=Math.max(0,Math.min(position,song.duration-1/this.ctx.sampleRate))
  // A fast seek or scene change supersedes earlier asynchronous decodes.
  // Bound the number of concurrent long decodes when paging through tracks.
  const load=async()=>{
   if(this.song!==song)return false
   const pcm=await this.library.get(song)
   if(this.song!==song)return false
   this.start(song,pcm)
   if(id==='showdown')this.library.get(piece('encore'))
   return true
  }
  const ready=(this.loading?this.loading.then(load):load()).catch(error=>{
   if(this.song===song){
    this.stop()
    this.onError?.(error)
   }
   return false
  })
  this.loading=this.ready=ready
  ready.then(()=>{if(this.loading===ready)this.loading=null})
  return ready
 }
 start(song,pcm){
  const ctx=this.ctx,old=this.current
  const lift=old?.song.id==='showdown'&&song.id==='encore'&&!this.offset
  // An arbitrary fractional start makes the browser interpolate every
  // sample on 44.1 kHz outputs. Align ordinary starts and seeks to frames.
  const frame=seconds=>Math.round(seconds*ctx.sampleRate)/ctx.sampleRate
  this.offset=frame(this.offset)
  let at=frame(ctx.currentTime+.022)
  if(lift){
   const beat=60/song.bpm
   at=this.zero+Math.ceil((at-this.zero)/beat)*beat
  }
  const source=ctx.createBufferSource(),node=ctx.createGain()
  source.buffer=pcm
  if(song.loop!=null){
   source.loop=true
   source.loopStart=Math.round(song.loop*pcm.sampleRate)/pcm.sampleRate
   source.loopEnd=Math.min(pcm.length,Math.round(song.duration*pcm.sampleRate))/pcm.sampleRate
  }
  source.connect(node);node.connect(this.out)
  source.onended=()=>{source.disconnect();node.disconnect()}
  node.gain.setValueAtTime(0,at)
  node.gain.linearRampToValueAtTime(1,at+(lift ? .008 : old ? .075 : .016))
  source.start(at,this.offset)
  fadeOut(old,lift?at-.018:at,lift)
  this.zero=at-this.offset
  this.current={song,source,node}
 }
 stop(){
  fadeOut(this.current,this.ctx.currentTime)
  this.current=this.song=null
  this.offset=0
 }
}

// The three short signals are always one-shot effects. A pending load can
// be cancelled by a mute, a new signal or a switch to the listening room.
export function fanfare(ctx,out,id,library,started,ended){
 const song=piece(id)
 let cancelled=false,voice
 const signal={id,end:0,stop(){
  cancelled=true
  fadeOut(voice,ctx.currentTime)
 }}
 signal.ready=library.get(song).then(pcm=>{
  if(cancelled)return
  const source=ctx.createBufferSource(),node=ctx.createGain()
  source.buffer=pcm
  source.connect(node);node.connect(out)
  voice={source,node}
  const t=ctx.currentTime+.008
  signal.end=t+pcm.duration
  source.onended=()=>{
   source.disconnect();node.disconnect()
   if(!cancelled)ended(signal)
  }
  source.start(t)
  started(signal)
 }).catch(error=>{
  if(!cancelled)ended(signal,error)
 })
 return signal
}

