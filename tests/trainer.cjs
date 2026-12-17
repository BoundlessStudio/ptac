const fs=require('node:fs')
require('./launch.cjs')(async({page,cmd,wait,assert,snap,ready})=>{
 const {crests,storyline}=await import('../src/story.js')
 const {regions}=await import('../src/boards.js')
 fs.mkdirSync('.work/trainer',{recursive:true})
 const is=key=>wait(k=>game.page===k,key)
 const back=()=>page.keyboard.press('Escape')
 const card=()=>page.locator('[data-act="trainer"]:visible').last().click()
 const trainer=()=>page.evaluate(()=>game.c.trainer)
 const before=await trainer()
 const sizes=[[1500,920],[1366,768],[1024,768],[768,1024],[640,460],[568,320],[390,844],[320,568]]
 const verify=async(key)=>{
  for(const [width,height] of sizes){
   await page.setViewportSize({width,height})
   await page.waitForTimeout(110)
   const errors=await page.evaluate(()=>{
    const report=[]
    for(const el of document.querySelectorAll('.dialog,.dialog-head,.dialog-body,.foot,.card-totals,.champion,.identity-partner,.badge-pin,.trainer-stats,.badge-details,.identity,.map-party,.map-trainer,.local-pane,.travel-nav')){
     if(!el.offsetWidth)continue
     if(el.scrollWidth>el.clientWidth+1)report.push([el.className,el.scrollWidth,el.clientWidth])
    }
    const links=[...document.querySelectorAll('[data-act="trainer"]')].filter(el=>el.offsetWidth)
    if(game.page==='world'&&links.length!==1)report.push(['Card button',links.length])
    return report
   })
   if(errors.length||[1500,390,568].includes(width))await snap('trainer/'+key+'-'+width)
   assert.deepEqual(errors,[],key+' '+width+'x'+height+' '+JSON.stringify(errors))
  }
  await page.setViewportSize({width:1500,height:920})
 }
 await cmd('menu');await card();await is('trainer')
 await verify('card')
 assert.equal(await page.locator('.badge-pin').count(),8)
 assert.equal(await page.locator('.badge-pin.earned').count(),0)
 assert.equal(await page.locator('.gym-info button').count(),0,'No travel out of a battle')
 assert.match(await page.locator('.card-dex').innerText(),/4 \/ 151/)
 for(const r of regions){
  await cmd('viewBadge:'+r.id)
  const info=await page.locator('.badge-details').innerText()
  assert.ok(info.toLowerCase().includes(crests[r.id].toLowerCase()))
  assert.ok(info.includes(r.leader)&&info.includes(r.town))
 }
 await cmd('trainerName');await page.fill('#card-input','  A&B <C>  ')
 await back()
 assert.deepEqual(await trainer(),before)
 await cmd('trainerName');await page.fill('#card-input','  A&B <C>  ')
 await page.keyboard.press('Enter');await is('trainer')
 assert.deepEqual(await trainer(),{...before,name:'A&B C'})
 await cmd('trainerPartner');await is('profile');await back();await is('trainer')
 await cmd('dex');await is('dex');await back();await is('trainer')
 await back();await is('menu')
 await page.reload();await ready()
 assert.deepEqual(await trainer(),{...before,name:'A&B C'})
 await cmd('menu');await cmd('retire');await cmd('leave');await is('world')
 await verify('world')
 await card();await cmd('gym');await is('brief')
 await cmd('world');await is('world')
 const gyms=storyline.filter(q=>q.gym).map(q=>q.n)
 await page.evaluate(n=>{
  game.c.done=Array.from({length:n},(_,i)=>i)
  game.c.badges=[0,1,2,3,4,5,6]
  game.c.region=7
  game.c.box[0].id=26;game.c.box[0].nickname='Outstanding Pal'
  game.world()
 },gyms[7])
 await cmd('trainer:7');await is('trainer')
 assert.match(await page.locator('.identity-partner').innerText(),/Outstanding Pal · Raichu/)
 assert.equal(await page.locator('.badge-pin.earned').count(),7)
 await cmd('trainerName');await page.fill('#card-input','WhirlpoolWave7');await cmd('trainerSave')
 await verify('badges')
 await back();await is('world')
 await page.evaluate(()=>{
  game.c.badges.push(7)
  game.c.done.push(30,31)
  game.c.ending='Commons'
  const sample=[...game.c.box,...game.c.box.slice(1,3)]
  game.c.hall={day:game.c.day,team:sample.map(m=>({id:m.id,level:40,nickname:m.nickname||'',moves:m.moves.slice(),luminous:m.luminous}))}
  game.world()
 })
 await card();await cmd('hall');await is('hall')
 await verify('hall')
 assert.equal(await page.locator('.champion').count(),6)
 await back();await is('trainer')
 await back();await is('world')
 await cmd('ending');await cmd('hall');await back();await is('ending')
 await cmd('world');await is('world')
 await page.evaluate(()=>{delete game.c.trainer;game.world()})
 await card();await cmd('trainerName');await page.fill('#card-input','Before');await cmd('trainerSave')
 const legacy=await trainer()
 assert.equal(legacy.name,'Before')
 assert.equal(legacy.first,25)
 assert.ok(legacy.number>=10000&&legacy.number<=99999)
 console.log('Trainer name, cancel, legacy identity, all eight badges, partner, Pokédex and Hall of Fame. Eight viewport sizes.')
})

