// Exercise production profiles without the #test bridge. Run against
// both the file distribution served locally and the exact site dist.
import {chromium,firefox,webkit} from 'playwright'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {mkdirSync} from 'node:fs'
import {preview} from '../tools/server.mjs'
import {profileSave} from './profile-fixture.mjs'
import {createMon,species} from '../src/roster.js'
import {verify} from './kanto-path.mjs'

const candidate=process.argv.includes('--candidate')
const out='.work/kanto/profiles/'+(candidate?'candidate':'scripts')
mkdirSync(out,{recursive:true})
const data=profileSave(),c=data.c
// 4,994 stored partners, including a maximal length nickname, test a
// four-digit position, wrapping and a very tall mobile PC list.
while(c.box.length<5000)c.box.push(createMon(25,6,c.box.length))
c.box[4999].nickname='WWWWWWWWWWWWWWW'
c.box[4998].nickname='Test Runner'
verify(c)
const last=c.box.find((_,i)=>!c.order.includes(i))
const key='ptac-kanto-3-1',record=JSON.stringify(data)
const localStorage=[{name:key,value:record},{name:'ptac-kanto-3-slot',value:'1'}]
const server=await preview(candidate?resolve('.work/kanto/candidate/dist'):undefined)
const origin='http://127.0.0.1:'+server.address().port
try{
 for(const engine of [chromium,firefox,webkit]){
  const name=engine.name()
  if(process.argv.includes('--webkit')&&engine!==webkit)continue
  const browser=await engine.launch(engine===chromium?{args:['--enable-gpu','--enable-unsafe-swiftshader']}: {})
  try{
   const mobile=engine!==firefox
   const page=await browser.newPage({isMobile:mobile,hasTouch:true,reducedMotion:'reduce',
    viewport:{width:390,height:844},storageState:{cookies:[],origins:[{origin,localStorage}]}})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
   page.setDefaultTimeout(35000)
   const pick=action=>page.locator('[data-act="'+action+'"]:visible').last()
   const press=k=>mobile?pick(k).tap():pick(k).click()
   const next='browse:next',prev='browse:previous'
   const inspect=async(position,s,tab='bio')=>{
    await page.locator('.profile-dialog h2').filter({hasText:s}).waitFor()
    await page.locator('.profile-dialog canvas').waitFor()
    assert.equal((await page.locator('#profile-position b').innerText()).replace(/\s/g,''),position)
    assert.equal(await page.locator('.detail-box .tabs .active').getAttribute('data-act'),'profile:'+tab)
    const issues=await page.evaluate(()=>{
     const issues=[]
     for(const el of document.querySelectorAll('.profile-dialog,.profile-dialog :is(.dialog-head,.dialog-body,.foot,.foot button,.profile-browser,.profile-browser button,.dialog-head h2,#profile-position,.mon-caption,.detail-box,.detail-info,.detail-box .tabs,.detail-box .tabs button)')){
      if(el.clientWidth&&el.scrollWidth>el.clientWidth+2)issues.push([el.className,el.scrollWidth,el.clientWidth])
      if(el.matches('header button,.foot button')){
       const r=el.getBoundingClientRect()
       if(!el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))issues.push(el.dataset.act)
      }
     }
     return issues
    })
    if(issues.length)await page.screenshot({path:out+'/'+name+'-error.png'})
    assert.deepEqual(issues,[],name+' '+position+' '+JSON.stringify(issues))
   }
   const stored=()=>page.evaluate(k=>localStorage.getItem(k),key)
   await page.goto(origin+'/')
   await page.locator('.opening-menu').waitFor()
   assert.equal(await page.evaluate(()=>typeof window.game),'undefined')
   await press('continueSlot:1')
   await page.locator('.k-world').waitFor()
   await page.evaluate(()=>document.fonts.ready)
   const loaded=JSON.parse(await stored())
   assert.equal(loaded.c.box.length,5000)
   await press('partyHome')
   await press('detail:'+c.order[0])
   await inspect('1/6','Morning Star')
   await press(next);await inspect('2/6','Sunny')
   await press('profile:moves')
   await page.keyboard.press('ArrowRight')
   await inspect('3/6','Bulbasaur','moves')
   await press('team:party')
   await press('reminder')
   await press('recallMoves:'+c.order[0])
   await press(next)
   await inspect('2/6','Sunny','moves')
   await press('reminder')
   await pick('recallMoves:'+c.order[0]).waitFor()
   await page.keyboard.press('Escape')
   await press('partyHome')
   await press('team:box')
   await press('detail:4999')
   for(const [width,height] of [[320,568],[568,320],[844,390],[390,844],[1366,768]]){
    await page.setViewportSize({width,height})
    await page.waitForTimeout(140)
    await inspect('1/4994',c.box[4999].nickname)
    await press(prev)
    await inspect('4994/4994',last.nickname||species[last.id].name)
    if(width===320||width===844)await page.screenshot({path:out+'/'+name+'-'+width+'.png'})
    await press(next)
   }
   await press(next)
   await inspect('2/4994','Test Runner')
   await press('team:box')
   await pick('detail:4999').waitFor()
   const after=JSON.parse(await stored())
   assert.deepEqual(after.c.order,loaded.c.order)
   assert.ok(JSON.stringify(after.c.box)===JSON.stringify(loaded.c.box))
   assert.deepEqual(errors,[])
   console.log(name,'5,000 partners · 4,994 in PC · five viewports · Move Reminder and PC profiles · wrap · production mode')
  }finally{await browser.close()}
 }
}finally{server.close()}
