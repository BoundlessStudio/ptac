// Touch controls, page suspension and reload using the Chromium lifecycle
// protocol. These checks complement the separate WebKit / Firefox runs.
const fs=require('node:fs')
const dir='.work/kanto/lifecycle'
fs.mkdirSync(dir,{recursive:true})
require('./launch.cjs')(async({page,wait,assert,ready})=>{
 const cdp=await page.context().newCDPSession(page)
 // Playwright enables simulated focus on its original session. Disabling
 // it on another CDP session does not release that visibility override.
 // Scope this to our pinned local Chromium harness and verify the events.
 const client=page._connection.toImpl(page).delegate._mainFrameSession._client
 await client.send('Emulation.setFocusEmulationEnabled',{enabled:false})
 const el=act=>page.locator('[data-act="'+act+'"]:visible').last()
 const tap=act=>el(act).tap()
 const snap=key=>page.screenshot({path:dir+'/'+key+'.png'})
 const active=()=>wait(()=>game.ready&&!game.page&&!game.acting&&game.player())
 const at=pageName=>wait(name=>game.page===name,pageName)
 const settle=()=>wait(()=>Object.keys(game.stage.view).every(k=>Math.abs(game.stage.view[k]-game.stage.pose[k])<.0006))
 const size=async(width,height)=>{
  await page.setViewportSize({width,height})
  await wait(([w,h])=>game.stage.w===w&&game.stage.h===h,[width,height])
  await page.waitForTimeout(180)
 }
 const battle=()=>page.evaluate(()=>JSON.stringify(game.b))
 const status=()=>page.evaluate(()=>JSON.stringify([game.b,game.ctx,game.c,game.mode,game.target,game.skill?.name,game.page,game.script?.step]))
 const touch=async(type,pts=[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y],id)=>({x,y,id}))})
 const fit=async key=>{
  const issues=await page.evaluate(()=>{
   const out=[]
   for(const node of document.querySelectorAll('.tools button,.end-buttons button,.turn-label,.dock .command,.hit-link,.confirm,.panel-head [data-act="back"],.scene-caption,.speech,.dialog-foot button')){
    const r=node.getBoundingClientRect()
    if(!r.height||!r.width||node.closest('[inert]')||getComputedStyle(node).visibility==='hidden')continue
    if(r.top<-1||r.bottom>innerHeight+1||r.left<-1||r.right>innerWidth+1&&!node.closest('.hit-links'))out.push(['edge',node.className,r.left,r.top,r.right,r.bottom])
    if(node.disabled||node.tagName!=='BUTTON'||node.closest('.hit-links'))continue
    if(!node.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))out.push(['covered',node.className,node.dataset.act])
   }
   if(document.documentElement.scrollWidth>innerWidth+1)out.push(['overflow'])
   return out
  })
  assert.deepEqual(issues,[],key+' '+JSON.stringify(issues))
 }
 const visible=async key=>{
  const output=await page.evaluate(()=>{
   const f=game.stage,a=f.phone.area,p=f.point(game.b.tiles[game.b.units.find(v=>v.uid===game.b.cur).i],.04)
   return {height:a.bottom-a.top,width:a.right-a.left,pix:f.pix,selectable:document.elementFromPoint(p.x,p.y)===f.canvas}
  })
  assert.ok(output.selectable,key)
  return output
 }
 const sleepCycle=async key=>{
  const before=await status()
  await page.evaluate(()=>{
   if(window.changes){window.changes.length=0;return}
   window.changes=[]
   document.addEventListener('visibilitychange',()=>window.changes.push(document.visibilityState))
   document.addEventListener('freeze',()=>window.changes.push('freeze'))
   document.addEventListener('resume',()=>window.changes.push('resume'))
  })
  const other=await page.context().newPage()
  await other.bringToFront()
  try{
   await page.waitForFunction(()=>document.hidden&&game.suspended,null,{polling:100,timeout:7000})
   await cdp.send('Page.setWebLifecycleState',{state:'frozen'})
   await page.waitForTimeout(349)
  }finally{await cdp.send('Page.setWebLifecycleState',{state:'active'})}
  await page.bringToFront()
  await other.close()
  await wait(()=>!document.hidden&&!game.suspended)
  const changes=await page.evaluate(()=>window.changes)
  assert.deepEqual(changes,['hidden','freeze','resume','visible'],key+' missed browser lifecycle '+changes)
  assert.equal(await status()===before,true,key+' changed during suspension')
  console.log(key,changes.slice(0,6).join(' → '))
 }
 // Some WebViews briefly report the launch orientation in pageshow. If
 // layout returns to the original size before ResizeObserver can deliver,
 // its next callback may never run. Exercise that exact missing event.
 const transientResume=async key=>{
  const before=await status()
  const report=await page.evaluate(async()=>{
   const {stage}=game,{canvas,camera,gfx}=stage
   const metrics=()=>{
    const t=game.b.tiles[game.b.units.find(v=>v.uid===game.b.cur).i]
    const {x,y}=stage.point(t,.04)
    return [stage.w,stage.h,canvas.clientWidth,canvas.clientHeight,canvas.width,canvas.height,
     gfx.getContext().drawingBufferWidth,gfx.getContext().drawingBufferHeight,
     (camera.right-camera.left)/(camera.top-camera.bottom),x,y]
   }
   const initial=metrics()
   dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}))
   const [w,h]=initial
   Object.defineProperties(canvas,{clientWidth:{configurable:true,value:h},clientHeight:{configurable:true,value:w}})
   try{dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))}
   finally{delete canvas.clientWidth;delete canvas.clientHeight}
   for(let i=0;i<4;i++)await new Promise(resolve=>requestAnimationFrame(resolve))
   return [initial,metrics()]
  })
  const [a,b]=report
  assert.deepEqual(b.slice(0,8),a.slice(0,8),key+' changed the field size after resume')
  assert.ok(Math.abs(b[8]-b[0]/b[1])<1e-5,key+' camera aspect')
  assert.ok(Math.hypot(b[9]-a[9],b[10]-a[10])<.7,key+' moved the active partner')
  assert.equal(await status()===before,true,key+' lost the pending action')
 }
 const rotate=async key=>{
  const before=await status()
  await size(844,390);await fit(key+' wide')
  await snap(key+'-wide')
  await sleepCycle(key)
  await settle();await transientResume(key)
  await size(390,844);await fit(key+' tall')
  await snap(key+'-tall')
  assert.equal(await status()===before,true,key+' changed across rotation')
 }
 const reload=async()=>{await page.reload();await ready()}
 const options=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('pwt-options')||'{}'))
 const settings=async option=>{
  await tap('menu');await tap('settings');await tap('switch:'+option)
  await tap('back');await tap('close');await active()
 }
 const camera=async cmd=>{
  await tap('fieldTools')
  if(!await el(cmd).count())throw Error(cmd+' missing from phone controls')
  await tap(cmd)
  if(await page.locator('.field-tools-toggle[aria-expanded=true]').count())await tap('fieldTools')
  await settle()
 }
 await active()
 const normal=[]
 const sizes=[[390,844],[320,568],[568,320],[844,390],[430,932],[932,430]]
 for(const [w,h] of sizes){
  await size(w,h);normal.push(await visible('standard '+w))
 }
 await size(390,844);await settings('compact')
 assert.ok((await options()).compact)
 const start=await battle()
 for(const [i,[w,h]] of sizes.entries()){
  await size(w,h);const display=await visible('compact '+w)
  await fit('compact '+w)
  const gain=display.height-normal[i].height
  console.log('compact',w,h,'playable height',normal[i].height,'→',display.height)
  assert.ok(gain>=(w<h?27:10),'compact lost space on '+w)
  await snap('compact-'+w)
 }
 await size(390,844)
 await tap('orders');await page.locator('[role=dialog]').waitFor()
 await page.locator('#modal [data-act=close]:visible,#modal [data-act=back]:visible').first().tap();await active()
 // A hold on a button that would otherwise end the turn is read-only.
 const spot=await el('wait').boundingBox()
 await touch('touchStart',[[spot.x+spot.width*.5,spot.y+spot.height*.5]])
 await page.waitForTimeout(607)
 await touch('touchEnd')
 await page.locator('#term-tip:visible').waitFor()
 assert.match(await page.locator('#term-tip').innerText(),/EP/)
 assert.equal(await battle()===start,true)
 await camera('rotateR');await camera('zoomIn')
 const saved=(await options()).camera
 assert.ok(Math.abs(saved.angle-.507-Math.PI/2)<1e-5&&saved.zoom>1.1)
 await tap('fieldView');await settle()
 await tap('fieldView');await settle()
 assert.ok(Math.abs(await page.evaluate(()=>game.stage.view.zoom)-saved.zoom)<.001)
 await tap('skills');await tap('aim:Thunderbolt');await tap('aimAt:7')
 await rotate('target')
 assert.equal(await battle()===start,true)
 await reload();await active()
 const view=await page.evaluate(()=>game.stage.view)
 assert.ok(Math.abs(view.angle-saved.angle)<.0001&&Math.abs(view.zoom-saved.zoom)<.0001,JSON.stringify(view))
 assert.ok(await page.evaluate(()=>document.body.classList.contains('compact-field')))
 await camera('resetView');assert.equal((await options()).camera,undefined)
 await tap('switch')
 const pick=page.locator('.switch-row:enabled').first()
 await pick.tap();await at('switchPick')
 await rotate('reserve')
 await tap('switch');await tap('close')
 await active()
 await tap('capture');await tap('aim:Poké Ball');await tap('aimAt:7')
 await rotate('catch')
 assert.equal(await battle()===start,true)
 await tap('back');await tap('back')
 await active()
 await settings('rememberView')
 await camera('rotateL')
 assert.equal((await options()).camera,undefined)
 await reload();await active()
 assert.equal(await page.evaluate(()=>game.stage.view.angle),.507)
 await settings('rememberView')
 // Suspend a live animated throw after the rules have consumed the ball.
 // Reload the saved state and check exactly one expenditure.
 const stock=await page.evaluate(()=>game.b.bag['Poké Ball'])
 await tap('capture');await tap('aim:Poké Ball');await tap('aimAt:7')
 await tap('confirm')
 await wait(()=>game.acting&&game.frame)
 const savedThrow=await page.evaluate(()=>{
  dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}))
  return JSON.parse(localStorage.getItem('ptac-kanto-3-1'))
 })
 assert.equal(savedThrow.b.bag['Poké Ball'],stock-1)
 const {restoreSave}=await import('../src/saves.js')
 assert.ok(restoreSave(savedThrow))
 await page.evaluate(()=>dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})))
 await reload()
 assert.equal(await page.evaluate(()=>game.b.bag['Poké Ball']),stock-1)
 const {fresh,save}=await import('./kanto-path.mjs')
 const {encounter}=await import('../src/campaign.js')
 const c=fresh(),ctx={main:0,intro:true},d=save(c,encounter(c,ctx),ctx)
 await page.evaluate(d=>game.load(d),d)
 await at('scene');await tap('nextLine');await at('scene')
 assert.equal(await page.evaluate(()=>game.ctx.dialogStep),1)
 await rotate('dialogue')
 await reload();await at('scene')
 assert.equal(await page.evaluate(()=>game.ctx.dialogStep),1)
 console.log('Camera, compact play area, safe hold, rotation, tab freeze, throw, browser restore and Oak’s dialogue passed.')
},390,844,require('./seeded.cjs')(483),true,'route')
