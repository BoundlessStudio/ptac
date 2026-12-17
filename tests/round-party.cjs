const fs=require('node:fs')
require('./launch.cjs')(async({page,cmd,wait,ready,assert,snap})=>{
 fs.mkdirSync('.work/trainer',{recursive:true})
 const is=(name)=>wait(v=>game.page===v,name)
 const setup=async kind=>{
  await cmd('menu');await cmd('modes');await cmd('gameMode:'+kind);await is('run')
 }
 const roster=()=>page.evaluate(()=>game.run.squad.map(m=>[m.id,m.condition??1]))
 const party=()=>page.evaluate(()=>JSON.stringify({box:game.c.box,order:game.c.order,bag:game.c.bag}))
 const view=async name=>{
  for(const [w,h] of [[1460,900],[1024,768],[768,1024],[660,435],[568,320],[390,844],[320,568]]){
   await page.setViewportSize({width:w,height:h});await page.waitForTimeout(110)
   const errors=await page.evaluate(()=>{
    const issues=[]
    for(const el of document.querySelectorAll('.round-intro,.floor-squad,.crew,.dialog,.dialog-body,.dialog-head,.match-head,.match-row,.foot')){
     if(!el.offsetWidth)continue
     if(el.scrollWidth>el.clientWidth+2)issues.push([el.className,el.clientWidth,el.scrollWidth])
    }
    return issues
   })
   if(errors.length||[1460,390].includes(w))await snap('trainer/'+name+'-'+w)
   assert.deepEqual(errors,[],w+' '+name+' '+JSON.stringify(errors))
  }
  await page.setViewportSize({width:1460,height:900})
 }
 const saved=await party()
 const {newCampaign}=await import('../src/campaign.js')
 const {reachFloor,clearFloor}=await import('./tower-fixture.mjs')
 const {recruitTower}=await import('../src/tower.js')
 const c=newCampaign(483)
 const run=reachFloor(c,4)
 const {state,next}=clearFloor(c,run)
 assert.ok(recruitTower(next,-1))
 state.b.reward.atCamp=true
 const prior=await page.evaluate(()=>JSON.parse(JSON.stringify(game.snapshot())))
 // The test starts in chapter one. Keep that exact campaign and battle.
 Object.assign(state.c,prior.c,{tower:c.tower,towerEntry:c.towerEntry})
 state.resume={ctx:prior.ctx,b:prior.b}
 await page.evaluate(async d=>game.load(d),state);await is('run')
 const original=await roster()
 await cmd('matchups');await is('matchups')
 assert.equal(await page.locator('.match-row.leading').count(),3)
 await cmd('orderPick:0');await cmd('orderPick:1');await page.keyboard.press('Escape');await is('run')
 assert.deepEqual(await roster(),original)
 await cmd('startRound');await ready()
 // The two Grass leads are in the same instant Fire attack. Use both
 // real replacement prompts, including the suspended second send-out.
 await is('replace')
 assert.deepEqual(await page.evaluate(()=>game.b.units.filter(v=>!v.side&&!v.hp).map(v=>v.uid)),[1,3])
 await cmd('replacePick:4');await cmd('sendNext:4');await is('replace')
 await page.reload();await ready();await is('replace')
 await cmd('replacePick:5');await cmd('sendNext:5')
 await wait(()=>game.player()&&!game.acting)
 await page.evaluate(()=>{game.b.end='win';game.b.reason='Cleared';game.begin()})
 await is('result');await cmd('advanceRound');await cmd('twSkip');await is('towerSupply')
 await cmd('twSupply:0');await cmd('twCollect');await is('run')
 const injured=await roster()
 assert.equal(injured[0][1],0);assert.equal(injured[2][1],0)
 assert.equal(await page.locator('.tw-starts .tw-member').count(),3)
 assert.ok(await page.locator('[data-act="twSwap:2"]').isDisabled())
 await view('tower')
 await cmd('matchups');await is('matchups')
 assert.equal(await page.locator('.match-row').count(),4)
 await view('tower-compare')
 await cmd('orderPick:0');await cmd('orderPick:3');await cmd('orderSave');await is('run')
 const expected=structuredClone(injured)
 expected[1]=injured[5];expected[5]=injured[1]
 assert.deepEqual(await roster(),expected);assert.equal(await party(),saved)
 await page.reload();await ready();await is('run')
 assert.deepEqual(await roster(),expected)
 await cmd('startRound');await ready()
 assert.deepEqual(await page.evaluate(()=>game.b.units.filter(u=>!u.side&&!u.reserve).map(v=>v.id)),expected.filter(v=>v[1]>0).slice(0,3).map(v=>v[0]))
 await wait(()=>game.player()&&!game.acting)
 await page.evaluate(()=>{game.b.end='loss';game.b.reason='Test loss';game.begin()})
 await is('result');await cmd('finishMode');await ready()
 assert.equal(await party(),saved)
 await setup('tournament');await cmd('matchups');await is('matchups')
 const draft=await roster()
 await cmd('orderPick:0');await cmd('orderPick:5');await cmd('orderSave')
 assert.deepEqual((await roster())[0],draft[5]);assert.equal(await party(),saved)
 console.log('Rental party previews, skipping fainted leads, reorder, cancel, reload, real starting slots and independent campaign order passed.')
},1460,900,require('./seeded.cjs')(483))

