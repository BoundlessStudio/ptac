// All checks go through the visible party shortcut, Menu, Inbox or
// History. Only a new earned mission checkpoint is loaded as test data.
const {mkdirSync}=require('node:fs')
mkdirSync('.work/kanto/alerts',{recursive:true})
const origin=async()=>{
 const {fieldParty}=await import('./kanto-fixtures.mjs')
 const {save,verify}=await import('./kanto-path.mjs')
 const c=fieldParty(12,[25,16,7,4,16,19],7)
 c.cityStep=5
 const partners=c.order.map(i=>c.box[i])
 Object.assign(partners[4],{nickname:'Sky',fieldAilments:{poison:2,burn:1}})
 Object.assign(partners[5],{condition:0,fieldAilments:{sleep:1}})
 verify(c)
 return save(c)
}

require('./launch.cjs')(async({page,wait,ready,snap,assert,cmd})=>{
 const {bookKey}=await import('../src/community/records.js')
 const {clear,save}=await import('./kanto-path.mjs')
 const c=await page.evaluate(()=>game.c)
 const key=bookKey(c)
 const current=()=>page.evaluate(()=>game.c)
 const entries=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).messages,key)
 const input=k=>page.locator('[data-act="'+k+'"]:visible').last()
 const at=name=>wait(n=>game.page===n,name)
 const hit=async k=>{
  const b=input(k)
  if(page.viewportSize().width===1366){
   await b.focus();await page.keyboard.press('Enter')
  }else await b.tap()
 }
 const back=()=>page.keyboard.press('Escape')
 const initial=await entries()
 const total=initial.length
 assert.ok(total>=3)
 const invite=initial.findIndex(m=>m.id===1&&m.mission==='west')
 assert.ok(invite>0)
 const pending=(name,n)=>new RegExp(name+'.*'+n+' unread Pokégear message.*Open Inbox')
 const counts=async n=>{
  await at('world')
  const alerts=page.locator('.k-world .k-unread')
  assert.deepEqual(await alerts.allTextContents(),n?[String(n),String(n)]:[])
  if(n)for(const [action,name] of [['menu','Menu'],['club:enter:gear','Pokégear']]){
   assert.match(await input(action).getAttribute('aria-label'),action==='menu'?pending(name,n):new RegExp('Pokégear '+n+' unread · Open Inbox'))
  }
 }
 const reload=async()=>{await page.reload();await ready();await at('world')}
 const check=async name=>{
  const problems=await page.evaluate(()=>{
   const errors=[]
   for(const el of document.querySelectorAll('.dialog-body,.foot,.cl-panel,.cl-nav,.cl-tabs,.k-treatment,.k-care-list,.k-scroll,.nav-btn,.k-unread,.k-ail,.k-partner i,.k-why')){
    if(!el.offsetWidth)continue
    const b=el.getBoundingClientRect()
    if(el.scrollWidth>el.clientWidth+2)errors.push([el.className,el.scrollWidth,el.clientWidth])
    if(el.matches('.k-unread,.k-why,.k-ail,.k-partner i')){
     if(b.left<0||b.right>innerWidth+.5||b.top<0||b.bottom>innerHeight+.5)errors.push(['cut',el.className])
     if(el.matches('.k-ail')&&b.bottom>el.parentElement.querySelector('i').getBoundingClientRect().top)errors.push('health obscured')
    }
   }
   return errors
  })
  assert.deepEqual(problems,[],name+' '+JSON.stringify(problems))
 }
 await counts(total)
 const help=input('partyHome').locator('.k-why')
 const description=/5 · Sky · Poison · 2 turns, Burn · 1 turn[\s\S]*6 · Rattata · Fainted, Sleep · 1 turn[\s\S]*Pokémon Center[\s\S]*Full Restore[\s\S]*Revive/
 const health=page.locator('.k-lineup .k-partner i')
 assert.equal(await health.count(),6)
 assert.deepEqual(await page.locator('.k-lineup .k-ail b').allTextContents(),['PSN','KO'])
 await page.setViewportSize({width:1366,height:768})
 await page.mouse.move(5,5)
 await page.keyboard.press('Tab')
 await input('partyHome').focus()
 await help.waitFor({state:'visible'})
 assert.match(await help.textContent(),description)
 await check('keyboard hint')
 await snap('kanto/alerts/focus')
 await back();await at('world');assert.equal(await help.isVisible(),false)
 const media=await page.evaluate(()=>matchMedia('(hover:hover)').matches)
 await page.keyboard.press('Tab')
 await help.waitFor({state:'hidden'})
 if(media){
  await input('partyHome').hover()
  assert.ok(await help.isVisible())
  await page.mouse.move(5,5)
 }
 await input('menu').focus()
 const reason=input('menu').locator('.k-why')
 await reason.waitFor({state:'visible'})
 assert.match(await reason.textContent(),/unread Pokégear messages · Open Inbox/)
 await check('menu notice')
 await snap('kanto/alerts/reason')
 await back();await at('world');assert.equal(await reason.isVisible(),false)
 for(const [width,height] of [[1366,768],[390,844],[844,390],[320,568],[568,320]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(110)
  await counts(total);await check('map '+width)
  await snap('kanto/alerts/map-'+width)
  if(width===1366)await hit('partyHome')
  else await page.locator('.k-lineup .k-partner').nth(4).tap()
  await at('team')
  assert.match(await page.locator('.k-treatment').textContent(),description)
  await check('party '+width)
  await snap('kanto/alerts/care-'+width)
  await back();await counts(total)
  await hit('menu');await at('menu')
  const gear=input('club:enter:gear')
  assert.match(await gear.innerText().then(t=>t.replace(/\s+/g,' ')),pending('Pokégear',total))
  assert.equal(await gear.locator('.k-unread').innerText(),String(total))
  await check('menu '+width)
  await hit('club:enter:gear');await at('club-gear')
  assert.equal(await input('club:gear:inbox').getAttribute('aria-pressed'),'true')
  assert.equal(await input('club:gear:inbox').innerText(),'Inbox · '+total+' unread')
  assert.equal(await page.locator('[data-act^="club:msg:"]').count(),total)
  await check('inbox '+width)
  assert.ok(await input('club:markRead').isVisible())
  await snap('kanto/alerts/inbox-'+width)
  await back()
  if(await page.evaluate(()=>game.page==='menu'))await back()
  await counts(total)
 }
 await hit('club:enter:gear');await hit('club:msg:0');await at('club-msg')
 await back();await at('club-gear')
 assert.equal(await page.locator('[data-act^="club:msg:"]').count(),total-1)
 await back();await counts(total-1)
 await reload();await counts(total-1)
 await hit('club:enter:gear')
 await hit('club:markRead')
 await input('club:gear:inbox').waitFor()
 assert.equal(await input('club:gear:inbox').innerText(),'Inbox · 0')
 assert.equal(await input('club:markRead').count(),0)
 assert.match(await page.locator('.cl-panel').innerText(),/caught up.*|History/)
 assert.deepEqual(await entries(),initial.map(m=>({...m,read:true})))
 assert.deepEqual(await current(),c)
 await back();await counts(0);await reload();await counts(0)
 await hit('menu');await at('menu')
 assert.equal(await page.locator('.k-unread').count(),0)
 await hit('club:enter:gear')
 await hit('club:gear:history')
 await hit('club:msg:'+invite)
 await hit('club:accept:'+invite)
 assert.equal((await current()).focus,'west')
 await reload();await counts(0)
 assert.equal((await current()).focus,'west')
 assert.ok((await entries())[invite].reply)
 // Finish the assignment. Its notice is retained but closed. Another
 // available assignment may now send a new invitation.
 const next=await current()
 clear(next,'west')
 await page.evaluate(d=>game.load(d),save(next));await at('world')
 const all=await entries(),n=all.length-total
 assert.ok(n>0)
 await counts(n);await reload();await counts(n)
 await hit('club:enter:gear')
 assert.equal(await input('club:msg:'+invite).count(),0)
 await hit('club:gear:history')
 assert.match(await input('club:msg:'+invite).innerText(),/Closed/)
 await hit('club:msg:'+invite)
 assert.match(await page.locator('.cl-panel').innerText(),/no longer active/)
 assert.equal(await input('club:accept:'+invite).count(),0)
 await back();await back();await counts(n)
 // Restore the initial health fixture, retaining community history.
 await page.evaluate(d=>game.load(d),await origin())
 await hit('bagView');await hit('bagTargets:use:Full Restore')
 await hit('bagApply:'+c.order[4]);await at('inventory');await hit('world')
 assert.equal(await page.locator('.k-ail').count(),1)
 assert.doesNotMatch(await help.textContent(),/Sky/)
 await reload();assert.equal(await page.locator('.k-ail').count(),1)
 await cmd('centre');await at('centre');await hit('healParty');await hit('world')
 await reload();assert.equal(await page.locator('.k-ail,.k-party .k-why').count(),0)
 await hit('partyHome');assert.equal(await page.locator('.k-treatment').count(),0)
 console.log('Five layouts: health, keyboard hints, a tap on the fifth portrait, cures, Inbox, Mark all read, new invitations, acceptance, history, expiry and reload passed')
},1366,768,page=>page.addInitScript(()=>{
 if(!localStorage.getItem('pwt-options'))localStorage.setItem('pwt-options',JSON.stringify({calls:'All updates'}))
}),true,origin)
