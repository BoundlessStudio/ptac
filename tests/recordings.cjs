// End-to-end browser decode and waveform checks for the imported masters.
// Run on the normal build, the local hosted preview or an extracted ZIP.
require('./launch.cjs')(async({page,assert})=>{
 const {recordings,rate}=await import('../src/music/recordings.js')
 const {piece,jingles}=await import('../src/music/catalog.js')
 await page.evaluate(()=>game.audio.unlock(true))
 const measured=[]
 for(const [key,t] of Object.entries(recordings)){
  const song=piece(key.replace(/-night$/,''),key.endsWith('-night'))
  const result=await page.evaluate(async song=>{
   const a=game.audio,library=a.player.library
   const clip=await library.get(song),hz=clip.sampleRate
   let peak=0,energy=0,join=0,error=0
   for(let c=0;c<2;c++){
    const v=clip.getChannelData(c)
    for(let i=0;i<v.length;i++){
     peak=Math.max(peak,Math.abs(v[i]))
     energy+=v[i]*v[i]
    }
   }
   if(song.loop!=null){
    // Render across a repeat. Check the outgoing sample and compare
    // the next 2048 samples to the actual marked pickup in both channels.
    const ctx=new OfflineAudioContext(2,Math.round(.24*hz),hz)
    const player=new a.player.constructor(ctx,ctx.destination,library)
    if(!await player.play(song.id,song.night,song.duration-.125))throw Error(song.key)
    const rendered=await ctx.startRendering()
    const first=Math.round(song.loop*hz)
    const last=Math.min(clip.length,Math.round(song.duration*hz))
    for(let c=0;c<2;c++){
     const v=clip.getChannelData(c),out=rendered.getChannelData(c)
     join=Math.max(join,Math.abs(v[first-1]-v[last-1]))
     let best=Infinity
     for(let shift=-2;shift<=2;shift++){
      const at=Math.round(.147*hz)+shift
      let sum=0
      for(let j=0;j<2048;j++)sum+=(v[first+j]-out[at+j])**2
      best=Math.min(best,Math.sqrt(sum/2048))
     }
     error=Math.max(error,best)
    }
   }
   return {hz,length:clip.length,channels:clip.numberOfChannels,rms:Math.sqrt(energy/(clip.length*2)),peak,join,error,cache:library.music.size}
  },song)
  const label=key+' '+JSON.stringify(result)
  assert.equal(result.channels,2)
  assert.ok(Math.abs(result.length-t.frames*result.hz/rate)<2,label)
  assert.ok(result.rms>.035&&result.rms<.24&&result.peak<.99&&result.peak>.15,label)
  assert.equal(result.join,0,label)
  assert.ok(result.error<.001,label)
  assert.ok(result.cache<=2,label)
  measured.push(result)
 }
 const effects=await page.evaluate(()=>[...game.audio.player.library.effects.keys()])
 assert.deepEqual(effects.sort(),jingles.slice().sort())
 const loops=Object.values(recordings).filter(s=>s.loopStart!=null).length
 console.log('Chrome decoded',measured.length,'stereo recordings at',measured[0].hz,'Hz. All',loops,'repeats matched the pickup. Peak',Math.max(...measured.map(r=>r.peak)),'worst join RMS error',Math.max(...measured.map(r=>r.error)))
},1280,800,async page=>{
 if(process.env.OUTPUT_RATE)await page.addInitScript(rate=>{
  const Context=window.AudioContext
  window.AudioContext=class extends Context{constructor(){super({sampleRate:rate})}}
 },Number(process.env.OUTPUT_RATE))
})

