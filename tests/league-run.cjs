// Train a party from scratch. Replay the League attempt from its own entry
// state in Chrome, using the same Lead/medicine choices as the simulator.
// No victory, reward, battle or suspension is injected during the challenge.
const fs=require('node:fs')
const out='.work/kanto/league'
fs.mkdirSync(out,{recursive:true})
const snapshot=key=>JSON.parse(fs.readFileSync(out+'/1-Standard-Research-'+key+'.json','utf8'))
require('./launch.cjs')(async({page,snap,assert,cmd,wait,ready})=>{
 const {save,verify}=await import('./kanto-path.mjs')
 const {playJourney}=await import('./kanto-player.mjs')
 const {leagueKit}=await import('../src/kanto/league.js')
 const {elite}=await import('../src/kanto/leaders.js')
 const {species}=await import('../src/roster.js')
 const {log}=playJourney({extra:true,archive:true,out,compact:true})
 console.log('Simulator finished',log.battles.length,'battles')
 const first=snapshot('start-league-0').c
 const entry=structuredClone(first)
 delete entry.league
 verify(entry)
 const at=k=>wait(n=>game.page===n,k,35000)
 const state=()=>page.evaluate(()=>game.c)
 const el=key=>page.locator('[data-act="'+key+'"]:visible').last()
 const tap=async key=>el(key).tap()
 const check=async()=>{
  const spills=await page.locator('.k-epilogue,.k-last-team,.k-league-plan,.k-elite>button,.k-contender,.dialog,.dialog-body,.dialog-foot,.k-elite,.k-kit').evaluateAll(list=>list.filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>[el.className,el.scrollWidth,el.clientWidth]))
  assert.deepEqual(spills,[],'League desk overflow '+JSON.stringify(spills))
 }
 const fast=()=>page.evaluate(()=>{game.settings.reduced=true;game.settings.speed=3;game.settings.difficulty='Standard'})
 const load=async c=>{verify(c);await page.evaluate(s=>game.load(s),save(c));await at('world');await fast()}
 const resume=async k=>{await page.reload();await ready();await at(k);await fast()}
 const openDesk=async()=>{
  await tap('journal');await at('journal')
  if((await state()).ending){
   assert.equal(await page.locator('.k-focus [data-act="leagueDesk"]').count(),0)
   await tap('world');await at('world')
   assert.match(await el('leagueDesk').innerText(),/League rematch/i)
  }else assert.match(await page.locator('.k-focus').innerText(),/Enter the League/)
  await tap('leagueDesk');await at('leagueDesk')
  await tap('leagueEnter');await at('leagueDesk')
  const current=await state()
  assert.deepEqual(current.league.pack,current.ending?leagueKit:current.bag)
  assert.equal((await state()).league.n,0)
 }
 const begin=async()=>{
  await tap('leagueNext');await at('brief')
  await tap('deploy');await at('scene')
  await tap('enterBattle')
  await wait(()=>game.page==='result'||game.page==='replace'||game.ready&&!game.page&&game.player()&&!game.acting,null,45000)
 }
 const run=async()=>{
  if(!await page.evaluate(()=>game.page==='result'))await tap('auto')
  await wait(()=>game.page==='result',null,330000)
  return page.evaluate(()=>game.b.end)
 }
 const compare=async(expected)=>{
  const after=await state();verify(after)
  for(const key of ['bag','box','order','coins','badges','tms','bond','picks','commitment'])assert.deepEqual(after[key],expected[key],key)
  assert.equal(after.league,undefined)
 }
 const loss=structuredClone(entry)
 // A legal one-member team in poor health is sufficient for the failure path.
 loss.order=[entry.order[0]]
 loss.box[loss.order[0]].condition=.01
 await load(loss)
 await openDesk();await tap('leagueHeal:0:Full Restore')
 assert.equal((await state()).league.pack['Full Restore'],loss.bag['Full Restore']-1)
 await tap('leagueLeave');await tap('back');await at('leagueDesk')
 await tap('leagueLeave');await tap('leagueExit');await at('world')
 await compare(loss)
 // The solo Golem is slower than Lorelei and can be knocked out before
 // its first command. Use the healthy team for a mid-battle withdrawal.
 await load(entry)
 await openDesk();await begin()
 await tap('menu');await tap('retire');await tap('withdrawLeague');await at('world')
 await compare(entry)
 await load(loss)
 await openDesk();await begin()
 assert.equal(await run(),'loss')
 await tap('regroup');await at('matchups')
 assert.equal((await state()).league,undefined)
 await tap('orderSave');await at('leagueDesk')
 await tap('world');await at('world')
 await compare(loss)
 await openDesk()
 await tap('leagueLeave');await tap('leagueExit');await at('world')
 await compare(loss)
 console.log('Lost match and two withdrawal paths restored entry team and items, restart at Lorelei')
 await load(entry)
 await tap('leagueDesk');await at('leagueDesk')
 await tap('shop');await at('inventory')
 await tap('back');await at('leagueDesk')
 await check();await snap('kanto/league/entry')
 // Study all five opponents before locking in moves and supplies.
 const beforeStudy=await state()
 assert.equal(await page.locator('[data-act^="studyLeague:"]').count(),5)
 for(let i=0;i<5;i++){
  await page.setViewportSize(i%2?{width:568,height:320}:{width:320,height:568})
  await check()
  await tap('studyLeague:'+i);await at('matchups')
  assert.equal(await page.locator('.match-opponent nav button').count(),i===4?6:elite[i].enemy.length)
  await tap('orderPick:0');await tap('orderPick:1')
  await tap('leagueDesk');await at('leagueDesk')
  assert.deepEqual(await state(),beforeStudy)
 }
 await tap('studyLeague:3');await at('matchups')
 await tap('orderPick:0');await tap('orderPick:1')
 await tap('orderSave');await at('leagueDesk')
 const shifted=await state()
 assert.deepEqual(shifted.order,[entry.order[1],entry.order[0],...entry.order.slice(2)])
 assert.equal(shifted.league,undefined)
 await tap('studyLeague:0');await at('matchups')
 await tap('orderPick:0');await tap('orderPick:1')
 await tap('orderSave');await at('leagueDesk')
 assert.deepEqual(await state(),beforeStudy)
 await page.setViewportSize({width:1280,height:850})
 await tap('leagueEnter');await at('leagueDesk')
 for(const [i,[width,height]] of [[1440,900],[390,844],[844,390],[320,625],[1366,768]].entries()){
  const start=snapshot('start-league-'+i)
  await page.setViewportSize({width,height});await page.waitForTimeout(190)
  const before=await state()
  assert.equal(before.league.n,i)
  assert.equal(await page.locator('[data-act^="studyLeague:"]').count(),0)
  if(i){
   const prior=snapshot('after-league-'+(i-1)).c
   assert.deepEqual(before.league,prior.league,'Carryover after '+elite[i-1].name)
   await tap('saveMenu');await at('saves')
   await tap('saveNow')
   await resume('leagueDesk')
   assert.deepEqual((await state()).league,before.league)
  }
  await check();await snap('kanto/league/desk-'+i)
  if(i===2){
   await page.setViewportSize({width:568,height:320})
   await check();await snap('kanto/league/small')
   await page.setViewportSize({width,height})
  }
  await tap('matchups');await at('matchups')
  const fit=before.league.squad.flatMap((m,j)=>m.condition!==0?[j]:[])
  assert.equal(await page.locator('.match-row').count(),fit.length)
  assert.equal(await page.locator('.match-row.leading').count(),Math.min(3,fit.length))
  assert.equal(await page.locator('[data-act="reminders"]').count(),0)
  assert.ok(await page.locator('.match-opponent nav button').count()>=3)
  await check()
  if(fit.length>1){
   const last=fit.length-1
   const exchange=async()=>{await tap('orderPick:0');await tap('orderPick:'+last)}
   await exchange()
   assert.deepEqual(await state(),before)
   await tap('leagueDesk');await at('leagueDesk')
   assert.deepEqual(await state(),before)
   await tap('matchups');await at('matchups');await exchange()
   await tap('orderSave');await at('leagueDesk')
   const result=await state()
   for(const key of ['order','box','bag'])assert.deepEqual(result[key],before[key])
   assert.deepEqual(result.league.squad[fit[0]],before.league.squad[fit.at(-1)])
   assert.equal(result.league.order[fit[0]],before.league.order[fit.at(-1)])
   await resume('leagueDesk')
   assert.deepEqual(await state(),result)
   await tap('matchups');await at('matchups');await exchange()
  }
  await tap('orderSave');await at('leagueDesk')
  assert.deepEqual(await state(),before)
  const squad=before.league.squad
  const weak=squad.map((m,j)=>j).sort((a,b)=>(squad[a].condition??1)-(squad[b].condition??1))
  for(const j of weak){
   let r=(await state()).league
   if(r.squad[j].condition===0&&r.pack.Revive){
    await tap('leagueHeal:'+j+':Revive')
    r=(await state()).league
   }
   const m=r.squad[j]
   if(m.condition===0)continue
   if((m.condition<.44||m.fieldAilments)&&r.pack['Full Restore'])await tap('leagueHeal:'+j+':Full Restore')
   else if(m.condition<.84&&r.pack.Potion)await tap('leagueHeal:'+j+':Potion')
  }
  const expected=start.c.league
  for(const id of expected.order.slice(0,3).reverse()){
   const r=(await state()).league,slot=r.order.indexOf(id)
   if(slot&&r.squad[slot].condition!==0)await tap('leagueLead:'+slot)
  }
  assert.deepEqual((await state()).league,expected,'Before facing '+elite[i].name)
  await begin()
  assert.equal(await page.evaluate(()=>game.ctx.league),i)
  await snap('kanto/league/arena-'+i)
  const win=await run()
  console.log(elite[i].name,win,(await state()).league?.pack)
  assert.equal(win,'win',elite[i].name)
  await snap('kanto/league/win-'+i)
  const then=await state()
  await resume('result')
  assert.deepEqual(await state(),then,'Resuming changed the reward')
  await tap('review');await at(i===4?'ending':'leagueDesk')
 }
 const winner=await state()
 verify(winner)
 assert.equal(winner.coins,entry.coins+1200)
 assert.equal(winner.ending,entry.commitment)
 assert.equal(winner.league,undefined)
 assert.deepEqual(winner.bag,snapshot('after-league-4').c.bag)
 assert.deepEqual(winner.order,entry.order)
 assert.deepEqual(winner.box,entry.box)
 const last=snapshot('start-league-4').c.league
 assert.deepEqual(winner.hall.team.map(m=>m.id),last.squad.map(m=>m.id))
 assert.equal(winner.hall.name,entry.trainer.name)
 await check()
 assert.equal(await page.locator('.k-last-team .face').count(),winner.hall.team.length)
 assert.match(await page.locator('.k-victory').innerText(),/Kanto Champion/)
 assert.doesNotMatch(await page.locator('.k-victory').innerText(),/0 towns/)
 await snap('kanto/league/ending')
 await tap('hall');await at('hall')
 assert.equal(await page.locator('.champion').count(),last.squad.length)
 assert.ok((await page.locator('.champion').first().innerText()).includes(species[last.squad[0].id].name))
 await snap('kanto/league/hall')
 await tap('ending');await tap('world');await at('world')
 await openDesk()
 assert.equal((await state()).league.rematch,true)
 await tap('leagueLeave');await tap('leagueExit');await at('world')
 await compare(winner)
 console.log('All five League wins, four break saves, five post-battle saves, 5 layouts, Hall, prize, and title defense entry passed.')
},390,844,null,true)
