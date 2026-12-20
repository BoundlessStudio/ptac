// The same individual can have two recommendations, one for the marked
// Pokémon and one for its helpers. Both must still open the right comparison.
require('./kanto-story-driver.cjs')(async ui=>{
 const {page,assert,hit,action,put,at,read,reload,view,resize,devices,clear,visit,state,wait}=ui
 const {postgame,withParty}=await import('./kanto-fixtures.mjs')
 const {helper}=await import('./kanto-path.mjs')
 const {catalogByKey,guardianPhases}=await import('../src/story.js')
 const {missionAt}=await import('../src/kanto/progress.js')
 const {assertKanto}=await import('./kanto-text.mjs')
 // Read every actual pre-battle card after traveling and earning access.
 // Compare these to the same phases exercised on the battlefield in arena.
 const trail=postgame()
 for(const key of ['warden','notebook','casefile','pallet0','pallet1','pallet2','research','trace'])
  clear(trail,key,{check:false})
 for(const id of [144,145,146,150,151])for(const stage of ['a','b']){
  const key='legend'+id+stage
  visit(trail,catalogByKey[key].place)
  const expect=guardianPhases(missionAt(trail,catalogByKey[key]))
  assert.equal(expect.length,2)
  await resize(devices[0])
  await put(trail)
  await hit('mission:'+key)
  const text=await read('brief')
  assertKanto(text,key)
  const panel=page.locator('.guardian-progress')
  const tip=await panel.innerText()
  assert.match(tip,stage==='a'?/Trial of respect.*0\/2/:/Trial of trust.*1\/2/)
  assert.ok(tip.includes('⅔ HP')&&tip.includes('⅓ HP'))
  assert.deepEqual((await panel.locator('small').allTextContents()).slice(1,3),expect)
  for(const size of id===144||id===151?devices:[devices[0]]){
   await resize(size)
   await panel.locator('small').nth(2).scrollIntoViewIfNeeded()
   assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1))
   await view('brief-'+key)
  }
  clear(trail,key,{check:false})
 }
 console.log('Checked 10 available legendary mission briefings and 20 HP thresholds.')
 const c=withParty(postgame(),[26,143,6,31,65,9],55)
 clear(c,'warden',{check:false})
 helper(c,18,35)
 clear(c,'legend145a',{check:false})
 visit(c,catalogByKey.legend145b.place)
 const i=c.order[3]
 const target=c.box[i]
 const before=structuredClone(target.moves)
 assert.equal(target.id,31)
 for(const size of devices){
  await resize(size)
  await put(c)
  await hit('mission:legend145b')
  assert.match(await read('brief'),/Nidoqueen can remember Ice Beam for free.*Zapdos/u)
  await page.locator('.guardian-progress small').last().scrollIntoViewIfNeeded()
  await view('zapdos-tip')
  await hit('matchups')
  assert.match(await action('reminders').innerText(),/Nidoqueen can remember Ice Beam/)
  await hit('reminders')
  const entries=page.locator('.remember-option')
  const rows=await entries.allInnerTexts()
  assert.ok(rows.length>=4)
  for(const [n,name] of ['Nidoqueen','Snorlax','Blastoise'].entries()){
   assert.ok(rows[n].includes(name)&&rows[n].includes('Zapdos'),rows[n])
   assert.ok(rows[n].includes(n===1?'Ice Punch':'Ice Beam'))
  }
  await view('zapdos-options')
  assert.match(await action('compareKnown:'+i).innerText(),/Earthquake/)
  await hit('compareKnown:'+i)
  assert.match(await read('remindCompare'),/Remember Earthquake\?/)
  await hit('reminders')
  await hit('comparePlan:'+i)
  assert.match(await read('remindCompare'),/Remember Ice Beam\?/)
  await view('zapdos-compare')
  await hit('stageMove');await at('matchups')
  assert.deepEqual((await state()).box[i].moves,before)
  await hit('orderSave');await at('brief')
  const saved=(await state()).box[i].moves
  assert.equal(new Set(saved).size,4)
  assert.ok(saved.includes('Ice Beam')&&!saved.includes('Earthquake'))
  await reload('world')
  assert.deepEqual((await state()).box[i].moves,saved)
  await hit('mission:legend145b');await hit('deploy')
  await wait(()=>game.b?.units.some(v=>v.side&&v.id===145&&v.boss))
  assert.deepEqual(await page.evaluate(()=>game.b.units.find(v=>!v.side&&v.id===31).moves),saved)
 }
 console.log('Zapdos, helper options, comparison, confirmation, reload and deployment on keyboard, portrait and landscape touch passed.')
})
