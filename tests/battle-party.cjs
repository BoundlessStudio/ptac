const fs=require('node:fs')
require('./launch.cjs')(async({page,cmd,wait,assert,snap,ready})=>{
 fs.mkdirSync('.work/trainer',{recursive:true})
 const state=()=>page.evaluate(()=>JSON.stringify({b:game.b,c:game.c}))
 const sizes=[[1920,1080],[1440,900],[1366,768],[1280,720],[1024,768],[900,600],[845,390],[768,1024],[710,372],[640,460],[568,320],[600,900],[430,932],[390,844],[360,780],[320,568]]
 const visit=async(w,h)=>{await page.setViewportSize({width:w,height:h});await page.waitForTimeout(150)}
 const verify=async(group,modal)=>{
  for(const [w,h] of sizes){
   await visit(w,h)
   const errors=await page.evaluate(modal=>{
    const out=[]
    const tests=modal?'.live-party,.live-party .foot,.live-party .dialog-body,.live-mon,.live-phase,.live-options,.live-detail,.live-hp,.live-mon summary,.switch-deck':'.party-strip,.vitals .card-text'
    for(const e of document.querySelectorAll(tests)){
     if(!e.clientWidth)continue
     if(e.scrollWidth>e.clientWidth+2)out.push([e.className,e.scrollWidth,e.clientWidth])
    }
    for(const f of document.querySelectorAll('.live-mon .face')){
     if(f.offsetWidth!==f.offsetHeight)out.push(['portrait',f.offsetWidth,f.offsetHeight])
    }
    if(!modal){
     const strip=document.querySelector('.party-strip')
     const s=strip.getBoundingClientRect()
     for(const t of document.querySelectorAll('.side-tools button,.camera-tools button,.commands,.order-strip,.mission-block,.tools')){
      const r=t.getBoundingClientRect()
      if(Math.min(s.right,r.right)-Math.max(s.left,r.left)>1&&Math.min(s.bottom,r.bottom)-Math.max(s.top,r.top)>1)out.push([t.className,s.x,s.y,s.width,r.x,r.bottom])
     }
     for(const ball of strip.querySelectorAll('.ball-art')){
      const r=ball.getBoundingClientRect()
      if(!strip.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))out.push('blocked')
     }
    }
    return out
   },modal)
   if(errors.length||[1440,390,568].includes(w))await snap('trainer/'+group+'-'+w)
   assert.deepEqual(errors,[],group+w+' '+JSON.stringify(errors))
  }
  await visit(1440,900)
 }
 const is=k=>wait(name=>game.page===name,k)
 const back=()=>page.keyboard.press('Escape')
 const start=await state()
 assert.equal(await page.locator('.party-strip .ball-art').count(),4)
 await verify('band',false)
 await cmd('partyNow');await is('battleParty')
 assert.equal(await page.locator('.live-switch').count(),2)
 await cmd('partyNow:1')
 assert.equal(await page.locator('.live-mon').count(),3)
 assert.equal(await page.locator('.live-switch').count(),0)
 await cmd('partyNow:0');await cmd('switchPick:3');await is('switchPick');await back();await is('battleParty')
 await back();assert.equal(await state(),start)
 await cmd('menu');await page.locator('#modal [data-act="partyNow"]').click()
 await is('battleParty');await back();await is('menu');await cmd('close')
 assert.equal(await state(),start)
 await cmd('partyNow');await cmd('switchPick:3');await cmd('switchYes:3')
 await wait(()=>!game.acting&&game.player()&&game.b.cur===2)
 await page.reload();await ready()
 assert.equal(await page.locator('.party-strip .out').count(),2)
 assert.ok(await page.evaluate(()=>game.b.units[0].reserve&&!game.b.units[2].reserve))
 const {battle}=await import('../src/combat.js')
 const b=battle({team:[6,25,1,130,105,144],enemy:[25,4,7,1,83,143],fieldLimit:3,level:30,wild:false})
 b.cur=1;b.units[1].hp=10;b.units[2].status.poison=2
 Object.assign(b.units[3],{name:'Midnight Aurora',nickname:'Midnight Aurora',energy:1,restAt:b.time-4})
 Object.assign(b.units[5],{hp:0,reserve:false})
 await page.evaluate(async b=>{await game.start(b,{kind:'skirmish'})},b);await wait(()=>game.player()&&!game.acting)
 assert.equal(await page.locator('.party-strip .ball-art').count(),6)
 for(const cls of ['status','low','down','is-turn'])assert.equal(await page.locator('.party-strip .'+cls).count(),1)
 await verify('band-six',false)
 await cmd('partyNow')
 assert.equal(await page.locator('.live-mon').count(),6)
 assert.equal(await page.locator('.live-switch').count(),2)
 assert.match(await page.locator('.live-list').innerText(),/Fainted/)
 assert.match(await page.locator('.live-list').innerText(),/\+1 EP in 20 ticks/)
 await page.locator('.live-mon summary').first().click()
 assert.equal(await page.locator('.live-mon details[open] .move-row').count(),4)
 await verify('live-party',true)
 await page.locator('.live-mon summary').first().click()
 await verify('live-folded',true)
 await cmd('switchPick:4');await is('switchPick')
 await back();await is('battleParty')
 await cmd('partyNow:1');assert.equal(await page.locator('.live-switch').count(),0)
 console.log('All six indicators, HP, energy, status, fainting, reserves, details, menu navigation, switch preview, actual switch and reload on 16 layouts passed.')
},1440,900)

