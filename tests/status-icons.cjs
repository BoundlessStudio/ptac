const fs=require('node:fs')
require('./launch.cjs')(async({page,cmd,wait,snap,assert})=>{
 fs.mkdirSync('.work/status',{recursive:true})
 const conditions=await page.evaluate(()=>{
  // Mix positive and negative conditions and test that the board remains
  // compact while inspection and the party show all signed stages and durations.
  const u=game.b.units[0]
  u.stages={attack:2,speed:1,defense:-1}
  u.status={burn:2,guard:1,alert:1}
  game.b.units[1].status={poison:2}
  game.b.units[2].status={sleep:1}
  game.stage.hp(game.stage.models.get(u.uid))
  game.stage.hp(game.stage.models.get(game.b.units[1].uid))
  game.select('move')
  return [...Object.keys(u.status),'attackUp','defenseDown','haste']
 })
 const marks=page.locator('.unit-hp.active .condition-strip')
 assert.equal(await marks.locator('.condition-icon').count(),conditions.length)
 assert.deepEqual((await marks.locator('[data-condition]').evaluateAll(nodes=>nodes.map(n=>n.dataset.condition))).sort(),conditions.slice().sort())
 assert.deepEqual(await marks.locator('.condition-stat').allTextContents(),['Spe+1','Atk+2','Def−1'])
 assert.match(await marks.getAttribute('title'),/Inspect this Pokémon/)
 assert.match(await marks.getAttribute('aria-label'),/Burn · 2 turns, Speed \+1.+Attack \+2, Defense −1/)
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
 assert.match((await lines.allInnerTexts()).join(' '),/Speed \+1 · Changes turn recovery/)
 assert.match((await lines.allInnerTexts()).join(' '),/Alert · 1 turn · Blocks new sleep and flinch/)
 await fit('inspect')
 await page.keyboard.press('Escape')
 await cmd('partyNow');await wait(()=>game.page==='battleParty')
 const status=page.locator('.live-mon.is-turn .condition-tag')
 assert.equal(await status.count(),conditions.length)
 const tag=status.filter({hasText:/speed \+1/i})
 // Wait for the opening transition and any restored scroll to settle.
 // Hover from outside the card so this emits a genuine pointerover.
 await tag.scrollIntoViewIfNeeded()
 await page.mouse.move(1,1)
 await page.evaluate(()=>Promise.all(document.getAnimations().filter(a=>a.playState==='running'&&a.effect.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{}))))
 await tag.hover()
 await wait(()=>document.querySelector('.term-tip:not([hidden])')?.innerText.includes('Changes turn recovery'))
 await tag.focus()
 assert.equal(await tag.getAttribute('aria-describedby'),'term-tip')
 await snap('status/haste')
 const recovered=status.filter({hasText:'Alert'})
 await recovered.focus()
 await wait(()=>document.querySelector('.term-tip:not([hidden])')?.innerText.includes('Blocks new sleep and flinch'))
 assert.equal(await recovered.getAttribute('aria-describedby'),'term-tip')
 await fit('party')
 console.log('Six concurrent conditions, individually visible symbols and stat names, detailed inspection, keyboard and hover definitions and four layouts passed.')
})

