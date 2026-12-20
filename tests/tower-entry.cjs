const fs=require('node:fs')
require('./launch.cjs')(async({page,wait,ready,assert,snap})=>{
 fs.mkdirSync('.work/tower',{recursive:true})
 const {postgame}=await import('./kanto-fixtures.mjs')
 const {save}=await import('./kanto-path.mjs')
 const {validSave}=await import('../src/saves.js')
 const {reachFloor,clearFloor}=await import('./tower-fixture.mjs')
 const tap=key=>page.locator('[data-act="'+key+'"]').last().tap()
 const is=key=>wait(k=>game.page===k,key)
 const body=()=>page.locator('#modal').innerText()
 const snapshot=async()=>{
  const d=await page.evaluate(()=>JSON.parse(JSON.stringify(game.snapshot())))
  assert.ok(validSave(d),'Save at '+await page.evaluate(()=>game.page))
  return d
 }
 const load=async d=>{
  await page.evaluate(async d=>{game.settings.speed=2.5;game.settings.reduced=true;await game.load(d)},d)
 }
 const reload=async p=>{await page.reload();await ready();await is(p)}
 const menu=async()=>{await tap('menu');await tap('modes');await tap('gameMode:tower');await is('towerDraft')}
 const choose=async()=>{await tap('twPick:0');await tap('twPick:1');await tap('twReview');await is('run')}
 const start=async()=>{
  await tap('startRound')
  await wait(()=>game.ctx.kind==='tower'&&game.ready&&!game.acting&&game.player())
 }
 const complete=async outcome=>{
  await page.evaluate(outcome=>{game.b.reason='Test '+outcome;game.b.end=outcome;game.begin()},outcome)
  await is('result')
 }
 const c=postgame(12)
 c.coins=50;c.tower=6
 await load(save(c))
 await menu();await tap('twPick:0');await tap('twCancel');await is('modes')
 await tap('menu');await is('menu');await tap('world');await is('world')
 await menu();await tap('twPick:0');await reload('towerDraft')
 // Resuming a draft from the title opens Modes directly.
 await tap('twCancel');await is('modes');await tap('world');await is('world')
 assert.equal((await snapshot()).c.towerEntry,undefined)
 await menu();await choose();await start()
 const first=await snapshot()
 assert.equal(first.c.coins,50)
 assert.equal(first.c.towerEntry.id,1)
 await tap('menu');await tap('modes');await is('modes')
 assert.match(await body(),/Tower run is paused/)
 await tap('gameMode:skirmish');await is('confirm');await tap('back');await is('modes')
 assert.deepEqual((await snapshot()).c.towerEntry,first.c.towerEntry)
 await tap('menu');await is('menu')
 await tap('retire');await tap('leave');await is('world')
 assert.equal((await snapshot()).c.towerEntry.closed,true)
 await menu();await choose()
 assert.match(await body(),/50 ₽/)
 assert.deepEqual((await snapshot()).c.towerEntry, {id:1,cleared:0,closed:true})
 await reload('run')
 await start()
 assert.equal((await snapshot()).c.coins,0)
 await reload('')
 assert.equal((await snapshot()).c.coins,0)
 for(let n=1;n<=4;n++){
  await complete('win')
  assert.equal((await snapshot()).c.coins,n===4?50:0)
  if(n===4){
   await reload('result');await tap('resultLog');await tap('result')
   assert.equal((await snapshot()).c.coins,50)
   assert.match(await body(),/Entry refunded/)
  }
  await tap('advanceRound');await is('towerRecruit')
  const rival=await page.locator('[data-act^="twSelect:"]').first().getAttribute('data-act')
  await tap(rival);await tap('twTake')
  if(n===3){await tap('twSupply:2');await tap('twCollect')}
  await is('run')
  if(n<4)await start()
 }
 const restored=await snapshot()
 assert.equal(restored.c.towerEntry.id,2)
 assert.equal(restored.c.tower,6)
 assert.equal(restored.c.coins,50)
 await tap('twQuit');await tap('twLeave');await is('world')
 await menu();await choose();await start()
 await complete('loss');await tap('finishMode');await is('world')
 await menu();await tap('twPick:0');await tap('twPick:1')
 assert.match(await body(),/need 50 ₽ more/i)
 assert.ok(await page.locator('[data-act="twReview"]').isDisabled())
 await tap('twCancel');await is('modes')
 const broke=await snapshot()
 assert.equal(broke.c.coins,0)
 assert.deepEqual(broke.c.towerEntry,{id:3,cleared:0,closed:true})
 assert.deepEqual(broke.c.bag,c.bag)
 assert.deepEqual(broke.c.box,c.box)
 assert.deepEqual(broke.c.hunt,first.c.hunt)
 // Explicit same-species taps in landscape, with a fainted slot between
 // healthy leads and reserves. The selected name must remain in view.
 const camp=postgame(12)
 const r=reachFloor(camp,4)
 const {state,next}=clearFloor(camp,r,b=>{b.units[0].hp=0;b.units[1].hp=40})
 state.b.reward.atCamp=true
 await load(state);await is('towerRecruit');await tap('twSkip');await is('run')
 assert.equal(next.squad[1].id,next.squad[2].id)
 const list=()=>page.evaluate(()=>game.run.squad.map(m=>[m.id,m.floor,m.slot,m.condition]))
 const old=await list()
 await tap('twSwap:2')
 assert.ok(await page.locator('[data-act="twCancelSwap"]').isVisible())
 await tap('twCancelSwap');assert.deepEqual(await list(),old)
 await tap('twSwap:5');await page.locator('[data-act="twSwap:1"]').scrollIntoViewIfNeeded()
 await snap('tower/landscape-pending')
 await tap('twSwap:1')
 const expected=old.slice()
 ;[expected[1],expected[5]]=[old[5],old[1]]
 assert.deepEqual(await list(),expected)
 await tap('twSwap:2');await tap('twSwap:5')
 ;[expected[2],expected[5]]=[expected[5],expected[2]]
 await reload('run')
 assert.deepEqual(await list(),expected)
 await tap('twStats:team:5');await is('towerProfile')
 assert.equal(await page.locator('.move-row').count(),4)
 await tap('twBack');await tap('twHeal:0');await tap('twTreat:0:Revive')
 assert.equal((await list())[0][3],.5)
 await tap('twKit:0');await tap('twEquip:0:0')
 await reload('run');await tap('twKit:0');await tap('twEquip:0:-1')
 assert.equal((await snapshot()).b.reward.next.locker.length,1)
 console.log('Touch landscape · free withdrawal, paid reload, floor 4 refund, loss, empty wallet, duplicate swaps, healing and gear passed.')
},844,390,require('./seeded.cjs')(12),true)
