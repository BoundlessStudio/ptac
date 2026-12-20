// Move a local backup through real download and file chooser controls.
// Every hop uses a fresh profile. Only the downloaded file crosses origins.
import assert from 'node:assert/strict'
import {mkdirSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium,firefox,webkit} from 'playwright'
import {preview} from '../tools/server.mjs'
import {validSave} from '../src/saves.js'
import {prepareExpedition} from '../src/campaign.js'
import {postgame} from './kanto-fixtures.mjs'
import {save} from './kanto-path.mjs'

const option=k=>process.argv.find(v=>v.startsWith('--'+k+'='))?.slice(k.length+3)
const selected=option('journey')
const tower=process.argv.includes('--tower')
const flagFromPublished=process.argv.includes('--from-update41')
const milestones=process.argv.includes('--milestones')||!!option('stages')||tower
const all=process.argv.includes('--all')
const packaged=process.argv.includes('--distribution')
const base=resolve('.work/kanto')
mkdirSync(base,{recursive:true})
const dir=mkdtempSync(join(base,'portable-'))
const read=f=>JSON.parse(readFileSync(f,'utf8'))
const runs=[]
if(selected)assert.match(selected,/^[a-zA-Z0-9_-]+$/)
if(milestones){
 assert.ok(selected,'Record the run first with tests/adventure.mjs --milestones --run=NAME and pass --journey=NAME.')
 const climb=['draft','ready','guardian','victory','recruit','supply','comparison','rest','prize','paid','back']
 const ids=option('stages')?.split(',')||(tower?climb:null)||['rival','pidgey','relay','viridian','wild','badge','fossils','boardroom','takeover','earth','puzzle-victory','league','championship','champion']
 for(const id of ids){
  assert.match(id,/^[a-z0-9-]+$/)
  const file=join('.work/adventure',selected,'stage-'+id+'.json')
  const original=read(file)
  assert.ok(validSave(original),id)
  if(tower){
   if(id==='draft')assert.equal(original.towerDraft.picks.length,1)
   if(id==='ready')assert.ok(original.towerDraft.preview)
   if(id==='back')assert.ok(original.ctx.side!=null&&!original.resume)
   if(!['draft','ready','back'].includes(id)){
    assert.equal(original.ctx.kind,'tower')
    assert.ok(original.resume?.ctx.side!=null)
   }
   if(id==='paid')assert.ok(original.c.towerEntry.closed)
  }
  runs.push({id,file,original})
 }
}else{
 const file=join(dir,'start.json')
 if(selected){
  const state=read(join('.work/adventure',selected,'checkpoint.json')).state
  writeFileSync(file,state.origins[0].localStorage.find(v=>v.name==='ptac-kanto-3-1').value)
 }else{
  const c=postgame()
  prepareExpedition(c)
  writeFileSync(file,JSON.stringify(save(c)))
 }
 const original=read(file)
 assert.ok(original.home&&original.c.ending&&validSave(original),'Pass a settled Champion save')
 runs.push({id:'complete',file,original})
}

const offline=pathToFileURL(packaged?join(base,'packaged','index.html'):resolve('index.html')).href
const host=await preview(packaged?join(base,'candidate','dist'):undefined)
const site='http://127.0.0.1:'+host.address().port+'/'
const devices=[
 [chromium,offline,1280,800,1],
 ...(all?[[firefox,site,1440,900,3],[webkit,site,390,844,2]]:[]),
 [chromium,site,844,390,3],
 [chromium,offline,1280,800,2]
]

function readyPrompt(d){
 if(d.towerDraft)return d.towerDraft.preview?'[data-act="startRound"]':'[data-act="twReview"]'
 if(d.ctx?.kind==='tower'&&d.b?.reward?.atCamp){
  const r=d.b.reward.next
  const button={recruit:r.comparing?'twReplace':'twSkip',supply:'twCollect',ready:'startRound',prize:'twReviewPrize',claimed:'finishMode'}[r.phase]
  assert.ok(button,'Unexpected Tower checkpoint '+r.phase)
  return '[data-act="'+button+'"]'
 }
 if(d.home)return d.c.league?'[data-act="leagueNext"]':d.c.puzzle?'.k-board':'.k-world'
 if(d.b.end)return '.result'
 if(d.b.replacement)return '.next-partner'
 if(d.ctx.intro&&!d.ctx.read)return '.cutscene'
 return '[data-act="auto"]'
}
const controlsOtherSide=d=>d.b&&!d.b.replacement&&!d.b.end&&(!d.ctx.intro||d.ctx.read)&&
 d.b.units.some(v=>v.uid===d.b.cur&&(v.side||v.npc))

// Independent expectations for the archived Update 41 journey. Only the
// initial import is upgraded. Every re-export must match exactly, and the
// source files themselves are never rewritten.
function fromPublished(before){
 const d=structuredClone(before)
 const change=new Map([
  ['Our first battle · Defeat the opposing trainer.','Our first battle · Bring your rival down to half HP.'],
  ['Pass the baton · Defeat the opposing trainer.','Pass the baton · Switch, then land a hit.'],
  ['The opposing Trainer sent out Golbat, Ekans and Rattata!','Golbat, Ekans and Rattata took the field!']
 ])
 const revised=line=>change.get(line)??line
 for(const slot of [d,d.resume]){
  const b=slot?.b
  if(!b)continue
  b.log=b.log.map(revised)
  for(const u of b.units){
   if(u.undo?.[4])u.undo[4]=u.undo[4].map(revised)
   if(b.end)for(const status of [u.status,u.undo?.[3]])if(status){
    for(const k of ['haste','slow','defenseUp'])delete status[k]
   }
  }
 }
 return d
}

