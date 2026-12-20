// Launch the twelve private hands-on checkpoints without touching a normal
// save. Exercise the actual packaged field, including cases where the AI leads.
import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {validSave} from '../src/saves.js'
const release=JSON.parse(readFileSync('package.json')).version
const dir=resolve('.work/kanto/playtests/'+release)
const root=pathToFileURL(dir+'/practice/').href
const samples=JSON.parse(readFileSync(dir+'/sample.json')).records
assert.equal(samples.length,12)
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']})
const errors=[]
const slot='ptac-kanto-3-1'
let launched=0
try{
 for(const [width,height,mode] of [[1330,980,'Standard'],[320,568,'Relaxed'],[844,390,'Expert']]){
  const mobile=width<900
  const ctx=await browser.newContext({offline:true,hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce',viewport:{width,height}})
  ctx.on('page',p=>{
   p.setDefaultTimeout(90000)
   p.on('pageerror',e=>errors.push(e.message))
   p.on('request',r=>{
    if(!r.url().startsWith(root)&&!/^(about:blank|data:|blob:)/.test(r.url()))errors.push(r.url())
   })
  })
  // The real storage of this anonymous test context contains a canary.
  await ctx.addInitScript(key=>{
   if(location.protocol!=='file:')return
   window.probe=localStorage
   probe.setItem(key,'Unrelated campaign')
   probe.setItem('pwt-options','Unrelated preferences')
  },slot)
  const page=await ctx.newPage()
  const press=locator=>mobile?locator.tap():locator.click()
  await page.goto(root+'index.html')
  await page.evaluate(()=>document.fonts.ready)
  const radio=page.locator('input[value="'+mode+'"]')
  if(mobile)await press(radio)
  else{
   await radio.focus()
   await page.keyboard.press('ArrowRight')
   await page.locator('input[value="Expert"]:checked').waitFor()
   await page.keyboard.press('ArrowLeft')
  }
  assert.ok(await radio.isChecked())
  assert.equal(await page.locator('article').count(),4)
  assert.equal(await page.locator('.mon').count(),24)
  const layout=()=>page.evaluate(()=>[document.body.scrollWidth-innerWidth,...Array.from(document.querySelectorAll('.mon,summary,.launch'),e=>e.scrollWidth-e.clientWidth)])
  assert.ok((await layout()).every(n=>n<=1))
  await page.screenshot({path:dir+'/'+width+'.png',fullPage:true})
  for(const [i,fixture] of samples.filter(s=>s.difficulty===mode).entries()){
   const {key,title,question,first,team}=fixture
   const outer=page.locator('article').nth(i)
   const opener=outer.locator('.launch')
   assert.equal(await outer.locator('h2').innerText(),title)
   assert.deepEqual(await outer.locator('.mon b').allInnerTexts(),team.map(([name])=>name))
   if(!mobile)await opener.focus()
   const [game]=await Promise.all([page.waitForEvent('popup'),mobile?press(opener):page.keyboard.press('Enter')])
   const inspect=async()=>{
    await game.locator('[data-act="auto"]:visible').first().waitFor()
    await game.waitForFunction(key=>{
     const b=JSON.parse(localStorage.getItem(key)).b
     return b.replacement||b.units.some(u=>u.uid===b.cur&&!u.side&&!u.npc)
    },slot, {timeout:90000})
    const {stored,other,settings}=await game.evaluate(key=>({stored:JSON.parse(localStorage.getItem(key)),other:probe.getItem(key),settings:probe.getItem('pwt-options')}),slot)
    assert.equal(other,'Unrelated campaign')
    assert.equal(settings,'Unrelated preferences')
    assert.ok(validSave(stored))
    assert.equal(stored.b.difficulty,mode)
    assert.equal(stored.b.label,first.b.label)
    assert.deepEqual(stored.b.units.map(u=>u.id),first.b.units.map(u=>u.id))
    // The game logs the team in sight on its first autosave. The simulation
    // recorded the encounter just before loading the battlefield.
    const visible=stored.b.units.filter(u=>!u.reserve||u.deployed).map(u=>u.id)
    const seen=[...new Set([...first.c.seen,...visible])]
    assert.deepEqual(stored.c,{...first.c,seen})
    assert.equal(stored.b.weather,first.b.weather)
    assert.ok(!stored.b.end)
    return stored.b
   }
   const actual=await inspect()
   if(i===0){
    await game.evaluate(key=>localStorage.setItem(key,'temporary practice change'),slot)
    await game.reload()
    assert.deepEqual(await inspect(),actual)
   }
   await game.close()
   await press(outer.locator('summary'))
   assert.equal(await outer.locator('details p').innerText(),question)
   assert.ok((await layout()).every(n=>n<=1))
   console.log(mode,width,key,actual.label,'·',first.c.badges.length,'Badges · ready at tick',actual.time)
   launched++
  }
  await ctx.close()
 }
 const blocked=await browser.newPage({offline:true})
 await blocked.addInitScript(()=>Object.defineProperty(window,'localStorage',{configurable:false,value:{}}))
 await blocked.goto(root+'expert-league4.html')
 assert.match(await blocked.locator('#loadtext').innerText(),/isolated practice/)
 assert.equal(await blocked.locator('script[src]').count(),0)
 await blocked.close()
 assert.deepEqual(errors,[])
 assert.equal(launched,12)
 console.log('12 isolated fields, keyboard, touch, 3 restarts and blocked storage verified. No outside resources.')
} finally{await browser.close()}
