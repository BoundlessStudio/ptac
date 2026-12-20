const fs=require('node:fs')
const dir='.work/kanto/profiles'
fs.mkdirSync(dir,{recursive:true})
const scenario=async()=>(await import('./profile-fixture.mjs')).profileSave()
require('./launch.cjs')(async({page,cmd,wait,assert,snap,ready})=>{
 const see=key=>wait(key=>game.page===key,key,22000)
 const figure=()=>wait(()=>game.viewer?.actor&&game.viewer?.panel?.isConnected&&game.viewer.gfx.info.render.calls>0,null,22000)
 const view=async(width,height)=>{await page.setViewportSize({width,height});await page.waitForTimeout(180)}
 const layout=async name=>{
  const bad=await page.evaluate(()=>{
   const errors=[]
   for(const el of document.querySelectorAll('.profile-dialog,.profile-dialog :is(.dialog-head,.dialog-head h2,.dialog-body,.foot,.foot button,.profile-browser,.profile-browser button,#profile-position,.profile-layout,.mon-caption,.detail-box,.detail-info,.detail-box .tabs,.detail-box .tabs button)')){
    if(!el.clientWidth)continue
    if(el.scrollWidth>el.clientWidth+2)errors.push([el.className,el.scrollWidth,el.clientWidth])
    if(el.matches('.profile-browser button,.foot button,header>.ib')){
     const r=el.getBoundingClientRect()
     const t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
     if(!el.contains(t)||r.height<39||r.top<0||r.bottom>innerHeight)errors.push([el.dataset.act,r.height,r.bottom,t?.className])
    }
   }
   return errors
  })
  if(bad.length||name)await snap('kanto/profiles/'+(name||'problem'))
  assert.deepEqual(bad,[],String(name)+' '+JSON.stringify(bad))
 }
 const {species,derive}=await import('../src/roster.js')
 const {statKeys}=await import('../src/training.js')
 const {storedPokemon}=await import('../src/storage.js')
 const state=()=>page.evaluate(()=>game.c)
 const saveText=()=>page.evaluate(()=>localStorage.getItem('ptac-kanto-3-'+game.slot))
 const orderOf=()=>page.evaluate(()=>game.c.order)
 const index=()=>page.evaluate(()=>game.monIndex)
 const act=k=>page.locator('[data-act="'+k+'"]:visible').last()
 const hit=async k=>page.viewportSize().width<980?act(k).tap():act(k).click()
 const back=()=>page.keyboard.press('Escape')
 const pc=()=>page.evaluate(()=>game.pc)
 const savedFocus=()=>page.evaluate(()=>document.activeElement?.dataset.act)
 const scroll=()=>page.locator('.dialog-body').evaluate(el=>el.scrollTop)
 const sample=async(i,tab='bio',position=0,n=6)=>{
  await see('profile');await figure()
  const result=await page.evaluate(()=>{
   const $=q=>document.querySelector(q),v=game.viewer
   return {i:game.monIndex,m:game.c.box[game.monIndex],name:$('.profile-dialog h2').textContent,tab:$('.detail-box .tabs .active').dataset.act,
    count:$('#profile-position b').innerText.replace(/\s+/g,''),title:$('.profile-context').textContent,
    position:game.previewId,loaded:v.actor.body.userData.dex??v.id,attached:v.scene.children.includes(v.actor.root),
    bright:game.previewShiny,canvases:document.querySelectorAll('.profile-dialog canvas').length,
    moves:[...document.querySelectorAll('.move-load .move-row')].map(el=>el.innerText),
    stats:[...document.querySelectorAll('.mon-stats .dex-stat>b')].map(el=>Number(el.textContent))}
  })
  const m=result.m
  assert.equal(result.i,i);assert.equal(result.tab,'profile:'+tab)
  assert.equal(result.name,m.nickname||species[m.id].name)
  assert.equal(result.position,m.id);assert.equal(result.loaded,m.id)
  assert.ok(result.attached);assert.equal(result.canvases,1);assert.equal(!!result.bright,!!m.luminous)
  if(position)assert.equal(result.count,position+'/'+n)
  if(m.condition===0)assert.match(result.title,/Fainted/)
  if(tab==='bio')assert.deepEqual(result.stats,statKeys.map(k=>derive(m)[k]))
  if(tab==='moves'){
   assert.equal(result.moves.length,m.moves.length)
   result.moves.forEach((t,j)=>assert.ok(t.includes(m.moves[j]),t))
  }
  if(tab==='training')assert.equal(await page.locator('.tree').count(),1)
  if(tab==='gear')assert.ok((await page.locator('.detail-info').innerText()).includes('Evolution'))
 }
 const tabs=['bio','moves','training','gear']
 const check=async order=>{
  for(const i of [0,1,2,3,4,5]){
   await sample(order[i],'bio',i+1,order.length)
   await page.keyboard.press('ArrowRight')
   assert.equal(await savedFocus(),'browse:next')
  }
  await sample(order[0],'bio',1)
  await page.keyboard.press('ArrowLeft')
  await sample(order[5],'bio',6)
  assert.equal(await savedFocus(),'browse:previous')
 }
 await see('world')
 const before=await state(),initialSave=await saveText(),order=before.order
 const next='browse:next',previous='browse:previous'
 const nextButton=page.getByRole('button',{name:'Next Pokémon',exact:true})
 await cmd('team')
 await act('detail:'+order[0]).focus()
 await page.keyboard.press('Enter')
 // Hold the real Ditto asset while selecting a different member.
 await page.evaluate(()=>{
  const old=document.head.appendChild,fetch=window.fetch
  let done
  window.profileLoad=new Promise(resolve=>{done=resolve})
  const pause=new Promise(resolve=>{window.releaseProfile=()=>{document.head.appendChild=old;window.fetch=fetch;resolve()}})
  document.head.appendChild=function(el){
   if(!el.src?.includes('models/132.js'))return old.call(this,el)
   window.profileDelayed=true
   el.addEventListener('load',done)
   pause.then(()=>old.call(this,el))
   return el
  }
  window.fetch=async function(url,...args){
   if(String(url).includes('models/132.bin')){window.profileDelayed=true;await pause}
   const reply=await fetch.call(this,url,...args)
   if(String(url).includes('models/132.bin'))done()
   return reply
  }
 })
 await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowRight')
 await wait(()=>window.profileDelayed)
 assert.equal(await index(),order[3])
 await page.keyboard.press('ArrowRight')
 await sample(order[4],'bio',5)
 await page.evaluate(()=>window.releaseProfile())
 await page.evaluate(()=>window.profileLoad.then(()=>true))
 await page.waitForTimeout(300)
 await sample(order[4],'bio',5)
 assert.equal(await page.evaluate(()=>game.viewer.scene.children.length),5)
 await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowRight')
 await check(order)
 await nextButton.click()
 await sample(order[0],'bio',1)
 await back()
 assert.equal(await savedFocus(),'detail:'+order[0])
 await hit('detail:'+order[1])
 const rapid=async sequence=>{
  await page.evaluate(steps=>{
   for(const k of steps)document.querySelector('[data-act="browse:'+k+'"]').click()
  },sequence)
 }
 await rapid(['next','next','next','previous','next','next','next','next','previous','next'])
 await sample(order[1],'bio',2)
 await page.waitForTimeout(260);await sample(order[1],'bio',2)
 assert.equal(await nextButton.getAttribute('aria-keyshortcuts'),'ArrowRight')
 for(const [w,h] of [[1366,768],[390,844],[844,390],[320,568],[568,320],[768,1024]]){
  await view(w,h)
  for(const tab of tabs){
   await hit('profile:'+tab)
   await sample(order[1],tab,2)
   await layout(tab==='bio'||w===390||w===844?tab+'-'+w:'')
   await hit(next);await sample(order[2],tab,3);await layout()
   await hit(previous);await sample(order[1],tab,2)
  }
 }
 await view(1366,768)
 await hit('profile:moves');await hit('entryMoves:25');await see('dexEntry')
 await page.keyboard.press('ArrowRight');assert.equal(await index(),order[1]);await back()
 await sample(order[1],'moves',2)
 await hit('moveSlot:0');await see('moveSlot')
 await page.keyboard.press('ArrowLeft');assert.equal(await index(),order[1]);await back()
 await sample(order[1],'moves',2)
 await hit('profile:bio');await hit('rename');await see('name')
 await page.locator('#nickname').focus();await page.keyboard.press('ArrowRight')
 assert.equal(await index(),order[1]);await back()
 await sample(order[1],'bio',2)
 await page.keyboard.press('Shift+ArrowLeft');await page.keyboard.press('Control+ArrowRight')
 assert.equal(await index(),order[1])
 await back()
 assert.equal(await savedFocus(),'detail:'+order[1])
 // Real touch events on the title area and model. Native viewer drags,
 // multi-touch, tiny taps and vertical scrolling leave the profile alone.
 const cdp=await page.context().newCDPSession(page)
 const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points})
 const drag=async(selector,dx,dy,two=false)=>{
  const {x,y,width,height}=await page.locator(selector).first().boundingBox()
  const X=x+width/2,Y=y+height/2
  const points=i=>[{x:X+dx*i,y:Y+dy*i,id:1},...two?[{x:X+30-dx*i/2,y:Y+5,id:2}]:[]]
  await touch('touchStart',points(0))
  for(let i=1;i<=4;i++)await touch('touchMove',points(i/4))
  await touch('touchEnd',[])
  await page.waitForTimeout(165)
 }
 const header='.profile-dialog h2'
 await view(390,844)
 await hit('detail:'+order[1]);await sample(order[1],'bio',2)
 await drag(header,-74,2)
 await sample(order[2],'bio',3)
 await drag(header,66,-2)
 await sample(order[1],'bio',2)
 await drag(header,15,0)
 assert.equal(await index(),order[1])
 await drag(header,-75,3,true)
 assert.equal(await index(),order[1])
 // The title permits native browser pinch-to-zoom for accessibility.
 // Return to the default viewport before targeting the model by pixels.
 await cdp.send('Emulation.setPageScaleFactor',{pageScaleFactor:1})
 assert.equal(await page.evaluate(()=>visualViewport.scale),1)
 const angle=await page.evaluate(()=>game.viewer.angle)
 await drag('.viewer canvas',-70,6)
 assert.notEqual(await page.evaluate(()=>game.viewer.angle),angle)
 await drag('.viewer canvas',-74,0,true)
 assert.notEqual(await page.evaluate(()=>game.viewer.zoom),1)
 assert.equal(await index(),order[1])
 await drag('.profile-dialog .partner-health',9,-95)
 await wait(()=>document.querySelector('.dialog-body').scrollTop>0)
 assert.equal(await index(),order[1])
 await hit('profile:training')
 await drag(header,-75,0)
 await sample(order[2],'training',3)
 await view(844,390);await sample(order[2],'training',3)
 await drag(header,70,4)
 await sample(order[1],'training',2)
 await hit('team:party');await see('team')
 await view(390,844)
 await act('detail:'+order[5]).scrollIntoViewIfNeeded()
 const partyScroll=await scroll()
 await hit('detail:'+order[5])
 await hit(next);await sample(order[0],'bio',1)
 await back();assert.equal(await savedFocus(),'detail:'+order[5])
 assert.ok(Math.abs(await scroll()-partyScroll)<2)
 assert.deepEqual(await state(),before)
 assert.equal(await saveText(),initialSave)
 console.log('Profile swipes, model rotation, zoom, vertical scroll, rotation, keyboard, unchanged save and party focus passed')
 const search=page.locator('input[data-opt="pcSearch"]')
 const choose=(key,value)=>page.locator('[data-opt="'+key+'"]').selectOption(value)
 const list=()=>page.locator('#pc-list .mon-card').evaluateAll(els=>els.map(el=>Number(el.dataset.act.split(':')[1])))
 const inPC=async()=>{
  const c=await state(),filters=await pc()
  const {indices,list:visible}=storedPokemon(c,filters)
  assert.deepEqual(await list(),visible)
  return indices
 }
 await hit('team:box')
 await search.fill('no Pokémon here');assert.deepEqual(await list(),[])
 assert.equal(await page.locator('.profile-browser').count(),0)
 await search.fill('Linden')
 const [only]=await list()
 await hit('detail:'+only);await sample(only,'bio',1,1)
 assert.equal(await page.locator('.profile-browser button:disabled').count(),2)
 await page.keyboard.press('ArrowRight')
 await drag(header,-85,0)
 assert.equal(await index(),only)
 await back()
 assert.equal(await search.inputValue(),'Linden')
 await search.fill('Luma')
 await choose('PC filter','Favorites')
 await choose('PC type','Electric')
 await choose('Sort PC','Attack')
 const results=await inPC()
 assert.equal(results.length,55)
 for(const [w,h] of [[390,844],[844,390],[1366,768],[320,568],[568,320]]){
  await view(w,h)
  await hit('pcPage:1')
  const filters=await pc()
  assert.equal(filters.page,1)
  const card='detail:'+results[47]
  await act(card).scrollIntoViewIfNeeded()
  const top=await scroll()
  assert.ok(top>0)
  await hit(card);await sample(results[47],'bio',48,55)
  await layout('storage-'+w)
  for(const tab of tabs){
   await hit('profile:'+tab)
   await hit(next);await sample(results[48],tab,49,55)
   await layout()
   await hit(previous);await sample(results[47],tab,48,55)
  }
  if(w===390){
   await drag(header,-70,1)
   await sample(results[48],'gear',49,55)
  }
  await hit('team:box');await see('team')
  assert.deepEqual(await pc(),filters)
  assert.equal(await savedFocus(),card)
  assert.ok(Math.abs(await scroll()-top)<2,'Back did not preserve the source page scroll at '+w)
  assert.deepEqual(await inPC(),results)
  await hit('pcPage:0')
 }
 await hit('detail:'+results[0])
 await hit(previous);await sample(results[54],'bio',55,55)
 await hit(next);await sample(results[0],'bio',1,55)
 await hit('comparePartners');await see('comparePartners')
 await page.locator('[data-opt="PC compare"]').focus();await page.keyboard.press('ArrowRight')
 await back();await sample(results[0],'bio',1,55)
 await back()
 assert.deepEqual(await state(),before)
 assert.equal(await saveText(),initialSave)
 console.log('PC search, type, filter, sort, width, gestures, all tabs, one match, cross-page browsing and return to the source card passed')
 // Filter changes must leave a way to the right individual and never
 // apply an edit to the one originally clicked.
 await view(1366,768)
 await hit('detail:'+results[0]);await hit(next)
 const second=results[1],third=results[2]
 await hit('favorite')
 assert.equal(await page.locator('#profile-position b').innerText(),'54 matches')
 await hit(next);await sample(third,'bio',2,54)
 assert.equal((await state()).box[second].favorite,undefined)
 assert.equal((await state()).box[results[0]].favorite,true)
 await hit('rename');await page.locator('#nickname').fill('Watts');await hit('nameSave')
 assert.equal((await state()).box[third].nickname,'Watts')
 assert.equal(await page.locator('#profile-position b').innerText(),'53 matches')
 await hit(previous);await sample(results[0],'bio',1,53)
 await hit(next);await sample(results[3],'bio',2,53)
 await back()
 await hit('pcReset')
 await choose('PC type','Electric')
 await choose('Sort PC','Name')
 const electric=await inPC()
 await hit('detail:'+electric[0]);await hit(next)
 const who=electric[1]
 await hit('evolve:0');await see('evolutionPreview');await hit('evolveYes:0');await see('evolution')
 await hit('profile:bio')
 const c=await state()
 assert.equal(c.box[who].id,26);assert.equal(c.box[electric[0]].id,25)
 const newList=storedPokemon(c,await pc()).indices
 await sample(who,'bio',newList.indexOf(who)+1,newList.length)
 await hit(next)
 const swapIn=newList[(newList.indexOf(who)+1)%newList.length]
 await sample(swapIn,'bio',newList.indexOf(swapIn)+1,newList.length)
 await hit('deployMember');await see('swap')
 await page.keyboard.press('ArrowRight');assert.equal(await index(),swapIn)
 await hit('replace:5')
 const changed=[...order.slice(0,5),swapIn]
 assert.deepEqual(await orderOf(),changed)
 await hit('detail:'+changed[4]);await hit(next);await sample(swapIn,'bio',6)
 await hit('store');await see('team')
 assert.deepEqual(await orderOf(),changed.slice(0,5))
 await hit('detail:'+changed[4]);await hit(next);await sample(changed[0],'bio',1,5)
 await back();await hit('team:box')
 await hit('pcReset')
 await search.fill('Luma')
 const pool=await inPC()
 await hit('detail:'+pool[0]);await hit(next)
 await hit('deployMember');await see('team')
 changed[5]=pool[1]
 assert.deepEqual(await orderOf(),changed)
 await hit('detail:'+changed[3]);await hit(next)
 await hit('profile:gear');await hit('equip:Heavy-Duty Boots')
 let now=await state()
 assert.equal(now.box[changed[4]].held,'Heavy-Duty Boots')
 assert.equal(now.box[changed[3]].held,before.box[changed[3]].held)
 await hit(previous);await sample(changed[3],'gear',4)
 await hit('swap');await hit('replace:0')
 ;[changed[0],changed[3]]=[changed[3],changed[0]]
 assert.deepEqual(await orderOf(),changed)
 await hit('detail:'+changed[1]);await hit(next);await sample(changed[2],'bio',3)
 await hit('lead')
 const afterLead=[changed[2],...changed.filter(i=>i!==changed[2])]
 await sample(changed[2],'bio',1)
 await hit(next);await sample(changed[0],'bio',2)
 assert.deepEqual(await orderOf(),afterLead)
 now=await state()
 await page.reload();await ready();await see('world')
 assert.deepEqual(await state(),now)
 await cmd('team');await hit('detail:'+afterLead[0]);await sample(afterLead[0],'bio',1)
 await hit(previous);await sample(afterLead[5],'bio',6)
 console.log('Correct subject after favorite, nickname, evolution, full swap, store, withdraw, held item, change lead, and reload passed')

},1366,768,null,true,scenario)
