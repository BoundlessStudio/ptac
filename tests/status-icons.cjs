const fs=require('node:fs')
require('./launch.cjs')(async({page,cmd,wait,snap,assert})=>{
 fs.mkdirSync('.work/status',{recursive:true})
 const conditions=await page.evaluate(()=>{
  // Mix positive and negative conditions and test that the board remains
  // compact while inspection and the party show all durations.
  const u=game.b.units[0]
  u.status={power:2,haste:1,burn:2,marked:1,guard:1,alert:1}
  game.b.units[1].status={poison:2}
  game.b.units[2].status={sleep:1}
  game.stage.hp(game.stage.models.get(u.uid))
  game.stage.hp(game.stage.models.get(game.b.units[1].uid))
  game.select('move')
  return Object.keys(u.status)
 })
 const marks=page.locator('.unit-hp.active .condition-strip')
 assert.equal(await marks.locator('.condition-icon').count(),3)
 assert.equal(await marks.innerText(),'+3')
 assert.match(await marks.getAttribute('aria-label'),/Burn · 2 turns, Damage taken \+20% · 1 turn/)
 const fit=async group=>{
  for(const [width,height] of [[1440,900],[844,390],[390,844],[320,568]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(125)
   const errors=await page.evaluate(()=>{
    const issue=[]
    for(const el of document.querySelectorAll('.ailment,.condition-tag,.live-options,.condition-detail,.dialog-body')){
     if(el.clientWidth&&el.scrollWidth>el.clientWidth+2)issue.push([el.className,el.scrollWidth,el.clientWidth])
    }
    return issue
   })
   if(errors.length||[1440,390].includes(width))await snap('status/'+group+'-'+width)
   assert.deepEqual(errors,[])
  }
  await page.setViewportSize({width:1440,height:900})
 }
 await fit('field')
 await cmd('inspect:1');await wait(()=>game.page==='inspect')
 const lines=page.locator('.inspection .condition-detail')
 assert.equal(await lines.count(),conditions.length)
 assert.equal(await lines.locator('.condition-icon').count(),conditions.length)
 assert.match((await lines.allInnerTexts()).join(' '),/Speed \+35% · 1 turn · Raises Speed by 35%/)
 assert.match((await lines.allInnerTexts()).join(' '),/Alert · 1 turn · Blocks new sleep and stun/)
 await fit('inspect')
 await page.keyboard.press('Escape')
 await cmd('partyNow');await wait(()=>game.page==='battleParty')
 const status=page.locator('.live-mon.is-turn .condition-tag')
 assert.equal(await status.count(),conditions.length)
 const tag=status.filter({hasText:/speed \+35%/i})
 // Wait for the opening transition and any restored scroll to settle.
 // Hover from outside the card so this emits a genuine pointerover.
 await tag.scrollIntoViewIfNeeded()
 await page.mouse.move(1,1)
 await page.evaluate(()=>Promise.all(document.getAnimations().filter(a=>a.playState==='running'&&a.effect.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{}))))
 await tag.hover()
 await wait(()=>document.querySelector('.term-tip:not([hidden])')?.innerText.includes('Raises Speed by 35%'))
 await tag.focus()
 assert.equal(await tag.getAttribute('aria-describedby'),'term-tip')
 await snap('status/haste')
 const recovered=status.filter({hasText:'Alert'})
 await recovered.focus()
 await wait(()=>document.querySelector('.term-tip:not([hidden])')?.innerText.includes('Blocks new sleep and stun'))
 assert.equal(await recovered.getAttribute('aria-describedby'),'term-tip')
 await fit('party')
 console.log('Six concurrent conditions, capped field symbols, detailed inspection, keyboard and hover definitions and four layouts passed.')
})

