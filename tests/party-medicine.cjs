const fs=require('node:fs')
require('./launch.cjs')(async({page,cmd,wait,ready,snap,assert})=>{
 const {lineup,sharedKnockouts}=await import('./pokeball-fixture.mjs')
 const {wait:hold,withReplacementChoice,sendReplacement}=await import('../src/combat.js')
 fs.mkdirSync('.work/reserves',{recursive:true})
 const load=async d=>{
  await page.evaluate(async d=>{
   game.c=d.c;game.autosave=true;game.settings.reduced=true
   await game.start(d.b,d.ctx)
  },d)
  await wait(()=>game.ready&&game.player()&&game.b.cur===2)
 }
 const start=async()=>{
  const d=lineup(),{b}=d
  withReplacementChoice(b,()=>hold(b,false))
  sendReplacement(b,4)
  const v=b.units[2]
  v.hp=5;v.energy=0;v.status={poison:3,paralysis:2}
  await load(d)
 }
 const pick=name=>wait(key=>game.page===key,name)
 const field=()=>page.evaluate(()=>JSON.stringify(game.b))
 const state=()=>page.evaluate(()=>game.b)
 const esc=()=>page.keyboard.press('Escape')
 const sizes=async group=>{
  for(const [width,height] of [[1440,900],[844,390],[768,1024],[568,320],[412,892],[390,844],[320,568]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(115)
   const issues=await page.evaluate(()=>{
    const errors=[...document.querySelectorAll('.dialog,.dialog-body,.dialog-head,.remedy-subject,.remedy-row,.remedy-list,.remedy-note,.live-options,.tactics-scroll,.reserve-targets,.revive-choices,.revive-choices button,.foot,.foot button')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(el=>[el.className,el.clientWidth,el.scrollWidth])
    for(const el of document.querySelectorAll('.foot button:enabled')){
     const r=el.getBoundingClientRect()
     if(!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))errors.push(el.dataset.act)
    }
    return errors
   })
   if(issues.length||[1440,390,320].includes(width))await snap('reserves/'+group+'-'+width)
   assert.deepEqual(issues,[],group+' '+width+' '+JSON.stringify(issues))
  }
  await page.setViewportSize({width:1440,height:900})
 }
 await start()
 const before=await field()
 await cmd('partyNow');await pick('battleParty')
 assert.equal(await page.locator('.live-medicine').count()>=2,true)
 await sizes('party')
 await cmd('remedy:3');await pick('medicine')
 assert.equal(await page.locator('.remedy-row').count(),3)
 assert.equal(await page.locator('[data-act="giveRemedy:3"]').isDisabled(),true)
 await cmd('remedy:3:Ether')
 assert.match(await page.locator('.remedy-row.current').innerText(),/0 → 5 EP · Cure poison, paralysis/)
 await sizes('medicine')
 await esc();await pick('battleParty')
 await cmd('remedy:1');await pick('medicine')
 assert.match(await page.locator('.remedy-note').innerText(),/Pikachu recovers in its Poké Ball. This ends Charmander/)
 await esc();await pick('battleParty')
 await esc();await pick('')
 assert.equal(await field(),before)
 await cmd('bag');await cmd('aim:Revive')
 assert.match(await page.locator('.tactics-scroll').innerText(),/Choose a partner in its Poké Ball/)
 assert.equal(await page.locator('.reserve-targets button').count(),1)
 await sizes('aim-revive')
 await cmd('remedy:1');await pick('medicine')
 await sizes('revive')
 await esc();await pick('')
 assert.deepEqual(await page.evaluate(()=>[game.mode,game.skill.name]),['aim','Revive'])
 assert.equal(await field(),before)
 await cmd('remedy:1');await cmd('giveRemedy:1')
 await wait(()=>game.ready&&game.player()&&game.b.actions===2)
 const after=await state()
 assert.equal(after.bag.Revive,JSON.parse(before).bag.Revive-1)
 assert.equal(after.units[0].hp,Math.ceil(after.units[0].max/2))
 assert.equal(after.units[0].reserve,true)
 assert.equal(after.units[3].i,after.units[0].i)
 assert.ok(await page.evaluate(()=>game.stage.models.has(4)&&!game.stage.models.has(1)))
 await page.reload();await ready()
 const loaded=await state()
 assert.deepEqual(loaded.bag,after.bag)
 assert.equal(loaded.units[0].reserve,true)
 assert.equal(loaded.units[0].hp,after.units[0].hp)
 await start()
 await cmd('bag');await cmd('aim:Ether')
 await cmd('remedy:3');await cmd('giveRemedy:3')
 await wait(()=>game.ready&&game.player()&&game.b.actions===2)
 const end=await state()
 assert.equal(end.bag.Ether,JSON.parse(before).bag.Ether-1)
 assert.equal(end.units[2].energy,5+Math.floor((end.time-24)/24))
 assert.deepEqual(end.units[2].status,{})
 assert.equal(end.units[2].reserve,true)
 const actions=selector=>page.locator(selector).evaluateAll(els=>els.map(el=>el.dataset.act))
 for(const count of [3,4]){
  const d=sharedKnockouts(count),down=d.b.units.filter(v=>!v.side&&!v.hp)
  await load(d)
  const original=await field()
  await cmd('partyNow');await pick('battleParty')
  assert.deepEqual(await actions('.live-mon.fainted .live-medicine'),down.map(v=>'remedy:'+v.uid))
  await cmd('remedy:5')
  const ep=v=>Math.ceil(v.cap/2)+' / '+v.cap+' EP'
  assert.ok((await page.locator('.remedy-row.current').innerText()).includes(ep(d.b.units[4])))
  assert.match(await page.locator('.remedy-note').innerText(),count===3?/recovers in its Poké Ball/:/returns to the field/)
  await esc();await pick('battleParty')
  await esc();await pick('')
  await cmd('bag');await cmd('aim:Revive')
  const action=count===3?'remedy:':'aimAt:'
  assert.deepEqual(await actions('.revive-choices button'),down.map(v=>action+v.uid))
  if(count===4){
   await sizes('four-revive')
   await page.setViewportSize({width:390,height:844})
   for(const uid of [1,6,4,5]){
    await cmd('aimAt:'+uid)
    assert.deepEqual(await actions('.revive-choices .chosen'),['aimAt:'+uid])
    assert.equal(await page.evaluate(()=>game.projection.rows[0].uid),uid)
    assert.ok((await page.locator('.hit-row[data-hit="'+uid+'"]').innerText()).includes(ep(d.b.units[uid-1])))
    assert.equal(await page.locator('.aim-panel .confirm').innerText(),'Revive '+d.b.units[uid-1].name)
   }
   assert.equal(await field(),original)
   await cmd('confirm')
  }else{
   await cmd('remedy:5');await cmd('giveRemedy:5')
  }
  await wait(()=>game.player()&&game.b.actions===2)
  const result=await state()
  assert.equal(result.bag.Revive,0)
  assert.equal(result.units[4].hp,Math.ceil(result.units[4].max/2))
  assert.equal(result.units[4].energy,Math.ceil(result.units[4].cap/2))
  assert.equal(!!result.units[4].reserve,count===3)
  assert.ok(down.every(v=>v.uid===5||result.units[v.uid-1].hp===0))
  assert.equal(await page.evaluate(()=>game.stage.models.has(5)),count===4)
 }
 await page.setViewportSize({width:1440,height:900})
 const mixed=sharedKnockouts()
 mixed.b.units[4].i=0
 await load(mixed)
 await cmd('bag');await cmd('aim:Revive')
 assert.deepEqual(await actions('.revive-choices button'),['aimAt:1','aimAt:4','aimAt:6','remedy:5'])
 await cmd('remedy:5');await cmd('giveRemedy:5')
 await wait(()=>game.player()&&game.b.actions===2)
 assert.equal((await state()).units[4].reserve,true)
 assert.equal(await page.evaluate(()=>game.stage.models.has(5)),false)
 await load(sharedKnockouts())
 await cmd('partyNow');await cmd('remedy:6');await cmd('giveRemedy:6')
 await wait(()=>game.player()&&game.b.actions===2)
 const chosen=await state()
 assert.equal(chosen.bag.Revive,0)
 assert.equal(chosen.units[5].hp,Math.ceil(chosen.units[5].max/2))
 assert.equal(chosen.units[0].hp,0)
 assert.equal(await page.evaluate(()=>game.stage.models.has(6)),true)
 console.log('Revive and Ether from Bag or party, cancellation, seven layouts, item cost, no extra turns or field models, and reload passed.')
})

