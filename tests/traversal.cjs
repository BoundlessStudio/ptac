const fs=require('node:fs')
require('./launch.cjs')(async({page,cmd,wait,snap,assert,ready})=>{
 fs.mkdirSync('.work/traversal',{recursive:true})
 const {newCampaign}=await import('../src/campaign.js')
 const {createMon}=await import('../src/roster.js')
 const {validSave}=await import('../src/saves.js')
 const c=newCampaign(9184)
 c.done=Array.from({length:16},(_,i)=>i)
 c.badges=[0,1,2,3];c.visits=c.badges.slice();c.region=1;c.hour=7
 c.caught=[84,12,60,46,63,92,129];c.seen=c.caught.slice()
 c.order=[0,1,5,6]
 c.box=c.caught.map(id=>createMon(id,id===84?5:15))
 const load=async()=>{
  assert.ok(validSave({version:2,c,home:true}))
  await page.evaluate(async c=>{
   game.settings.reduced=true
   await game.load({version:2,c,home:true})
  },c)
  await wait(()=>game.page==='world')
 }
 const fit=async name=>{
  for(const [width,height] of [[1280,720],[390,844],[844,390],[320,568],[568,320]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(110)
   const label=page.locator('.traversal-note')
   await label.scrollIntoViewIfNeeded()
   assert.ok(await label.evaluate(e=>{
    const r=e.getBoundingClientRect()
    return !!e.clientWidth&&e.scrollWidth<=e.clientWidth+1&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight
   }),name+' overflow at '+width)
   if(width===390||width===568)await snap('traversal/'+name+'-'+width)
  }
 }
 const brief=async n=>{
  await cmd('quests')
  await cmd('brief:side:'+n)
  await wait(()=>game.page==='brief')
  return page.locator('.traversal-note').innerText()
 }
 await load()
 assert.match(await brief(12),/Requires Fly/)
 assert.match(await page.locator('.brief .note').innerText(),/Doduo learns Fly at Lv. 6/)
 assert.equal(await page.locator('[data-act=deploy]').count(),0)
 await fit('locked')
 // Butterfree, Magikarp and Gastly have the natural movement traits.
 // A qualified Pokémon in storage should help the player find a solution.
 for(const [region,n,name] of [[0,5,'Poliwag'],[2,19,'Paras'],[3,26,'Abra']]){
  c.region=region;await load()
  assert.match(await brief(n),/Requires/)
  assert.match(await page.locator('.brief .note').innerText(),new RegExp(name+' from the PC'))
  assert.equal(await page.locator('[data-act=deploy]').count(),0)
 }
 c.order=[0,1,2,3,4,5]
 c.box[0].level=6
 assert.ok(!c.box[0].moves.includes('Fly'))
 for(const [region,n,out] of [[0,5,'Poliwag knows Surf'],[2,19,'Paras knows Dig'],[3,26,'Abra knows Teleport'],[1,12,'Doduo knows Fly']]){
  c.region=region;await load()
  assert.match(await brief(n),new RegExp(out+'.*unequipped'))
  assert.equal(await page.locator('[data-act=deploy]').count(),1)
 }
 await fit('ready')
 await cmd('team');await cmd('detail:0');await cmd('profile:moves')
 assert.match(await page.locator('.traversal-note').innerText(),/Field skills.*Fly.*No battle slot needed/i)
 await fit('profile')
 await cmd('team:party');await cmd('back');await wait(()=>game.page==='brief')
 await cmd('quests');await wait(()=>game.page==='quests')
 await cmd('world')
 await cmd('region:0')
 assert.match(await page.locator('#modal').innerText(),/Fly with Doduo · 1 hour/i)
 await page.locator('[data-act^="travel:0:"]').click()
 await wait(()=>game.page==='world'&&game.c.region===0)
 assert.equal(await page.evaluate(()=>game.c.hour),8)
 await page.reload();await ready()
 await wait(()=>game.page==='world')
 assert.match(await brief(5),/Poliwag knows Surf/)
 assert.deepEqual(await page.evaluate(()=>game.c.box[0].moves),c.box[0].moves)
 console.log('Four traversal gates, PC and level hints, party skills, unequipped Fly, one-hour travel and reload passed on five layouts.')
},1280,720,null,true)