function match(a,b){
 for(const prop of ['version','journey','home','ctx','b','resume','towerDraft'])assert.deepEqual(a[prop]??null,b[prop]??null,prop)
 for(const key of new Set([...Object.keys(a.c),...Object.keys(b.c)]))assert.deepEqual(a.c[key],b.c[key],key)
}
async function transfer(browser,device,step,run){
 const [engine,url,width,height,slot]=device
 const mobile=width<900,id=run.id
 const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,offline:url===offline,acceptDownloads:true,reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status())})
 page.setDefaultTimeout(45000)
 const button=k=>page.locator('[data-act="'+k+'"]:visible').last()
 const click=async k=>mobile?button(k).tap():button(k).click()
 const before=read(run.file)
 const inspect=async()=>{
  await page.locator(readyPrompt(before)+':visible').first().waitFor()
  const key='ptac-kanto-3-'+slot
  // An opponent who had the turn at backup must finish it without
  // taking any player action. A reserve choice can precede that first turn.
  // Keep it pending through export. Never pick a partner on behalf of the user.
  if(controlsOtherSide(before))await page.waitForFunction(k=>{
   const b=JSON.parse(localStorage.getItem(k))?.b
   return !!b?.replacement||b?.units.some(v=>v.uid===b.cur&&!v.side&&!v.npc)
  },key)
  const data=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key)
  assert.ok(validSave(data),id)
  if(data.b?.replacement){
   await page.locator('.next-partner:visible').first().waitFor()
   assert.ok(data.b.units.some(v=>v.uid===data.b.replacement&&!v.side&&!v.hp))
   assert.ok(await page.locator('[data-act^="replacePick:"]:visible').count())
  }
  if(before.b?.end==='win')assert.equal(data.b.end,'win')
  if(before.ctx?.intro&&!before.ctx.read)assert.equal(data.ctx.dialogStep,before.ctx.dialogStep)
  return data
 }
 try{
  await page.goto(url)
  await click('saveMenu')
  assert.equal(await page.locator('[data-act^="export:"]').count(),0)
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),click('import:'+slot)])
  await chooser.setFiles(resolve(run.file))
  await button('restoreSlot').waitFor()
  const text=await page.locator('.dialog:visible').last().innerText()
  assert.match(text,new RegExp('slot '+slot+'\\b','i'))
  assert.ok(text.includes(before.c.trainer.name))
  await click('restoreSlot')
  const first=await inspect()
  if(controlsOtherSide(before)){
   assert.deepEqual(first.c,before.c)
   assert.deepEqual(first.ctx,before.ctx)
   assert.equal(first.b.id,before.b.id)
   assert.deepEqual(first.b.units.map(v=>v.id),before.b.units.map(v=>v.id))
   assert.ok(first.b.time>=before.b.time)
   const actor=!first.b.replacement&&first.b.units.find(v=>v.uid===first.b.cur)
   if(!first.b.replacement)assert.ok(actor&&!actor.side&&!actor.npc)
   for(const v of before.b.units.filter(v=>!v.side&&!v.npc)){
    const now=first.b.units.find(x=>x.uid===v.uid)
    assert.equal(now.turns,v.turns+Number(v.uid===actor?.uid),v.name+' should wait for a command')
   }
  }else match(first,step===0&&flagFromPublished?fromPublished(before):before)
  run.expected??=first
  match(first,run.expected)
  await page.reload()
  await click('continueSlot:'+slot)
  match(await inspect(),run.expected)
  await page.reload()
  await click('saveMenu')
  assert.equal(await page.locator('[data-act^="export:"]').count(),1)
  assert.ok((await page.locator('.save-row h3').nth(slot-1).textContent()).includes(before.c.trainer.name))
  const [download]=await Promise.all([page.waitForEvent('download'),click('export:'+slot)])
  run.file=join(dir,id+'-hop-'+step+'.json')
  await download.saveAs(run.file)
  const got=read(run.file)
  assert.ok(validSave(got))
  match(got,run.expected)
  if(tower&&(id==='prize'||id==='paid')){
   // Use the exported file for the next browser. In this copy also
   // settle the prize, then resume the battle underneath the climb.
   const expected=k=>read(join('.work/adventure',selected,'stage-'+k+'.json'))
   const current=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),'ptac-kanto-3-'+slot)
   await page.reload()
   await click('continueSlot:'+slot)
   if(id==='prize'){
    await click('twReviewPrize')
    await click('twClaim')
   }
   await button('finishMode').waitFor()
   assert.equal(await button('twClaim').count(),0)
   match(await current(),expected('paid'))
   await click('finishMode')
   await page.locator('[data-act="wait"]:enabled:visible').first().waitFor()
   const restored=await current()
   match(restored,expected('back'))
   assert.equal(restored.c.box.length,expected('draft').c.box.length+1)
   assert.deepEqual(restored.ctx,expected('draft').ctx)
   assert.deepEqual(restored.b.units,expected('draft').b.units)
  }
  assert.deepEqual(errors,[])
  console.log(engine.name(),url===site?'web':'offline',width+' × '+height,'slot',slot,id,got.c.badges.length+' Badges',got.c.caught.length+' caught',got.c.box.length+(got.c.box.length===1?' partner':' partners'))
 }catch(e){
  await page.screenshot({path:join(dir,'error.png')}).catch(()=>{})
  console.error(id,step,dir,errors)
  throw e
 }finally{
  await page.close()
 }
}
try{
 for(const [step,device] of devices.entries()){
  const [engine]=device
  const browser=await engine.launch(engine===chromium?{channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']}:{})
  try{
   for(const run of runs)await transfer(browser,device,step,run)
  }finally{await browser.close()}
 }
 console.log('Verified',runs.length*devices.length,'imports, reloads and exports across',devices.length,'profiles for each of',runs.length,'saves.')
}finally{host.close()}
