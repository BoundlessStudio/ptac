const checkPortraitLayout=require('./portrait-layout.cjs')
const fs=require('node:fs')
const phone=process.argv.includes('--touch')
const size=phone?[390,844]:[1440,900]
require('./launch.cjs')(async({page,cmd,wait,ready,assert,snap})=>{
 const {validSave,restoreSave}=await import('../src/saves.js')
 fs.mkdirSync('.work/tower',{recursive:true})
 const is=p=>wait(p=>game.page===p,p)
 const data=()=>page.evaluate(()=>JSON.parse(JSON.stringify(game.snapshot())))
 const roster=()=>page.evaluate(()=>game.run.squad.map(m=>[m.floor,m.slot,m.id,m.condition,m.held]))
 const current=async()=>{
  const d=await data()
  assert.ok(validSave(d),'Invalid snapshot at '+await page.evaluate(()=>game.page))
  assert.ok(restoreSave(structuredClone(d)))
  return d
 }
 const saved=async p=>{
  const before=await current()
  await page.reload();await ready();await is(p)
  const after=await current()
  delete before.saved;delete after.saved
  assert.deepEqual(after,before,'Reload at '+p)
 }
 const tap=phone?async s=>page.locator('[data-act="'+s+'"]').last().tap():cmd
 const layout=async(label,all=false)=>{
  if(phone)return
  for(const [w,h] of (all?[[1440,900],[1024,768],[768,1024],[844,390],[667,375],[568,320],[430,932],[390,844],[360,740],[320,568]]:[[1440,900],[568,320],[390,844],[320,568]])){
   await page.setViewportSize({width:w,height:h});await page.waitForTimeout(100)
   const issues=await page.evaluate(checkPortraitLayout,'.tower-room,.tower-room *,.dialog-body,.foot,.match-row')
   if(issues.length||[1440,390,844].includes(w))await snap('tower/'+label+'-'+w)
   assert.deepEqual(issues,[],label+' at '+w+' '+JSON.stringify(issues).slice(0,240))
  }
  await page.setViewportSize({width:size[0],height:size[1]})
 }
 const clear=async(n)=>{
  await wait(()=>game.ready&&!game.acting&&!game.page&&game.player())
  const record=await current()
  assert.equal(record.ctx.run.n,n-1)
  if(n===11){
   // The opposing lead has already lowered Exeggutor's Sp. Def. Assigning
   // b.end directly here would skip the engine's real stage cleanup.
   assert.ok(record.b.units.some(u=>u.id===103&&u.stages?.spDefense===-2))
   await page.evaluate(()=>{game.settings.speed=2.5;game.settings.reduced=true})
   await cmd('auto')
   await wait(()=>game.page==='result',null,90000)
   const ended=await current()
   assert.equal(ended.b.end,'win')
   assert.ok(ended.b.actions>record.b.actions)
   assert.ok(ended.b.units.every(v=>!v.stages))
   assert.ok(ended.b.reward.next.squad.every(v=>!v.stages))
   await saved('result')
  }else await page.evaluate(n=>{
   const b=game.b
   const team=b.units.filter(v=>!v.side&&!v.npc)
   if(n===1||n===5){
    team[1].hp=0;team[0].hp=Math.max(2,team[0].max-40)
   }
   b.reason='UI test victory';b.end='win';game.begin()
  },n)
  await is('result');await current()
  await tap('advanceRound');await is('towerRecruit')
 }
 const go=async()=>{
  await tap('startRound');await ready()
  for(let k=0;k<6;k++){
   await wait(()=>game.ctx.kind==='tower'&&game.ready&&!game.acting&&(game.player()||game.page==='replace'))
   if(await page.evaluate(()=>game.page!=='replace'))break
   const action=await page.locator('[data-act^="replacePick:"]').first().getAttribute('data-act')
   await tap(action);await tap(action.replace('replacePick','sendNext'))
  }
 }
 await page.evaluate(()=>{game.settings.speed=2.5;game.settings.reduced=true})
 const initial=await current()
 await tap('menu');await tap('modes')
 assert.equal(await page.locator('[data-act="gameMode:tower"]').count(),1)
 await tap('gameMode:tower');await is('towerDraft')
 assert.equal(await page.locator('[data-act^="twPick:"]').count(),6)
 assert.ok(await page.locator('[data-act="twReview"]').isDisabled())
 await tap('twPick:0');await tap('twPick:2');await tap('twPick:5')
 assert.equal((await roster()).length,2)
 await layout('draft',true)
 await tap('twStats:rent:3');await is('towerProfile')
 assert.equal(await page.locator('.switch-stats span').count(),6)
 assert.equal(await page.locator('.move-row').count(),4)
 await layout('details')
 await tap('twBack');await saved('towerDraft')
 await tap('twReview');await is('run');await tap('twRedraft');await tap('twPick:2');await tap('twPick:1');await tap('twReview')
 await is('run');await layout('preview')
 assert.equal(await page.locator('.tw-floor h3').innerText(),'Defeat the opposing team')
 assert.match(await page.locator('.tw-empty').innerText(),/third starter/)
 await tap('twSwap:0');await tap('twSwap:1')
 const picked=await roster()
 await saved('run')
 await tap('matchups');await is('matchups');await tap('orderSave');await is('run')
 assert.deepEqual(await roster(),picked)
 await go()
 await saved('')
 assert.equal((await current()).c.coins,initial.c.coins)
 let held
 for(let n=1;n<=12;n++){
  await clear(n)
  const scout=await page.locator('.tw-scout .tw-foes>span').evaluateAll(foes=>foes.map(el=>el.title))
  assert.equal(scout.length,n===12?0:n<8?2:3)
  assert.equal(await page.locator('.tw-scout .tw-foes>span>svg').count(),[3,7,11].includes(n)?1:0)
  if(n===11)await layout('scout',true)
  const rivals=await page.locator('[data-act^="twSelect:"]').evaluateAll(nodes=>nodes.map(el=>el.dataset.act))
  assert.ok(rivals.length)
  if(n%4===0)assert.ok(!rivals.includes('twSelect:0'))
  await tap(rivals[0])
  if(n===1){
   await layout('offer')
   await saved('towerRecruit')
  }
  if(n<=4)await tap('twTake')
  else if(n===5||n===6||n===12){
   const before=await roster()
   await tap('twCompare');await is('towerCompare')
   assert.ok(await page.locator('[data-act="twReplace"]').isDisabled())
   await tap('twTarget:4')
   assert.equal(await page.locator('.tw-values b').count(),12)
   assert.equal(await page.locator('.tw-move-list>span').count(),8)
   if(n===5){
    await layout('compare',true)
    await saved('towerCompare')
    await tap('twStats:team:4');await is('towerProfile')
    assert.equal(await page.locator('.switch-stats span').count(),6)
    await tap('twBack');await is('towerCompare')
    await tap(rivals[0].replace('twSelect:','twStats:offer:'));await is('towerProfile')
    await tap('twBack');await is('towerCompare')
    assert.ok(!(await page.locator('[data-act="twReplace"]').isDisabled()))
    await tap('twBack');await tap('twCompare');await tap('twTarget:4')
   }
   await tap(n===6?'twSkip':'twReplace')
   const after=await roster()
   if(n===6)assert.deepEqual(after,before)
   else{
    assert.deepEqual(after.filter((_,i)=>i!==4),before.filter((_,i)=>i!==4))
    assert.deepEqual([after[4][0],after[4][3]],[n,1])
   }
  }else await tap('twSkip')
  if([3,6,9].includes(n)){
   await is('towerSupply')
   assert.equal(await page.locator('.tw-gift').count(),3)
   await tap(n===6?'twSupply:2':'twSupply:0')
   if(n===3){await layout('supply');await saved('towerSupply')}
   await tap('twCollect')
  }
  if(n===12)break
  await is('run')
  assert.deepEqual(await page.locator('.tw-floor .tw-foes>span').evaluateAll(foes=>foes.map(el=>el.title)),scout)
  if([3,7,11].includes(n))assert.equal(await page.locator('.tw-floor h3').innerText(),'Defeat '+scout[0])
  if(n===1){
   assert.ok(await page.locator('[data-act="twSwap:1"]').isDisabled())
   await tap('twHeal:1');await tap('twTreat:1:Revive')
   await tap('twHeal:0');await tap('twTreat:0:Potion')
   assert.equal((await roster())[1][3],.5)
  }
  if(n===3){
   held=await page.evaluate(()=>game.run.locker[0])
   await tap('twKit:0');await tap('twEquip:0:0')
   assert.equal((await roster())[0][4],held)
  }
  if(n===4){
   assert.equal(await page.locator('.tw-starts .tw-member').count(),3)
   assert.equal(await page.locator('.tw-bench .tw-member').count(),3)
   await layout('prep',true)
   const before=await roster()
   await tap('twSwap:0');await tap('twSwap:5')
   ;[before[0],before[5]]=[before[5],before[0]]
   assert.deepEqual(await roster(),before)
   await tap('twSwap:3');await tap('twSwap:1')
   ;[before[1],before[3]]=[before[3],before[1]]
   assert.deepEqual(await roster(),before)
   await saved('run')
   assert.deepEqual(await roster(),before)
   await tap('twQuit');await tap('twBack');await is('run')
  }
  if(n===5)await layout('fainted',true)
  const expected=(await roster()).filter(v=>v[3]).slice(0,3).map(m=>m.slice(0,3))
  await go()
  const d=await current()
  // An enemy can already have knocked out a starter and forced a send-out.
  assert.deepEqual(d.b.units.filter(v=>!v.side&&!v.npc&&v.index<3).map(m=>[m.floor,m.slot,m.id]),expected)
  assert.deepEqual(d.c.bag,initial.c.bag)
  assert.deepEqual(d.c.box,initial.c.box)
 }
 await is('towerPrize')
 assert.equal(await page.locator('[data-act^="twPrize:"]').count(),1+(await roster()).filter(m=>m[0]).length)
 await tap('twPrize:4')
 await layout('prize',true)
 await saved('towerPrize')
 const unclaimed=await current()
 await tap('twReviewPrize');await layout('review');await tap('twBack')
 await tap('twPrize:-1');await tap('twReviewPrize');await tap('twClaim');await is('towerWon')
 await saved('towerWon')
 const paid=await current()
 assert.equal(paid.c.coins,initial.c.coins+600)
 assert.deepEqual(paid.c.box,initial.c.box)
 await page.evaluate(async d=>game.load(d),unclaimed)
 await is('towerPrize');await tap('twReviewPrize');await tap('twClaim');await is('towerWon')
 await saved('towerWon')
 const won=await current()
 assert.equal(won.c.coins,initial.c.coins)
 assert.equal(won.c.box.length,initial.c.box.length+1)
 assert.equal(won.c.box.at(-1).met.tower,12)
 assert.equal(won.c.box.at(-1).held,'')
 assert.deepEqual(won.c.bag,initial.c.bag)
 await tap('finishMode');await ready()
 assert.deepEqual((await current()).ctx,initial.ctx)
 console.log('Tower UI · all 12 floors, reloads, exact swaps, swaps at capacity, medicine, gear, both prizes and return to story passed',size)
},...size,null,phone,'champion')
