const fs=require('node:fs')
require('./launch.cjs')(async({page,ready,wait,cell,assert,snap,cmd})=>{
 fs.mkdirSync('.work/mart',{recursive:true})
 const is=k=>wait(v=>game.page===v,k)
 const playing=uid=>wait(v=>!game.acting&&!game.page&&game.player()&&game.b.cur===v,uid,45000)
 const first=()=>page.evaluate(()=>structuredClone(game.b.units[0]))
 const save=()=>page.evaluate(()=>structuredClone(game.c))
 const check=async label=>{
  for(const [width,height] of [[1440,900],[1280,720],[844,390],[568,320],[390,844],[320,568]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(110)
   const errors=await page.evaluate(()=>{
    const bad=[]
    for(const el of document.querySelectorAll('.dialog,.dialog-body,.foot,.item-row,.recipient,.role-list,.role-list button,.live-detail,.aim-panel,.tactics-scroll,.battle-note,.spent-berries')){
     if(el.clientWidth&&el.scrollWidth>el.clientWidth+2)bad.push([el.className,el.clientWidth,el.scrollWidth])
    }
    return bad
   })
   if(errors.length||[390,1440].includes(width))await snap('mart/'+label+'-'+width)
   assert.deepEqual(errors,[],label+' '+width)
  }
  await page.setViewportSize({width:1440,height:900});await page.waitForTimeout(200)
 }
 await cmd('menu');await cmd('retire');await cmd('leave');await is('world')
 await cmd('shop');await cmd('shop:Held items')
 assert.equal(await page.locator('.item-row .berry-art').count(),3)
 await check('berries')
 for(const name of ['Sitrus Berry','Lum Berry','Leppa Berry'])await cmd('buy:'+name)
 assert.equal((await save()).coins,66)
 await cmd('bagView:Held items')
 for(const [i,name] of ['Sitrus Berry','Lum Berry','Leppa Berry'].entries()){
  await cmd('bagTargets:give:'+name);await is('bagTarget')
  if(i===0)await check('berry-give')
  await cmd('bagApply:'+i);await is('inventory')
  const c=await save()
  assert.equal(c.box[i].held,name)
  assert.equal(c.bag[name],0)
 }
 await page.keyboard.press('Escape');await is('world')
 await cmd('brief:main:0');await cmd('deploy');await playing(1)
 const party=await save()
 await cmd('partyNow');await page.locator('.live-mon summary').first().click()
 assert.match(await page.locator('.live-mon details[open]').innerText(),/Sitrus Berry/)
 await page.keyboard.press('Escape')
 const step=async(uid,i,name)=>{
  await playing(uid);await page.waitForTimeout(400)
  await cell(i);await wait(()=>game.mode==='skills',null,6000)
  await cmd('aim:'+name);await cmd('aimAt:5');await cmd('confirm')
 }
 await step(1,39,'Thunderbolt');await step(2,27,'Ember');await playing(1)
 const apple=await first()
 assert.equal(apple.held,'');assert.equal(apple.berryUsed,'Sitrus Berry')
 assert.equal(apple.hp,30+Math.floor(apple.max/4))
 assert.equal((await save()).box[0].held,'Sitrus Berry')
 await cmd('partyNow');await page.locator('.live-mon summary').first().click()
 assert.match(await page.locator('.live-mon details[open]').innerText(),/Sitrus Berry eaten/)
 await check('berry-eaten')
 await page.keyboard.press('Escape');await page.reload();await ready();await playing(1)
 assert.deepEqual(await first(),apple)
 await cmd('auto');await wait(()=>game.page==='result',null,110000)
 assert.equal(await page.evaluate(()=>game.b.end),'win')
 await check('berries-result')
 assert.match(await page.locator('.spent-berries').innerText(),/Pikachu ate a Sitrus Berry/)
 const finished=await save()
 for(const i of [0,1,2]){
  const used=await page.evaluate(index=>game.b.units[index].berryUsed,i)
  assert.equal(finished.box[i].held,used?'':party.box[i].held)
  assert.equal(finished.bag[party.box[i].held],0)
 }
 await page.reload();await ready();await is('result')
 assert.deepEqual(await save(),finished)
 console.log('Purchased, held and ate a Sitrus Berry on Sunbrook Bridge. Battle HP, party, reward and used items survived two reloads and six viewport sizes.')
},1440,900)

