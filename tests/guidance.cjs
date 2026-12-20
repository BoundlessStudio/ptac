// Input through the same HUD, canvas picker, long press and confirmation
// controls as a player. Only encounter setup and camera changes use the hook.
const fs=require('node:fs')
fs.mkdirSync('.work/guidance',{recursive:true})
require('./launch.cjs')(async({page,cmd,wait,snap,assert})=>{
 const {browserState}=await import('./browser-state.mjs')
 const {party}=await import('../src/campaign.js')
 const {battle}=await import('../src/combat.js')
 const {template}=await import('../src/workshop.js')
 const read=()=>page.evaluate(()=>JSON.stringify(game.b))
 const size=async(width,height)=>{
  await page.setViewportSize({width,height})
  await page.waitForTimeout(280)
 }
 const point=async i=>page.evaluate(i=>{
  const p=game.stage.point(game.b.tiles[i],.035)
  return {x:p.x,y:p.y}
 },i)
 const clearTip=async selector=>{
  const overlaps=await page.evaluate(selector=>{
   const box=document.querySelector(selector).getBoundingClientRect()
   const hits=[]
   for(const control of document.querySelectorAll('.order,.camera-tools,.side-tools,.party-strip,.commands,.obj')){
    const r=control.getBoundingClientRect()
    if(r.width&&r.height&&Math.min(box.right,r.right)>Math.max(box.left,r.left)&&Math.min(box.bottom,r.bottom)>Math.max(box.top,r.top))hits.push(control.className)
   }
   for(const a of game.stage.models.values()){
    const p=game.stage.point(game.b.tiles[a.u.i],.26)
    if(p.x>box.x&&p.x<box.right&&p.y>box.y&&p.y<box.bottom)hits.push(a.u.name)
   }
   return hits
  },selector)
  if(overlaps.length){
   await snap('guidance/blocked')
   console.error(await page.evaluate(selector=>{
    const f=game.stage,r=sel=>document.querySelector(sel).getBoundingClientRect().toJSON()
    return {box:r(selector),translation:document.querySelector(selector).style.translate,offset:document.querySelector(selector).style.getPropertyValue('--free-spot'),area:f.phone.area,bar:r('.hud-foot'),spots:[...f.models.values()].map(a=>[a.u.name,f.point(game.b.tiles[a.u.i],.26)])}
   },selector))
  }
  assert.deepEqual(overlaps,[],selector+' at '+page.viewportSize().width+' covers '+overlaps)
 }
 const chapter=async main=>{
  const {c,b:river,ctx}=browserState('route')
  const options=main===1?{map:1,level:5,objective:'escort',traveler:113,enemy:[10,13,21,43]}:
   {map:2,level:6,objective:'guard',ally:58,enemy:[23,27,56,52],weather:'Rain'}
  const b=main===0?river:battle({team:party(c),fieldLimit:2,campaign:true,wild:false,...options})
  await page.evaluate(async({b,c,ctx})=>{
   game.settings.reduced=true;game.settings.speed=2.5;game.settings.sound=false
   game.c=c;await game.start(b,ctx,true)
  },{b,c,ctx:main===0?ctx:{kind:'sandbox'}})
  await wait(()=>game.player())
  return b
 }
 const select=async name=>page.locator('[data-act="aim:'+name+'"] .move-ico').click()
 const body=sel=>page.locator(sel).innerText()
 const fit=async selector=>{
  const problems=await page.evaluate(selector=>[...document.querySelectorAll(selector)].filter(el=>{
   const r=el.getBoundingClientRect()
   return r.width&&(r.x< -1||r.right>innerWidth+1||r.top< -1||r.bottom>innerHeight+1||el.scrollWidth>el.clientWidth+2)
  }).map(el=>el.className),selector)
  assert.deepEqual(problems,[])
 }
 await chapter(0)
 const opening=await read()
 assert.match(await body('.field-welcome'),/compare all four moves/)
 await cmd('dismissWelcome')
 assert.equal(await page.locator('.field-welcome').count(),0)
 // Both short landscape sizes must keep the two foes and the reserve
 // strip visible, even with the extra line for entering the river.
 for(const [width,height] of [[568,320],[640,360],[1440,900]]){
  await size(width,height)
  const tile=await point(49)
  await page.mouse.move(tile.x,tile.y)
  await wait(()=>game.hover===49&&document.querySelector('.step-report'))
  assert.match(await body('.step-report'),/Path cost 3 of 4[\s\S]*Tile cost 2.*\+15% Electric damage/)
  assert.match(await body('.step-report'),/Low ground −7%/)
  await fit('.step-report')
  await clearTip('.step-report')
  assert.equal(await read(),opening)
 }
 await cmd('skills')
 assert.equal(await page.locator('.read-line').count(),4)
 assert.match(await body('.read-match'),/Rattata/)
 assert.match(await body('.top-choice'),/Thunderbolt[\s\S]*Most damage/)
 await select('Quick Attack')
 await cmd('aimAt:7')
 await wait(()=>document.querySelector('.better-hit'))
 assert.match(await body('.better-hit'),/Thunderbolt/)
 await cmd('stronger:7')
 await wait(()=>game.skill.name==='Thunderbolt'&&game.target===51)
 assert.equal(await read(),opening)
 await cmd('back')
 assert.equal(await page.locator('.field-result').count(),0)
 await cmd('back')

 // Long press previews on a phone. Lifting the finger cannot walk, but a
 // fresh tap on the same position still commits the original Move command.
 await size(390,844)
 const touch=await page.context().newCDPSession(page)
 const p=await point(49)
 await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[p]})
 await wait(()=>game.hover===49&&document.querySelector('.step-report'))
 await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 await page.waitForTimeout(230)
 assert.equal(await read(),opening)
 await fit('.step-report')
 await clearTip('.step-report')
 await snap('guidance/hold')
 await page.touchscreen.tap(p.x,p.y)
 await wait(()=>!game.acting&&game.b.units[0].i===49&&game.mode==='skills')
 await cmd('move')
 await wait(()=>!game.acting&&game.b.units[0].i===47&&game.mode==='move')
 console.log('Mouse and touch inspected the same river crossing, switched to the stronger preview, and spent no action until a fresh tap.')

 for(const [main,who,title,purpose] of [[1,'Chansey','Escort',/gold route/],[2,'Growlithe','Guest',/its own turns/]]){
  const b=await chapter(main),ally=b.units.find(v=>v.npc&&!v.side)
  const hash=await read()
  const intro=await body('.field-welcome')
  assert.ok(intro.includes(who)&&intro.includes(title))
  assert.match(intro,purpose)
  assert.equal(await body('.unit-hp.ally .field-role'),title)
  const token=page.locator('.order-face.companion[data-act="inspect:'+ally.uid+'"]').first()
  assert.match(await token.getAttribute('data-tip')||await token.getAttribute('title')||'',/Auto/)
  for(const [width,height] of [[390,844],[844,390],[320,568],[568,320],[660,540],[768,1024],[1440,900]]){
   await size(width,height)
   await fit('.field-welcome,.field-welcome .companion-info,.field-welcome .companion-info p,.unit-hp .field-role')
   await clearTip('.field-welcome')
   if(width===1440||width===390)await snap('guidance/'+title+'-'+width)
  }
  await token.click()
  assert.match(await body('.dialog-body .companion-info'),purpose)
  await cmd('close')
  assert.equal(await read(),hash)
  const pos=await point(main===1?46:33)
  if(main===2)assert.match(await body('.guard-link'),/−50%/)
  await page.mouse.move(pos.x,pos.y)
  await wait(()=>document.querySelector('.step-report'))
  if(main===1){
   assert.match(await body('.step-report'),/Chansey −35%/)
   assert.match(await body('.guard-links.possible'),/−35%/)
   assert.equal(await read(),hash)
   await snap('guidance/guard-step')
   await page.mouse.click(pos.x,pos.y)
   await wait(()=>!game.acting&&game.mode==='skills')
   assert.equal(await page.locator('.guard-links.possible').count(),0)
   assert.match(await body('.guard-link'),/−35%/)
  }else{
   assert.match(await body('.step-report'),/Exposes beacon/)
   assert.equal(await page.locator('.guard-link').count(),0)
   assert.equal(await read(),hash)
  }
 }
 console.log('Escorts and guests are named on arrival, in turn order, on the board and on inspection. Proposed and active protection were distinguished.')

 const map=template(-1).map;map.starts=[[46,38,69],[49,50,60]]
 const b=battle({map,team:[25,7,1],enemy:[8,27,2],level:20,weather:'Clear',wild:false,fieldLimit:3,manual:true})
 b.cur=b.units[0].uid;b.units[0].moves=['Thunderbolt','Thunder','Swift','Quick Attack']
 for(const i of [38,49,50])b.tiles[i].kind='water'
 await page.evaluate(async b=>game.start(b,{kind:'sandbox'},true),b)
 const unchanged=await read()
 await cmd('skills')
 for(const [idx,txt] of [[4,'Immune'],[5,'Resisted'],[3,'Super effective']]){
  await cmd('compareFoe:'+b.units[idx].uid)
  assert.match(await body('[data-act="aim:Thunderbolt"] .read-line'),new RegExp(txt))
 }
 assert.match(await body('.best-hit'),/Best safe hit/)
 await snap('guidance/type-table')
 await select('Thunderbolt')
 await wait(()=>game.target===49&&document.querySelector('.confirm-risk'))
 assert.match(await body('.confirm-risk'),/1 ally/)
 await page.keyboard.press('Enter')
 assert.equal(await read(),unchanged)
 for(const [width,height] of [[1440,900],[390,844],[844,390],[320,640],[568,320]]){
  await size(width,height)
  for(const angle of [.59,1.92,3.31,5.2]){
   await page.evaluate(a=>game.stage.view.angle=a,angle)
   await page.waitForTimeout(170)
   const problems=await page.evaluate(()=>{
    const errors=[],tags=[...document.querySelectorAll('.field-result')]
    const expected=game.projection.rows
    if(tags.length!==expected.length)errors.push('row count')
    const reserved=['.aim-panel','.order','.commands'].flatMap(sel=>[...document.querySelectorAll(sel)])
    for(const el of tags){
     const r=el.getBoundingClientRect()
     const row=expected.find(q=>q.uid===Number(el.dataset.result))
     if(!row||row.friendly!==el.classList.contains('risk'))errors.push('wrong role')
     if(row?.delta<0&&el.querySelector('b').textContent!=='−'+(-row.delta))errors.push('damage mismatch')
     if(row?.immune&&!el.innerText.includes('Immune'))errors.push('missing immunity')
     if(r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight)errors.push('clipped')
     for(const other of reserved){
      const q=other.getBoundingClientRect()
      if(Math.min(q.right,r.right)-Math.max(q.left,r.left)>0&&Math.min(q.bottom,r.bottom)-Math.max(q.top,r.top)>0)errors.push([el.innerText,other.className])
     }
     reserved.push(el)
    }
    return errors
   })
   if(problems.length||angle===.59)await snap('guidance/area-'+width+'-'+angle)
   assert.deepEqual(problems,[],width+' at '+angle+' '+JSON.stringify(problems))
  }
  await fit('.aim-panel,.confirm-risk')
 }
 assert.equal(await read(),unchanged)
 console.log('Predictions, friendly fire, immunities, risk confirmation and four viewing angles at five sizes passed.')
},1440,900,null,true)

