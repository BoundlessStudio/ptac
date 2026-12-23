import {registerAll} from './public-dex.mjs'
import {leagueMoves} from './kanto-tactics.mjs'
import {compareTypes} from '../src/matchups.js'
import {counterOption,surgeEvolution} from '../src/matchup-ui.js'
import {leagueContext,enterLeague} from '../src/kanto/league.js'
import {opponentsFor} from '../src/campaign.js'
// Full black-box run. Every decision uses the same on-screen controls as
// a player. The runner reads the ordinary saved game but never edits it.
// --resume restarts from the last earned checkpoint, even after a browser crash.
import {publicJourney,flag,arg} from './public-journey.mjs'
import {requests,complete,storyline,catalogByKey,contextOf} from '../src/story.js'
import {places,towns,landmarks} from '../src/kanto/atlas.js'
import {health,derive,species} from '../src/roster.js'
import {capFor,honor,unmet} from '../src/kanto/progress.js'
import assert from 'node:assert/strict'

await publicJourney('adventure',async game=>{
 const {page,cmd,has,button,first,any,pick,read,journey,checkpoint,map,reload,wait,shot,log,history,cfg,visit,brief,pause}=game
 const training=['viridian','cerulean','vermilion','pewter','fuchsia','saffron','cinnabar','celadon']
 const order=arg('order','0123456').split('').map(Number)
 assert.deepEqual(order.toSorted(),[0,1,2,3,4,5,6])
 const start=await journey()
 log('Starting at',start.place,start.badges.length,'Badges.',history.length,'battles since Route 1.')
 const stats=c=>c.order.map(i=>species[c.box[i].id].name+' '+c.box[i].level).join(' · ')
 async function home(){
  const c=await journey()
  if(!landmarks[c.place].center)await visit(c.lastCenter)
  await cmd('centre')
  await wait('healParty')
  if(await button('healParty').isEnabled())await cmd('healParty')
  await cmd('world')
  await map()
  const healed=await journey()
  assert.ok(healed.box.every(m=>health(m)===derive(m).max&&!m.fieldAilments))
 }
 async function supplies(outing,retry){
  const c=await journey()
  const basket=outing?[['Great Ball',4],['Poké Ball',5]]:[['Full Restore',retry?4:2],['Revive',retry?2:1],['Potion',3]]
  let open=false
  for(const [key,n] of basket){
   if(c.bag[key]>=n)continue
   if(!open){await cmd('shop');await cmd('shop:Supplies');open=true}
   for(let i=c.bag[key]||0;i<n;i++){
    if(!await has('buy:'+key)||!await button('buy:'+key).isEnabled())break
    await cmd('buy:'+key)
   }
  }
  if(open){await cmd('back');await map()}
 }
 async function formation(retry){
  if(!await has('matchups'))return
  await cmd('matchups')
  await wait('orderSave')
  const staged=new Set()
  for(let n=0;n<6&&await has('reminders');n++){
   await cmd('reminders')
   await wait('reminderBack')
   const choices=await page.locator('[data-act^="compareKnown:"]:visible,[data-act^="comparePlan:"]:visible').evaluateAll(list=>list.map(a=>a.dataset.act))
   const key=choices.find(k=>!staged.has(k))
   if(!key){await cmd('reminderBack');break}
   staged.add(key)
   await cmd(key);await cmd('stageMove')
   await wait('orderSave')
  }
  if(await has('stageLead'))await cmd('stageLead')
  else if(retry){
   const size=await page.locator('.match-row').count()
   if(size>1){
    await cmd('orderPick:0')
    await cmd('orderPick:'+(1+(retry-1)%(size-1)))
   }
  }
  await cmd('orderSave')
  await wait('deploy')
 }
 async function train(record){
  for(let j=0;j<6&&await any('newTraining:');j++){
   const key=await first('newTraining:').getAttribute('data-act')
   await cmd(key)
   await wait('result')
   let n=0
   while(n<4&&await any('learn:')){
    const a=await first('learn:').getAttribute('data-act')
    await cmd(a)
    record.training.push([key,a])
    n++
   }
   await cmd('result');await wait('review')
   if(!n)break
  }
  for(let j=0;j<6&&await any('newEvolution:');j++){
   const key=await first('newEvolution:').getAttribute('data-act')
   await cmd(key);await pick('evolveYes:');await wait('result')
   await pause(240)
   record.evolution.push(key)
   await cmd('result');await wait('review')
  }
 }
 async function battle(key,retry=0){
  let finale
  const before=await journey()
  await cmd('deploy')
  await wait('enterBattle|auto|.result',60000)
  if(await has('enterBattle'))await cmd('enterBattle')
  await wait('auto|.result',60000)
  if(await has('auto')){
   if(key.startsWith('hunt-'))await game.remember('wild')
   if(key==='takeover')await game.remember('boardroom')
   if(key==='league4')await game.remember('championship')
   if(key==='league4'&&!before.league.rematch&&flag('milestones'))finale=await read()
   if(!retry&&/^(gym|league|takeover|fossils|summit)/.test(key))await shot(key+'-turn')
   await cmd('auto')
   for(let n=0;n<10;n++){
    await wait('.result|approveAuto|resumeHunt|.auto-button:not(.lit)',120000)
    if(await page.locator('.result:visible').count())break
    if(await has('resumeHunt')){
     assert.ok(key.startsWith('hunt-'))
     await shot('oak-first-return')
     await cmd('runWild');await cmd('confirmRun')
     break
    }
    if(await has('approveAuto'))await cmd('approveAuto')
    else{
     await pause(500)
     if(!await page.locator('.auto-button:not(.lit):visible').count())continue
     if(key.startsWith('hunt-')&&await has('runWild')){
      const d=await read()
      if(d.b.captured.length||n>=2){
       log('Auto paused.',d.b.captured.length,'caught. Run and keep the catches.')
       await cmd('runWild');await cmd('confirmRun')
       break
      }
     }
     await cmd('auto')
    }
   }
  }
  await wait('.result',35000)
  const d=await read()
  const won=d.b.end==='win'
  const record={key,won,day:d.c.day,retry,round:d.b.round,reason:d.b.reason,training:[],evolution:[]}
  history.push(record)
  log(history.length,key,d.b.end,d.b.round,'rounds',stats(d.c),d.c.coins+' ₽')
  if(d.b.end==='escaped'){
   record.run=true
   assert.equal(d.c.box.length,before.box.length+d.b.captured.length)
   await cmd('world');await map()
   await checkpoint()
   return false
  }
  if(!won||/^(gym|league|takeover)/.test(key))await shot(key+'-result-'+retry)
  if(!won){
   if(!before.league){
    assert.equal(d.c.place,before.lastCenter)
    assert.equal(d.c.day,before.day+1)
   }else{
    assert.deepEqual(d.c.box,before.box)
    assert.deepEqual(d.c.bag,before.bag)
    assert.ok(!d.c.league)
   }
   // Test the actual rematch advice in a regular profile. Decline evolution
   // in this run and try an item with the current team, when one is offered.
   if(flag('try-gear')&&key==='summit'&&await has('retryGear')){
    await cmd('retryGear')
    await wait('.recipients')
    await shot('rival-gear-'+retry)
    if(await any('giveRetryGear:')){
     const [,i,k]=(await first('giveRetryGear:').getAttribute('data-act')).split(':')
     assert.ok(d.c.order.includes(+i)&&!d.c.box[i].held&&d.c.bag[k]>0)
     await pick('giveRetryGear:')
     await map()
     const next=await journey(),team=structuredClone(d.c.box)
     team[i].held=k
     assert.deepEqual(next.box,team)
     assert.deepEqual(next.order,d.c.order)
     assert.deepEqual(next.bag,{...d.c.bag,[k]:d.c.bag[k]-1})
     record.gear=[+i,k]
     log('Victory Road equipment',species[team[i].id].name,k)
     await reload('.k-world')
     await checkpoint()
     return false
    }
    await pick('result')
    await wait('retryGear')
   }
   if(flag('try-stone')&&key==='gym2'&&await has('retryStone')){
    // Follow the real rematch tip including the purchase, the decision to
    // evolve and the optional move choice. Never edit the suspended save.
    const plan=surgeEvolution(d.c,d.b)
    assert.ok(plan?.move)
    const {index,path,stone,buy,move,cost}=plan,m=d.c.box[index]
    const next=species[m.id].evolutions[path][0]
    await shot('surge-ground')
    await cmd('retryStone')
    if(buy){
     await cmd('buy:'+stone)
     assert.equal((await journey()).coins,d.c.coins-cost)
     await cmd('world');await map()
     await cmd('partyHome');await cmd('detail:'+index);await cmd('profile:gear')
     await cmd('evolve:'+path)
    }
    await wait('evolveYes:'+path)
    assert.equal((await journey()).box[index].id,m.id)
    await cmd('evolveYes:'+path);await cmd('profile:bio')
    assert.equal((await journey()).box[index].id,next)
    if(!m.moves.includes(move)){
     await cmd('profile:moves')
     const slot=Math.max(0,m.moves.indexOf('Growl'))
     await cmd('moveSlot:'+slot);await cmd('teach:'+move);await cmd('confirmTeach')
    }
    await cmd('team:party');await cmd('world');await map()
    const trained=await journey()
    assert.deepEqual(trained.order,d.c.order)
    assert.ok(trained.box[index].moves.includes(move))
    await reload('.k-world');await checkpoint()
    log('Followed the rematch tip',species[next].name,move,cost+' ₽')
    return false
   }
   if(flag('adapt')&&!before.league&&!d.c.ending&&catalogByKey[key]&&await has('findCounter')){
    await followAdvice(key,d,record)
    return false
   }
   await cmd('world');await map()
   await checkpoint()
   return false
  }
  if(/^gym/.test(key)){
   assert.equal(d.c.badges.length,before.badges.length+1)
   await game.remember(before.badges.length===7?"earth":"badge")
   await reload('review')
  }
  if(!before.league)await train(record)
  if(['fossils','takeover'].includes(key))await game.remember(key)
  if(key==='league4'){
   await game.remember('champion')
   // Keep the first visit separately, including losses. The local reel
   // replays only the starting state of a real winning title match.
   if(finale)await game.remember('finale-start',finale)
  }
  await cmd('review')
  if(['fossils','takeover'].includes(key)){
   const org=key==='takeover'?cfg.group:arg('path','Research')
   await cmd('chooseGroup:'+org)
   await cmd('commitGroup:'+org)
  }else if(catalogByKey[key]?.pick){
   const id=catalogByKey[key].pick[flag('second')?1:0]
   await reload('giftReview:'+id+'|review')
   if(await has('review'))await cmd('review')
   await wait('giftReview:'+id)
   await cmd('giftReview:'+id);await cmd('acceptPartner:'+id)
   assert.equal((await journey()).picks[key],id)
  }else if(before.league){
   if(!d.c.league&&before.league.rematch){
    assert.equal(d.c.leagueRematches,(before.leagueRematches||0)+1)
    assert.equal(d.c.coins,before.coins)
    assert.deepEqual(d.c.hall,before.hall)
   }else if(!d.c.league){
    await wait('hall')
    await shot('champion')
    await cmd('world')
   }else{
    await wait('leagueNext')
    if(key==='league1')await game.remember('league')
    await reload('leagueNext')
    return true
   }
  }else if(catalogByKey[key]?.closing)await cmd('world')
  await map()
  await checkpoint()
  return true
 }
 // Once all six places are filled, train without spending the entire
 // wallet on duplicate catches. Keep the automatic shiny safety check.
 let full=false
 async function wild(id){
  await visit(id);await home()
  if(!full&&(await journey()).order.length>=6&&!flag('all-wild')){
   await cmd('menu');await cmd('settings')
   await page.locator('[data-opt="autoCatch"]').selectOption('Tracked & Shiny')
   await cmd('back');await cmd('world');await map()
   full=true
  }
  if(!full)await supplies(true,0)
  // If a habitat has no Center, walk back after visiting the last one.
  if((await journey()).place!==id)await visit(id)
  await cmd('explore');await wait('deploy')
  return battle('hunt-'+id)
 }
 async function trail(id){
  await cmd('dex')
  await page.locator('[data-opt=dexSearch]').fill('#'+id)
  await cmd('entry:'+id);await cmd('pinTrail:'+id);await cmd('dex');await cmd('world');await map()
 }
 async function scout(zone,id,minimum=42){
  const caught=c=>c.box.some(m=>m.id===id&&m.level>=minimum)
  if(caught(await journey()))return
  if((await journey()).trail!==id)await trail(id)
  assert.equal((await journey()).trail,id)
  // Follow the two clues and retry actual encounters if the ball fails.
  for(let i=0;i<8&&!caught(await journey());i++){
   await home();await supplies(true,0)
   await wild(zone)
  }
  if((await journey()).trail===id)await trail(id)
  log('Searched',zone,'for',species[id].name,'caught',caught(await journey()))
  await checkpoint()
 }
 async function callFromPC(index,slot){
  const c=await journey(),order=c.order.slice()
  order[slot]=index
  await cmd('partyHome');await cmd('team:box')
  await page.locator('[data-opt=pcSearch]').fill(species[c.box[index].id].name)
  await cmd('detail:'+index);await cmd('deployMember');await cmd('replace:'+slot)
  await cmd('world');await map()
  assert.deepEqual((await journey()).order,order)
 }
 // Respond to the recommendation on a real loss screen. Use the same
 // search, catch and storage controls as a trainer. Keep every failed hunt.
 async function followAdvice(key,d,record){
  const option=counterOption(d.c,d.b)
  assert.ok(option)
  const foes=opponentsFor(d.c,contextOf(catalogByKey[key]))
  const rating=i=>foes.reduce((total,f)=>{
   const {out,back}=compareTypes(d.c.box[i],f)
   return total+(out?.mult||0)-(back?.mult||0)
  },0)
  const slot=d.c.order.indexOf(d.c.order.toSorted((a,b)=>rating(a)-rating(b))[0])
  record.advice=option.m?species[option.m.id].name:option.name
  log('Following the loss screen for',key,record.advice,option.where||'PC Storage',option.move)
  await shot(key+'-suggestion')
  await cmd('findCounter')
  if(option.m){
   await wait('deployMember')
   await cmd('deployMember')
   if(d.c.order.length===6)await cmd('replace:'+slot)
   await cmd('world');await map()
   assert.ok((await journey()).order.includes(option.index))
  }else{
   const {id,place}=option
   await wait('pinTrail:'+id)
   if(d.c.trail!==id)await cmd('pinTrail:'+id)
   await cmd('result');await wait('findCounter')
   assert.equal((await journey()).trail,id)
   await cmd('world');await map()
   await checkpoint()
   const family=new Set([id,...species[id].evolutions.map(e=>e[0])])
   for(let i=0;i<6;i++){
    await home();await supplies(true,0)
    await wild(place)
    const c=await journey()
    const caught=c.box.findIndex((m,index)=>index>=d.c.box.length&&family.has(m.id))
    if(caught<0)continue
    if(!c.order.includes(caught))await callFromPC(caught,slot)
    log('Added',species[c.box[caught].id].name,'after',i+1,'expeditions.',stats(await journey()))
    assert.ok((await journey()).order.includes(caught))
    break
   }
  }
  await checkpoint()
 }
 async function partners(key,attempt){
  // Read the same moves and effectiveness chart shown in Type matchups.
  const c=await journey(),q=catalogByKey[key]
  const foes=opponentsFor(c,contextOf(q))
  const score=m=>foes.reduce((v,foe)=>{
   const {out,back}=compareTypes(m,foe)
   return v+(out?.mult||0)-(back?.mult||0)*.85
  },(m.level-50)*.4+(m.held?1:0)+(m.skills?.length||0)*.16)
  const ranked=c.box.map((m,i)=>({i,m,s:score(m)})).filter(v=>v.m.level>=42).sort((a,b)=>b.s-a.s)
  if(ranked.length<=6)return
  const want=ranked.slice(0,6).map(v=>v.i)
  if(attempt>=3)want[5]=ranked[6+Math.floor(attempt/3-1)%(ranked.length-6)].i
  for(const index of want){
   if(c.order.includes(index))continue
   const slot=c.order.findLastIndex(i=>!want.includes(i))
   await callFromPC(index,slot)
   c.order[slot]=index
  }
 }
 async function win(key){
  for(let attempt=0;attempt<12;attempt++){
   const c=await journey()
   if(complete(c,key))return
   if(attempt>0&&attempt%2===0){
    await wild(training[(attempt+c.badges.length)%training.length])
    if(c.order.some(i=>c.box[i].level<capFor(c)))await wild(training[(1+attempt+c.badges.length)%training.length])
   }
   // On an imported mid-route save we already healed before reaching the puzzle.
   const resumedGate=flag('from-victory')&&key==='gate'&&attempt===0&&c.place===catalogByKey.gate.place
   if(!resumedGate)await home()
   if(c.ending&&flag('scout')&&attempt%3===0)await partners(key,attempt)
   if(!resumedGate)await supplies(false,attempt)
   // An unlucky matchup can survive a single new recruit. Try legal gear
   // before spending more on repeated retries with empty item slots.
   if(!resumedGate&&flag('adapt')&&attempt===3&&!c.ending&&c.order.length===6)await equip()
   await visit(catalogByKey[key].place)
   await brief(key)
   await formation(attempt)
   if(await battle(key,attempt)){
    assert.ok(complete(await journey(),key))
    return
   }
  }
  throw Error('Review strategy before '+key)
 }
 async function equip(){
  const c=await journey()
  for(const i of c.order){
   const m=c.box[i]
   if(m.held)continue
   const bag=(await journey()).bag
   let gear=['Muscle Band','Wise Glasses','Eviolite','Leftovers','Heavy-Duty Boots'].find(k=>bag[k])
   if(!gear&&c.coins>250){
    gear=derive(m).attack>derive(m).spAttack?'Muscle Band':'Wise Glasses'
    await cmd('shop');await cmd('shop:Held items')
    if(await has('buy:'+gear)&&await button('buy:'+gear).isEnabled())await cmd('buy:'+gear)
    await cmd('back');await map()
   }
   if(!gear||!(await journey()).bag[gear])continue
   await cmd('bagView');await cmd('bagView:Held items')
   await cmd('bagTargets:give:'+gear);await cmd('bagApply:'+i)
   await cmd('back');await map()
   assert.equal((await journey()).box[i].held,gear)
  }
 }
 async function trainMoves(){
  const c=await journey()
  for(const i of c.order){
   const member=c.box[i],kit=leagueMoves(member)
   const current=member.moves.slice()
   if(kit.every(k=>current.includes(k)))continue
   await cmd('partyHome');await cmd('detail:'+i);await cmd('profile:moves')
   for(const move of kit){
    if(current.includes(move))continue
    const slot=current.findIndex(k=>!kit.includes(k))
    assert.ok(slot>=0)
    await cmd('moveSlot:'+slot);await cmd('teach:'+move);await cmd('confirmTeach')
    current[slot]=move
    assert.deepEqual((await journey()).box[i].moves,current)
   }
   await cmd('team:party');await cmd('world');await map()
  }
  log('League preparations',stats(await journey()))
 }
 async function leagueOrder(attempt){
  const c=await journey(),r=c.league
  const foes=opponentsFor(c,leagueContext(c))
  const score=m=>foes.reduce((v,foe)=>{
   const pair=compareTypes(m,foe)
   return v+(pair.out?.mult||0)-.6*(pair.back?.mult||0)
  },(m.condition??1)*1.5)
  const ranked=r.squad.filter(m=>m.condition!==0).toSorted((a,b)=>score(b)-score(a))
  if(ranked.length>3&&attempt%2)ranked.splice(2,0,ranked.pop())
  const now=r.squad.filter(m=>m.condition!==0)
  await cmd('matchups');await wait('orderSave')
  assert.equal(await page.locator('.match-row').count(),now.length)
  for(let i=0;i<Math.min(3,now.length);i++){
   const j=now.indexOf(ranked[i])
   if(i===j)continue
   await cmd('orderPick:'+i);await cmd('orderPick:'+j)
   const old=now[i];now[i]=now[j];now[j]=old
  }
  await cmd('orderSave');await wait('leagueNext')
  assert.deepEqual((await journey()).league.squad.filter(m=>m.condition!==0),now)
 }
 // A second defense with the same six can have the same weak matchup.
 // Revisit the PC, compare the five printed lineups and try recently
 // recruited partners. Every swap and move change still goes through the UI.
 async function defenseTeam(attempt){
  const c=await journey()
  const preview={...c}
  assert.ok(enterLeague(preview))
  const fights=Array.from({length:5},(_,n)=>{
   preview.league.n=n
   return opponentsFor(preview,leagueContext(preview))
  })
  const score=m=>{
   const partner={...m,moves:leagueMoves(m)},stats=derive(m)
   const match=fight=>fight.reduce((v,foe)=>{
    const {out,back}=compareTypes(partner,foe)
    return v+(out?.mult||0)-(back?.mult||0)*.85
   },0)/fight.length
   return fights.reduce((s,foes,i)=>s+match(foes)*(i===4?3:1),0)+
    (m.level-50)*.3+.04*(Math.max(stats.attack,stats.spAttack)+stats.speed)
  }
  const choices=c.box.map((m,i)=>({i,m})).filter(x=>x.m.level>=48)
   .map(({i,m})=>({i,score:score(m)})).sort((a,b)=>b.score-a.score)
  if(choices.length<=6)return
  const want=choices.slice(0,6).map(v=>v.i)
  if(attempt>=3)want[5]=choices[6+(attempt-3)%(choices.length-6)].i
  for(const index of want){
   if(c.order.includes(index))continue
   const slot=c.order.findLastIndex(i=>!want.includes(i))
   await callFromPC(index,slot)
   c.order[slot]=index
  }
 }
 async function league(defend=false){
  const defenses=(await journey()).leagueRematches||0
  const finished=c=>defend?(c.leagueRematches||0)>defenses:!!c.ending
  for(let attempt=0;attempt<10;attempt++){
   if(finished(await journey()))return
   if(attempt)for(let i=0;i<6;i++){
    const c=await journey()
    if(c.order.every(k=>c.box[k].level>=capFor(c)))break
    await wild(training[(i+attempt)%training.length])
   }
   await visit('indigo')
   await home()
   if(defend&&flag('scout')&&(attempt||history.some(r=>r.key==='league4'&&!r.won)))await defenseTeam(attempt)
   await equip()
   await trainMoves()
   await checkpoint()
   await cmd('leagueDesk')
   await cmd('leagueEnter')
   for(let n=0;n<5;n++){
    await wait('leagueNext')
    const {squad,pack}= (await journey()).league
    const weak=squad.map((m,i)=>i).sort((i,j)=>(squad[i].condition??1)-(squad[j].condition??1))
    for(const i of weak){
     const m=squad[i]
     if(m.condition===0&&pack.Revive){
      await cmd('leagueHeal:'+i+':Revive');pack.Revive--;m.condition=.5
     }
     if(m.condition===0)continue
     if(((m.condition??1)<(n===4?.85:.44)||m.fieldAilments)&&pack['Full Restore']){
      await cmd('leagueHeal:'+i+':Full Restore');pack['Full Restore']--
     }else if(m.condition<(n===4?.98:.84)&&pack.Potion){
      await cmd('leagueHeal:'+i+':Potion');pack.Potion--
     }
    }
    await leagueOrder(attempt)
    await cmd('leagueNext')
    if(!await battle('league'+n,attempt))break
   }
  }
  assert.ok(finished(await journey()))
 }
 // Use the shop and evolution preview to prepare for level 54 rematches.
 async function stoneEvolutions(){
  const {order}=await journey()
  for(const i of order){
   const c=await journey(),m=c.box[i]
   const [path]=species[m.id].evolutions
   if(!path||path[1]!=='Item'||m.level<45)continue
   const [after,,name]=path
   if(!c.bag[name]){
    await cmd('shop');await cmd('shop:Stones')
    if(await has('buy:'+name)&&await button('buy:'+name).isEnabled())await cmd('buy:'+name)
    await cmd('back');await map()
   }
   if(!(await journey()).bag[name])continue
   await cmd('partyHome');await cmd('detail:'+i)
   await cmd('evolve:0');await cmd('evolveYes:0');await cmd('profile:bio')
   await cmd('team:party');await cmd('world');await map()
   assert.equal((await journey()).box[i].id,after)
   log('Evolved',species[m.id].name,'into',species[after].name,'with',name)
   await checkpoint()
  }
 }
 async function postgame(){
  await stoneEvolutions()
  if(flag('scout')){
   for(const [zone,id] of [['plant',82],['plant',125],['diglett',51],['pewter',76],['vermilion',131],['cerulean',130]])await scout(zone,id)
  }
  // Group local requests to minimize re-crossing the map. Prioritize partners
  // so a save without Surf/Flash can still earn compatible guides.
  const first=['starterA','starterB','fossilLab','fossilB','spar','spar2']
  const help=flag('mentors')?requests.filter(q=>q.mentor!=null).map(q=>q.key):[]
  const keys=[...new Set([...first,...help,...requests.map(q=>q.key)])]
  for(let j=0;j<requests.length;j++){
   const c=await journey()
   if(c.side.length===requests.length)break
   const key=keys.find(k=>!unmet(c,catalogByKey[k]))
   assert.ok(key,'No accessible request remains at '+c.place)
   const q=catalogByKey[key]
   await win(key)
   const after=await journey()
   assert.equal(after.side.length,c.side.length+1)
   if(q.edict){
    const id=q.enemy[0],joins=key.endsWith('b')
    assert.ok(after.seen.includes(id))
    assert.equal(after.caught.includes(id),joins)
    assert.equal(after.box.filter(m=>m.id===id).length,joins?1:0)
    await reload('.k-world')
   }
   if(after.side.length%10===0)log('Requests',after.side.length,after.bond)
  }
  const c=await journey()
  assert.ok(towns.every(t=>honor(c,t)))
  assert.equal(c.side.length,requests.length)
  assert.equal(c.bond[c.commitment],40)
  assert.deepEqual(Object.values(c.bond).sort(),[39,39,40])
  for(const id of [106,107,138,140,142,144,145,146,150,151])assert.ok(c.caught.includes(id),'Missing #'+id)
  assert.ok(c.box.filter(m=>m.id===133).length>=4)
  for(const {id} of places)if(!c.visited.includes(id))await visit(id)
  await checkpoint()
  assert.equal((await journey()).visited.length,places.length)
  await league(true)
  await reload('.k-world')
  const last=await journey()
  assert.ok(last.leagueRematches)
  assert.deepEqual(last.hall,c.hall)
  await checkpoint()
  log('Champion defended the title.',last.side.length,'requests,',last.visited.length,'places,',last.caught.length,'species.',last.bond)
 }
 const collect=()=>registerAll(game,{home,battle,trail,callFromPC})
 if(flag('collect')&&start.ending&&start.side.length===requests.length&&start.leagueRematches)return collect()
 // A trainer can take a detour after a loss. Track the named species in
 // the regular UI and keep every miss and blackout in the same journey.
 if(arg('recruit','')){
  const [place,id]=arg('recruit').split(',')
  assert.ok(flag('resume')&&landmarks[place]&&species[+id])
  await scout(place,+id,1)
 }
 // The direct route intentionally heads for the first Gym with the
 // partners caught in Oak's lessons. Losses can still prompt a real hunt.
 if(!start.badges.length&&!flag('direct'))for(let i=0;i<5&&(await journey()).order.length<6;i++)await wild(training[i])
 // In the open world, Silph can come before any Badge or after seven.
 // Leave Mt. Moon until the rival is waiting. Use only the Journal and
 // real saved progress to keep track of the invitation across that detour.
 const rocketAt=arg('rocket-at',null)
 async function trackedStep(place){
  const c=await journey()
  assert.equal(c.focus,'lift')
  const priority=page.locator('.k-priority:visible,.k-first-task [data-act]:visible').first()
  // The current map pin also carries pin:<home>. It may be outside the
  // viewport or behind the phone's details panel. Use the visible Back
  // control and check that browsing either route doesn't move the trainer.
  async function backToTrainer(){
   const back=page.locator('.k-return:visible').first()
   assert.equal(await back.getAttribute('data-act'),'pin:'+c.place)
   await game.click(back)
   await priority.waitFor({state:'visible'})
   const after=await journey()
   assert.deepEqual([after.place,after.day,after.hour,after.focus],[c.place,c.day,c.hour,c.focus])
  }
  // Continue can reopen the destination preview. Check its route, then
  // inspect the active objective from the trainer’s current location.
  if(!await priority.isVisible()){
   assert.ok(await button('go:'+place).isEnabled())
   await backToTrainer()
  }
  assert.equal(await priority.getAttribute('data-act'),'pin:'+place)
  await game.click(priority)
  assert.ok(await button('go:'+place).isEnabled())
  await shot('detour-'+place)
  await backToTrainer()
 }
 async function investigation(){
  for(const key of ['bridge','harbor','raid','scope','fuji','flute','west','riverside','ship','farewell'])await win(key)
  const c=await journey()
  if(!complete(c,'fossils')&&c.focus!=='lift'){
   await cmd('journal')
   const entry=page.locator('.k-list [data-act="mission:lift"]').first()
   if(!await entry.isVisible())await game.click(page.locator('details:not([open]):has([data-act="mission:lift"]) > summary').first())
   await game.click(entry)
   await wait('focusMission:lift')
   assert.match(await game.text('.dialog'),/Mt\. Moon/)
   await cmd('focusMission:lift')
   await map()
   await reload('.k-world')
   await trackedStep('moon')
  }
  await win('fossils')
  if(!complete(await journey(),'lift')){
   await trackedStep('silph')
  }
  for(const key of ['lift','employees','signal','takeover'])await win(key)
  assert.equal((await journey()).commitment,cfg.group)
 }
 const arc=rocketAt!==null?['beacon','tunnel','network','post','warden','boulder','notebook'].map(k=>[k]):[
  ['west','beacon','tunnel'],
  ['riverside','fossils','bridge'],
  ['ship','harbor','network'],
  ['raid','scope','post'],
  ['fuji','flute','farewell','boulder','warden'],
  ['lift','employees','signal','notebook'],
  ['takeover']
 ]
 if(rocketAt!==null){
  assert.match(rocketAt,/^[0-7]$/)
  if(rocketAt==='0')await investigation()
 }
 for(const [j,i] of order.entries()){
  if(!j&&flag('forest'))await win('forestClinic')
  await win('coach'+i)
  await win('gym'+i)
  if(j+1===+arg('stop',0))return
  for(const k of arc[j])await win(k)
  if(j+1===Number(rocketAt))await investigation()
 }
 for(const k of ['coach7','gym7','gate','summit'])await win(k)
 await league()
 const end=await journey()
 assert.equal(end.ending,cfg.group)
 assert.equal(end.done.length,storyline.length)
 assert.equal(end.badges.length,8)
 assert.equal(end.hall.team.length,end.order.length)
 assert.equal(end.hall.name,cfg.trainer)
 await reload('.k-world')
 await checkpoint()
 log('Champion of Kanto',end.ending,end.day,end.badges,stats(end))
 if(flag('postgame')||flag('collect'))await postgame()
 if(flag('collect'))await collect()
})
