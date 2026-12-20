// Edge cases on a real Route 1 outing. Set conditions directly, then
// use the visible board, Undo, party, target and confirm controls.
const fs=require('node:fs')
require('./launch.cjs')(async({page,ready,wait,cell,assert,snap,cmd})=>{
 fs.mkdirSync('.work/mart',{recursive:true})
 const actor=()=>page.evaluate(()=>structuredClone(game.b.units[0]))
 const moved=async()=>{await cell(49);await wait(()=>!game.acting&&game.mode==='skills'&&game.b.units[0].moved)}
 const reset=async()=>{await page.reload();await ready();await wait(()=>game.player()&&!game.page&&!game.acting)}
 for(const name of ['Sitrus Berry','Lum Berry']){
  const before=await page.evaluate(name=>{
   const b=game.b,a=b.units[0],t=b.tiles[49]
   t.burn=name==='Sitrus Berry'?3:0;t.cloud=name==='Lum Berry'?2:0
   a.held=game.c.box[game.c.order[0]].held=name
   a.hp=Math.ceil(a.max/2)
   game.select('move')
   return {i:a.i,hp:a.hp,log:b.log.slice()}
  },name)
  await moved()
  const after=await actor()
  assert.equal(after.berryUsed,name);assert.equal(after.held,'')
  assert.equal(after.undo[5],name)
  assert.ok(!after.status.poison)
  assert.equal(after.hp,before.hp+(name==='Lum Berry'?0:Math.floor(after.max/4)-Math.ceil(.12*after.max)))
  await reset()
  assert.deepEqual(await actor(),after)
  await cmd('move');await wait(()=>game.mode==='move'&&!game.b.units[0].moved)
  const back=await actor()
  assert.equal(back.held,name);assert.equal(back.berryUsed,undefined)
  assert.equal(back.i,before.i);assert.equal(back.hp,before.hp)
  assert.deepEqual(await page.evaluate(()=>game.b.log),before.log)
  await reset();assert.deepEqual(await actor(),back)
 }
 await page.evaluate(()=>{
  const b=game.b,a=b.units[0],target=b.units[6]
  b.tiles[49].cloud=0;a.hp=a.max;a.energy=1
  a.held=game.c.box[game.c.order[0]].held='Leppa Berry'
  target.hp=55;target.held='Sitrus Berry'
  game.select('move')
 })
 await moved();await cmd('aim:Thunderbolt');await cmd('aimAt:7')
 const p=await page.evaluate(()=>game.projection)
 assert.deepEqual(p.berries.map(e=>e.name),['Sitrus Berry','Leppa Berry'])
 assert.equal((await actor()).energy,1)
 const info=await page.locator('.aim-panel').innerText()
 assert.match(info,/Sitrus Berry · \+19 HP/);assert.match(info,/Leppa Berry · \+3 EP/)
 const hp=p.rows.find(r=>r.uid===7).hp
 for(const [width,height] of [[1440,900],[1280,720],[844,390],[568,320],[390,844],[320,568]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(190)
  const bad=await page.evaluate(()=>Array.from(document.querySelectorAll('.aim-panel,.tactics-scroll,.hit-row,.aim-panel small,.aim-panel .flag')).filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(el=>[el.className,el.clientWidth,el.scrollWidth]))
  if(bad.length||[390,1440,568].includes(width))await snap('mart/projection-'+width)
  assert.deepEqual(bad,[],String(width))
  const button=await page.locator('[data-act="confirm"]').boundingBox()
  assert.ok(button&&button.y>0&&button.y+button.height<=height,width+' visible confirm')
 }
 await cmd('confirm')
 await wait(()=>!game.acting&&game.b.cur===2)
 const result=await actor()
 assert.equal(result.held,'');assert.equal(result.energy,3);assert.equal(result.berryUsed,'Leppa Berry')
 assert.deepEqual(await page.evaluate(()=>[game.b.units[6].hp,game.b.units[6].berryUsed]),[hp,'Sitrus Berry'])
 await reset()
 assert.deepEqual(await actor(),result)
 assert.deepEqual(await page.evaluate(()=>[game.b.units[6].hp,game.b.units[6].berryUsed]),[hp,'Sitrus Berry'])
 console.log('HP and poison landing Undo survived four reloads. A single move triggered two Berries exactly as forecast, including on a 320px screen.')
},1440,900,null,false,'route')
