const openGroup=require('./kanto-open-group.cjs')
// Gameplay progression is covered by the campaign simulator. Here we drive
// the irreversible choices and return visits through real browser controls.
const fs=require('node:fs')
fs.mkdirSync('.work/kanto/choices',{recursive:true})
require('./launch.cjs')(async({page,snap,assert,cmd,ready,wait})=>{
 const {fieldParty}=await import('./kanto-fixtures.mjs')
 const {save,verify,clear,visit,rocketRoute,champion}=await import('./kanto-path.mjs')
 const {catalogByKey,complete,endings}=await import('../src/story.js')
 const {ranks,standing}=await import('../src/kanto/progress.js')
 const el=key=>page.locator('[data-act="'+key+'"]:visible').last()
 const tap=async key=>{await openGroup(page,key,true);return el(key).tap()}
 const at=k=>wait(n=>game.page===n,k)
 const state=()=>page.evaluate(()=>game.c)
 const lines=()=>page.locator('.dialog').innerText()
 const load=async(c,k='choice')=>{verify(c);await page.evaluate(s=>game.load(s),save(c));await at(k)}
 const resume=async k=>{await page.reload();await ready();await at(k)}
 const step=(c,key)=>clear(c,key,{hold:true})
 const start=()=>fieldParty(81,[25,16,19,69,7,1],9)
 const decision=async(c,key,org,check=false)=>{
  const q=catalogByKey[key],before=structuredClone(c.bond)
  assert.ok(complete(c,q))
  await load(c)
  assert.equal(await page.locator('.k-decisions button').count(),3)
  assert.equal(await page.locator('.dialog .k-decisions button:disabled').count(),0)
  await page.keyboard.press('Escape');await at('choice')
  await tap('chooseGroup:'+org);await at('choiceReview')
  if(key==='takeover'){
   const confirm=await lines()
   assert.ok(confirm.includes(endings[org][0])&&confirm.includes(ranks[org][4])&&confirm.includes('permanent'),confirm)
  }
  await tap('choice');await at('choice')
  assert.deepEqual((await state()).bond,before)
  if(check){
   await tap('chooseGroup:'+org)
   await resume('choice')
   assert.equal((await state()).flags[q.n],undefined)
  }
  await snap('kanto/choices/'+key+'-'+org)
  await tap('chooseGroup:'+org);await tap('commitGroup:'+org);await at('world')
  const after=await state();verify(after)
  assert.equal(after.flags[q.n],org)
  if(key==='takeover')assert.equal(after.commitment,org)
  assert.deepEqual(after.bond,{...before,[org]:Math.min(before[org]+2,key==='takeover'?40:39)})
  if(check){
   await resume('world')
   assert.deepEqual((await state()).bond,after.bond)
   assert.deepEqual((await state()).flags,after.flags)
  }
  return after
 }
 for(const [i,org] of ['Research','Rescue','League'].entries()){
  const [width,height]=[[390,844],[844,390],[1440,900]][i]
  await page.setViewportSize({width,height})
  let c=start()
  // Perform the raids in a different order for the Rescue path.
  const late=i===1
  if(late)for(const key of ['harbor','bridge','raid'])clear(c,key)
  step(c,'fossils')
  c=await decision(c,'fossils',org,!i)
  assert.equal(!!c.lateMoon,late)
  const target=late?'signal':'raid'
  for(const key of rocketRoute){
   if(key===target)break
   if(!complete(c,key))clear(c,key)
  }
  await load(c,'world')
  await tap('journal');await tap('mission:'+target)
  const branch=[/side entrance/i,/Clefairy/i,/guard/i][i]
  assert.match(await page.locator('.branch').innerText(),branch)
  visit(c,catalogByKey[target].place)
  await load(c,'world');await tap('mission:'+target);await at('brief')
  assert.match(await page.locator('.branch').innerText(),branch)
  for(const k of rocketRoute)if(!complete(c,k)&&k!=='takeover')clear(c,k)
  step(c,'takeover')
  c=await decision(c,'takeover',org,i===1)
  await tap('journal');await tap('journal:groups')
  assert.match(await lines(),/Your commitment/i)
  // First seven can all be beaten after completing the Rocket arc.
  for(const n of [3,5,0,1,6,4,2])for(const key of ['coach','gym'])clear(c,key+n)
  clear(c,'coach7')
  await load(c,'world');await tap('mission:gym7');await at('brief')
  assert.match(await page.locator('.branch').innerText(),new RegExp(org+' sent'))
  for(const k of ['gym7','boulder','gate','summit'])clear(c,k)
  visit(c,'indigo');champion(c)
  // Complete independent requests after the League. Only the chosen
  // organization's rank five can be activated or affect the epilogue.
  for(const id of ['pallet','pewter','lavender','viridian','cerulean','vermilion','fuchsia','saffron','celadon','cinnabar']){
   for(let i=0;i<3;i++)clear(c,id+i,{check:false})
  }
  assert.equal(c.ending,org)
  for(const name of Object.keys(ranks))assert.equal(standing(c,name),name===org?5:4)
  await load(c,'world')
  await tap('journal');await tap('ending');await at('ending')
  const text=await lines()
  assert.ok(text.includes(endings[org][0])&&text.includes(ranks[org][4].toUpperCase())&&text.includes('10 towns'),text)
  assert.ok(text.includes('Mt. Moon')&&text.includes('Kanto Champion'))
  assert.equal(await page.locator('.k-last-team .face').count(),c.hall.team.length)
  await snap('kanto/choices/ending-'+org)
  await tap('hall');await at('hall')
  assert.equal(await page.locator('.champion').count(),c.order.length)
  await tap('ending');await tap('world');await at('world')
 }
 for(const [name,id] of [['fossilLab',138],['fossilLab',140],['spar',106],['spar',107]]){
  const c=start()
  if(name==='fossilLab')clear(c,'fossils')
  // One trial of each gift into an open slot, the other into the PC.
  if(!(id%2))c.order.pop()
  step(c,name);await load(c)
  const n=c.box.length
  const other=catalogByKey[name].pick.find(v=>v!==id)
  await tap('giftReview:'+other);await tap('choice');await at('choice')
  await tap('giftReview:'+id)
  assert.match(await lines(),id%2?/PC/:/party/)
  assert.equal((await state()).box.length,n)
  await tap('acceptPartner:'+id);await at('world')
  if(id%2)await resume('world')
  const next=await state();verify(next)
  assert.equal(next.box.length,n+1);assert.equal(next.box[n].id,id)
  assert.equal(next.picks[name],id);assert.equal(next.order.length,6)
  assert.equal(next.order.includes(n),!(id%2))
  if(name==='fossilLab'){
   for(let i=0;i<3;i++)clear(next,'pewter'+i)
   clear(next,'fossilB')
  }else{
   for(let i=0;i<3;i++)for(const key of ['coach','gym'])clear(next,key+i)
   clear(next,'spar2')
  }
  assert.equal(next.box.at(-1).id,other)
  assert.equal(next.picks[name],id)
 }
 console.log('Mt. Moon, Rocket branches, three permanent Silph endings, 10 towns, Hall of Fame, exclusive ranks, both fossils and Dojo gifts passed.')
},390,844,null,true)
