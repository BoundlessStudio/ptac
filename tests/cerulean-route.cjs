// Real failed result, party, and opponent preview from Charmander's route.
// The trainer can follow Oak, or keep the old kit and trade a different slot.
const layout=require('./portrait-layout.cjs')
const fs=require('node:fs')
fs.mkdirSync('.work/kanto/cerulean',{recursive:true})
const path='kanto/cerulean/'
let opening
async function scenario(){
 const {earnedTeam}=await import('./cerulean-route.mjs')
 const {counterOption}=await import('../src/kanto/counters.js')
 const {save,visit,verify}=await import('./kanto-path.mjs')
 const {results}=earnedTeam()
 const {state}=results.find(r=>!r.won&&counterOption(r.state.c,r.state.b)?.reserve)
 const c=structuredClone(state.c)
 visit(c,'cerulean')
 const original={6:['Ember','Iron Tail','Rock Smash','Tackle'],99:['Hydro Pump','Mud Shot','Icy Wind','Ferry']}
 for(const m of c.box)if(original[m.id])m.moves=original[m.id]
 verify(c)
 opening=save(c)
 return state
}
require('./launch.cjs')(async({page,cmd,wait,assert,snap})=>{
 const widths=[[1366,768],[390,844],[844,390],[320,568]]
 const fit=async()=>{
  const issues=await page.evaluate(layout,{selector:'.dialog,.retry-party,.retry-actions,.foot,.remember-option,.remember-risk,.kit-warning,.move-duel,.choose-slot',tolerance:2})
  assert.deepEqual(issues,[])
 }
 const at=k=>wait(k=>game.page===k,k)
 const state=()=>page.evaluate(()=>structuredClone(game.c))
 await at('result')
 const before=await state()
 for(const [width,height] of widths){
  await page.setViewportSize({width,height})
  const advice=page.locator('.retry-party')
  await advice.scrollIntoViewIfNeeded()
  assert.match(await advice.innerText(),/Gyarados starts in reserve.+Voltorb on Route 5.+4×/)
  await fit()
  if(width===1366)await snap(path+'reserve')
  await page.locator('[data-act=findCounter]:visible').tap();await at('dexEntry')
  assert.match(await page.locator('.dialog').innerText(),/Voltorb/)
  await cmd('result');await at('result')
  assert.deepEqual(await state(),before)
 }
 await page.setViewportSize({width:1366,height:768})
 await page.evaluate(data=>game.load(data),opening);await at('world')
 await cmd('mission:gym1');await cmd('matchups');await cmd('reminders')
 await at('reminders')
 const active=await state()
 const row=id=>'compareKnown:'+active.box.findIndex(m=>m.id===id)
 const refer=id=>page.locator('[data-act="'+row(id)+'"]')
 const notice=page.locator('.kit-warning')
 assert.match(await refer(6).innerText(),/opposing leads.+Charizard.+interrupt/i)
 assert.match(await refer(99).innerText(),/Brick Break/)
 await snap(path+'choices')
 await cmd(row(6));await at('remindCompare')
 assert.match(await notice.innerText(),/Charizard.+interrupt/)
 await cmd('reminders')
 await cmd(row(99));await at('remindCompare')
 for(const [width,height] of widths){
  await page.setViewportSize({width,height})
  assert.match(await notice.innerText(),/Rain boosts Hydro Pump by 25%.*5 to 1 tile/)
  await fit()
  if(width===1366||width===390)await snap(path+'reach-'+width)
  await cmd('compareSlot:3');assert.equal(await notice.count(),0)
  await cmd('compareSlot:0')
  assert.match(await notice.innerText(),/Hydro Pump/)
 }
 await cmd('compareSlot:3');await cmd('stageMove');await at('matchups')
 assert.deepEqual(await page.evaluate(()=>game.lineupPreview.draft.get(game.c.box.findIndex(m=>m.id===99)).moves),
  ['Hydro Pump','Mud Shot','Icy Wind','Brick Break'])
 assert.deepEqual(await state(),active)
 await cmd('reminders')
 await cmd('unstageMove:'+active.box.findIndex(m=>m.id===99))
 assert.deepEqual(await state(),active)
 console.log('Earned Expert retry, reserve weakness, Pokédex and back, charge risk, slot changes, draft, undo and four layouts passed.')
},1366,768,null,true,scenario)
