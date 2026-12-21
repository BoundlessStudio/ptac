const checkStats=require('./kanto-stat-check.cjs')
const assert=require('node:assert/strict')
const state=async()=>{
 const {fieldParty}=await import('./kanto-fixtures.mjs')
 const {clear,save,verify}=await import('./kanto-path.mjs')
 const {getLearn}=await import('../src/roster.js')
 const c=fieldParty(43,[1,16,19],7)
 c.cityStep=5
 // Keep the original forms and earn the moves through campaign XP. Acid
 // Spray is now Lv. 35 and Trailblaze Lv. 33, well above Viridian's first cap.
 for(let gym=0;gym<7;gym++){
  clear(c,'coach'+gym)
  clear(c,'gym'+gym)
 }
 clear(c,'viridian0')
 Object.assign(c.box[0],{moves:['Vine Whip','Acid Spray','Sleep Powder','Synthesis'],nature:'Modest',skills:[0],held:'Wise Glasses'})
 Object.assign(c.box[2],{moves:['Tackle','Bite','Quick Attack','Rock Smash'],held:'Assault Vest'})
 for(const [m,offers] of [[c.box[0],['Vine Wall','Trailblaze']],[c.box[2],['Rest']]]){
  const learned=getLearn(m)
  for(const move of [...m.moves,...offers])assert.ok(learned.includes(move),'#'+m.id+' at Lv. '+m.level+' needs '+move)
 }
 verify(c)
 return save(c)
}

require('./launch.cjs')(async({page,wait,snap,ready,assert})=>{
 const el=k=>page.locator('[data-act="'+k+'"]:visible').last()
 const touch=k=>el(k).tap()
 const at=k=>wait(name=>game.page===name,k)
 const snapshot=()=>page.evaluate(()=>JSON.stringify(game.c))
 const slots=()=>page.locator('.choose-slot button')
 const compare=async k=>{
  await touch('moveSlot:0');await at('moveSlot')
  await touch('teach:'+k);await at('moveCompare')
  assert.equal(await page.locator('.dialog-head h2').innerText(),'Learn '+k+'?')
  assert.equal(await slots().count(),4)
 }
 await at('world')
 await touch('partyHome')
 const summary=page.locator('.k-party-summary')
 assert.match(await summary.textContent(),/Lv\. \d+ Move Reminder/)
 assert.ok(await summary.evaluate(el=>el.querySelector('button').getBoundingClientRect().left>el.querySelector('span').getBoundingClientRect().right))
 await touch('detail:0');await touch('profile:moves')
 const before=await snapshot()
 await compare('Vine Wall')
 const {completeControls}=await import('./ipad-checks.mjs')
 const slotRow=async()=>{
  // Inspect the edges before Playwright can scroll the choices into view.
  await completeControls(slots(),4)
  const note=page.locator('.compare-moves p.note')
  assert.match(await note.innerText(),/free/)
  assert.ok(await note.evaluate(el=>el.getBoundingClientRect().bottom<=document.querySelector('.compare-moves .foot').getBoundingClientRect().top))
  return slots().first().evaluate(el=>Math.round(el.getBoundingClientRect().top))
 }
 for(const [width,height] of [[1440,900],[1366,768],[430,932],[390,844],[320,568],[568,320],[844,390],[1024,680],[1080,710]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(130)
  assert.deepEqual(await checkStats(page,0,true),['attack'])
  assert.match(await page.locator('.move-facts').first().innerText(),/Vine Whip/)
  const bad=await page.locator('.move-stats,.move-facts,.dialog-body,.choose-slot,.foot').evaluateAll(list=>list.filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.className))
  assert.deepEqual(bad,[])
  if(width===1024||width===1080)await slotRow()
  if([1440,390,844].includes(width))await snap('kanto/growth/vine-wall-'+width)
 }
 const top=await slotRow()
 for(const [i,expected] of [[1,['spAttack']],[2,[]],[3,[]],[0,['attack']]]){
  await touch('compareSlot:'+i)
  assert.equal(await slotRow(),top,'Move choices shifted after selection')
  assert.deepEqual(await checkStats(page,0),expected)
  assert.equal(await snapshot(),before)
 }
 await touch('moveSlot:0');await touch('profile:moves')
 assert.equal(await snapshot(),before)
 await page.setViewportSize({width:390,height:844})
 await compare('Trailblaze')
 const current=await checkStats(page,0,true)
 assert.ok(current.includes('attack'))
 await page.keyboard.press('Escape');await page.keyboard.press('Escape')
 await compare('Vine Wall')
 await touch('compareSlot:2');await touch('confirmTeach');await at('profile')
 assert.equal(await page.locator('#toast').textContent(),'Bulbasaur learned Vine Wall!')
 const equipped=JSON.parse(before)
 equipped.box[0].moves[2]='Vine Wall'
 assert.deepEqual(JSON.parse(await snapshot()),equipped)
 await page.reload();await ready();await at('world')
 await touch('partyHome');await touch('detail:0');await touch('profile:moves')
 await touch('moveSlot:2');await touch('teach:Sleep Powder')
 assert.deepEqual(await checkStats(page,0,true),[])
 await touch('confirmTeach')
 assert.deepEqual(JSON.parse(await snapshot()),JSON.parse(before))
 await page.reload();await ready();await at('world')
 await touch('partyHome');await touch('detail:2');await touch('profile:moves')
 const beforeVest=await snapshot()
 const {derive}=await import('../src/roster.js')
 const m=JSON.parse(beforeVest).box[2]
 const def=derive(m).spDefense,bare=derive({...m,held:''}).spDefense
 await compare('Rest')
 for(const [w,h] of [[1440,900],[390,844],[844,390],[320,568]]){
  await page.setViewportSize({width:w,height:h});await page.waitForTimeout(100)
  assert.deepEqual(await checkStats(page,2,true),['attack'])
  assert.equal(await page.locator('.kit-warning').innerText(),'Assault Vest inactive · Sp. Def '+def+' → '+bare)
  assert.ok(await page.locator('.kit-warning').evaluate(n=>n.scrollWidth<=n.clientWidth+1))
  if(w===390)await snap('kanto/growth/rest-vest-'+w)
  assert.equal(await snapshot(),beforeVest)
 }
 await touch('confirmTeach');await at('profile')
 const learned=JSON.parse(beforeVest)
 learned.box[2].moves[0]='Rest'
 assert.deepEqual(JSON.parse(await snapshot()),learned)
 await compare('Tackle')
 assert.equal(await page.locator('.kit-warning').innerText(),'Assault Vest active · Sp. Def '+bare+' → '+def)
 await touch('compareSlot:1')
 assert.equal(await page.locator('.kit-warning').count(),0)
 await touch('compareSlot:0');await touch('confirmTeach');await at('profile')
 assert.equal(await snapshot(),beforeVest)
 console.log('Assault Vest and Rest, four layouts, active and inactive previews, slot change and free reversal passed.')
 console.log('Vine Wall on 9 viewports, stable tablet choices, keyboard, touch, six individual stats, cancel, confirm, reload and free relearning passed.')
},1440,900,null,true,state)
