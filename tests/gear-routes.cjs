require('node:fs').mkdirSync('.work/kanto/calls',{recursive:true})
const scenario=async()=>{
 const {save,viridian}=await import('./kanto-path.mjs')
 const c=viridian(25,43)
 c.cityStep=5
 return save(c)
}
require('./launch.cjs')(async({page,wait,ready,snap,assert})=>{
 const {save,clear,rocketRoute,verify}=await import('./kanto-path.mjs')
 const {bookKey,newBook}=await import('../src/community/records.js')
 const {synchronize}=await import('../src/community/contacts.js')
 const current=()=>page.evaluate(()=>game.c)
 const base=await current(),key=bookKey(base)
 const book=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
 const pos=async name=>(await book()).messages.findIndex(m=>m.mission===name)
 const load=async(c,b)=>{
  verify(c)
  await page.evaluate(([key,d,book])=>{if(book)localStorage.setItem(key,JSON.stringify(book));else localStorage.removeItem(key);game.load(d)},[key,save(c),b])
  await at('world')
 }
 const at=n=>wait(n=>game.page===n,n)
 const el=k=>page.locator('[data-act="'+k+'"]:visible').last()
 const tap=async b=>{
  await b.waitFor({timeout:6000})
  if(page.viewportSize().width>850){await b.focus();await page.keyboard.press('Enter')}
  else await b.tap({timeout:6500})
 }
 const go=k=>tap(el(k))
 const back=()=>page.keyboard.press('Escape')
 const inbox=async()=>{await go('club:enter:gear');await at('club-gear')}
 const contact=async id=>{
  await go('club:gear:people')
  await go('club:call:'+id)
  await at('club-call')
  const q=page.locator('.cl-questions summary')
  assert.ok(await q.count()>=2)
  await tap(q.first())
  await wait(()=>{
   const open=document.querySelector('.cl-questions details[open]')
   if(!open)return false
   const r=open.getBoundingClientRect(),box=open.closest('.dialog-body').getBoundingClientRect()
   return r.top>=box.top-1&&(r.height>box.height||r.bottom<=box.bottom+1)
  },null,2500)
  assert.ok((await page.locator('.cl-questions details[open]').innerText()).length>45)
  assert.equal(await page.locator('[data-act="club:msg:-1"]').count(),0)
 }
 const history=async()=>{await go('club:gear:history');await at('club-gear')}
 const atMessage=async i=>{await go('club:msg:'+i);await at('club-msg')}
 const reload=async()=>{await page.reload();await ready();await at('world')}
 const room=async label=>{
  const issues=await page.evaluate(()=>[...document.querySelectorAll('.cl-panel,.cl-panel .dialog-body,.cl-panel button,.cl-questions details,.cl-panel summary,.cl-panel .cl-quote')].flatMap(el=>{
   const r=el.getBoundingClientRect()
   if(!r.width||!r.height)return []
   return el.scrollWidth>el.clientWidth+3||r.left < -1||r.right>innerWidth+1?[[el.className,el.textContent.slice(0,25),r.x,r.width,el.scrollWidth,el.clientWidth]]:[]
  }))
  assert.deepEqual(issues,[],label+' '+JSON.stringify(issues))
 }
 const silph=structuredClone(base)
 for(const k of rocketRoute){clear(silph,k);if(k==='lift')break}
 const legacy=newBook();synchronize(silph,legacy)
 const v=legacy.messages.find(m=>m.mission==='employees')
 v.key='invite-2-employees'
 legacy.messages.unshift({...v,id:3,key:'invite-3-employees',text:'An older message from Jenny.',read:true,reply:'Thanks for the update!'})
 for(const [w,h]of [[1366,768],[390,844],[844,390],[320,568],[568,320]]){
  await page.setViewportSize({width:w,height:h})
  await load(base)
  await go('destinations')
  await page.locator('#atlasFind').fill('Pewter')
  await go('locate:pewter')
  await go('go:pewter')
  await wait(()=>game.page==='world'&&game.c.place==='r2')
  assert.equal((await current()).destination,'pewter')
  const left=await current()
  await inbox()
  const i=await pos('west')
  assert.ok(i>=0)
  await atMessage(i);await room('west '+w)
  await go('club:reply:'+i)
  assert.equal(await el('club:reply:'+i).count(),0)
  assert.equal(await el('club:accept:'+i).count(),1)
  await back();await at('club-gear')
  await go('club:gear:inbox');await go('club:markRead')
  assert.deepEqual(await current(),left)
  await reload();await inbox();await history()
  await atMessage(i)
  assert.match(await page.locator('.cl-reply').innerText(),/Thanks/)
  await go('club:accept:'+i)
  assert.ok((await book()).messages[i].accepted)
  assert.equal(await el('club:accept:'+i).count(),0)
  await back();await back();await at('world')
  assert.equal((await current()).focus,'west')
  assert.ok(!(await current()).destination)
  assert.match(await page.locator('.k-side').innerText(),/Route 22/)
  await load(silph,legacy)
  const saved=await current()
  await inbox()
  const j=await pos('employees')
  assert.equal((await book()).messages.filter(m=>m.mission==='employees').length,1)
  for(const id of [3,2]){
   await contact(id);await room('contact '+id+' '+w)
   assert.equal(await el('club:msg:'+j).count(),1)
   if(id===3){
    await snap('kanto/calls/jenny-'+w)
    assert.match(await page.locator('.cl-quote').innerText(),/Joy/)
   }
   await atMessage(j);await room('letter '+w)
   assert.match(await page.locator('.cl-quote').innerText(),/Chansey/)
   assert.match(await page.locator('.cl-panel').innerText(),/Also from Officer Jenny/)
   assert.equal(await el('club:accept:'+j).count(),1)
   await back();await at('club-gear')
  }
  assert.deepEqual(await current(),saved)
  await history()
  const items=await book()
  const call=items.messages.findIndex(v=>v.outgoing&&v.id===3)
  await atMessage(call)
  assert.equal(await el('club:reply:'+call).count(),0)
  const asked=items.messages[call].questions
  assert.ok(asked.length>=2)
  assert.deepEqual(await page.locator('.cl-questions summary').allTextContents(),asked.map(([topic])=>topic))
  assert.deepEqual(await page.locator('.cl-questions details p').allTextContents(),asked.map(([,answer])=>answer))
  await back();await atMessage(j)
  await go('club:accept:'+j)
  await snap('kanto/calls/joy-'+w)
  await reload()
  assert.equal((await current()).focus,'employees')
  assert.equal((await book()).messages.filter(m=>m.mission==='employees').length,1)
  assert.ok((await book()).messages[j].accepted)
  await inbox();await contact(0)
  assert.ok(await el('club:oak').count())
  await go('club:oak');await at('oak');await back()
  console.log(w,h,'route change, thanks, read, reload, old duplicate, secondary contact, history, acceptance and Oak OK')
 }
},1366,768,page=>page.addInitScript(()=>{
 if(!localStorage.getItem('pwt-options'))localStorage.setItem('pwt-options',JSON.stringify({calls:'All updates'}))
}),true,scenario)
