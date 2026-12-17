const fs=require('node:fs')
require('./launch.cjs')(async({page,cmd,wait,ready,assert,snap})=>{
 fs.mkdirSync('.work/learn',{recursive:true})
 const {createMon,species,evolve}=await import('../src/roster.js')
 const is=key=>wait(k=>game.page===k,key)
 const back=()=>page.keyboard.press('Escape')
 const state=()=>page.evaluate(()=>structuredClone(game.c))
 const check=async label=>{
  for(const [width,height] of [[1512,960],[1290,760],[960,620],[768,1024],[684,448],[568,320],[390,844],[320,568]]){
   await page.setViewportSize({width,height})
   await page.waitForTimeout(100)
   const issues=await page.evaluate(()=>{
    const bad=[]
    for(const node of document.querySelectorAll('.dialog,.dialog-head,.dialog-body,.foot,.reminder-link,.remember-option,.remember-option>span,.remember-pending,.move-duel,.choose-slot,.pending-note')){
     if(node.offsetWidth&&node.scrollWidth>node.clientWidth+1)bad.push([node.className,node.clientWidth,node.scrollWidth])
    }
    return bad
   })
   if(issues.length||[1512,568,390].includes(width))await snap('learn/'+label+'-'+width)
   assert.deepEqual(issues,[],label+' '+width)
  }
  await page.setViewportSize({width:1512,height:960})
 }
 await cmd('menu');await cmd('retire');await cmd('leave');await is('world')
 const eevee=createMon(133,25,31)
 assert.ok(evolve(eevee,species[133].evolutions[0],{bag:{'Water Stone':1}}))
 assert.equal(eevee.id,134)
 eevee.nickname='River & Moon'
 await page.evaluate(m=>{
  const c=game.c
  c.box.push(m)
  c.order.push(4)
  c.caught.push(133,134);c.seen.push(133,134)
  for(const a of c.box)a.level=25
  c.done=Array.from({length:19},(_,i)=>i);c.badges=[0,1,2,3];c.region=4
  game.world()
 },eevee)
 await cmd('brief:main:19');await cmd('matchups')
 const original=await state()
 await check('reminder-offer')
 await cmd('reminders');await is('reminders')
 const suggest=page.locator('[data-act="compareKnown:4"]')
 assert.match(await suggest.innerText(),/River & Moon/)
 await check('reminder-list')
 await cmd('compareKnown:4');await is('remindCompare')
 const move=await page.evaluate(()=>game.lineupPreview.tip.move.name)
 for(let i=0;i<4;i++){
  await cmd('compareSlot:'+i)
  assert.equal(await page.evaluate(()=>game.lineupPreview.slot),i)
  assert.ok((await page.locator('.move-duel').innerText()).includes(original.box[4].moves[i]))
 }
 await check('reminder-compare')
 await back();await is('reminders')
 await back();await is('matchups')
 assert.deepEqual(await state(),original)
 const consent=async()=>{
  await cmd('reminders');await cmd('compareKnown:4')
  await cmd('compareSlot:1');await cmd('stageMove');await is('matchups')
  assert.match(await page.locator('[data-act="orderSave"]').innerText(),/Save party/)
  assert.match(await page.locator('[data-act="orderPick:4"] .match-hit').first().innerText(),/2×/)
  assert.deepEqual(await state(),original)
 }
 await consent()
 await cmd('reminders');await check('reminder-pending')
 await cmd('unstageMove:4');await back()
 assert.equal(await page.locator('[data-act="orderSave"]').innerText(),'Done')
 await consent();await cmd('orderPick:0');await cmd('orderPick:4')
 await back();await is('brief')
 assert.deepEqual(await state(),original)
 await cmd('matchups');await consent()
 await page.reload();await ready();await is('world')
 assert.deepEqual(await state(),original)
 await cmd('brief:main:19');await cmd('matchups');await consent()
 await cmd('orderPick:0');await cmd('orderPick:4')
 await cmd('orderSave');await is('brief')
 const expected=structuredClone(original)
 expected.order=[4,1,2,3,0];expected.box[4].moves[1]=move
 assert.deepEqual(await state(),expected)
 await page.reload();await ready();await is('world')
 assert.deepEqual(await state(),expected)
 await cmd('brief:main:19');await cmd('deploy')
 await wait(()=>game.b.units.some(v=>v.id===134&&!v.side&&!v.reserve))
 assert.deepEqual(await page.evaluate(()=>game.b.units.find(v=>v.id===134&&!v.side).moves),expected.box[4].moves)
 console.log('Vaporeon remembered',move,'after evolution. Four slots, eight layouts, undo, cancel, refresh, saving, lead swap, deployment and reload passed.')
},1512,960)

