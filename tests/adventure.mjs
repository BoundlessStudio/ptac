// Play an earned campaign through the browser. Use only player controls,
// including the game's own Auto battle switch. No fixtures or window.game.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {chromium} from 'playwright'
import {preview} from '../tools/server.mjs'
const arg=(key,def)=>process.argv.find(a=>a.startsWith('--'+key+'='))?.slice(key.length+3)??def
const mobile=process.argv.includes('--mobile'),wide=process.argv.includes('--landscape')
const trial=arg('run','adventure')
if(!/^[A-Za-z0-9_-]+$/.test(trial))throw Error('Choose a simple report name')
const out=resolve('.work/adventure',trial)
mkdirSync(out,{recursive:true})
const resume=process.argv.includes('--resume'),berries=process.argv.includes('--berries')
const file=join(out,'checkpoint.json')
const saved=resume?JSON.parse(readFileSync(file,'utf8')):null
const source=arg('url','')
// A release candidate can differ from the previously exported site.
const server=source?null:await preview(process.argv.includes('--working')?undefined:resolve('sites/legends-of-the-wild/dist'))
const url=source||'http://127.0.0.1:'+server.address().port+'/'
const origin=new URL(url).origin
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
const state=saved?.state
if(state)for(const entry of state.origins)entry.origin=origin
const context=await browser.newContext({
 viewport:mobile?(wide?{width:844,height:390}:{width:412,height:892}):{width:1366,height:768},storageState:state,
 reducedMotion:process.argv.includes('--motion')?'no-preference':'reduce',
 isMobile:mobile,hasTouch:mobile,acceptDownloads:true
})
const page=await context.newPage(),errors=[]
const c=key=>page.locator('[data-act="'+key+'"]:visible').last()
const has=key=>c(key).isVisible()
const click=async el=>mobile?el.tap():el.click()
const cmd=async key=>click(c(key))
const first=prefix=>page.locator('[data-act^="'+prefix+'"]:visible:not(:disabled)').first()
const choose=async prefix=>click(first(prefix))
const id=node=>node.getAttribute('data-act')
const shot=async name=>{
 await page.waitForTimeout(190)
 await page.screenshot({path:join(out,name+'.png')})
}
const text=async selector=>(await page.locator(selector).last().innerText()).replace(/\s+/g,' ').trim()
const ready=(selector,timeout=38000)=>page.locator(selector).first().waitFor({state:'visible',timeout})
const isWorld=()=>ready('.main-quest')
const log=(...args)=>console.log(new Date().toISOString().slice(11,19),...args)
const cfg=saved?.cfg||{trainer:arg('trainer','River'),partner:+arg('first','25'),speed:arg('speed','2.5'),difficulty:arg('difficulty','Standard'),faction:arg('faction','Commons'),mobile,wide,audio:process.argv.includes('--audio')}
const history=saved?.history||[]
let chapter=saved?.chapter??0,retry=saved?.retry??0
const checkpoint=async()=>{
 const state=await context.storageState()
 writeFileSync(file,JSON.stringify({cfg,chapter,retry,history,state}))
}
page.setDefaultTimeout(18000)
page.on('pageerror',e=>{log('Page error',e.message);errors.push(e.message)})
page.on('response',r=>{
 const u=new URL(r.url())
 if(u.origin===origin&&r.status()>=400&&u.pathname.startsWith('/assets/'))errors.push([r.status(),u.pathname])
})
async function begin(){
 await page.goto(url)
 if(resume){
  await cmd('continueSlot:1');await isWorld()
  return
 }
 if(cfg.audio)await cmd('titleSound')
 await cmd('firstGame');await cmd('partnerPick:'+cfg.partner)
 await page.locator('#trainerName').fill(cfg.trainer)
 await cmd('beginJourney');await cmd('storySkip');await cmd('skipLesson')
 await ready('.dock')
 await cmd('menu');await cmd('settings')
 if(cfg.audio){
  assert.match(await c('switch:sound').innerText(),/On/i)
  assert.match(await c('switch:autoCries').innerText(),/On/i)
 }
 await page.locator('[data-opt="speed"]').selectOption(cfg.speed)
 await page.locator('[data-opt="difficulty"]').selectOption(cfg.difficulty)
 await cmd('back');await cmd('close')
 await cmd('capture');await cmd('aim:Ultra Ball')
 if(!await has('aimAt:7')){
  await cmd('compare');await cmd('compareUnit:7')
  await shot('00-walk-and-throw');await cmd('takePosition')
  await ready('[data-act="confirm"]')
 }else await cmd('aimAt:7')
 assert.match(await text('#float'),/Eevee/)
 await shot('00-first-throw')
 await cmd('confirm')
 // Crossing the bridge before throwing can expose the lead to a KO
 // while the other side reacts. Use the real paused replacement UI.
 const next='.dock [data-act="skills"]:enabled,.dock [data-act="move"]:enabled,[data-act^="replacePick:"]:visible,[data-act="review"]:visible,[data-act="retry"]:visible'
 await ready(next)
 for(let i=0;i<6&&await first('replacePick:').isVisible();i++){
  await shot('00-replacement-'+i)
  await choose('replacePick:')
  await choose('sendNext:')
  await ready(next)
 }
 await page.waitForTimeout(250)
}
// An optional trainer strategy for a difficult rematch. Buy and equip
// consumables through the Mart and Bag. Never write to the party or wallet.
async function equipBerries(next){
 const berry='Sitrus Berry'
 await cmd('shop');await cmd('shop:Held items')
 let count=0
 while(count<6&&await c('buy:'+berry).isEnabled()){
  await cmd('buy:'+berry)
  count++
 }
 await cmd('bagView:Held items')
 const equipped=new Set()
 while(equipped.size<count&&await has('bagTargets:give:'+berry)){
  await cmd('bagTargets:give:'+berry)
  await ready('.recipient')
  const choices=await page.locator('.recipient:enabled').evaluateAll(els=>els.map(e=>e.dataset.act))
  const target=choices.find(a=>!equipped.has(a))
  if(!target){await cmd('bagView:Held items');break}
  await cmd(target);equipped.add(target)
  await ready('[data-act="bagView:Held items"]')
 }
 log('Held items before chapter',next+1,berry,'purchased',count,'equipped',equipped.size)
 await cmd('world');await isWorld()
}
async function map(next){
 await isWorld()
 const travel=page.locator('.main-quest[data-act^="region:"]')
 if(await travel.isVisible()){
  await click(travel);await choose('travel:')
  await ready('.main-quest,[data-act="deploy"]')
  // An optional wild encounter may open. Continue on to the next town.
  if(await has('deploy'))await cmd('world')
  await isWorld()
 }
 if(next%4===0&&!retry)await shot(String(next).padStart(2,'0')+'-town')
 await cmd('centre')
 if(await c('healParty').isEnabled())await cmd('healParty')
 assert.equal(await c('healParty').isEnabled(),false)
 await cmd('world');await isWorld()
 if(berries&&(retry===2||resume&&saved.chapter===next&&retry===saved.retry&&retry>=2))await equipBerries(next)
 const main=page.locator('.main-quest')
 assert.equal(await id(main),'brief:main:'+next)
 const title=await text('.main-quest')
 await click(main);await ready('[data-act="deploy"]')
 if(next===4&&!retry&&await page.locator('.meet-traveler').isVisible())await shot('04-rescue-brief')
 if(next%4===3||next===30||retry){
  await cmd('matchups');await ready('.match-row')
  if(!retry)await shot(String(next).padStart(2,'0')+'-matchups')
  const given=new Set()
  for(let i=0;i<6&&await has('reminders');i++){
   await cmd('reminders');await ready('[data-act="reminderBack"]')
   const choices=await page.locator('[data-act^="compareKnown:"]').evaluateAll(els=>els.map(el=>el.dataset.act))
   const pick=choices.find(key=>!given.has(key))
   if(!pick){await cmd('reminderBack');break}
   given.add(pick);await cmd(pick);await cmd('stageMove')
   await ready('.match-row')
  }
  const leads=page.locator('.match-row.leading')
  const total=await page.locator('.match-row').count(),start=await leads.count()
  if(retry&&total>start){
   await cmd('orderPick:0')
   await cmd('orderPick:'+(start+(retry-1)%(total-start)))
  }
  await cmd('orderSave');await ready('[data-act="deploy"]')
 }
 log('Entering',next+1,title,'attempt',retry+1)
 await cmd('deploy')
 await ready('[data-act="enterBattle"]:visible,[data-act="auto"]:visible')
 if(await has('enterBattle')){
  if(next%4===1)await shot(String(next).padStart(2,'0')+'-scene')
  await cmd('enterBattle')
 }
}
async function battle(n){
 await ready('[data-act="auto"]:visible,[data-act="review"]:visible,[data-act="retry"]:visible',60000)
 if(await has('auto')){
  if((n%4===3||n===30||n===4||n===9||n===22)&&!retry)await shot(String(n).padStart(2,'0')+'-battle')
  await cmd('auto')
  await ready('[data-act="approveAuto"],[data-act="review"],[data-act="retry"]',235000)
  if(await has('approveAuto'))await cmd('approveAuto')
 }
 await ready('[data-act="review"],[data-act="retry"]',235000)
 const won=await has('review')
 const result=await text('.result')
 const record={chapter:n+1,attempt:retry+1,won,result,training:[],evolutions:[]}
 history.push(record)
 log(won?'Won':'Lost',n+1,result.slice(0,116))
 if(!won||n%4===3||n===30||!n)await shot(String(n).padStart(2,'0')+'-result-'+retry)
 if(!won){
  await cmd('leave');await isWorld()
  return false
 }
 if(n%4===3||n===30){
  const coins=await text('.prizes')
  await page.reload();await cmd('continueSlot:1');await ready('[data-act="review"]')
  assert.equal(await text('.prizes'),coins)
 }
 for(let turns=0;turns<8&&await first('newTraining:').isVisible();turns++){
  const key=await id(first('newTraining:'))
  await cmd(key)
  await ready('[data-act="result"]')
  let taken=0
  while(taken<4&&await first('learn:').isVisible()){
   const option=await id(first('learn:'))
   await cmd(option);record.training.push([key,option]);taken++
  }
  await cmd('result')
  if(!taken)break
 }
 for(let i=0;i<6&&await first('newEvolution:').isVisible();i++){
  const key=await id(first('newEvolution:'))
  const label=await first('newEvolution:').innerText()
  await cmd(key)
  await choose('evolveYes:')
  await ready('[data-act="result"]')
  await page.waitForTimeout(560)
  await shot('evolution-'+n+'-'+i)
  record.evolutions.push([key,label])
  await cmd('result')
 }
 await cmd('review')
 if(n===31){await ready('.epilogue');return true}
 await ready('.main-quest,.speech,.decisions')
 if(await page.locator('.decisions').isVisible())await cmd('decide:'+n+':'+cfg.faction)
 if(await page.locator('.speech').isVisible())await cmd('world')
 await isWorld()
 return true
}
async function finish(){
 const end=await text('.epilogue')
 assert.match(end,/8 badges/)
 await shot('ending')
 await cmd('hall');await ready('.dialog-body')
 await page.waitForTimeout(350)
 await shot('hall')
 await page.keyboard.press('Escape')
 if(!await page.locator('.main-quest').isVisible())await cmd('world')
 await isWorld()
 await cmd('menu');await cmd('saveMenu')
 const download=page.waitForEvent('download');await cmd('export:1')
 const filename=join(out,'champion.json');await (await download).saveAs(filename)
 const data=JSON.parse(readFileSync(filename,'utf8'))
 assert.equal(data.c.done.length,32)
 assert.equal(data.c.ending,cfg.faction)
 assert.equal(data.c.badges.length,8)
 assert.ok(data.c.hall.team.length>=4&&data.c.hall.team.length<=6)
 assert.equal(data.c.trainer.name,cfg.trainer)
 assert.deepEqual(errors,[])
 const summary={cfg,berries,wins:history.filter(h=>h.won).length,losses:history.filter(h=>!h.won).length,evolutions:history.flatMap(h=>h.evolutions).length,training:history.flatMap(h=>h.training).length,team:data.c.hall.team.map(m=>[m.id,m.level]),caught:data.c.caught.length,end}
 writeFileSync(join(out,'report.json'),JSON.stringify({summary,history},null,2))
 log('Campaign complete',JSON.stringify(summary))
}
try{
 log(resume?'Resuming':'Starting',trial,JSON.stringify(cfg))
 await begin()
 while(chapter<32){
  // Keep the original attempt counter and losses when resuming with
  // the new item strategy. Each strategy has a bounded attempt budget.
  const previous=resume&&berries&&saved.chapter===chapter?saved.retry:0
  assert.ok(retry-previous<9,'Too many attempts at chapter '+(chapter+1))
  if(chapter>0||retry)await map(chapter)
  const win=await battle(chapter)
  if(win){chapter++;retry=0}else retry++
  assert.deepEqual(errors,[])
  if(chapter===32){await finish();break}
  await checkpoint()
  if(chapter>=+arg('stop','32'))break
 }
}catch(e){
 log('Screen',chapter+1,(await text('body').catch(()=>'-')).slice(-510))
 await shot('error-'+chapter).catch(()=>{})
 throw e
}finally{
 await browser.close()
 if(server)await new Promise(resolve=>server.close(resolve))
}
