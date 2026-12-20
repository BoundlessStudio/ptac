const openGroup=require('./kanto-open-group.cjs')
const fs=require('node:fs')
const folder='.work/kanto/reputation'
fs.mkdirSync(folder,{recursive:true})
require('./launch.cjs')(async({page,cmd,wait,ready,assert})=>{
 const {fieldParty}=await import('./kanto-fixtures.mjs')
 const {save,eight,visit,verify,clear}=await import('./kanto-path.mjs')
 const {signals}=await import('../src/kanto/silph.js')
 const {cast}=await import('../src/story.js')
 const at=k=>wait(name=>game.page===name,k)
 const tap=async key=>{await openGroup(page,key,true);return page.locator('[data-act="'+key+'"]:visible').last().tap()}
 const state=()=>page.evaluate(()=>game.c)
 const load=async c=>{verify(c);await page.evaluate(d=>game.load(d),save(c));await at('world')}
 const reload=async()=>{await page.reload();await ready();await at('world')}
 const dialog=()=>page.locator('.dialog').innerText()
 const check=async key=>{
  for(const [width,height] of [[1440,900],[844,390],[568,320],[320,568],[390,844]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(60)
   const bad=await page.evaluate(()=>[...document.querySelectorAll('.dialog,.dialog-body,.dialog-head,.foot,.k-board,.k-side,.k-scroll,.k-recognition,.k-affiliation,.feat-head,.feat-grid,.feat-row,.round-intro,.crew,.region-title')]
    .filter(el=>el.offsetWidth&&el.scrollWidth-el.clientWidth>2).map(el=>[el.className,el.scrollWidth,el.clientWidth]))
   if(bad.length||width===390||width===1440)await page.screenshot({path:folder+'/'+key+'-'+width+'.png'})
   assert.deepEqual(bad,[],key+' '+width+' '+JSON.stringify(bad))
  }
 }
 // The second Research rank reveals the full roster on the map of a
 // place the trainer has never visited. Check the gain before any tracking.
 const {landmarks,localPool}=await import('../src/kanto/atlas.js')
 const {grant}=await import('../src/kanto/rewards.js')
 const rookie=fieldParty(811)
 const target='moon'
 const habitat=page.locator('.k-habitat [data-act^="entry:"]')
 assert.ok(!rookie.visited.includes(target)&&!rookie.trail)
 rookie.bond.Research=7
 await load(rookie)
 await page.evaluate(p=>game.world(p),target)
 assert.equal(await habitat.count(),0)
 grant(rookie,'Research',1)
 await load(rookie)
 await reload()
 await page.evaluate(p=>game.world(p),target)
 const ids=await habitat.evaluateAll(btns=>btns.map(el=>+el.dataset.act.split(':')[1]))
 assert.ok(ids.length>=3)
 assert.deepEqual(ids,localPool(landmarks[target]))
 assert.ok(!(await state()).visited.includes(target))
 console.log('Research 7 → 8 · revealed all',ids.length,'species at an unvisited Mt. Moon after reload.')
 for(const group of ['Rescue','Research','League']){
  const c=eight(fieldParty(811),{check:false,group})
  visit(c,'forest')
  c.box[c.order[0]].condition=.32
  await load(c)
  const has=key=>page.locator('[data-act="'+key+'"]').count()
  assert.equal(await has('rescueCall'),Number(group==='Rescue'))
  if(group==='Rescue'){
   await tap('fieldMedicine');await check('nidoran')
   await tap('helpNidoran');await tap('journal:groups');await at('journal')
   await check('journal')
   assert.equal(await page.locator('.feat-row').count(),15)
   const tab=page.locator('[data-act="journal:groups"]')
   const readyCount=await page.locator('[data-act^="claimFeat:"]').count()
   assert.equal(await tab.innerText(),'Reputation · '+readyCount+' ready')
   assert.equal(await tab.getAttribute('aria-label'),'Reputation · '+readyCount+' ready to claim')
   assert.match(await page.locator('[data-act="milestoneList"]').innerText(),/Claim reputation/)
   await tap('milestoneList')
   assert.ok(await page.evaluate(()=>document.activeElement.dataset.act?.startsWith('claimFeat:')))
   await page.waitForTimeout(290)
   const shown=await page.evaluate(()=>{
    const el=document.activeElement,r=el.getBoundingClientRect(),style=getComputedStyle(el)
    return el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))&&style.opacity!=='0'&&style.visibility==='visible'
   })
   await page.screenshot({path:folder+'/reward-390.png'})
   assert.ok(shown,'The first ready award is visible and tappable.')
   await tap('claimFeat:medic')
   assert.equal((await state()).bond.Rescue,c.bond.Rescue+1)
   assert.equal((await state()).bag.Potion,c.bag.Potion-1)
   assert.equal(await has('claimFeat:medic'),0)
   await reload()
   assert.equal(await has('fieldMedicine'),0)
   await tap('rescueCall');await check('line');await tap('callJoy');await at('world')
   await reload()
   assert.ok(!(await state()).box[c.order[0]].condition)
   assert.equal(await has('rescueCall'),0)
   assert.deepEqual((await state()).claimedFeats,['medic'])
  }
  await tap('journal');await tap('journal:groups')
  const s=signals[group]
  assert.ok((await dialog()).includes(s.benefit))
  await tap('mission:silphTest');await at('mission')
  const text=await dialog()
  assert.ok(text.includes(cast[s.speaker][0]),text)
  assert.ok(text.includes(s.title),text)
  await check('case-'+group)
  visit(c,'silph')
  await load(c)
  await cmd('mission:silphTest');await at('brief')
  assert.ok((await dialog()).includes(s.title))
  await check('prep-'+group)
  await load(c);await cmd('menu');await tap('modes');await tap('gameMode:tournament');await at('run')
  assert.equal(await has('runInvite'),Number(group==='League'))
  if(group==='League'){
   await tap('runInvite')
   assert.match(await dialog(),/350 ₽/)
   await tap('runTeam:0');await check('cup')
   assert.match(await dialog(),/Lv. 40/i)
   await tap('runInvite');assert.match(await dialog(),/200 ₽/)
   await tap('runInvite');await tap('startRound')
   await wait(()=>game.ctx?.run?.invite&&game.b.level===37)
   await page.reload();await ready()
   await wait(()=>game.ctx?.run?.invite&&game.b.level===37)
  }
 }
 const c=eight(fieldParty(3),{check:false})
 visit(c,'r23')
 await load(c);await tap('birdNote');await at('birdNote')
 assert.match(await dialog(),/feathers/)
 visit(c,'victory')
 await load(c);await tap('birdNote');await check('moltres');await tap('mission:legend146a');await at('brief')
 clear(c,'legend146a')
 await load(c);await tap('birdNote')
 assert.match(await dialog(),/Return as Champion/)
 console.log('15 milestones, 3 Silph speakers and battle previews, field care, a saved invitational and bird sightings passed on five touch layouts.')
},390,844,undefined,true)
