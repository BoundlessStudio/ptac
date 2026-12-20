const checkStats=require('./kanto-stat-check.cjs')
require('./launch.cjs')(async({page,cmd,wait,snap,assert,ready})=>{
 const figure=id=>wait(id=>game.previewId===id&&document.querySelector('.viewer canvas')&&game.viewer.actor,id)
 const fit=async(selector,title)=>{
  const issues=await page.locator(selector).evaluateAll(els=>els.filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>[el.className,el.scrollWidth,el.clientWidth]))
  assert.deepEqual(issues,[],title)
 }
 const appState=()=>page.evaluate(()=>JSON.parse(JSON.stringify(game.c)))
 // Render the actual Moves tab for each entry without binding 151 viewers
 // to the current battle. Exercise live keyboard and touch below.
 const {ids,species}=await import('../src/roster.js')
 const {moves,moveInfo}=await import('../src/rules.js')
 const {termList}=await import('../src/terms.js')
 const {practicePlan}=await import('../src/kanto/move-practice.js')
 const dex=ids.map(id=>{
  const {name,learn,levels}=species[id]
  return {id,name,learn,levels,plan:practicePlan(id).map(p=>p.k)}
 })
 const cards=Object.fromEntries(Object.entries(moves).map(([k,m])=>{
  const info=moveInfo(m)
  const terms=Object.fromEntries(termList(info,m))
  if(k==='Seismic Toss'){
   assert.match(terms.Physical,/uses your level/)
   assert.doesNotMatch(terms.Physical,/uses Attack and Defense/i)
  }else if(m.category==='Physical')assert.match(terms.Physical,/Attack and Defense/)
  return [k,{info,terms}]
 }))
 const index=await page.evaluate(({dex,cards})=>{
  let count=0
  const view=document.createElement('div'),names=new Set(),state=JSON.stringify(game.c)
  for(const s of dex){
   const context={
    c:game.c,
    page:'world',
    dialog(key,name,body){
     if(key!=='dexEntry'||name!==s.name)throw Error('Unexpected entry '+s.name)
     view.innerHTML=body
    },
    showViewer(id){if(id!==s.id)throw Error('Unexpected model for '+s.name)}
   }
   game.entry.call(context,s.id,'moves')
   const rows=view.querySelectorAll('.dex-moves .move-row')
   if(rows.length!==s.learn.length)throw Error(s.name+' · move count')
   for(const [i,row] of rows.entries()){
    const name=row.querySelector('.move-text b').firstChild.textContent.trim(),level=s.levels[i]
    const label=s.name+' · '+name
    if(s.learn[i]!==name||Number(row.dataset.level)!==level)throw Error(label+' · unlock')
    const star=row.querySelector('.dex-spotlight')
    if(!!star!==s.plan.includes(name)||star&&!star.textContent.endsWith('Lv. '+level))throw Error(label+' · spotlight')
    const detail=row.querySelector('.move-text small')
    if(!detail.textContent.endsWith(cards[name].info))throw Error(label+' · details')
    const terms=new Set()
    for(const el of detail.querySelectorAll('.term')){
     const key=el.textContent
     if(el.tabIndex!==0||!el.dataset.tip||el.dataset.tip!==cards[name].terms[key])throw Error(label+' · '+key)
     terms.add(key)
    }
    if(Object.keys(cards[name].terms).some(k=>!terms.has(k)))throw Error(label+' · missing tooltip')
    names.add(name)
    count++
   }
  }
  if(state!==JSON.stringify(game.c))throw Error('Pokédex changed the save')
  return {count,moves:names.size}
 },{dex,cards})
 assert.deepEqual(index,{count:2982,moves:192})
 await cmd('menu');await cmd('dex')
 const search=page.locator('[data-opt=dexSearch]')
 await search.fill('Thunderbolt')
 assert.equal(await page.locator('[data-act="entry:25"]').count(),1)
 assert.equal(await page.locator('[data-act="entry:4"]').count(),0)
 await search.fill('#006')
 assert.equal(await page.locator('.dex-card').count(),1)
 await cmd('entry:6');await figure(6)
 const stats=()=>page.locator('.dex-stat b').allTextContents()
 assert.deepEqual(await stats(),['78','84','78','109','85','100'])
 const text=await page.locator('.guide-layout').innerText()
 for(const term of ['Flame Pokémon','1.7 m','90.5 kg','Total 534','Blaze','Fire','Flying','Rock','×4','Where to find it'])assert.ok(text.includes(term),term)
 assert.equal(await page.locator('.variant-lock').count(),1)
 await snap('party/guide')
 await cmd('dexTab:moves')
 const list=page.locator('.dex-moves .move-row')
 const count=await list.count()
 assert.ok(count>10)
 assert.equal(await list.first().getAttribute('data-level'),'1')
 assert.equal(await page.locator('.dex-moves em').count(),4)
 assert.ok(await page.locator('.dex-moves .dex-spotlight').count()>0)
 const filter=page.locator('[data-opt="Move category"]')
 let all=0
 for(const kind of ['Special','Physical','Status']){
  await filter.selectOption(kind)
  const rows=await list.allTextContents()
  assert.ok(rows.length&&rows.every(x=>x.includes(kind)),kind)
  all+=rows.length
 }
 assert.equal(count,all)
 const {statGroups}=await import('../src/battle-stats.js')
 const fire=species[6]
 for(const [category,qualifies] of [
  ['Coverage',m=>m.p>0&&!['Normal','Fire','Flying'].includes(m.type)],
  ['Stat changes',m=>m.afterHit||statGroups[m.effect]]
 ]){
  await filter.selectOption(category)
  const shown=await list.locator('.move-text>b').evaluateAll(entries=>entries.map(e=>e.firstChild.nodeValue.trim()))
  const expected=fire.learn.filter(k=>qualifies(moves[k]))
  assert.ok(expected.length>=3)
  assert.deepEqual(shown,expected)
  await fit('.dex-moves .move-row,.dex-moves-header',category)
 }
 await filter.selectOption('All');await snap('party/guide-moves')
 const leap=page.locator('.dex-moves .term').filter({hasText:'Leap'}).first()
 await leap.focus();await page.locator('.term-tip:visible').waitFor()
 assert.match(await page.locator('.term-tip').innerText(),/beside the target/)
 await page.keyboard.press('Escape')
 assert.equal(await page.evaluate(()=>game.page),'dexEntry')
 await cmd('dexTab:family')
 assert.equal(await page.locator('.dex-family').count(),3)
 await cmd('entry:4');await figure(4)
 await cmd('dexTab:stats');assert.deepEqual(await stats(),['39','52','43','60','50','65'])
 await cmd('dex');await search.fill('eevee');await cmd('entry:133');await figure(133);await cmd('dexTab:family')
 assert.equal(await page.locator('.dex-family').count(),4)
 for(const stone of ['Thunder Stone','Water Stone','Fire Stone'])assert.match(await page.locator('.dex-info').innerText(),new RegExp(stone))
 await snap('party/eevee')
 for(const [width,height] of [[390,844],[320,640],[667,375],[844,390],[1366,768]]){
  await page.setViewportSize({width,height})
  for(const tab of ['stats','moves','family']){
   await cmd('dexTab:'+tab)
   await fit('.dialog-body,.dex-info,.dex-family,.mon-caption,.dex-stat,.dex-moves .move-row','Guide '+width+' '+tab)
   if(width===390&&tab==='stats')assert.ok(await page.evaluate(()=>document.querySelector('.dex-stat:last-child').getBoundingClientRect().bottom<=document.querySelector('.foot').getBoundingClientRect().top),'All six stats fit on a phone')
   if(width===390)await snap('party/guide-'+tab+'-mobile')
  }
 }
 await cmd('dex');await cmd('menu');await cmd('retire');await cmd('leave')
 await cmd('team');await cmd('detail:3');await figure(25)
 const untrained=await stats();assert.deepEqual(untrained,['75','22','16','21','15','117'])
 await cmd('profile:training')
 assert.match(await page.locator('.tree-head').innerText(),/Electric[\s\S]*Balance/)
 assert.equal(await page.locator('.tree button:enabled').count(),2)
 await page.locator('.study-moves summary').click()
 assert.equal(await page.locator('.study-moves .move-row').count(),4)
 await page.locator('.study-moves summary').click()
 const treeFits=()=>page.evaluate(()=>document.querySelector('.tree button:last-child').getBoundingClientRect().bottom<=Math.min(document.querySelector('.detail-info').getBoundingClientRect().bottom+1,document.querySelector('.foot').getBoundingClientRect().top))
 assert.ok(await treeFits(),'All four training levels should fit at 1366 × 768')
 await snap('party/training-before')
 await cmd('learn:0');await cmd('profile:bio')
 assert.deepEqual(await stats(),['75','22','16','22','15','123'])
 await cmd('profile:training');await cmd('resetTalents');await cmd('profile:bio')
 assert.deepEqual(await stats(),untrained)
 await cmd('team:party');await cmd('detail:0');await figure(1);await cmd('profile:training')
 assert.match(await page.locator('.tree-head').innerText(),/Grass[\s\S]*Poison/)
 await snap('party/dual-training')
 await cmd('learn:1')
 await cmd('profile:moves');await cmd('moveSlot:0')
 assert.match(await page.locator('.current-move').innerText(),/Vine Whip[\s\S]*Physical/)
 await snap('party/replace')
 const chosen=await page.locator('[data-act^="teach:"]').first().getAttribute('data-act')
 const oldMoves=(await appState()).box[0].moves
 await cmd(chosen)
 assert.equal(await page.locator('.choose-slot button').count(),4)
 assert.equal(await page.locator('.move-facts').count(),2)
 await checkStats(page,0,true)
 const slot2=page.locator('.choose-slot button').nth(2)
 await slot2.focus();await page.keyboard.press('Enter')
 await checkStats(page,0)
 assert.ok(await slot2.evaluate(el=>document.activeElement===el&&el.getAttribute('aria-pressed')==='true'))
 assert.match(await page.locator('.move-facts').first().innerText(),new RegExp(oldMoves[2]))
 await page.keyboard.press('Escape')
 assert.deepEqual((await appState()).box[0].moves,oldMoves)
 await page.keyboard.press('Escape');await cmd('moveSlot:0');await cmd(chosen)
 for(const [width,height] of [[320,640],[390,844],[844,390],[1366,768]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(110)
  await checkStats(page,0,true)
  await fit('.move-facts,.dialog-body,.choose-slot,.foot','Move comparison '+width)
  if(width===390||width===1366)await snap('growth/compare-'+width)
 }
 await cmd('confirmTeach')
 await cmd('team:party');await cmd('world')
 const before=await appState()
 assert.equal(before.box[0].moves.length,4);assert.equal(before.box[0].moves[0],chosen.split(':')[1])
 await cmd('centre');await cmd('rest')
 await wait(()=>game.page==='restCheck')
 assert.deepEqual(await appState(),before)
 assert.match(await page.locator('.rest-summary').innerText(),/Day 2 · 07:00/)
 await snap('party/rest')
 await page.keyboard.press('Escape')
 assert.deepEqual(await appState(),before)
 await cmd('rest:dusk');await cmd('confirmRest')
 assert.equal((await appState()).day,1)
 assert.equal((await appState()).hour,19)
 await cmd('centre');await cmd('rest');await cmd('confirmRest')
 assert.equal((await appState()).day,2)
 assert.equal((await appState()).hour,7)
 await page.reload();await ready()
 const after=await appState()
 assert.equal(after.day,2);assert.deepEqual(after.box[0].skills,[1])
 assert.deepEqual(after.box[0].moves,before.box[0].moves)
 // Replacing the final attack is a legal choice. The preview should
 // make a support kit or a catch-only attack obvious before confirmation.
 const {postgame}=await import('./kanto-fixtures.mjs')
 const {save,verify}=await import('./kanto-path.mjs')
 const late=postgame()
 Object.assign(late.box[0],{level:35,moves:['Vine Whip','Synthesis','Vine Wall','Growl']})
 verify(late)
 await page.evaluate(d=>game.load(d),save(late))
 await cmd('team');await cmd('detail:0');await figure(1);await cmd('profile:moves')
 const backup=await appState()
 for(const [choice,warning] of [['False Swipe',/leaves at least 1 HP/],['Growth',/no direct damage/]]){
  await cmd('moveSlot:0');await cmd('teach:'+choice)
  assert.match(await page.locator('.kit-warning').innerText(),warning)
  for(const [width,height] of [[1366,768],[320,568],[844,390],[390,844]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(95)
   await fit('.kit-warning,.move-facts,.choose-slot,.foot','Support moves '+width)
   if(width===390&&choice==='Growth')await snap('party/support-only')
  }
  await cmd('compareSlot:1');await checkStats(page)
  assert.equal(await page.locator('.kit-warning').count(),0)
  assert.deepEqual(await appState(),backup)
  if(choice==='False Swipe'){
   await page.keyboard.press('Escape');await page.keyboard.press('Escape')
  }else{
   await cmd('compareSlot:0')
   await cmd('confirmTeach')
  }
 }
 await cmd('team:party');await cmd('world')
 await page.reload();await ready()
 assert.deepEqual((await appState()).box[0].moves,['Growth','Synthesis','Vine Wall','Growl'])
 console.log('Guide, evolution families, move filters, terms, responsive layouts, training effects, swapping, support kits, rest and reload verified.')
})
