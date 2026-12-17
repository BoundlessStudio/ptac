// This synthetic file was created by the unmodified v28 campaign engine.
// All 151 species have their former starting four. A Magnemite named
// Magnet is holding a Magnet and also knows the move formerly called Magnet.
const fs=require('node:fs')
const fixture='tests/fixtures/v28-sunbrook.json'
require('./launch.cjs')(async({page,cmd,ready,wait,assert})=>{
 const {currentName}=await import('../src/move-names.js')
 const {validSave}=await import('../src/saves.js')
 const legacy=JSON.parse(fs.readFileSync(fixture))
 const oldDitto=legacy.c.box.find(m=>m.id===132)
 assert.deepEqual(oldDitto.moves,['Transform','Vault','Fortify','Transpose'])
 const ditto={...oldDitto,moves:['Transform']}
 const moves=legacy.c.box.map(m=>m.id===132?ditto.moves:m.moves.map(currentName))
 const slot=80
 const check=async()=>{
  const data=await page.evaluate(()=>({c:game.c,b:game.b}))
  const magnet=data.c.box[slot]
  assert.equal(data.c.box.length,151)
  assert.deepEqual(data.c.box.map(m=>m.moves),moves)
  assert.deepEqual(data.c.box.find(m=>m.id===132),ditto)
  assert.equal(magnet.nickname,'Magnet')
  assert.equal(magnet.held,'Magnet')
  assert.equal(magnet.moves[0],'Magnetic Tug')
  assert.deepEqual(data.b.units[0].moves,magnet.moves)
  assert.equal(data.b.units[0].name,'Magnet')
  assert.equal(data.b.units[0].held,'Magnet')
  return data.b
 }
 await cmd('menu');await cmd('saveMenu')
 const before=await page.evaluate(()=>JSON.stringify(game.b))
 const send=async()=>{
  await page.locator('#restore').setInputFiles(fixture)
  await wait(()=>game.page==='confirm')
 }
 await send()
 await cmd('back')
 assert.equal(await page.evaluate(()=>JSON.stringify(game.b)),before)
 await send()
 await cmd('restoreSlot')
 await ready()
 const b=await check()
 assert.equal(b.cur,legacy.b.cur)
 assert.equal(b.time,legacy.b.time)
 assert.equal(b.seed,legacy.b.seed)
 await page.evaluate(()=>{game.settings.reduced=true;game.settings.speed=2.5})
 await cmd('wait')
 await wait(()=>game.player()&&!game.acting&&game.b.cur===1)
 await check()
 await cmd('skills')
 assert.equal(await page.locator('.palette .skill-choice').count(),4)
 await cmd('aim:Magnetic Tug')
 await wait(()=>game.mode==='aim'&&game.skill.name==='Magnetic Tug')
 await cmd('back');await cmd('back');await cmd('menu');await cmd('saveMenu')
 const download=page.waitForEvent('download')
 await cmd('export:1')
 const out=JSON.parse(fs.readFileSync(await (await download).path()))
 assert.ok(validSave(out))
 assert.deepEqual(out.c.box.map(m=>m.moves),moves)
 assert.deepEqual(out.c.box.find(m=>m.id===132),ditto)
 await page.reload();await ready()
 const loaded=await check()
 assert.equal(loaded.time,out.b.time)
 assert.equal(loaded.cur,out.b.cur)
 console.log('All 151 loadouts checked on import, resume, export and reload. Ditto kept its attributes with Transform alone. Held Magnet, nickname and Magnetic Tug preserved.')
})
