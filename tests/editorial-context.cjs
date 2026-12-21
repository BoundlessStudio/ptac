// Compare the *actual* screen with a legal action including state changes
// that do not appear on a species page or in the ordinary Kanto Bag.
require('./kanto-story-driver.cjs')(async({page,assert,wait,hit,state,resize,put,seed,view,read,at,reload,visit})=>{
 const {field}=await import('./combat-fixture.mjs')
 const {fieldSave}=await import('./kanto-fixtures.mjs')
 const {eight}=await import('./kanto-path.mjs')
 const {act,wait:rest}=await import('../src/combat.js')
 const {moves}=await import('../src/rules.js')
 const {b,u,v}=field({team:[74],enemy:[92],level:55})
 u.moves=['Smack Down','Earthquake']
 assert.ok(act(b,moves['Smack Down'],v.i))
 rest(b)
 assert.equal(v.status.grounded,1)
 const during=fieldSave(structuredClone(b))
 rest(b);rest(b)
 assert.ok(!v.status.grounded)
 const after=fieldSave(structuredClone(b))
 const c=eight(seed(),{check:false,group:'Rescue'})
 const research=eight(seed(),{check:false,group:'Research'})
 visit(research,'r1')
 const near=seed()
 visit(near,'r1')
 near.clues={16:1}
 visit(c,'forest')
 c.box[c.order[0]].condition=.3
 const call=async()=>{
  await hit('club:enter:gear');await hit('club:gear:people');await hit('club:call:2')
  return read('club-call')
 }
 for(const size of [[1366,768],[390,844],[844,390],[320,568]]){
  await resize(size)
  for(const [i,d] of [during,after].entries()){
   await put(d.c,d.b,d.ctx)
   await wait(()=>game.ready&&game.player()&&!game.page&&!game.acting)
   const before=await page.evaluate(()=>game.b)
   await hit('menu');await hit('oak');await hit('oak:Types')
   const body=await read('oak')
   assert.equal(body.includes('Ground attacks won’t hurt Gastly'),!!i)
   assert.equal(body.includes('Ground attacks can hit Gastly'),!i)
   await view(i?'words-airborne':'words-grounded')
   if(!i){
    const hp=Number(body.match(/Earthquake could take (\d+) HP from Gastly/)[1])
    await hit('oakPreview')
    await wait(()=>game.mode==='aim'&&!!game.projection)
    assert.equal(await page.evaluate(uid=>game.projection.rows.find(r=>r.uid===uid).delta,v.uid),-hp)
   }else await hit('close')
   assert.deepEqual(await page.evaluate(()=>game.b),before)
  }
  await put(c)
  const before=await state()
  assert.match(await call(),/Call Rescue.*free healing/)
  await view('words-field-care')
  await hit('rescueCall')
  assert.ok((await read('rescueCall')).includes('1 of '+before.order.length+' needs care.'))
  await view('words-field-confirm')
  assert.deepEqual(await state(),before)
  await hit('callJoy');await at('world')
  await reload('world')
  const healed=await state()
  assert.equal(healed.rescueDay,healed.day)
  assert.ok(!healed.box[healed.order[0]].condition||healed.box[healed.order[0]].condition===1)
  assert.equal(healed.hour,before.hour)
  assert.deepEqual(healed.bag,before.bag)
  assert.match(await call(),/whole party is healthy/)
  assert.equal(await page.locator('[data-act="rescueCall"]:visible').count(),0)
  for(const [who,hint] of [[research,/Silph receiver finds both clues/],[near,/One clue left/],[seed(),/at least 125 Speed/]]){
   await put(who)
   await hit('dex');await hit('entry:16')
   await at('dexEntry')
   assert.match(await page.locator('.trail-box').innerText(),hint)
   if((await state()).trail!==16)await hit('pinTrail:16')
   assert.equal((await state()).trail,16)
   if(who===research){
    await wait(()=>!document.querySelector('#toast.on'))
    await view('words-receiver')
   }
   await hit('oakMon');await hit('oak:Tracking')
   assert.match(await read('oak'),hint)
   assert.equal((await state()).trail,16)
  }
  console.log(size.join('×'),'Oak while grounded, after recovery, Joy before and after free Rescue, confirmation and reload passed')
 }
})
