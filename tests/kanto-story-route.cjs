require('./kanto-story-driver.cjs')(async ui=>{
 const {page,assert,wait,hit,at,put,book,action,state,read,reload,journal,world,view,renders,resize,devices,seed,clear,visit,rocketRoute}=ui
 const {catalogByKey}=await import('../src/story.js')
 const {pendingMessage}=await import('../src/community/contacts.js')
 const {missionAt}=await import('../src/kanto/progress.js')
 const club=key=>hit('club:'+key)
 const map=async key=>{
  await world()
  assert.equal(await page.evaluate(()=>game.mapSelected),key)
 }
 const follow=async(key,expected)=>{
  await hit('focusMission:'+key);await map(expected)
  assert.equal((await state()).focus,key)
  assert.equal((await state()).destination,undefined)
 }
 const priority=()=>page.locator('.k-priority:visible,.k-first-task [data-act]:visible').first()
 const returnHere=async()=>{
  const c=await state()
  if(await page.evaluate(()=>game.mapSelected!==game.c.place))await hit('pin:'+c.place)
  await map(c.place)
 }
 const journey=async key=>{
  for(let i=0;i<18;i++){
   const prev=await state()
   if(prev.place===key)return
   if(!await action('go:'+key).count()){
    assert.equal(await priority().getAttribute('data-act'),'pin:'+key)
    await ui.tap(priority())
   }
   await hit('go:'+key)
   await wait(place=>game.c.place!==place,prev.place)
   assert.equal((await state()).focus,prev.focus)
  }
  assert.fail('Unable to visit '+key)
 }
 // Hidden stories should not reveal the surprise, even inside Later.
 let c=seed()
 await put(c)
 for(const [key,group] of [['legend151b','requests'],['rematch4','requests'],['takeover','story']]){
  const msg=await journal(key,group)
  assert.doesNotMatch(msg,/waving goodbye|Gengar|Giovanni|Master Ball|Silph Co\.\./i)
  if(key==='legend151b')await renders('hidden-trial')
  await hit('locate:'+catalogByKey[key].place)
  await map(catalogByKey[key].place)
  assert.doesNotMatch(await ui.modal(),/Mew’s last trail|waving goodbye|Gengar|Giovanni|Master Ball|Silph Co\.\./i)
 }
 const guide=await journal('legend145b','requests')
 assert.match(guide,/warden|Safari Zone/i)
 await follow('legend145b','safari')
 await renders('surf-first')
 await reload('world')
 assert.equal((await state()).focus,'legend145b')
 await returnHere()
 assert.match(await priority().innerText(),/Safari Zone/)
 await journey('safari')
 assert.equal(await priority().getAttribute('data-act'),'mission:warden')
 c=await state();clear(c,'warden')
 await put(c);await returnHere()
 assert.match(await priority().innerText(),/Cerulean City/)
 await view('surf-helper')
 c=seed(4)
 for(const k of ['bridge','harbor','raid','scope','fuji','west','riverside','ship','farewell'])clear(c,k,{check:false})
 c.destination='pewter'
 await put(c)
 assert.match(await journal('lift'),/Mt\. Moon/)
 await follow('lift','moon')
 await view('missing-report')
 await reload('world');await returnHere()
 assert.match(await priority().innerText(),/Mt\. Moon/)
 await journey('moon')
 assert.equal(await priority().getAttribute('data-act'),'mission:fossils')
 console.log('Journal locks, Safari, PC helper and Mt. Moon report routes checked through real travel and reload.')
 for(const [i,[group,owner]] of [['Research',0],['Rescue',2],['League',23]].entries()){
  await resize(devices[i])
  const c=seed(25,143+i)
  visit(c,'bill')
  for(const k of ['coach0','gym0','coach1','gym1','coach2','gym2',...rocketRoute,'coach3','gym3'])clear(c,k,{group,check:false})
  visit(c,'viridian');c.focus='coach4';c.destination='pewter'
  const q=missionAt(c,catalogByKey.silphTest)
  assert.equal(q.speaker,owner)
  await put(c)
  await club('enter:gear');await club('gear:people');await club('call:12')
  await club('requests:12');await club('askJob:12:silphTest')
  if(group==='League'){
   const referral=await read('club-referral')
   assert.match(referral,/Lance/i)
   assert.ok(referral.includes(q.details))
   await renders('league-referral')
   await club('followJob:12:silphTest')
  }else{
   assert.ok((await read('club-msg')).includes(q.line))
   const index=(await book()).messages.findIndex(m=>m.mission==='silphTest'&&m.id===owner)
   assert.ok(index>=0)
   await view('letter-'+group)
   await club('call:'+owner)
   const reply=await read('club-call')
   assert.ok(reply.includes(q.details),reply)
   assert.doesNotMatch(reply,/safety controls|Pewter beacon|Fuchsia Gym|Pallet Town/i)
   assert.equal((await state()).focus,'coach4')
   assert.equal((await state()).destination,'pewter')
   await renders('callback-'+group)
   await club('msg:'+index)
   await club('reply:'+index)
   await club('accept:'+index)
   assert.match(await read('club-msg'),/Tracking in your Journal/i)
  }
  assert.equal((await state()).focus,'silphTest')
  assert.ok(!(await state()).destination)
  await reload('world');await returnHere()
  assert.equal((await state()).focus,'silphTest')
  const active=await state(),letters=(await book()).messages.filter(m=>m.mission==='silphTest'&&!m.outgoing)
  assert.equal(letters.filter(m=>pendingMessage(active,m)).length,Number(group!=='League'))
  assert.equal(letters.length,Math.min(i+1,2))
  assert.match(await priority().innerText(),/Silph Co\./)
  await journey('silph')
  assert.equal(await priority().getAttribute('data-act'),'mission:silphTest')
  await ui.tap(priority())
  const text=await read('brief')
  assert.ok(text.includes(q.details))
  await view('arrival-'+group)
  console.log(group+' · request, voice, tracking, reload and arrival passed.')
 }
})
