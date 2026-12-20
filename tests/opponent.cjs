const fs=require('node:fs')
require('./launch.cjs')(async({page,cmd,wait,snap,assert,cell})=>{
 fs.mkdirSync('.work/versus',{recursive:true})
 const {battlefield}=await import('./field-fixture.mjs')
 const dialog=k=>wait(name=>game.page===name,k)
 const back=async()=>page.keyboard.press('Escape')
 const field=()=>page.evaluate(()=>JSON.stringify([game.b,game.c]))
 const option=n=>page.locator('[data-act="tryMove:'+n+'"]')
 const clickFoe=async i=>{await cell(i);await dialog('opponent')}
 const start=async b=>page.evaluate(async b=>{game.settings.reduced=true;await game.start(b,{kind:'sandbox'})},b)
 async function layouts(group){
  for(const [width,height] of [[1440,900],[820,1180],[844,390],[568,320],[390,844],[360,740],[320,568]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(150)
   const issues=await page.evaluate(()=>{
    const bad=[...document.querySelectorAll('.vs-dialog,.vs-dialog .dialog-body,.vs-foe,.vs-lead,.vs-name,.vs-move,.vs-option,.vs-outcome,.vs-ball,.vs-dialog .foot,.vs-dialog .foot button')].filter(o=>o.clientWidth>0&&o.scrollWidth>o.clientWidth+1).map(o=>[o.className,o.clientWidth,o.scrollWidth])
    for(const el of document.querySelectorAll('.vs-dialog .foot button')){
     const r=el.getBoundingClientRect(),test=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
     if(!el.contains(test))bad.push('unreachable '+el.innerText)
    }
    return bad
   })
   if(issues.length||[1440,390,320].includes(width))await snap('versus/'+group+'-'+width)
   assert.deepEqual(issues,[],group+' '+width+JSON.stringify(issues))
  }
  await page.setViewportSize({width:1440,height:900})
 }
 const initial=await field()
 await clickFoe(51)
 assert.match(await page.locator('.vs-dialog h2').innerText(),/Rattata/)
 assert.equal(await page.locator('.vs-option').count(),4)
 assert.match(await option(0).innerText(),/Thunderbolt.*HP.*Catch/s)
 assert.match(await option(1).innerText(),/Move first/)
 assert.match(await option('ball').innerText(),/Ultra Ball/)
 await layouts('rattata')
 await cmd('inspect:7:opponent');await dialog('inspect')
 await cmd('inspectDex:7');await dialog('dexEntry')
 await cmd('dexTab:moves');await back();await dialog('inspect');await back();await dialog('opponent')
 await cmd('tryMove:0');await wait(()=>game.skill?.name==='Thunderbolt'&&game.target===51&&game.projection)
 assert.equal(await field(),initial)
 await back();await dialog('opponent');await cmd('tryMove:1')
 await wait(()=>game.positions?.options?.uid===7)
 await back();await dialog('opponent')
 assert.equal(await field(),initial)
 await cmd('foeReach');await wait(()=>game.mode==='threat'&&game.scout===7)
 await back()
 await clickFoe(51);await cmd('tryMove:ball')
 await wait(()=>game.skill?.name==='Ultra Ball'&&game.target===51&&game.projection)
 assert.equal(await field(),initial)
 await back();await dialog('opponent');await cmd('tryMove:3')
 await wait(()=>game.positions?.selected)
 await cmd('takePosition');await wait(()=>!game.acting&&game.mode==='aim'&&game.target!=null&&game.projection)
 assert.ok(await page.evaluate(()=>game.b.units[0].moved&&game.projection.rows.some(r=>r.uid===7)))
 await back();await dialog('opponent')
 assert.doesNotMatch(await option(3).innerText(),/Move first/)
 await back();await cmd('move');await wait(()=>!game.acting&&!game.b.units[0].moved)
 assert.equal(await page.evaluate(()=>game.b.bag['Ultra Ball']),1)
 {
  const {b,a,v}=battlefield({team:[25,7],enemy:[27,18]})
  a.moves=['Thunderbolt','Thunder Wave','Quick Attack','Thunder'];a.energy=3
  a.name='Rose of Sunbrook'
  await start(b)
  const before=await field()
  await clickFoe(v.i)
  assert.match(await option(0).innerText(),/Immune/)
  assert.match(await option(1).innerText(),/Immune/)
  assert.match(await option(2).innerText(),/HP|KO/)
  assert.ok(await option(3).isDisabled())
  assert.equal(await option('ball').count(),0)
  await layouts('ground')
  await cmd('tryMove:2');await wait(()=>game.skill?.name==='Quick Attack'&&game.projection)
  assert.equal(await field(),before)
  const expected=await page.evaluate(()=>game.projection.rows.find(r=>r.uid===3).hp)
  await cmd('confirm');await wait(()=>!game.acting&&game.b.time>0)
  assert.equal(await page.evaluate(()=>game.b.units[2].hp),expected)
 }
 {
  const {b,a,v}=battlefield({team:[7,25],enemy:[4,16],options:{wild:true}})
  a.moves=['Water Gun','Surf','Life Dew','Bubble']
  v.luminous=true;v.hp=1
  await start(b)
  await clickFoe(v.i)
  assert.match(await option(0).innerText(),/KO.*Check risk/s)
  assert.match(await option(2).innerText(),/Self and adjacent allies/)
  await cmd('tryMove:0');await wait(()=>game.projection)
  assert.match(await page.locator('.confirm').innerText(),/Confirm risk/)
  await back();await dialog('opponent')
  await cmd('tryMove:2');await wait(()=>game.skill?.name==='Life Dew')
  assert.equal(await page.evaluate(()=>game.target),a.i)
  assert.ok(await page.evaluate(()=>game.projection.cells.includes(game.b.units[0].i)))
 }
 console.log('Rattata, Pokédex return, move-first option, aim, Undo, reach, Ground immunity, EP, Quick Attack, support and shiny warning verified.')
},1500,920,null,false,'route')

