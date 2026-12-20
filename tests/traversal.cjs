// Use the same roads and field puzzles as the player. The active team
// deliberately lacks Fly, Surf, Dig and Teleport. Each helper is in the PC.
const fs=require('node:fs')
fs.mkdirSync('.work/traversal',{recursive:true})
require('./launch.cjs')(async({page,cmd,ready,wait,snap,assert})=>{
 const {fieldParty}=await import('./kanto-fixtures.mjs')
 const {visit,helper,clear,verify,save,rocketRoute,solutions}=await import('./kanto-path.mjs')
 const {guideFor,canTraverse,compatible,findHelper,travelNote,teachers}=await import('../src/traversal.js')
 const {passes,catalogByKey}=await import('../src/story.js')
 const {species}=await import('../src/roster.js')
 const {landmarks}=await import('../src/kanto/atlas.js')
 const {travelPlan}=await import('../src/kanto/travel.js')
 const c=fieldParty(97,[1])
 for(const i of [84,60,46,63,92,129,12])helper(c,i)
 c.order=[5,6,7]
 const sizes=[[1280,720],[390,844],[844,390],[320,568],[568,320]]
 const state=()=>page.evaluate(()=>game.c)
 const load=async d=>{
  verify(d)
  await page.evaluate(s=>game.load(s),save(d))
  await wait(()=>game.page==='world')
 }
 const locate=async id=>{
  await cmd('destinations');await cmd('locate:'+id)
  assert.equal(await page.evaluate(()=>game.mapSelected),id)
 }
 const arrive=id=>wait(id=>game.c.place===id&&game.page==='world',id)
 const fit=async name=>{
  for(const [width,height] of sizes){
   await page.setViewportSize({width,height});await page.waitForTimeout(110)
   const bad=await page.locator('.dialog,.dialog-body,.k-board,.k-control,.k-task,.k-journal-tabs,.foot,.k-ready').evaluateAll(els=>
    els.filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2&&!el.matches('.tabs')).map(el=>[el.className,el.scrollWidth,el.clientWidth]))
   assert.deepEqual(bad,[],name+' at '+width+' '+JSON.stringify(bad))
   if([390,568].includes(width))await snap('traversal/'+name+'-'+width)
  }
  await page.setViewportSize({width:1280,height:720})
 }
 const techniques=async()=>{
  await cmd('journal');await cmd('journal:moves')
  await wait(()=>game.page==='journal')
  return page.locator('.dialog-body').innerText()
 }
 await load(c)
 // The Journal now separates the teaching quest from helper ownership.
 // Check the actual row and its action, not just the standalone travel hint.
 const verifyJournal=async earned=>{
  assert.match(await techniques(),/Pokémon in your PC can help too\. No battle move slot needed\./)
  for(const [k,name] of Object.entries(passes)){
   const job=catalogByKey[teachers[k]],helper=compatible(c,k)
   const row=page.locator('.k-list .k-task[data-act="mission:'+job.key+'"]')
   assert.equal(await row.count(),1,k)
   assert.equal(await row.locator('b').first().innerText(),name+(earned?' · Earned':''),k)
   const words=(await row.innerText()).replace(/\s+/g,' ')
   const address='Finish “'+job.title+'” · '+landmarks[job.place].name
   assert.equal(words.includes(address),!earned,k+' · '+words)
   const pc=helper&&c.order.every(i=>c.box[i]!==helper)
   const note=helper?(helper.nickname||species[helper.id].name)+(pc?' (PC)':'')+' can help with '+name+'.':findHelper(k)
   assert.ok(words.includes(note),k+' · '+words)
   const hint=travelNote(c,k)
   if(!earned)assert.ok(hint.includes(job.title)&&hint.includes(name),hint)
   else if(helper)assert.equal(hint,note+' No battle slot needed.')
   else assert.ok(hint.includes(note),hint)
  }
 }
 await verifyJournal(false)
 assert.equal(await page.locator('.k-list .k-task').count(),7)
 for(const id of ['swim','fly','cut','phase','burrow','strength','flash']){
  assert.ok(!guideFor(c,id))
  assert.ok(!c.techniques.includes(id),id)
 }
 await fit('locked')
 await page.keyboard.press('Escape');await locate('r19')
 assert.match(await page.locator('.k-lock').innerText(),/Surf/)
 assert.equal(await page.locator('[data-act="go:r19"]').count(),0)
 await locate('pallet')
 assert.equal(await page.locator('[data-act="go:pallet:fly"]').count(),0)
 for(const key of ['post','warden','network','tunnel','beacon','boulder'])clear(c,key)
 for(const i of [0,1,2,3,4,5,6])for(const k of ['coach','gym'])clear(c,k+i)
 for(const k of [...rocketRoute,'coach7','gym7'])clear(c,k)
 await load(c)
 await verifyJournal(true)
 for(const [key,n] of [['fly',84],['swim',60],['phase',63],['burrow',46]]){
  assert.ok(c.order.every(i=>!canTraverse(c.box[i],key)))
  assert.equal(guideFor(c,key).id,n)
  assert.ok(travelNote(c,key).includes('(PC)'),key)
 }
 await fit('earned')
 await page.keyboard.press('Escape');await locate('pallet');await cmd('go:pallet:fly')
 await arrive('pallet')
 assert.deepEqual((await state()).order,c.order)
 assert.equal((await state()).hour,(c.hour+1)%24)
 await locate('r1');await cmd('go:r1');await arrive('r1')
 await cmd('go:pallet:teleport');await arrive('pallet')
 const check=async(id,from,width,height)=>{
  const run=structuredClone(c)
  visit(run,from,true)
  assert.equal(travelPlan(run,id).to,id)
  await load(run)
  await page.setViewportSize({width,height})
  await locate(id);await cmd('go:'+id)
  await wait(()=>game.page==='fieldPuzzle')
  await cmd('puzzle:cancel')
  assert.ok(!(await state()).puzzle&&!(await state()).opened.includes(id))
  await locate(id);await cmd('go:'+id);await cmd('puzzle:reset')
  const [first,...rest]=solutions[id]
  await cmd('puzzle:'+first)
  const mid=await state()
  assert.equal(mid.puzzle.id,id)
  await page.reload();await ready();await wait(()=>game.page==='fieldPuzzle')
  assert.deepEqual((await state()).puzzle,mid.puzzle)
  await fit(id)
  await page.setViewportSize({width,height})
  for(const action of rest)await cmd('puzzle:'+action)
  await arrive(id)
  const arrived=await state()
  assert.ok(arrived.opened.includes(id)&&!arrived.puzzle&&!arrived.destination)
  assert.deepEqual(arrived.box.map(m=>m.moves),run.box.map(m=>m.moves))
  assert.deepEqual(arrived.order,run.order)
  verify(arrived)
  if(id==='rock'){
   assert.equal(arrived.entrance,from)
   await cmd('go:'+from+':dig')
  }else{
   await locate(from);await cmd('go:'+from)
  }
  await arrive(from)
  await locate(id);await cmd('go:'+id);await arrive(id)
  assert.equal((await state()).opened.filter(x=>x===id).length,1)
 }
 await check('grove','celadon',1440,900)
 await check('rock','r9',390,844)
 await check('seafoam','r19',844,390)
 await check('victory','r23',320,568)
 console.log('All seven techniques, four PC helpers, four saved puzzles, cancel, reset, revisit and equipped moves passed.')
},1280,720,null,true)
