require('./launch.cjs')(async({cmd,page,wait,ready,assert})=>{
 const fs=require('node:fs')
 const {viridian,helper,save}=await import('./kanto-path.mjs')
 const {validSave}=await import('../src/saves.js')
 const c=viridian(4,8)
 helper(c,16)
 const v={...c.box[1],nickname:'Scout',met:{place:'r1',day:1,map:1,level:5,ball:'Poké Ball'}}
 while(c.box.length<5000)c.box.push(v)
 const original=Buffer.from(JSON.stringify(save(c),null,1))
 assert.ok(original.length>2000000)
 const upload=buffer=>page.locator('#restore').setInputFiles({name:'backup.json',mimeType:'application/json',buffer})
 async function backup(){
  const file=page.waitForEvent('download')
  await cmd('export:1')
  const result=await file
  assert.match(result.suggestedFilename(),/Kanto-slot-1/)
  const bytes=fs.readFileSync(await result.path())
  assert.ok(validSave(JSON.parse(bytes)))
  return bytes
 }
 await cmd('menu');await cmd('saveMenu')
 await upload(original);await cmd('restoreSlot')
 await wait(()=>game.ready&&game.home&&game.c.box.length===5000)
 await ready()
 const key='ptac-kanto-3-1'
 assert.deepEqual(await page.evaluate(k=>{
  const previous=localStorage.getItem(k)
  const count=JSON.parse(previous).c.box.length
  game.c.box.push(structuredClone(game.c.box[1]))
  const saved=game.save()
  game.c.box.pop()
  return [count,saved,game.invalidSnapshot,previous===localStorage.getItem(k)]
 },key),[5000,false,true,true])
 // Fill this throwaway Playwright origin until the next, slightly larger
 // journey cannot fit. No writes to the user's browser profile.
 const quota=await page.evaluate(k=>{
  const previous=localStorage.getItem(k)
  let index=0
  for(const size of [250000,5000,100])for(let j=0;j<70;j++){
   try{localStorage.setItem('filler'+index++,'x'.repeat(size))}catch{break}
  }
  game.c.log.unshift('Day 1 · '+'R'.repeat(1400))
  const saved=game.save()
  const same=localStorage.getItem(k)===previous
  for(let n=0;n<index;n++)localStorage.removeItem('filler'+n)
  game.saveMenu()
  return [saved,game.storageWarning,same,game.invalidSnapshot]
 },key)
 assert.deepEqual(quota,[false,true,true,false])
 const copy=await backup()
 assert.equal(JSON.parse(copy).c.log[0],'Day 1 · '+'R'.repeat(1400))
 const bad=JSON.parse(copy)
 bad.c.box.push(bad.c.box.at(-1))
 await upload(Buffer.from(JSON.stringify(bad)))
 await wait(()=>document.querySelector('#toast').textContent.includes('cannot be imported'))
 assert.equal(await page.evaluate(()=>game.c.box.length),5000)
 await upload(copy);await cmd('restoreSlot')
 await wait(()=>game.home&&!game.storageWarning&&game.c.log[0].length>1400)
 await page.reload();await ready()
 assert.deepEqual(await page.evaluate(()=>[game.c.box.length,game.c.box.at(-1).nickname,game.c.log[0].length]),[5000,'Scout',1408])
 console.log('Full PC · imported',original.length,'bytes, exported and reimported',copy.length,'bytes. Invalid and out-of-quota writes preserved the previous browser save.')
})
