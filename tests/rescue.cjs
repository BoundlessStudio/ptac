const fs=require('node:fs')
require('./launch.cjs')(async({page,cmd,wait,snap,assert,ready,cell})=>{
 const {rescueSetup}=await import('./rescue-fixture.mjs')
 const {encounter}=await import('../src/campaign.js')
 const {at}=await import('../src/boards.js')
 fs.mkdirSync('.work/rescue',{recursive:true})
 const begin=async (clear,story=false)=>{
  const d=rescueSetup({clear,guest:true})
  if(story)d.b=encounter(d.c,d.ctx)
  await page.evaluate(async d=>{
   game.c=d.c;game.autosave=true;game.settings.reduced=true
   await game.start(d.b,d.ctx)
  },d)
  await wait(()=>game.player()&&game.ready)
  return at(d.b,7,4).i
 }
 const fit=async group=>{
  for(const [width,height] of [[1440,900],[1024,768],[730,390],[568,320],[412,892],[390,844],[320,568]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(150)
   const errors=await page.evaluate(()=>{
    const tests=[...document.querySelectorAll('.obj,.obj span,.field-order,.meet-traveler,.brief,.brief .rule,.mission-block .mission-title')]
    const out=tests.filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(el=>[el.className,el.clientWidth,el.scrollWidth])
    const order=document.querySelector('.order:not(.minimized)')?.getBoundingClientRect()
    const hint=document.querySelector('.field-order')?.getBoundingClientRect()
    if(order&&hint&&Math.min(order.right,hint.right)-Math.max(order.left,hint.left)>1&&Math.min(order.bottom,hint.bottom)-Math.max(order.top,hint.top)>1)out.push('Order overlaps the objective')
    return out
   })
   if(errors.length||[390,1440,568].includes(width))await snap('rescue/'+group+'-'+width)
   assert.deepEqual(errors,[],group+width+' '+JSON.stringify(errors))
  }
  await page.setViewportSize({width:1440,height:900});await page.waitForTimeout(330)
 }
 const report=()=>page.evaluate(()=>({
  release:game.b.rescue.uid,gate:game.b.goal,hp:game.b.units.find(v=>v.escort)?.hp,
  partner:game.b.units.filter(v=>v.escort).map(v=>v.id),
  route:game.guide?.remaining,count:game.b.actions,coins:game.c.coins,
  actor:game.b.cur,visible:game.stage.models.has(game.b.rescue.uid)
 }))
 // The real Mt. Moon layout puts a bat next to the seal. Its silhouette
 // fades the entire fixture in some views. Keep the rescue marker visible
 // without taking taps from the board or drawing two Balls from above.
 await begin(false,true)
 for(const [width,height] of [[810,1080],[1080,810]]){
  await page.setViewportSize({width,height})
  await page.waitForTimeout(200)
  const check=await page.evaluate(()=>{
   const s=game.stage,b=game.b,pin=s.goalPin,old={...s.pose}
   const seal=s.garden.occluders.find(o=>o.key==='seal-'+b.goal)
   const errors=[]
   let faded=0
   for(let i=0;i<=24;i++){
    s.pose.angle=.507+i*Math.PI/12;s.pose.pitch=i===24?1.52:.58;s.layout()
    for(let j=0;j<10;j++)s.updateLabels(1/30)
    if(seal.fade>.8){
     faded++
     if(pin.node.hidden||!pin.node.querySelector('.ball-art'))errors.push(['lost seal',i])
    }
    if(pin.node.hidden)continue
    if(i===24)errors.push(['duplicate',i])
    const a=pin.node.firstElementChild.getBoundingClientRect()
    for(const el of document.querySelectorAll('.unit-hp .health,#hud button')){
     const r=el.getBoundingClientRect()
     if(r.width&&a.left<r.right&&a.right>r.left&&a.top<r.bottom&&a.bottom>r.top)errors.push(['overlap',i,el.className])
    }
    const pick=()=>s.pick(pin.x,pin.y,true,[...game.paths.keys()])?.i
    const tile=pick()
    s.goalPin=null
    if(pick()!==tile)errors.push(['tap',i])
    s.goalPin=pin
   }
   Object.assign(s.pose,old);s.layout();s.updateLabels()
   return {faded,errors}
  })
  assert.ok(check.faded>0)
  assert.deepEqual(check.errors,[])
 }
 await cmd('menu');await cmd('retire');await cmd('leave')
 await wait(()=>game.page==='world')
 await cmd('mission:fossils')
 assert.match(await page.locator('.meet-traveler').innerText(),/free Clefairy/)
 await fit('brief')
 await cmd('world')
 const dest=await begin(false)
 assert.match(await page.locator('.obj').innerText(),/Free Clefairy/)
 await fit('seal')
 await cmd('objective')
 assert.match(await page.locator('.brief').innerText(),/35%/)
 await cmd('close')
 const pos=await page.evaluate(i=>game.stage.point(game.b.tiles[i],.04),dest)
 await page.mouse.move(pos.x,pos.y)
 await wait(()=>document.querySelector('.route-cost')?.textContent.includes('End turn to free'))
 await cell(dest);await wait(()=>!game.acting&&game.b.units[0].moved)
 assert.equal((await report()).release,undefined)
 assert.match(await page.locator('.field-order').innerText(),/Finish turn/)
 await cmd('move');await wait(()=>!game.acting&&!game.b.units[0].moved)
 await cell(dest);await wait(()=>!game.acting&&game.b.units[0].moved)
 await cmd('wait');await wait(()=>game.player()&&game.b.rescue?.uid)
 const free=await report()
 assert.equal(await page.locator('.rescue-pin .ball-art').count(),0)
 assert.equal(await page.evaluate(()=>game.stage.goalPin.fixture),'flag-'+free.gate)
 assert.ok(free.route.length&&free.visible)
 assert.match(await page.locator('.field-welcome').innerText(),/Escort[\s\S]*Clefairy[\s\S]*gold route/)
 assert.equal(await page.evaluate(()=>game.stage.models.get(game.b.rescue.uid).hp.querySelector('.field-role').textContent),'Escort')
 assert.deepEqual((await page.locator('.unit-hp.ally .field-role').allInnerTexts()).sort(),['Escort','Guest'])
 assert.deepEqual(free.partner,[35])
 assert.equal(free.count,1)
 assert.match(await page.locator('.obj').innerText(),/Protect Clefairy/)
 assert.match(await page.locator('.field-order').innerText(),/35%/)
 await fit('homeward')
 await page.reload();await ready();await wait(()=>game.player())
 assert.deepEqual(await report(),free)
 await cmd('objective')
 assert.match(await page.locator('.brief').innerText(),/Clefairy is free/)
 await cmd('close')
 await begin(true)
 assert.match(await page.locator('.field-order').innerText(),/Follow gold dots/)
 assert.deepEqual((await report()).route.at(-1),dest)
 await cell(dest);await wait(()=>!game.acting&&game.b.units[0].moved)
 await cmd('wait');await wait(()=>game.player()&&game.b.rescue?.uid)
 const quiet=await report()
 assert.equal(quiet.count,1)
 await cmd('rally');await cmd('close')
 assert.deepEqual(await report(),quiet)
 await cmd('rally');await cmd('acceptRally')
 await wait(()=>game.page==='result')
 assert.match(await page.locator('.result').innerText(),/Clefairy brought home/)
 assert.ok(await page.evaluate(()=>game.c.seen.includes(35)&&!game.c.caught.includes(35)))
 const end=await report()
 assert.ok(end.coins>quiet.coins)
 await snap('rescue/safe')
 await page.reload();await ready()
 assert.equal((await report()).coins,end.coins)
 console.log('Rescue briefing, seal, Undo, protection, return route, optional escort, sighting, one reward and two reloads passed in Chrome.')
})

