const fs=require('node:fs')
require('./launch.cjs')(async({page,cmd,wait,assert,snap,ready})=>{
 const {createMon}=await import('../src/roster.js')
 const state=()=>page.evaluate(()=>JSON.stringify(game.c))
 const is=name=>wait(k=>game.page===k,name)
 fs.mkdirSync('.work/trainer',{recursive:true})
 const visit=async ix=>{await cmd('compareFoe:'+ix);await wait(i=>document.querySelector('[data-act="compareFoe:'+i+'"]').classList.contains('chosen'),ix)}
 const test=async group=>{
  for(const [w,h] of [[1500,900],[1366,768],[915,660],[768,1024],[670,444],[568,320],[412,915],[390,844],[320,568]]){
   await page.setViewportSize({width:w,height:h});await page.waitForTimeout(125)
   const issues=await page.evaluate(()=>{
    const result=[]
    for(const o of document.querySelectorAll('.match-dialog,.dialog-body,.foot,.match-opponent,.match-row,.match-place,.match-partner,.match-hit,.match-instructions,.match-help,.retry-party,.brief-team,.brief-leads')){
     if(o.offsetWidth&&o.scrollWidth>o.clientWidth+1)result.push([o.className,o.clientWidth,o.scrollWidth])
    }
    return result
   })
   if(issues.length||[1500,390,320].includes(w))await snap('trainer/'+group+'-'+w)
   assert.deepEqual(issues,[],group+' '+w+' '+JSON.stringify(issues))
  }
  await page.setViewportSize({width:1500,height:900})
 }
 await cmd('menu');await cmd('retire');await cmd('leave');await is('world')
 const before=await state()
 await cmd('brief:main:0');await cmd('matchups')
 assert.equal(await page.locator('.match-row.leading').count(),2)
 assert.equal(await page.locator('.match-opponent nav button').count(),3)
 await visit(1)
 assert.match(await page.locator('.match-row').first().innerText(),/2×/)
 await cmd('orderPick:0');await cmd('orderPick:2')
 assert.match(await page.locator('.match-row').first().innerText(),/Squirtle/)
 assert.equal(await state(),before)
 await page.keyboard.press('Escape')
 await is('brief');assert.equal(await state(),before)
 await cmd('matchups');await cmd('orderPick:0');await cmd('orderPick:2');await cmd('orderSave')
 const next=JSON.parse(before);next.order=[2,1,0,3]
 assert.deepEqual(JSON.parse(await state()),next)
 await cmd('deploy');await wait(()=>game.player()&&!game.acting&&!game.page)
 assert.deepEqual(await page.evaluate(()=>game.b.units.filter(v=>!v.side&&!v.reserve).map(v=>v.id)),[7,4])
 await page.reload();await ready();assert.deepEqual(JSON.parse(await state()).order,next.order)
 await page.evaluate(()=>{game.b.end='loss';game.b.reason='A test loss.';game.begin()})
 await is('result')
 await test('regroup')
 assert.match(await page.locator('.retry-party').innerText(),/Pidgey/)
 const lost=await state()
 await cmd('regroup');await is('matchups')
 assert.equal(await state(),lost)
 await cmd('orderSave');await is('brief')
 await page.evaluate(added=>{
  game.c.box.push(...added)
  for(const m of added){game.c.caught.push(m.id);game.c.seen.push(m.id)}
  game.c.order=[0,1,3,4,2,5]
  game.c.box[2].nickname='Sunbrook Spark'
  game.c.done=Array.from({length:19},(_,i)=>i)
  game.c.region=4;game.c.badges=[0,1,2,3]
  game.world()
  game.brief({main:19},'world')
 },[createMon(134,24),createMon(143,24)])
 await is('brief');await test('gym-brief')
 await cmd('matchups');await is('matchups')
 assert.equal(await page.locator('.match-row.leading').count(),3)
 for(let i=0;i<5;i++){
  await visit(i)
  const item=page.locator('[data-act="orderPick:4"] .match-hit').first()
  assert.match(await item.innerText(),/Water Gun/)
  assert.match(await item.innerText(),/2×/)
 }
 await test('gym-matchups')
 const gym=await state()
 await cmd('orderPick:0');await cmd('orderPick:4')
 await cmd('orderSave')
 const expected=JSON.parse(gym)
 expected.order=[2,1,3,4,0,5]
 assert.deepEqual(JSON.parse(await state()),expected)
 await cmd('matchups');await cmd('orderPick:3');await cmd('orderPick:5')
 await cmd('returnBrief')
 assert.deepEqual(JSON.parse(await state()),expected)
 console.log('Opponent types, counter moves, lead swaps, cancelling, saving, deployment, loss, regroup and nine layouts passed.')
},1500,900)

