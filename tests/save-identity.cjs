const {mkdirSync}=require('node:fs')
const layout=require('./portrait-layout.cjs')
mkdirSync('.work/kanto/slots',{recursive:true})
require('./launch.cjs')(async({page,cmd,wait,assert,snap})=>{
 const {viridian,save,verify}=await import('./kanto-path.mjs')
 const {postgame}=await import('./kanto-fixtures.mjs')
 const journey=(name,seed)=>{
  const c=viridian(4,seed)
  c.trainer.name=name;c.cityStep=5
  verify(c)
  return save(c)
 }
 const slots=[journey('Dan & Brook',192),journey('WWWWWWWWWWWWWW',193),save(postgame())]
 const [one,two,champion]=slots
 const active=key=>wait(k=>game.page===k,key)
 const stored=()=>page.evaluate(()=>Array.from({length:10},(_,i)=>JSON.parse(localStorage.getItem('ptac-kanto-3-'+(i+1)))))
 const touched=async name=>{
  for(const [width,height] of [[320,568],[480,320],[844,390],[390,844],[1024,768],[1440,900]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(74)
   const issues=await page.evaluate(layout,'.dialog,.dialog-body,.save-row,.save-row>div,.save-row h3,.save-row p,.foot')
   if(issues.length||width===320||width===844)await snap('kanto/slots/'+name+'-'+width)
   assert.deepEqual(issues,[],name+' '+width)
  }
 }
 const names=async()=>{
  const rows=page.locator('.save-row[role=group]')
  const headers=await rows.locator('h3').allTextContents()
  assert.equal(headers.length,10)
  assert.deepEqual(headers.slice(3),Array(7).fill('Empty'))
  assert.equal(headers[0],'Dan & Brook · Viridian City')
  assert.equal(headers[1],two.c.trainer.name+' · Viridian City')
  assert.match(await rows.nth(2).innerText(),new RegExp('Champion.*'+champion.c.commitment))
  assert.ok((await rows.first().getAttribute('aria-label')).includes(one.c.trainer.name))
 }
 await page.evaluate(async slots=>{
  for(const [i,d] of slots.entries())localStorage.setItem('ptac-kanto-3-'+(i+1),JSON.stringify(d))
  await game.load(slots[0])
 },slots)
 await active('world')
 await cmd('menu');await cmd('saveMenu');await active('saves')
 const before=await stored()
 await names();await touched('slots')
 await cmd('copy:2');await active('confirm')
 const copy=await page.locator('.dialog-body').innerText()
 assert.ok(copy.includes(one.c.trainer.name)&&copy.includes(two.c.trainer.name))
 await cmd('back');await active('saves')
 assert.deepEqual(await stored(),before)
 await page.reload();await cmd('saveMenu');await active('saves')
 await names();await touched('title')
 await cmd('newGame:3');await active('confirm')
 assert.ok((await page.locator('.dialog-body').innerText()).includes(champion.c.trainer.name))
 await cmd('back')
 const choose=async()=>{
  const ready=page.waitForEvent('filechooser')
  await cmd('import:2')
  const dialog=await ready
  await dialog.setFiles({name:'one.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(one))})
  await active('confirm')
 }
 await choose()
 const replace=await page.locator('.dialog-body').innerText()
 assert.ok(replace.includes('Replace slot 2')&&replace.includes(one.c.trainer.name)&&replace.includes(two.c.trainer.name))
 await touched('replace')
 await cmd('back');await active('saves')
 assert.deepEqual(await stored(),before)
 await choose();await cmd('restoreSlot');await active('world')
 const after=await stored()
 assert.deepEqual(after[0],before[0])
 assert.deepEqual(after[2],before[2])
 assert.deepEqual(after.slice(3),before.slice(3))
 assert.equal(after[1].c.trainer.name,'Dan & Brook')
 assert.equal(after[1].c.seed,one.c.seed)
 assert.equal(await page.evaluate(()=>game.slot),2)
 console.log('Distinct slot identities, commitments, overwrite prompts, cancel without changes and isolated restore passed at six sizes.')
},390,844,null,true)
