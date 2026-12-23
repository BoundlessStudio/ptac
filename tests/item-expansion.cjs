const fs=require('node:fs')
const launch=require('./launch.cjs')
launch(async({page,cmd,assert,wait,ready,snap})=>{
 fs.mkdirSync('.work/items',{recursive:true})
 const {items,battleSupplies}=await import('../src/rules.js')
 const {forSale}=await import('../src/mart.js')
 const {itemIcon}=await import('../src/item-icons.js')
 const expected=Object.keys(items)
 const tabs=['Supplies','Battle items','Held items','Stones']
 const opened=name=>wait(k=>game.page===k,name)
 async function fit(label){
  for(const [width,height] of [[1400,850],[844,390],[568,320],[390,844],[320,568]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(105)
   const bad=await page.evaluate(()=>{
    const problems=[]
    for(const el of document.querySelectorAll('.bag-panel,.dialog-body,.item-row,.tabs,.foot,.palette,.move-row,.aim-panel,.confirm,.tactics-scroll,.recipient')){
     if(el.clientWidth&&el.scrollWidth>el.clientWidth+2)problems.push([el.className,el.clientWidth,el.scrollWidth])
    }
    for(const el of document.querySelectorAll('.item-row>.item-art,.palette .item-art')){
     const r=el.getBoundingClientRect(),style=getComputedStyle(el)
     if(!style.backgroundImage.includes('item-icons.webp')||r.width<17||Math.abs(r.height-r.width)>1)
      problems.push([el.parentElement.innerText,r.width,r.height,style.backgroundImage])
    }
    const ok=document.querySelector('.aim-panel .confirm')
    if(ok){
     const r=ok.getBoundingClientRect()
     if(!ok.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))problems.push(['Confirm hidden'])
    }
    return problems
   })
   if(bad.length||[390,1400].includes(width))await snap('items/'+label+'-'+width)
   assert.deepEqual(bad,[],label+' at '+width)
  }
  await page.setViewportSize({width:1400,height:850})
 }
 await cmd('menu');await cmd('retire');await cmd('leave');await opened('world')
 await page.evaluate(keys=>{
  game.c.coins=10000
  for(const k of keys)game.c.bag[k]=2
  game.save()
 },expected)
 await cmd('shop');await opened('inventory')
 const dimensions=await page.evaluate(async()=>{
  const sheet=new Image()
  sheet.src=getComputedStyle(document.querySelector('.item-row .item-art')).backgroundImage.slice(5,-2)
  await sheet.decode()
  return [sheet.naturalWidth,sheet.naturalHeight]
 })
 assert.deepEqual(dimensions,[1152,896])
 for(const shop of [true,false]){
  const seen=[],priced=[]
  if(!shop)await cmd('bagView:Stones')
  for(const tab of tabs){
   await cmd((shop?'shop:':'bagView:')+tab)
   const name=(shop?'shop-':'bag-')+tab.split(' ')[0]
   const rows=await page.locator('.item-row').evaluateAll(nodes=>nodes.map(el=>[
    el.querySelector('b').firstChild.nodeValue.trim(),el.firstElementChild.outerHTML]))
   for(const [k,art] of rows){
    const correct=await page.evaluate(html=>{
     const box=document.createElement('div');box.innerHTML=html
     return box.firstElementChild.outerHTML
    },itemIcon(k,48))
    assert.equal(art,correct,k+' in '+name)
    seen.push(k)
   }
   if(shop)priced.push(...await page.locator('.item-row .one-price').evaluateAll(nodes=>nodes.map(el=>el.dataset.act.slice(4))))
   await fit(name)
   if(tab==='Supplies')assert.equal(await page.locator('.item-row svg.ball-art').count(),9)
   if(shop&&tab==='Supplies'){
    assert.equal(await page.locator('.item-row .gift-only').count(),2)
    for(const k of ['Master Ball','Premier Ball']){
     const gift=page.locator('.item-row').filter({has:page.locator('.gift-only')}).filter({hasText:k})
     assert.equal(await gift.locator('button').count(),0)
     assert.equal(await gift.locator('svg.ball-art').count(),1)
    }
    await page.locator('.item-row .gift-only').last().scrollIntoViewIfNeeded()
    await snap('items/gift-balls')
    await cmd('quantity:Poké Ball')
    assert.equal(await page.locator('.order-head svg.ball-art').count(),1)
    await cmd('cartSet:10')
    assert.equal(await page.locator('.order-bonus.earned svg.ball-art').count(),1)
    await cmd('cartCancel')
    await cmd('quantity:Ultra Ball')
    assert.equal(await page.locator('.order-head svg.ball-art').count(),1)
    await cmd('cartCancel')
   }
   if(shop&&tab==='Battle items'){
    await cmd('buy:Iron')
    assert.equal(await page.evaluate(()=>game.c.bag.Iron),3)
   }
   if(shop&&tab==='Held items'){
    await cmd('quantity:Float Stone')
    await fit('float-order')
    await cmd('cartConfirm')
    assert.equal(await page.evaluate(()=>game.c.bag['Float Stone']),3)
   }
  }
  assert.deepEqual(seen.sort(),[...expected].sort())
  if(shop)assert.deepEqual(priced.sort(),expected.filter(forSale).sort())
 }
 await cmd('bagView:Held items')
 assert.equal(await page.locator('[data-act="bagTargets:use:Float Stone"]').count(),0)
 await cmd('bagTargets:give:Float Stone');await opened('bagTarget')
 await fit('float-give')
 const first=await page.evaluate(()=>game.c.order[0])
 await cmd('bagApply:'+first)
 assert.equal(await page.evaluate(()=>game.c.box[game.c.order[0]].held),'Float Stone')
 await page.evaluate(()=>{game.c.box[game.c.order[0]].fieldAilments={poison:2};game.save()})
 await cmd('bagView:Supplies');await cmd('bagTargets:use:Full Heal');await cmd('bagApply:'+first)
 assert.deepEqual(await page.evaluate(()=>[game.c.bag['Full Heal'],!!game.c.box[game.c.order[0]].fieldAilments]),[1,false])
 await page.keyboard.press('Escape');await opened('world')
 await cmd('mission:viridian0');await cmd('deploy');await cmd('enterBattle')
 await wait(()=>game.player()&&!game.page&&!game.acting)
 const uid=await page.evaluate(()=>game.b.cur)
 await cmd('bag')
 assert.equal(await page.locator('.palette.bag .item-art').count(),battleSupplies.length)
 await fit('battle-bag')
 assert.ok(await page.locator('[data-act="aim:Winged Boots"]').isDisabled())
 await cmd('aim:Siren Song');await fit('song')
 await cmd('back')
 await cmd('aim:Iron');await cmd('aimAt:'+uid)
 await fit('iron')
 const applied=()=>page.evaluate(id=>[game.b.bag.Iron,game.b.units.find(u=>u.uid===id).stages?.defense],uid)
 assert.deepEqual(await applied(),[3,undefined])
 await cmd('confirm')
 await wait(()=>!game.acting&&game.player()&&!game.page&&game.b.actions>=1)
 assert.deepEqual(await applied(),[2,1])
 await page.reload();await ready()
 assert.deepEqual(await applied(),[2,1])
 console.log('Verified 71 icons in both menus, 69 purchasable items, two gifts, all nine original ball icons, quantities, held gear, Full Heal, battle targeting and Iron after reload.')
},1400,850,require('./seeded.cjs')(483))
