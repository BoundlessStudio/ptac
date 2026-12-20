// Render every rules entry in the production game. Battle commands below
// navigate an unmodified, legal Machamp / Raichu team. The layout matrix
// uses a fixture for each learner, with no moves added to a campaign.
const fs=require('node:fs')
fs.mkdirSync('.work/kanto/story',{recursive:true})
require('./launch.cjs')(async({page,assert,wait,snap})=>{
 const {field}=await import('./combat-fixture.mjs')
 const {fieldSave}=await import('./kanto-fixtures.mjs')
 const {createMon,getLearn,species}=await import('../src/roster.js')
 const {validSave}=await import('../src/saves.js')
 const {fieldGear,moves,moveInfo}=await import('../src/rules.js')
 const {inactiveGear,stone}=await import('../src/bag.js')
 const {passives,abilityOf}=await import('../src/abilities.js')
 const {moveNote}=await import('../src/move-guide.js')
 const {b,u,g}=field({team:[68,26,7,4],enemy:[7,6,19],fieldLimit:2,level:55})
 u.held='Black Belt'
 u.moves=['Seismic Toss',...u.moves.filter(k=>k!=='Seismic Toss')].slice(0,4)
 g.at=3
 const data=fieldSave(b)
 assert.ok(validSave(data))
 await page.evaluate(async data=>{
  game.settings.reduced=true
  await game.start(data.b,data.ctx)
 },data)
 await wait(()=>game.ready&&game.player()&&!game.acting&&!game.page)
 const key=k=>page.locator('[data-act="'+k+'"]:visible').last()
 const enter=async k=>{
  const el=key(k)
  await el.scrollIntoViewIfNeeded()
  if(page.viewportSize().width>=1000){await el.focus();await page.keyboard.press('Enter')}
  else await el.tap()
 }
 const save=()=>page.evaluate(()=>JSON.stringify([game.b,game.c]))
 const baseline=await save()
 const help=[]
 const active=(id,move,held='')=>{
  const m=createMon(id,55)
  m.held=held
  if(move)m.moves=[move,...m.moves.filter(x=>x!==move)].slice(0,4)
  return field({team:[m,26,7,4],enemy:[7,6,19],fieldLimit:2,level:55}).u
 }
 for(const [ability,detail] of Object.entries(passives)){
  const id=abilityOf.indexOf(ability)
  help.push({unit:active(id),key:ability,facts:[detail]})
 }
 for(const [held,[desc]] of Object.entries(fieldGear)){
  if(stone(held))continue
  const id=Object.values(species).map(s=>s.id).find(k=>!inactiveGear(createMon(k,55),held))
  assert.ok(id,held)
  help.push({unit:active(id,null,held),key:held,facts:[desc]})
 }
 const learners=new Map()
 for(let n=1;n<=151;n++)for(const k of getLearn(createMon(n,55)))if(!learners.has(k))learners.set(k,n)
 for(const [k,m] of Object.entries(moves)){
  const id=learners.get(k)
  help.push({unit:active(id,k),key:k,move:true,facts:[moveInfo(m),moveNote(m,55)]})
 }
 assert.equal(help.length,274)
 for(const [width,height] of [[1366,768],[390,844],[844,390],[320,568]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(130)
  await enter('skills')
  await enter('moveGuide:0')
  await wait(()=>game.page==='moveGuide')
  const facts=await page.locator('.move-ledger').innerText()
  assert.match(facts,/Fixed damage · Lv. 55/)
  assert.match(facts,/55 HP/)
  assert.match(facts,/Ghost/)
  assert.doesNotMatch(facts,/Attack and Defense|Black Belt \+|Same type|vs Defense/)
  await snap('kanto/story/words-toss-'+width+'x'+height)
  await enter('close');await enter('back')
  await wait(()=>!game.page&&game.mode!=='skills')
  assert.equal(await save(),baseline,'Reading the guide changed the battle')
  const failures=await page.evaluate(async list=>{
   const {b}=game,index=b.units.findIndex(v=>v.uid===b.cur),original=b.units[index]
   const errors=[]
   const clean=s=>s.replace(/\s+/g,' ').trim()
   try{
    for(const row of list){
     const {unit,key,facts,move}=row
     b.units[index]=unit
     game.mode=move?'skills':'menu'
     await game.dispatch(move?'moveGuide:0':'inspect:'+unit.uid)
     const content=document.querySelector(move?'.move-ledger':'.inspection')
     if(!content)throw new Error(key+' failed to open. Page '+game.page)
     const box=content.closest('.dialog')
     const text=clean(box.innerText)
     if(!text.includes(key)||!facts.every(f=>text.includes(clean(f))))errors.push(key+' · '+text.slice(0,275))
     if(/undefined|NaN|\[object Object\]|\$\{|\.\./.test(text))errors.push('Broken text at '+key)
     const h=box.getBoundingClientRect()
     if(!box.hasAttribute('aria-label')||h.bottom>innerHeight+2||h.top<-2)errors.push('Dialog bounds or label · '+key)
     for(const node of box.querySelectorAll('.dialog-head,.dialog-body,.foot,.move-ledger,.ledger-cost,.move-ledger dd,.rule,.inspection,.inspection p')){
      if(!node.clientWidth)continue
      if(node.scrollWidth-node.clientWidth>2)errors.push(key+' · '+node.className+' spills '+(node.scrollWidth-node.clientWidth)+'px')
     }
     const scroll=box.querySelector('.dialog-body')
     if(scroll.scrollHeight>scroll.clientHeight+2){
      scroll.scrollTop=scroll.scrollHeight
      if(scroll.scrollTop<1)errors.push(key+' cannot scroll')
     }
     game.close()
    }
   }finally{
    b.units[index]=original
    game.mode='menu'
    game.paint()
   }
   return errors
  },help)
  assert.equal(failures.length,0,failures.length+' mismatches · '+failures.slice(0,4).join('\n'))
  assert.equal(await save(),baseline,'Reading descriptions changed the save or field')
  for(const topic of ['Volt Switch','Haze','Utility Umbrella','Synthesis','Pressure']){
   const r=help.find(x=>x.key===topic)
   await page.evaluate(async r=>{
    const b=game.b,i=b.units.findIndex(v=>v.uid===b.cur),unit=b.units[i]
    b.units[i]=r.unit
    try{
     game.mode=r.move?'skills':'menu'
     await game.dispatch(r.move?'moveGuide:0':'inspect:'+r.unit.uid)
    }finally{b.units[i]=unit}
   },r)
   if(!r.move)await page.locator('.inspection p').filter({hasText:r.key}).last().scrollIntoViewIfNeeded()
   await snap('kanto/story/words-'+topic.replaceAll(' ','-').toLowerCase()+'-'+width+'x'+height)
   await page.evaluate(()=>{game.close();game.mode='menu';game.paint()})
  }
  assert.equal(await save(),baseline)
  console.log(width+'×'+height+' · 192 moves, 47 abilities, 35 held items. Read, scroll and return without changing the team.')
 }
},1366,768,undefined,true)
