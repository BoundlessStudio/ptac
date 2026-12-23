const fs=require('node:fs')
require('./launch.cjs')(async({page,cmd,wait,snap,assert,cell,ready})=>{
 const {balls}=await import('../src/balls.js')
 const {ballChoices}=await import('../src/combat.js')
 const state=()=>page.evaluate(()=>JSON.stringify({c:game.c,b:game.b}))
 fs.mkdirSync('.work/trainer',{recursive:true})
 const special=balls.slice(3).filter(k=>!['Premier Ball','Master Ball'].includes(k))
 const is=name=>wait(v=>game.page===v,name)
 const check=async group=>{
  for(const [width,height] of [[1500,920],[1280,720],[768,1024],[640,420],[844,390],[568,320],[390,844],[375,667],[320,568],[720,480],[480,320]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(130)
   const issue=await page.evaluate(()=>{
    const findings=[]
    for(const el of document.querySelectorAll('.palette,.panel-head,.move-row,.tactics-scroll,.throw-options,.aim-panel,.item-row,.bag-panel,.dialog-body,.catch-ball,.catch-subject,.catch-forecast')){
     if(!el.clientWidth)continue
     if(el.scrollWidth>el.clientWidth+1)findings.push([el.className,el.clientWidth,el.scrollWidth])
    }
    for(const el of document.querySelectorAll('.throw-options button')){
     const r=el.getBoundingClientRect()
     if(r.width<40||r.height<32)findings.push([el.title,r.width,r.height])
     if(game.page!=='catchDetails'&&!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))findings.push('obstructed '+el.title)
    }
    const ok=document.querySelector('.aim-panel [data-act="confirm"]')
    if(ok&&game.page!=='catchDetails'){
     const r=ok.getBoundingClientRect()
     if(!ok.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))findings.push('cannot confirm')
    }
    return findings
   })
   if(issue.length||[1500,390,568].includes(width))await snap('trainer/'+group+'-'+width)
   assert.deepEqual(issue,[],width+' '+group+' '+JSON.stringify(issue))
  }
  await page.setViewportSize({width:1500,height:920});await page.waitForTimeout(170)
 }
 await cmd('menu');await cmd('retire');await cmd('leave');await is('world')
 await page.evaluate(()=>{game.c.coins=1020;game.save()})
 await cmd('shop');await is('inventory')
 await cmd('quantity:Poké Ball');await cmd('cartSet:10');await cmd('cartConfirm')
 assert.equal(await page.evaluate(()=>game.c.bag['Premier Ball']),1)
 assert.equal(await page.locator('[data-act="buy:Master Ball"]').count(),0)
 for(const k of special)await cmd('buy:'+k)
 assert.equal(await page.evaluate(()=>game.c.coins),645)
 await check('ball-shop')
 await page.keyboard.press('Escape');await is('world')
 await page.evaluate(()=>{game.c.seed=34;game.save()})
 await cmd('destinations');await cmd('locate:r1');await cmd('go:r1');await cmd('explore');await cmd('deploy');await wait(()=>game.player()&&!game.page)
 const before=await state()
 await cell(49);await wait(()=>game.mode==='skills')
 await cmd('capture')
 assert.equal(await page.locator('.palette.capture .ball-art').count(),balls.length-1)
 await check('ball-list')
 await cmd('aim:Poké Ball');await cmd('aimAt:7')
 const started=await state(),{b}=JSON.parse(started)
 const expected=ballChoices(b,b.units[0],b.units[6])
 assert.equal(expected[0].name,'Quick Ball')
 for(const {name,chance} of expected.slice().reverse()){
  await cmd('chooseBall:'+name)
  const given=await page.evaluate(()=>[game.projection.rows[0].chance,game.skill.name,game.target])
  assert.deepEqual(given,[chance,name,b.units[6].i])
  assert.equal(await page.locator('.catch-stock').innerText(),'×'+b.bag[name])
  assert.equal((await page.locator('.aim-panel [data-act=confirm]').innerText()).trim(),'Throw · '+chance+'%')
  if(['Quick Ball','Premier Ball','Timer Ball'].includes(name)){
   await cmd('catchDetails');await is('catchDetails')
   assert.equal(await page.locator('.catch-subject>b').innerText(),chance+'%')
   assert.match(await page.locator('.catch-ball').innerText(),new RegExp(name))
   if(name==='Timer Ball'){
    assert.equal(chance,expected.find(o=>o.name==='Poké Ball').chance)
    assert.match(await page.locator('.catch-ball').innerText(),/first 5 rounds.*\+5 points per round.*\+50/s)
   }
   assert.match(await page.locator('.catch-reasons').innerText(),/at full HP.*Poké Ball is 22%/i)
   assert.match(await page.locator('.catch-reasons').innerText(),/Speed drop.*16 points once.*no catch bonus/)
   if(name==='Quick Ball')await check('odds-guide')
   if(name==='Premier Ball')await page.keyboard.press('Escape')
   else await cmd('close')
   await is('')
   assert.equal(await page.evaluate(()=>game.skill.name),name)
  }
  assert.equal(await state(),started)
 }
 await check('ball-odds')
 await cmd('back');await cmd('back')
 assert.equal(await state(),started)
 await cmd('capture');await cmd('aim:Net Ball');await cmd('aimAt:7');await cmd('chooseBall:Quick Ball')
 await page.evaluate(()=>{game.settings.sound=true;game.settings.music=0;game.audio.toggle()})
 await cmd('confirm');await wait(()=>game.stage.inCapture)
 await page.waitForTimeout(475);await snap('trainer/throw-quick')
 await wait(()=>game.audio.signal?.id==='catch'&&game.audio.signal.end>0)
 assert.equal(await page.evaluate(()=>game.audio.player.song),null)
 await wait(()=>!game.acting&&game.player()&&game.b.cur!==1)
 const then=JSON.parse(await state())
 assert.equal(then.b.units[6].caughtIn,'Quick Ball')
 assert.equal(then.b.bag['Quick Ball'],0)
 assert.equal(then.b.bag['Net Ball'],1)
 assert.equal(then.b.bag['Premier Ball'],1)
 assert.equal(then.c.bag['Quick Ball'],1)
 assert.equal(then.b.bag['Poké Ball'],JSON.parse(before).b.bag['Poké Ball'])
 await page.reload();await ready()
 assert.equal(await page.evaluate(()=>game.b.units[6].caughtIn),'Quick Ball')
 await page.evaluate(()=>{game.b.end='win';game.b.reason='Victory';game.begin()})
 await is('result')
 assert.equal(await page.evaluate(()=>game.c.box[4].met.ball),'Quick Ball')
 assert.equal(await page.evaluate(()=>game.c.bag['Quick Ball']),0)
 const finish=await state()
 await page.reload();await ready();await is('result')
 assert.deepEqual(JSON.parse(await state()).c,JSON.parse(finish).c)
 console.log('Purchased four specialty balls and received a Premier Ball. Compared eight odds without spending a ball, confirmed a Quick Ball and checked both suspended and rewarded saves.')
},1500,920,require('./seeded.cjs')(483))

