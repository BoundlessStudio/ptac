// New trainers must be able to try every partner, back out without writing
// a slot, and carry their choice from Pallet Town to a resumed campaign.
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const {resolve}=require('node:path')
const fs=require('node:fs')
const assert=require('node:assert/strict')
const base=process.env.SITE_URL||pathToFileURL(resolve('index.html')).href
const dir='.work/trainer/'+(process.env.SITE_URL?'hosted-':'')+'registration'
fs.mkdirSync(dir,{recursive:true})
async function run(){
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']})
 const errors=[]
 try{
 for(const [id,name] of [[1,'Bulbasaur'],[4,'Charmander'],[7,'Squirtle'],[25,'Pikachu']]){
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:id===1?'no-preference':'reduce',offline:base.startsWith('file:')})
  page.setDefaultTimeout(20000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  const wait=sel=>page.locator(sel).first().waitFor()
  const tap=k=>page.locator('[data-act="'+k+'"]').last().click()
  const save=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ptac-kanto-3-1')))
  const snap=async label=>{await page.waitForTimeout(300);await page.screenshot({path:dir+'/'+label+'.png',scale:'css'})}
  const resize=(width,height)=>page.setViewportSize({width,height})
  await page.goto(base+'#test')
  const begin=async()=>{
   await tap('firstGame');await tap('storySkip');await wait('#trainerName')
  }
  await begin()
  if(id===1){
   await page.locator('#trainerName').fill('Cancelled')
   await tap('meetStarters')
   assert.equal(await page.locator('.partner-choice').count(),4)
   await page.keyboard.press('ArrowLeft')
   assert.equal(await page.locator('.partner-choice[aria-pressed="true"]').innerText(),'Pikachu')
   await page.keyboard.press('ArrowRight')
   assert.equal(await page.locator('.partner-choice[aria-pressed="true"]').innerText(),'Bulbasaur')
   await tap('partnerPick:4');await tap('trainerIntro')
   assert.equal(await page.locator('#trainerName').inputValue(),'Cancelled')
   await tap('meetStarters')
   assert.equal(await page.locator('.partner-choice[aria-pressed="true"]').innerText(),'Charmander')
   await page.keyboard.press('Escape');await wait('.opening-menu')
   assert.equal(await save(),null)
   await begin()
   assert.equal(await page.locator('#trainerName').inputValue(),'')
  }
  await page.locator('#trainerName').fill('  J<amie> &  A')
  await page.locator('#trainerName').press('Enter')
  await tap('partnerPick:'+id)
  assert.equal(await page.locator('.partner-choice[aria-pressed="true"]').innerText(),name)
  assert.equal(await page.locator('.partner-title h2').innerText(),name)
  const num=+(await page.locator('.start-kicker').innerText()).match(/\d{5}/)?.[0]
  assert.ok(num>=10000&&num<=99999)
  const sizes=id===1?[[1440,900],[1024,1366],[1280,720],[1024,576],[960,540],[812,375],[568,320],[320,568],[390,844],[768,1024],[1080,1080],[820,750],[844,390]]:[[1440,900],[390,844]]
  for(const [w,h] of sizes){
   await resize(w,h);await snap('pick-'+id+'-'+w+'x'+h)
   const report=await page.evaluate(id=>{
    const fails=[]
    const vis=[...game.stage.models.values()].filter(a=>a.root.visible).map(a=>a.u.id)
    if(vis.length!==1||vis[0]!==id)fails.push(['models',vis])
    for(const el of document.querySelectorAll('.trainer-start button,.trainer-start input,.trainer-start h1,.start-choices,.partner-title h2,.trainer-start .type')){
     const r=el.getBoundingClientRect()
     if(!r.height)continue
     if(r.x<-.5||r.y<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5||
      !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))&&el.matches('button,input')||
      el.scrollWidth>el.clientWidth+1)fails.push([el.dataset.act||el.tagName,Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height),el.scrollWidth])
    }
    return fails
   },id)
   if(report.length)errors.push({id,w,h,report})
  }
  await resize(1366,768)
  assert.equal(await save(),null)
  await tap('beginJourney');await wait('.speech')
  const counter={1:4,4:7,7:1,25:133}[id]
  assert.ok((await page.locator('.speech').innerText()).includes(name))
  await snap('story-'+id)
  await tap('enterBattle');await wait('.oak-coach')
  const file=await save()
  assert.deepEqual(file.c.trainer,{name:'Jamie & A',number:num,first:id})
  assert.deepEqual(file.c.box.map(m=>m.id),[id])
  assert.equal(file.c.box[0].bond,25)
  assert.deepEqual(file.c.order,[0])
  assert.deepEqual(file.c.caught,[id])
  assert.deepEqual(file.b.units.map(v=>v.id),[id,counter])
  assert.deepEqual(file.b.units.map(v=>v.moves),[[id===25?'Iron Tail':'Tackle'],['Tackle']])
  assert.equal(file.b.tutorial,'duel')
  assert.equal(file.c.place,'pallet')
  await snap('battle-'+id)
  await page.reload();await wait('.title-choice')
  assert.ok((await page.locator('[data-act="continueSlot:1"]').innerText()).includes('Jamie & A'))
  await tap('continueSlot:1');await wait('.dock')
  assert.deepEqual((await save()).c.trainer,file.c.trainer)
  assert.equal((await save()).b.units[0].id,id)
  console.log(name,'selected, saved, sent out and resumed')
  await page.close()
 }
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

