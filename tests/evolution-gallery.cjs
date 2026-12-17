// Exercise the two real skinned actors and the reusable preview renderer for
// every evolution. Fixtures live only inside an isolated browser context.
const fs=require('node:fs')
const sharp=require('sharp')
require('./launch.cjs')(async({page,cmd,wait,assert})=>{
 const {species,ids,createMon}=await import('../src/roster.js')
 const root='.work/trainer/evolution'+(process.env.SITE_URL?'-site':'')
 fs.mkdirSync(root,{recursive:true})
 const frames=page.locator('.evo-reveal .viewer')
 const pairs=ids.flatMap(id=>species[id].evolutions.map(([to,method,item],j)=>({id,to,method,item,j})))
 const observations=[]
 await cmd('menu');await cmd('retire');await cmd('leave')
 await wait(()=>game.page==='world')
 await page.evaluate(()=>{game.c.hour=21;game.c.badges=[0,1,2,3,4,5];game.settings.reduced=false})
 const show=async pair=>{
  const m=createMon(pair.id,55)
  m.bond=100
  if(pair.method==='Item')m.held=pair.item
  await page.evaluate(m=>{
   game.c.box[1]=m
   game.boxTab='party'
   game.profile(1)
  },m)
  await wait(id=>game.viewer?.actor&&game.viewer?.id===id,pair.id)
  await cmd('evolve:'+pair.j);await cmd('evolveYes:'+pair.j)
  await wait(to=>game.page==='evolution'&&game.viewer.actor&&game.viewer.id===to,pair.to)
 }
 for(const [index,pair] of pairs.entries()){
  await show(pair)
  assert.ok(await page.evaluate(()=>!!game.viewer.reveal&&!game.viewer.actor.root.visible))
  if([1,4,7,25,95,129,148].includes(pair.id)){
   await page.waitForTimeout(270)
   await frames.screenshot({path:root+'/'+pair.id+'-before.png'})
   await wait(()=>game.viewer.reveal?.changed||!game.viewer.reveal)
   await frames.screenshot({path:root+'/'+pair.id+'-cut.png'})
  }
  await wait(()=>!game.viewer.reveal)
  const state=await page.evaluate(()=>{
   const {scene,actor,lens,gfx}=game.viewer
   return {visible:actor.root.visible,groups:scene.children.filter(o=>o.isGroup).length,lens,children:scene.children.length,
    geometry:gfx.info.memory.geometries,materials:gfx.info.programs.length,calls:gfx.info.render.calls}
  })
  assert.equal(state.visible,true)
  assert.equal(state.groups,1)
  assert.equal(state.children,5)
  assert.ok(state.lens.half>0&&state.lens.half<6&&state.calls>0,JSON.stringify([pair,state]))
  const img=await frames.screenshot({path:root+'/'+pair.id+'-'+pair.to+'.png'})
  const {channels}=await sharp(img).stats()
  assert.ok(channels.every(c=>c.stdev>4),'empty '+pair.id)
  observations.push({...pair,...state})
  if(index%10===9)console.log(index+1,'pairs rendered and released')
  await cmd('profile:bio')
 }
 await page.evaluate(()=>game.settings.reduced=true)
 await show(pairs[0])
 assert.ok(await page.evaluate(()=>!game.viewer.reveal&&game.viewer.actor.root.visible))
 await page.evaluate(()=>game.settings.reduced=false)
 await show(pairs[0])
 await cmd('profile:bio')
 await wait(()=>game.page==='profile'&&game.viewer.actor)
 assert.ok(await page.evaluate(()=>!game.viewer.reveal&&game.viewer.actor.root.visible&&game.viewer.scene.children.length===5))
 await show(pairs[3]);await cmd('clip:cast')
 assert.ok(await page.evaluate(()=>!game.viewer.reveal&&game.viewer.actor.root.visible))
 fs.writeFileSync(root+'/report.json',JSON.stringify(observations,null,2))
 console.log(pairs.length,'evolutions completed. Reduced motion, immediate close and manual playback cleaned up both rigs.')
},1160,792)

