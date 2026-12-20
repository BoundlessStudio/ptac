// Open the actual portable file with the network disabled and exercise
// all 45 filter combinations and all eight journey logs under four filters.
import assert from 'node:assert/strict'
import {readFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {assertKanto} from './kanto-text.mjs'
import {journeyBuild} from './kanto-build-id.mjs'
import {species} from '../src/roster.js'
import {landmarks} from '../src/kanto/atlas.js'
import {reviewTrips} from './kanto-review-trips.mjs'
import {pathToFileURL} from 'node:url'
import {chromium,webkit,firefox} from 'playwright'
const preview=process.argv.includes('--preview')
const live=process.argv.includes('--live-report')
assert.ok(!(preview&&live))
const file=live?'LIVE_2.1_CAMPAIGN_REVIEW.html':preview?'.work/kanto/campaign-review.html':'CAMPAIGN_REVIEW.html'
const text=readFileSync(file,'utf8')
const d=JSON.parse(text.split('const data=')[1].split(/\r?\n/)[0])
assert.equal(d.first.length,24)
assert.equal(d.leaders.length,7)
assert.equal(d.journeys.length,8)
assert.equal(new Set(d.journeys.map(j=>j.trainer)).size,8)
assert.equal(new Set(d.journeys.map(j=>j.partner)).size,4)
assert.deepEqual(new Set(d.journeys.map(j=>j.group)),new Set(['League','Research','Rescue']))
for(const j of d.journeys){
 assert.equal(j.pathLog.length,j.battles)
 assert.equal(j.order[0],j.first)
 assert.equal(j.order.at(-1),'Giovanni')
 assert.equal(new Set(j.order).size,8)
 assert.equal(j.pathLog.filter(h=>h[3]==='Defeated').length,j.lost)
 assert.equal(j.pathLog.filter(h=>h[3]==='Escaped').length,j.retreats)
 assert.equal(j.pathLog.filter(h=>h[1]==='League · Lorelei').length,j.attempts)
 assert.equal(j.pathLog.at(-1)[1],'League · Champion')
 assert.equal(j.pathLog.at(-1)[3],'Won')
}
const ember=d.journeys.find(j=>j.trainer==='Ember')
if(live){
 assert.equal(ember.battles,83)
 assert.equal(ember.attempts,1)
 assert.equal(ember.first,'Blaine')
 assert.deepEqual(ember.pathLog.slice(0,4).map(h=>h.slice(1)),[
  ['Cinnabar Island · Cinnabar Gym training',3,'Defeated'],
  ['Wild · Cerulean City',3,'Escaped'],
  ['Cinnabar Island · Cinnabar Gym training',3,'Won'],
  ['Blaine · Cinnabar Gym',3,'Won']
 ])
 const rival=ember.pathLog.filter(h=>h[1]==='Victory Road · One more before Indigo')
 assert.deepEqual(rival.map(h=>h[3]),[...Array(9).fill('Defeated'),'Won'])
 assert.equal(rival[0][2],9)
 assert.equal(rival.at(-1)[2],4)
 assert.deepEqual(d.solo,{total:2880,oak:1364,after24:14,results:[
  {mode:'Unregistered',total:1440,first:758,p90:5,longest:15},
  {mode:'Tracked & Shiny',total:1440,first:758,p90:10,longest:65}
 ]})
 const ivy=d.journeys.find(j=>j.trainer==='Ivy')
 assert.equal(ivy.pathLog.filter(h=>h[1].startsWith('League · ')).length,20)
 assert.equal(ivy.attempts,4)
 const volt=d.journeys.find(j=>j.trainer==='Volt')
 const failed=volt.pathLog.findIndex(h=>/Vermilion Gym$/.test(h[1])&&h[3]==='Defeated')
 assert.ok(failed>=0)
 assert.deepEqual(volt.pathLog.slice(failed+1,failed+4).map(h=>h[1]),Array(3).fill('Wild · Diglett’s Cave'))
 assert.match(volt.pathLog[failed+4][1],/Vermilion Gym$/)
 assert.equal(volt.pathLog[failed+4][3],'Won')
 assert.equal(volt.battles,104)
 assert.equal(volt.attempts,2)
 const quiet=volt.pathLog.filter(h=>h[1].includes('The quiet floor'))
 assert.equal(quiet.length,13)
 assert.equal(quiet.filter(h=>h[3]==='Defeated').length,12)
 assert.deepEqual(quiet.at(-1).slice(-2),[3,'Won'])
}else{
 assert.equal(d.edition,'Combat update')
 assert.equal(d.build,journeyBuild().id,'The current campaign report needs updated simulation evidence')
 assertKanto(JSON.stringify(d),'campaign review')
 assert.deepEqual(d.journeys.map(r=>r.rocketAt),[0,1,2,3,4,5,6,7])
 for(const [i,j] of d.journeys.entries()){
  const trip=reviewTrips[i]
  assert.equal(j.channel,trip.channel)
  assert.ok([j.day,j.day+1].includes(j.pathLog.at(-1)[0]))
  assert.ok(Number.isInteger(j.finalHour)&&j.finalHour>=0&&j.finalHour<24)
  assert.equal(j.pathLog.at(-1)[0],j.day+(j.finalHour>=22?1:0))
  if(preview||process.argv.includes('--verify-record')){
   const {c}=JSON.parse(readFileSync('.work/adventure/'+trip.run+'/stage-finale-start.json','utf8'))
   assert.deepEqual([j.day,j.finalHour],[c.day,c.hour])
  }
  assert.equal(j.trainer,trip.trainer)
  assert.equal(j.group,trip.group)
  const won=label=>j.pathLog.findIndex(row=>row[3]==='Won'&&row[1].endsWith(' · '+label))
  const moon=won('A crate of moonstones'),silph=won('The service lift'),key=won('Who gets the key?')
  assert.ok(moon>=0&&silph>moon&&key>silph)
  const badges=j.pathLog.slice(0,key).filter(r=>r[3]==='Won'&&j.order.some(name=>r[1].startsWith(name+' · ')))
  assert.equal(badges.length,i)
  assert.ok(won('The climb to Indigo')>key)
  assert.ok(won('One more before Indigo')>won('The climb to Indigo'))
 }
 if(!preview)assert.equal(d.collection.trainer,d.journeys[0].trainer)
 assert.equal(ember.first,'Blaine')
 assert.equal(ember.pathLog[0][3],'Defeated')
 const firstBadge=ember.pathLog.findIndex(row=>row[1].startsWith('Blaine ·')&&row[3]==='Won')
 assert.ok(firstBadge>=3)
 assert.ok(ember.pathLog.slice(1,firstBadge).some(row=>row[1]==='Wild · Cerulean City'))
 assert.equal(ember.pathLog[firstBadge-1][3],'Won')
 assert.ok(d.journeys.some(j=>j.finalHour>=22)&&d.journeys.some(j=>j.finalHour<22))
 const hunts=ember.pathLog.slice(1,firstBadge-1)
 assert.ok(hunts.every(h=>h[1]==='Wild · Cerulean City'))
 assert.ok(hunts.some(h=>h[3]==='Escaped')&&hunts.at(-1)[3]==='Won')
 assert.ok(d.firstBadge.firstCatch&&d.firstBadge.lead)
 if(preview||process.argv.includes('--verify-record')){
  const {c}=JSON.parse(readFileSync('.work/adventure/'+reviewTrips[1].run+'/stage-badge.json','utf8'))
  assert.deepEqual(d.firstBadge,{firstCatch:species[c.box.find(m=>m.met?.place==='cerulean').id].name,lead:species[c.box[c.order[0]].id].name})
 }
 assert.equal(d.wild.runs,11448)
 assert.equal(d.solo.total,2880)
 assert.equal(d.solo.oak,d.solo.total-d.solo.results.reduce((n,r)=>n+r.first,0))
 assert.equal(d.solo.results.length,2)
 assert.ok(d.solo.results.every(r=>r.total===1440&&r.p90>0&&r.longest>=r.p90))
 assert.equal(d.adapt.length,d.report.replanned)
 const sources=new Set(['PC',...Object.values(landmarks).map(p=>p.name)])
 for(const r of d.adapt)for(const [partner,move,where]of r.changes)assert.ok(partner&&move&&sources.has(where),'Bad source '+where)
 if(preview||process.argv.includes('--verify-record')){
  const raw=JSON.parse(readFileSync('.work/kanto/itineraries/summary.json','utf8'))
  const trips=raw.summary.filter(p=>p.plan)
  assert.deepEqual(d.adapt.map(r=>r.changes.map(t=>t[2])),trips.map(r=>r.plan.study.map(s=>s.from==='PC'?'PC':landmarks[s.from].name)))
 }
 assert.ok(d.adapt.every(r=>r.original===18&&r.retry>=4))
 assert.equal(d.hunt.trials,160)
 assert.equal(d.hunt.report.length,6)
 for(const mode of ['Tracked & Shiny','All Wild']){
  const [standard,grass,review]=d.hunt.report.filter(r=>r.autoCatch===mode)
  assert.equal(review.policy,'Review')
  assert.ok(standard.first<review.first&&review.first<=grass.first)
  assert.equal(review.secured,160)
 }
 assert.equal(new Set(d.journeys.map(j=>j.first)).size,7)
 assert.ok(d.journeys.every(j=>!j.channel.includes('Live')))
 assert.doesNotMatch(text,/Fang bead|Iron band|fresh public game|Nine losses on Victory Road/)
}
assert.equal(d.summit.trials,256)
assert.equal(d.summit.battles,6912)
assert.equal(d.summit.rows.length,3)
if(live){
 assert.equal(d.summit.turns,211029)
 assert.deepEqual(d.summit.rows[1].leads,[[46,20],[28,23],[42,18]])
 assert.deepEqual(d.summit.rows.map(r=>r.additions),[[236,256,256],[61,175,206],[24,133,193]])
}else{
 assert.equal(d.summit.level,42)
 assert.ok(d.summit.turns>d.summit.battles)
 assert.ok(d.summit.rows.some(r=>r.additions[2]>r.additions[0]))
}
for(const {leads,additions} of d.summit.rows){
 assert.equal(leads.length,3)
 assert.ok(leads.every(pair=>pair.length===2))
 assert.equal(additions.length,3)
 assert.ok([...leads.flat(),...additions].every(n=>Number.isInteger(n)&&n>=0&&n<=256))
}
assert.equal(d.tower.trials,256)
assert.equal(d.tower.battles,6144)
if(live){
 assert.equal(d.tower.turns,114972)
 assert.deepEqual(d.tower.rows[1].map(m=>m.slice(0,2)),[[53,136],[53,148],[82,135],[82,135]])
}else{
 assert.ok(d.tower.turns>d.tower.battles)
 assert.ok(d.tower.rows.some(row=>row[0][2]>0))
}
for(const row of d.tower.rows)for(const [a,b,gain,loss] of row){
 assert.equal(a+gain-loss,b)
 assert.ok(gain<=b&&loss<=a&&gain+loss<=256)
}
if(live){
 assert.deepEqual(d.retry.blaine.byOuting,[9,4,4,2])
 assert.equal(d.retry.blaine.teams+d.fire.clear,d.fire.trials)
 assert.equal(d.retry.blaine.rematches,38)
 assert.deepEqual(d.retry.surge.caught,[1,2])
 assert.equal(d.retry.surge.teams+d.surge.found,d.surge.trials)
 assert.equal(d.retry.surge.rematches,3)
}else{
 for(const [r,left] of [[d.retry.blaine,d.fire.trials-d.fire.clear],[d.retry.surge,d.surge.trials-d.surge.found]]){
  assert.equal(r.teams,left)
  assert.equal(r.byOuting.reduce((a,b)=>a+b,0),r.teams)
  assert.ok(r.rematches>=r.teams&&r.byOuting.length<=8)
 }
 assert.equal(d.retry.surge.caught.length,d.surge.missed)
}
assert.equal(d.gates.combinations,2187)
assert.equal(d.gates.states*33,d.gates.legalChoices+d.gates.checkedLocks)
assert.equal(d.gates.recoveryTrips,756)
assert.equal(d.gates.reloads,99792)
assert.ok(!text.includes('ptac-kanto-3-1')&&!text.includes('ptac-kanto-2-1')&&!text.includes('storageState')&&!text.includes('localStorage'))
assert.equal(d.preview,preview)
if(!preview){
 assert.equal(d.collection.ownedAtSomePoint,151)
 assert.equal(d.totals.titles,60480)
 assert.deepEqual(d,JSON.parse(readFileSync('preview/kanto/verification/'+(live?'LIVE_2.1_':'')+'campaign-review.json')))
 const all=JSON.parse(readFileSync(live?'LIVE_2.1_BALANCE.html':'KANTO_BALANCE.html','utf8').split('const data=')[1].split(/\r?\n/)[0])
 assert.equal(d.indigo.length,12)
 for(const [mode,difficulty] of d.difficulties.entries())for(const [id] of d.starters){
  const runs=all.runs.filter(r=>r.difficulty===difficulty&&r.starter===id)
  assert.equal(runs.length,7)
  const group=d.indigo.find(g=>g.mode===mode&&g.id===id)
  assert.equal(group.entries,runs.reduce((n,r)=>n+r.leagueAttempts,0))
  const points=[0,1,2,3,4].map(i=>{
   const pos=all.encounters.findIndex(([key])=>key==='league'+i)
   return [0,1].map(k=>runs.reduce((n,r)=>n+r.pairs[pos][k],0))
  })
  assert.deepEqual(group.ends,[...points.map(v=>v[1]),5040])
  assert.equal(group.entries,group.ends.reduce((n,v)=>n+v,0))
  assert.equal(group.battles,points.reduce((n,[fights])=>n+fights,0))
 }
 for(const p of d.pressure){
  const pos=all.encounters.findIndex(([key])=>key===p.key)
  for(const [i,label] of d.difficulties.entries()){
   const runs=all.runs.filter(r=>r.difficulty===label)
   assert.equal(runs.length,28)
   assert.deepEqual(p.points[i],[1,0].map(col=>runs.reduce((s,r)=>s+r.pairs[pos][col],0)))
  }
 }
}
const out='.work/kanto/review-checks'
mkdirSync(out,{recursive:true})
const big=process.argv.includes('--all')
for(const engine of big?[chromium,webkit,firefox]:[chromium]){
 const browser=await engine.launch(engine===chromium?{channel:process.env.BROWSER||'chrome'}:{})
 const errors=[]
 try{
  const page=await browser.newPage({offline:engine!==webkit,hasTouch:true,viewport:{width:1440,height:900}})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',req=>{if(/^http/.test(req.url()))errors.push(req.url())})
  // On Windows WebKit's offline flag also blocks file: URLs. Block
  // every network request independently and fail on any external request.
  await page.route(/^https?:/,route=>route.abort('internetdisconnected'))
  await page.goto(pathToFileURL(resolve(file)).href)
  if(live){
   assert.match(await page.locator('#rain-retry').innerText(),/19 saves.*within 4 more outings.*9 won/)
   assert.match(await page.locator('#dig-retry').innerText(),/outings 9 and 10/)
  }else{
   assert.ok((await page.locator('#rain-retry').innerText()).includes(d.retry.blaine.teams+' saves'))
   assert.ok((await page.locator('#dig-retry').innerText()).includes(d.retry.surge.teams+' teams'))
   assert.equal(await page.locator('#voltorb-level').textContent(),String(d.summit.level))
   const badge=ember.pathLog.findIndex(h=>h[1].startsWith('Blaine ·')&&h[3]==='Won')
   const hunts=ember.pathLog.slice(0,badge).filter(h=>h[1].startsWith('Wild · ')).length
   const path=await page.locator('#ember-path').textContent()
   assert.ok(path.includes('first catch was '+d.firstBadge.firstCatch+'. After '+hunts+' wild outings, '+d.firstBadge.lead+' led'))
   assert.ok(path.includes('in '+ember.pathLog[badge-1][2]+' rounds and beat Blaine in '+ember.pathLog[badge][2]+'.'))
   assert.ok((await page.locator('img[src][alt*="over the lava"]').getAttribute('alt')).startsWith(d.firstBadge.lead+' and Pidgey'))
   if(d.adapt.some(p=>p.changes.some(c=>c[2]==='PC')))assert.match(await page.locator('#replan').textContent(),/from the PC/)
   const numbers=id=>page.locator(id).evaluate(el=>el.textContent.match(/\d+/g).map(Number))
   assert.deepEqual(await numbers('#dig-pair'),[d.hunt.trials,d.hunt.report[0].first,d.hunt.report[2].first])
   assert.ok(!(await page.locator('body').textContent()).includes('NaN'))
   assert.ok(await page.locator('#checks summary').count())
  }
  assert.equal(await page.locator('#journeys tr').count(),d.journeys.length)
  assert.equal(await page.locator('#general button').count(),8)
  assert.equal(await page.locator('#ember button').count(),4)
  assert.equal(await page.locator('#solo button').count(),4)
  if(!preview){
   const fmt=n=>n.toLocaleString('en-US')
   const labels=d.pressure.flatMap(f=>f.points.map(([losses,games])=>fmt(losses)+' of '+fmt(games)))
   assert.deepEqual(await page.locator('#fightRows small').allTextContents(),labels)
   await page.evaluate(()=>{location.hash='indigo'})
   await page.locator('#indigo[open]').waitFor()
   for(const mode of [2,0,1])for(const id of [1,4,7,25,0]){
    await page.selectOption('#leagueMode',String(mode))
    await page.selectOption('#leagueStarter',String(id))
    const rows=d.indigo.filter(g=>g.mode===mode&&(!id||g.id===id))
    const ends=[0,1,2,3,4,5].map(i=>rows.reduce((n,r)=>n+r.ends[i],0))
    const battles=rows.reduce((n,r)=>n+r.battles,0),titles=ends[5]
    const runs=ends.reduce((n,v)=>n+v,0)
    assert.deepEqual(await page.locator('#leagueRows td:nth-child(3)').allTextContents(),ends.map(fmt))
    const widths=await page.locator('#leagueRows i').evaluateAll(nodes=>nodes.map(el=>parseFloat(el.style.width)))
    assert.equal(widths.length,6)
    for(const [i,p] of widths.entries())assert.ok(Math.abs(p-100*ends[i]/runs)<.001)
    const result=await page.locator('#leagueCost').textContent()
    assert.ok(result.startsWith((battles/titles).toFixed(1)+' fights per title.'))
    for(const n of [runs,battles,titles,runs-titles])assert.ok(result.includes(fmt(n)))
   }
   await page.locator('#indigo summary').focus()
   await page.keyboard.press('Space')
   await page.locator('#leagueMode').waitFor({state:'hidden'})
   await page.locator('#indigo summary').tap()
   await page.locator('#leagueMode').waitFor()
  }
  await page.evaluate(()=>{location.hash='solo'})
  await page.locator('#solo[open]').waitFor()
  await page.locator('#solo summary').click()
  await page.evaluate(()=>{location.hash='ember'})
  await page.locator('#ember[open]').waitFor()
  await page.locator('#ember summary').click()
  await page.evaluate(()=>{location.hash='first'})
  const pathText=await page.locator('#solo-path').textContent()
  const trailText=await page.locator('#solo-trail').textContent()
  if(live){
   assert.match(pathText,/2,880.*1,364/)
   assert.match(trailText,/5 outings.*10 outings.*14 runs.*Farfetch’d/)
  }else{
   assert.deepEqual(pathText.match(/[0-9,]+/g).filter(v=>/\d/.test(v)).map(v=>Number(v.replaceAll(',',''))),[d.solo.total,d.solo.oak])
   assert.match(trailText,new RegExp(d.solo.results[0].p90+' outings.*'+d.solo.results[1].p90+' outings.*'+d.solo.after24+' runs.*Farfetch’d'))
  }
  for(const mode of [0,2,1]){
   await page.selectOption('#summitMode',String(mode))
   const summit=d.summit.rows[mode]
   assert.deepEqual(await page.locator('#gearRows td').allTextContents(),summit.leads.flat().map(String))
   const detail=await page.locator('#sixthDelta').textContent()
   assert.deepEqual(detail.match(/\d+/g).map(Number),[summit.additions[0],256,...summit.additions.slice(1)])
   await page.selectOption('#quietMode',String(mode))
   assert.deepEqual(await page.locator('#towerRows td').allTextContents(),d.tower.rows[mode].flatMap(r=>r.slice(0,2).map(n=>n+' / 256')))
   assert.ok((await page.locator('#quietDelta').innerText()).includes(d.tower.rows[mode][0][2]+' defeats'))
  }
  await page.locator('#summitShot').tap()
  await page.locator('dialog[open]').waitFor()
  assert.match(await page.locator('#screen').getAttribute('alt'),live?/Power Gem/:/Victory Road/)
  await page.keyboard.press('Escape')
  await page.locator('dialog').waitFor({state:'hidden'})
  await page.locator('#towerShot').tap()
  await page.locator('dialog[open]').waitFor()
  assert.match(await page.locator('#screen').getAttribute('alt'),live?/Route 9/:/Pokémon Tower/)
  await page.keyboard.press('Escape')
  await page.locator('dialog').waitFor({state:'hidden'})
  for(const j of d.journeys){
   await page.selectOption('#runner',j.trainer)
   assert.equal(await page.locator('#tripOrder').innerText(),j.order.join(' → '))
   if(!live){
    const summary=await page.locator('#tripStats').innerText()
    assert.ok(summary.includes('Silph Co. with '+j.rocketAt+' Badge'))
    assert.ok(summary.includes('Hall of Fame on day '+j.day+'.'))
    assert.equal(summary.includes('after midnight on day '+(j.day+1)+'.'),j.pathLog.at(-1)[0]!==j.day)
   }
   for(const scope of ['all','losses','wild','league']){
    await page.selectOption('#tripScope',scope)
    const expected=j.pathLog.map(([day,name,n,outcome],i)=>['Day '+day,'#'+(i+1)+name,n+' round'+(n===1?'':'s'),outcome])
     .filter(r=>scope==='all'||(scope==='losses'?r[3]==='Defeated':r[1].includes(scope==='wild'?'Wild · ':'League · ')))
    const actual=await page.locator('#tripLog li').evaluateAll(rows=>rows.map(row=>Array.from(row.children,c=>c.textContent)))
    assert.deepEqual(actual,expected)
    assert.ok((await page.locator('#tripStats').textContent()).includes('Showing '+expected.length+' of '+j.battles))
   }
  }
  await page.selectOption('#runner',live?'Ivy':d.journeys.toSorted((a,b)=>b.lost-a.lost)[0].trainer)
  await page.selectOption('#tripScope',live?'losses':'all')
  await page.locator('#tripLog').focus()
  await page.keyboard.press('End')
  await page.waitForFunction(()=>document.querySelector('#tripLog').scrollTop>0)
  await page.selectOption('#tripScope',live?'all':'losses')
  assert.equal(await page.locator('#tripLog').evaluate(n=>n.scrollTop),0)
  assert.equal(await page.locator('#matrix tr').count(),7)
  assert.equal(await page.locator('#numbers strong').nth(2).textContent(),'16,128')
  assert.ok(await page.evaluate(()=>Array.from(document.querySelectorAll('body img:not(dialog img)')).every(img=>img.complete&&img.naturalWidth)))
  const checks=await page.evaluate(()=>{
   let n=0
   for(const mode of [0,1,2])for(const id of [0,1,4,7,25])for(const pick of [0,19,69]){
    for(const [k,x]of [['difficulty',mode],['starter',id],['pick',pick]]){
     const s=document.getElementById(k)
     s.value=x
     s.dispatchEvent(new Event('change'))
    }
    for(const [i,line]of Array.from(document.querySelectorAll('#matrix tr')).entries()){
     const selected=data.first.filter(r=>r.difficulty===mode&&(!id||id===r.id)&&(!pick||pick===r.pick))
     for(const [j,td]of Array.from(line.querySelectorAll('td')).entries()){
      const yes=selected.reduce((n,r)=>n+r.gyms[i][j][2],0)
      if(td.textContent!==yes+' / '+(32*selected.length))return [i,j,td.textContent,yes]
     }
     line.querySelector('button').click()
     const focus=document.getElementById('focus')
     if(!focus.textContent.includes(data.leaders[i])||!focus.textContent.includes(data.difficulties[mode]))return 'Missing drilldown'
     n++
    }
   }
   return n
  })
  assert.equal(checks,315)
  await page.locator('#reset').focus()
  await page.keyboard.press('Enter')
  assert.equal(await page.locator('#matrix button[aria-pressed=true]').innerText(),'Blaine')
  let layouts=0
  for(const [width,height]of [[1440,900],[900,700],[844,390],[667,375],[568,320],[390,844],[320,568]]){
   await page.setViewportSize({width,height})
   await page.evaluate(()=>{scrollTo(0,0);for(const el of document.querySelectorAll('details'))el.open=true})
   await page.waitForTimeout(70)
   if(!preview){
    const bar=await page.locator('#leagueRows .track').first().boundingBox()
    assert.ok(bar.width>60&&bar.height>=5,engine.name()+' · League chart at '+width)
    assert.doesNotMatch(await page.locator('#pressure').innerText(),/NaN|undefined|Infinity/)
   }
   if(engine===chromium&&[320,390,844,1440].includes(width)){
    await page.screenshot({path:out+'/summary-'+width+'.png'})
    if(!preview)await page.locator('#pressure').screenshot({path:out+'/league-'+width+'.png'})
    await page.locator('#summit').screenshot({path:out+'/summit-'+width+'.png'})
    await page.locator('#quiet').screenshot({path:out+'/tower-'+width+'.png'})
    await page.locator('.trip').screenshot({path:out+'/path-'+width+'.png'})
    await page.locator('section#first .panel').screenshot({path:out+'/matrix-'+width+'.png'})
   }
   const guide=page.locator('#solo button').nth(layouts%4)
   await guide.tap()
   await page.locator('dialog[open]').waitFor()
   await page.locator('#screen').evaluate(img=>img.decode())
   assert.equal(await page.locator('#screen').getAttribute('alt'),await guide.locator('img').getAttribute('alt'))
   await page.keyboard.press('Escape')
   await page.locator('dialog').waitFor({state:'hidden'})
   const example=page.locator('#ember summary')
   assert.ok(await page.locator('#ember').evaluate(el=>el.open))
   await example.tap()
   assert.ok(await page.locator('#ember button').first().isHidden())
   await example.tap()
   const shot=page.locator('#ember button').nth(layouts%4)
   await shot.focus()
   await page.keyboard.press('Enter')
   await page.locator('dialog[open]').waitFor()
   await page.locator('#screen').evaluate(img=>img.decode())
   assert.equal(await page.locator('#screen').getAttribute('alt'),await shot.locator('img').getAttribute('alt'))
   await page.keyboard.press('Escape')
   await page.locator('dialog').waitFor({state:'hidden'})
   assert.ok(await shot.evaluate(el=>document.activeElement===el))
   const overflow=await page.locator('html,body,main,section,th,td,.panel,aside,button,label,summary,h1,h2,.numbers>div,#tripLog li,#tripOrder,#tripStats').evaluateAll(nodes=>nodes.filter(n=>n.clientWidth>0&&n.scrollWidth>n.clientWidth+1&&!n.closest('.runs thead')).map(n=>[n.tagName,n.clientWidth,n.scrollWidth,n.textContent.slice(0,35)]))
   assert.deepEqual(overflow,[],engine.name()+' '+width+' · '+JSON.stringify(overflow))
   await example.tap()
   const view=page.locator('#general button').nth((layouts+1)%8)
   await view.tap()
   await page.locator('dialog[open]').waitFor()
   assert.ok(await page.locator('#screen').evaluate(n=>!!n.naturalWidth))
   await page.keyboard.press('Escape')
   await page.locator('dialog').waitFor({state:'hidden'})
   const btn=page.locator('#matrix button').nth(2)
   await btn.focus()
   await page.keyboard.press('Space')
   await page.waitForFunction(()=>document.getElementById('focus').innerText.includes('Lt. Surge'))
   await page.locator('#reset').tap()
   layouts++
  }
  if(engine===chromium){
   await page.addScriptTag({path:resolve('node_modules/axe-core/axe.min.js')})
   for(const size of [{width:390,height:844},{width:1440,height:900}]){
    await page.setViewportSize(size)
    const issues=await page.evaluate(async()=>(await window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>[v.id,v.nodes[0]?.target,v.nodes[0]?.failureSummary]))
    assert.deepEqual(issues,[])
   }
  }
  assert.deepEqual(errors,[])
  console.log(engine.name(),checks,'breakdowns',layouts,'offline layouts, keyboard, touch, opening and closing screenshots OK')
 }finally{await browser.close()}
}
