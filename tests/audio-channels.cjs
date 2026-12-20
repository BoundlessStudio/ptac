// Measure the real mix after the existing Settings sliders. Never change
// the PC's mixer or a player's save to run this test.
require('./launch.cjs')(async({page,cmd,wait,assert})=>{
 const level=(key,value)=>page.locator('[data-opt="'+key+'"]').evaluate((slider,value)=>{
  slider.value=String(value)
  slider.dispatchEvent(new Event('input',{bubbles:true}))
 },value)
 const cue=type=>page.evaluate(async id=>{
  const a=game.audio
  a.fx(id)
  await a.signal?.ready
  return a.signal?.id||null
 },type)
 const reading=ms=>page.evaluate(ms=>window.sampleAudio(ms),ms)
 await cmd('menu');await cmd('settings')
 const preferences=()=>page.evaluate(()=>['sound','music','effects','cries','ui'].map(key=>game.settings[key]))
 assert.deepEqual(await preferences(),[false,.38,.27,.27,.27],'upgrade from a saved two-slider mix')
 assert.deepEqual(await page.locator('.sound-level output').allTextContents(),['38%','27%','27%','27%'])
 const controls=page.locator('.sound-level input')
 assert.equal(await controls.count(),4)
 await page.locator('[data-opt="ui"]').press('ArrowRight')
 assert.equal((await preferences())[4],.28)
 assert.equal(await page.locator('[data-opt="ui"]').getAttribute('aria-valuetext'),'28%')
 await level('effects',0);await level('music',.64)
 await level('ui',0);await level('cries',0)
 await cmd('switch:sound')
 await wait(()=>game.audio.player?.current?.song.id==='battle'&&game.audio.position>.25)
 await page.evaluate(()=>{
  const a=game.audio
  const meters=[a.music,a.effects,a.cries,a.ui,a.master].map(node=>{
   const meter=a.ctx.createAnalyser()
   meter.fftSize=8192
   node.connect(meter)
   return meter
  })
  const before=[a.duck,a.gameEffects].map(node=>{
   const meter=a.ctx.createAnalyser()
   meter.fftSize=8192
   node.connect(meter)
   return meter
  })
  // Compare the same signal before and after each slider. This also
  // accounts for the short reduction in the score under a fanfare.
  window.gainRatios=async()=>{
   const energy=meter=>{
    meter.getFloatTimeDomainData(frame)
    return frame.reduce((s,x)=>s+x*x,0)
   }
   const from=[0,0],to=[0,0]
   for(let n=0;n<12;n++){
    await new Promise(resolve=>setTimeout(resolve,20))
    for(let j=0;j<2;j++){from[j]+=energy(before[j]);to[j]+=energy(meters[j])}
   }
   return to.map((e,i)=>Math.sqrt(e/from[i]))
  }
  const frame=new Float32Array(8192)
  window.sampleAudio=async ms=>{
   const maxima=meters.map(()=>0),until=a.ctx.currentTime+ms/1000
   do{
    await new Promise(resolve=>setTimeout(resolve,18))
    for(const [i,meter] of meters.entries()){
     meter.getFloatTimeDomainData(frame)
     const rms=Math.sqrt(frame.reduce((s,x)=>s+x*x,0)/frame.length)
     maxima[i]=Math.max(maxima[i],rms)
    }
   }while(a.ctx.currentTime<until)
   return maxima
  }
 })
 const signals=['catch','heal','evolve']
 function solo(key,values){
  const names=['music','effects','cries','ui']
  for(const [i,name] of names.entries())assert.ok(key===name?values[i]>.0015:values[i]<.000001,key+' unexpected '+name+' '+values.join())
  assert.ok(values.at(-1)>.0007,'Nothing reached the master '+key)
 }
 for(const id of signals)assert.equal(await cue(id),null)
 await page.evaluate(()=>{game.audio.cry(25);game.audio.fx('Fire');game.audio.fx('toss')})
 const onlyMusic=await reading(400)
 solo('music',onlyMusic)
 assert.equal(await page.evaluate(()=>game.audio.duck.gain.value),1)
 await level('music',0);await level('effects',.62)
 await page.waitForTimeout(560)
 assert.equal(await page.evaluate(()=>game.audio.player.song),null)
 for(const id of signals){
  assert.equal(await cue(id),id)
  const result=await reading(545)
  solo('effects',result)
  await level('effects',0)
  await page.waitForTimeout(520)
  assert.equal(await page.evaluate(()=>game.audio.signal),null)
  assert.ok((await reading(120)).every(v=>v<.000001),id+' was not muted')
  await level('effects',.62)
 }
 // Test each type of action by itself, with the background track muted.
 for(const id of ['toss','absorb','clasp','release','step','brook','whistle','Electric','Water','Grass','Fire']){
  await page.evaluate(type=>game.audio.fx(type),id)
  const result=await reading(id==='whistle'?670:245)
  solo('effects',result)
 }
 await level('effects',0);await level('ui',.57)
 await page.waitForTimeout(540)
 await cmd('switch:autoCries')
 const clicks=await reading(225)
 assert.ok(await page.evaluate(()=>Math.abs(game.audio.ui.gain.value-.57)<.001))
 solo('ui',clicks)
 await level('ui',0);await level('cries',.44)
 await page.waitForTimeout(520)
 await page.evaluate(()=>{game.audio.fx('tick');game.audio.cry(25,true)})
 assert.ok((await reading(180)).every(v=>v<.000001),'Auto cries should be off')
 await page.evaluate(()=>game.playCry(25))
 solo('cries',await reading(320))
 assert.ok(await page.evaluate(()=>Math.abs(game.audio.cries.gain.value-.44)<.001))
 await cmd('switch:autoCries')
 await page.evaluate(()=>{game.audio.stopCry();game.audio.cry(25,true)})
 solo('cries',await reading(350))
 await level('cries',0)
 await page.evaluate(()=>game.playCry(1))
 assert.match(await page.locator('#toast').innerText(),/Pokémon volume/)
 await level('effects',.62)
 await level('music',.18)
 await wait(()=>game.audio.player?.current?.song.id==='battle')
 await cue('evolve')
 const mix=[]
 for(const [music,effects] of [[.18,.72],[.72,.18]]){
  await level('music',music);await level('effects',effects)
  await page.waitForTimeout(480)
  const [m,e]=await page.evaluate(()=>gainRatios())
  assert.ok(Math.abs(m-music)<.008&&Math.abs(e-effects)<.008,JSON.stringify({music,effects,m,e}))
  mix.push([m,e])
 }
 console.log('Measured slider gains for 18% / 72% and the reverse',JSON.stringify(mix))
 await level('effects',.04);await level('music',.78)
 await wait(()=>game.audio.player?.current?.song.id==='battle')
 await cue('catch')
 await page.evaluate(()=>game.audio.setScene('victory'))
 await wait(()=>game.audio.player.current?.song.id==='victory')
 await page.waitForTimeout(230)
 assert.equal(await page.evaluate(()=>game.audio.signal?.id),'catch','battle result cut the effect short')
 assert.ok(await page.evaluate(()=>game.audio.duck.gain.value>.93),'quiet effects silenced the score')
 await level('effects',.74)
 await page.waitForTimeout(230)
 const both=await reading(185)
 assert.ok(both[0]>.0008&&both[1]>.0008&&both[2]<.000001&&both[3]<.000001&&both.at(-1)>.0008,both.join())
 await level('effects',0)
 await page.waitForTimeout(520)
 assert.ok(await page.evaluate(()=>game.audio.duck.gain.value>.99))
 const restored=await reading(370)
 assert.ok(restored[0]>.008&&restored[1]<.000001,restored.join())
 await level('effects',.57);await level('cries',.36);await level('ui',.21);await cue('evolve')
 await cmd('switch:sound')
 await page.waitForTimeout(565)
 assert.ok((await reading(200)).every(v=>v<.000001))
 await page.evaluate(()=>game.audio.cry(25))
 const explicit=await reading(350)
 solo('cries',explicit)
 await level('cries',0)
 await page.waitForTimeout(480)
 await page.evaluate(()=>game.audio.cry(25))
 assert.ok((await reading(220)).every(v=>v<.000001))
 await page.reload()
 await wait(()=>game.page==='title')
 assert.deepEqual(await preferences(),[false,.78,.57,0,.21])
 await cmd('settings')
 assert.deepEqual(await page.locator('.sound-level output').allTextContents(),['78%','57%','0%','21%'])
 console.log('Measured RMS [music, effects, cries, UI, mix]',JSON.stringify({onlyMusic,clicks,both,restored,explicit}))
 console.log('Channel separation passed for all three fanfares, battle and interface effects, manual cries, mid-cue mute, scene changes, master mute and saved slider values.')
},1440,900,page=>page.addInitScript(()=>{
 if(!localStorage.getItem('pwt-options'))localStorage.setItem('pwt-options',JSON.stringify({music:.38,effects:.27}))
}))

