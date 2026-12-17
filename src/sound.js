// Music, effects, cries and interface sounds have separate gains. Only the score is ducked
// while the player hears a catch, healing or evolution signal.
import {synthCry,voiceRate} from './cries.js'
import {towns,jingles,piece} from './music/catalog.js'
import {Player,fanfare} from './music/player.js'

export class Sound{
 constructor(settings,onError=error=>console.warn(error)){
  this.onError=onError
  this.settings=settings;this.scene='battle';this.region=0
  this.track='battle';this.night=false;this.hold=0;this.room=null
 }
 unlock(preview=false){
  if((!preview&&!this.settings.sound&&!this.room?.playing)||!window.AudioContext)return
  if(this.ctx){
   if(this.ctx.state==='suspended'||this.ctx.state==='interrupted')this.ctx.resume()
   return
  }
  const ctx=this.ctx=new AudioContext()
  const gain=()=>ctx.createGain()
  this.master=gain();this.music=gain();this.effects=gain();this.duck=gain()
  this.gameEffects=gain();this.cries=gain();this.ui=gain()
  this.master.gain.value=.54;this.music.gain.value=0
  this.effects.gain.value=this.settings.effects
  this.cries.gain.value=this.settings.cries;this.ui.gain.value=0
  this.gameEffects.gain.value=0
  const limiter=this.limiter=ctx.createDynamicsCompressor()
  limiter.threshold.value=-7;limiter.knee.value=5;limiter.ratio.value=16
  limiter.attack.value=.002;limiter.release.value=.11
  this.master.connect(limiter);limiter.connect(ctx.destination)
  this.duck.connect(this.music);this.music.connect(this.master);this.effects.connect(this.master)
  this.gameEffects.connect(this.effects)
  this.cries.connect(this.master);this.ui.connect(this.master)
  this.player=new Player(ctx,this.duck)
  this.player.onError=error=>{
   if(this.room){
    this.room.playing=false
    this.refreshRoom?.()
   }
   this.onError(error)
  }
  const noise=this.noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),s=noise.getChannelData(0)
  for(let i=0;i<s.length;i++)s[i]=Math.random()*2-1
  const wind=ctx.createBufferSource();wind.buffer=noise;wind.loop=true
  const lp=this.filter=ctx.createBiquadFilter()
  lp.frequency.value=this.air()
  const ambience=gain()
  ambience.gain.value=.012
  wind.connect(lp);lp.connect(ambience);ambience.connect(this.gameEffects);wind.start()
  document.addEventListener('visibilitychange',()=>this.toggle())
  this.toggle()
  this.timer=setInterval(()=>this.score(),100)
 }
 air(){return [440,700,200,970,125,1300,500,170][this.region]||540}
 get position(){return this.player?.song?this.player.position:this.room?.pos??this.hold}
 get audible(){return !document.hidden&&(this.room?this.room.playing:this.settings.sound&&this.settings.music>0)}
 toggle(){
  if(!this.ctx){
   if(this.settings.sound||this.room?.playing)this.unlock()
   return
  }
  const t=this.ctx.currentTime,s=this.settings,room=this.room
  const on=!document.hidden&&(room?room.playing:s.sound)
  this.music.gain.setTargetAtTime(on?(room?room.level:s.music):0,t,.025)
  const gameOn=on&&!room
  this.gameEffects.gain.setTargetAtTime(gameOn?1:0,t,.015)
  this.effects.gain.setTargetAtTime(s.effects,t,.019)
  this.ui.gain.setTargetAtTime(gameOn?s.ui:0,t,.015)
  // A requested Pokédex cry can still play with game sound off.
  this.cries.gain.setTargetAtTime(room||document.hidden?0:s.cries,t,.015)
  if(!on||room||!s.effects)this.endJingle()
  else{
   if(!this.cuesLoaded){
    this.cuesLoaded=true
    for(const id of jingles)this.player.library.get(piece(id))
   }
   if(this.signal?.end>t)this.duckScore()
  }
  const muted=!on&&!this.voice?.preview
  const autoOff=s.autoCries===false&&this.voice?.auto
  if(document.hidden||room||!s.cries||muted||autoOff)this.stopCry()
  if(!this.audible){
   if(this.player.song){
    if(room)room.pos=this.player.position
    else this.hold=this.player.position
    this.player.stop()
   }
  }else if(!this.player.song)this.play()
 }
 play(){
  if(!this.player||!this.audible)return
  if(this.room)this.player.play(this.room.id,this.room.night,this.room.pos,true)
  else this.player.play(this.track,this.night,this.hold)
 }
 setScene(scene,region=0,dark=false){
  const id=scene==='world'?towns[region]||'vale':scene,night=scene==='world'&&!!dark
  this.scene=scene;this.region=region
  if(this.ctx)this.filter.frequency.setTargetAtTime(this.air(),this.ctx.currentTime,.8)
  if(this.track===id&&this.night===night)return
  // Critical music can resolve to the same point in the interrupted
  // encounter, without replaying the surprise entrance after every heal.
  if(id==='danger')this.lastFight={id:this.track,pos:this.position}
  this.hold=this.track==='danger'&&this.lastFight?.id===id?this.lastFight.pos:0
  this.track=id;this.night=night
  if(this.room)return
  // A catch may end the battle. Let the effect finish over the result.
  this.play()
 }
 score(){
  if(!this.audible||this.ctx?.state!=='running')return
  if(this.room?.playing&&this.player.song&&this.position>=this.player.song.duration)this.nextTrack?.()
 }
 endJingle(){
  if(!this.signal)return
  const t=this.ctx.currentTime
  this.signal.stop()
  this.signal=null
  this.duck.gain.cancelScheduledValues(t)
  this.duck.gain.setTargetAtTime(1,t,.035)
 }
 duckScore(){
  const t=this.ctx.currentTime,g=this.duck.gain
  const {music,effects}=this.settings
  // Low Effects volume should not hush a much louder score.
  const level=1-.82*Math.min(1,effects/Math.max(.01,music))
  g.cancelScheduledValues(t)
  g.setTargetAtTime(level,t,.017)
  g.setTargetAtTime(1,Math.max(t,this.signal.end-.21),.074)
 }
 jingle(id){
  if(!this.settings.effects)return
  this.endJingle()
  this.signal=fanfare(this.ctx,this.gameEffects,id,this.player.library,
   ()=>this.duckScore(),(signal,error)=>{
    if(this.signal===signal)this.signal=null
    if(error)this.onError(error)
   })
 }
 // The title's listening room never changes the saved game settings.
 enterRoom(next,selected,refresh){
  this.refreshRoom=refresh
  this.hold=this.position
  this.endJingle()
  this.player?.stop()
  this.room={id:selected||this.track,night:false,pos:selected?0:this.hold,playing:!selected&&this.audible&&!!this.ctx,level:this.settings.music??.36}
  this.nextTrack=next
  this.toggle()
 }
 audition(id,night,pos=0,playing=true){
  if(!this.room)return
  this.player?.stop()
  Object.assign(this.room,{id,night,pos,playing})
  if(playing&&this.ctx)this.unlock()
  this.toggle()
 }
 leaveRoom(){
  if(!this.room)return
  this.player?.stop()
  this.nextTrack=null;this.refreshRoom=null;this.room=null
  this.toggle()
 }
 note(bus,f,t,d,amplitude,type='sine',end,attack=.009){
  if(!this.ctx||!this.settings.sound)return
  const ctx=this.ctx,s=ctx.createOscillator(),g=ctx.createGain()
  s.type=type;s.frequency.setValueAtTime(f,t)
  if(end)s.frequency.exponentialRampToValueAtTime(Math.max(5,end),t+d)
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(amplitude,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+attack+d)
  s.connect(g);g.connect(bus);s.start(t);s.stop(t+attack+d+.04)
 }
 noiseAt(bus,t,f,d,v,end=100){
  const c=this.ctx,g=c.createGain(),s=c.createBufferSource(),b=c.createBiquadFilter()
  s.buffer=this.noise;b.type='bandpass';b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(end,t+d)
  g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d)
  s.connect(b);b.connect(g);g.connect(bus);s.start(t);s.stop(t+d)
 }
 stopCry(){
  const v=this.voice
  if(!v)return
  this.voice=null
  const now=this.ctx.currentTime
  v.level.gain.setTargetAtTime(0,now,.004)
  v.source.stop(now+.024)
 }
 cry(id,auto=false){
  if(this.room||!this.settings.cries||document.hidden)return
  if(auto&&(!this.settings.sound||this.settings.autoCries===false))return
  if(!auto)this.unlock(true)
  if(!this.ctx)return
  const c=this.ctx
  if(this.voice&&auto&&(!this.voice.auto||this.voice.id===id))return
  if(!this.voices)this.voices=new Map()
  let clip=this.voices.get(id)
  if(!clip){
   const samples=synthCry(id)
   if(!samples)return
   clip=c.createBuffer(1,samples.length,voiceRate)
   clip.copyToChannel(samples,0)
   if(this.voices.size>=12)this.voices.delete(this.voices.keys().next().value)
   this.voices.set(id,clip)
  }
  this.stopCry()
  const level=c.createGain(),source=c.createBufferSource()
  level.gain.value=auto?.19:.27
  source.buffer=clip;source.connect(level)
  level.connect(this.cries)
  this.voice={id,auto,source,level,preview:!this.settings.sound}
  source.onended=()=>{
   if(this.voice?.source===source)this.voice=null
   source.disconnect();level.disconnect()
  }
  source.start()
 }
 fx(type,id=0){
  if(this.room||!this.settings.sound||!this.ctx||document.hidden)return
  const click=type==='tick'||type==='click'
  if(!(click?this.settings.ui:this.settings.effects))return
  const t=this.ctx.currentTime,m=click?this.ui:this.gameEffects
  const f=(n,d,a=.22,osc='sine',end,offset=0)=>this.note(m,n,t+offset,d,a,osc,end)
  if(jingles.includes(type)){this.jingle(type);return}
  if(type==='brook'){
   this.noiseAt(m,t,480,2.5,.146,1420)
   f(492,.52,.077,'sine',312,.03)
   return
  }
  if(type==='whistle'){
   f(1080,.21,.045,'sine',1400,.29);f(1410,.47,.041,'sine',1110,.56)
   return
  }
  if(click){f(890,.092,.09);f(1380,.118,.046,'sine',null,.025);return}
  if(type==='toss'){this.noiseAt(m,t,770,.3,.26,2650);f(680,.19,.09,'sine',1150);return}
  if(type==='absorb'){f(1700,.25,.17,'triangle',230);f(1090,.34,.11,'sine',193);return}
  if(type==='clasp'){f(900,.09,.17,'triangle',421);f(290,.08,.19,'sine',156,.033);this.noiseAt(m,t,3100,.071,.21);return}
  if(type==='release'){f(243,.25,.18,'sine',1060);this.noiseAt(m,t,960,.31,.31,4410);return}
  if(type==='step'){for(let j=0;j<3;j++)this.noiseAt(m,t+j*.117,421,.12,.25);return}
  if(type==='Electric'){for(let j=0;j<7;j++)f(780+j*103,.052,.097,'sawtooth',115,t%1*.01+.043*j);this.noiseAt(m,t,5700,.61,.5)}
  else if(['Water','Ice'].includes(type)){this.noiseAt(m,t,570,.62,.48,3440);for(let j=0;j<6;j++)f(350+421*j%939,.14,.13,'sine',1734,j*.07)}
  else if(['Grass','Fairy','Psychic','Ghost'].includes(type)){for(let j=0;j<4;j++)f([540,718,915,1080][j],.57,.21,'sine',null,j*.063)}
  else{this.noiseAt(m,t,type==='Fire'?2500:1040,.81,.72,154);f(204,.46,.44,'triangle',34,.08)}
 }
}


