const fs=require('node:fs')
require('./launch.cjs')(async({page,wait,snap,assert,ready})=>{
 fs.mkdirSync('.work/recharge',{recursive:true})
 const {field}=await import('./combat-fixture.mjs')
 const {newCampaign}=await import('../src/campaign.js')
 const {createMon,getLearn}=await import('../src/roster.js')
 const {validSave}=await import('../src/saves.js')
 const {speedDelay}=await import('../src/combat.js')
 const c=newCampaign(947)
 c.order=[0,1,2,3];c.caught=[143,6,9,7];c.seen=c.caught.slice()
 c.box=c.caught.map(id=>createMon(id,30))
 c.box[0].moves=['Hyper Beam','Giga Impact','Body Slam','Rest']
 c.box[1].moves=['Blast Burn','Flamethrower','Fire Fang','Fly']
 for(const m of c.box)for(const k of m.moves)assert.ok(getLearn(m).includes(k),k)
 const {b,u,g,v,w}=field({team:c.box,enemy:[130,84],fieldLimit:2,level:30})
 u.speed=95;u.status.haste=1;g.at=7
 v.hp=v.max=500;v.at=120;w.at=150;w.i=30
 v.i=51
 const first=speedDelay(b,u),again=first+speedDelay(b,{...u,status:{}})
 const data={version:2,c,b,ctx:{main:0,read:true},home:false}
 assert.ok(validSave(data))
 await page.evaluate(async d=>{
  game.settings.reduced=true;game.settings.sound=false;game.settings.speed=2.5
  game.c=d.c;await game.start(d.b,d.ctx,true)
 },data)
 await wait(()=>game.ready&&game.player()&&!game.page)
 const button=key=>page.locator('[data-act="'+key+'"]:visible').last()
 const tap=key=>button(key).tap()
 const state=()=>page.evaluate(()=>JSON.stringify(game.b))
 const initial=await state()
 const views=async(label)=>{
  for(const [width,height] of [[1440,900],[844,390],[568,320],[390,844],[320,568]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(160)
   const clipped=await page.evaluate(()=>{
    const out=[]
    for(const e of document.querySelectorAll('.move-time,.palette,.skill-choice,.move-text,.aim-panel,.tactics-scroll,.turn-cost,.hit-row,.confirm,.dialog-body,.turn-entry,.live-mon,.ledger-cost')){
     if(!e.clientWidth)continue
     const r=e.getBoundingClientRect()
     if(e.scrollWidth>e.clientWidth+2)out.push([e.className,e.scrollWidth,e.clientWidth])
     if(e.matches('.move-time,.confirm,.aim-panel,.palette')&&(r.left< -1||r.right>innerWidth+1||r.top< -1||r.bottom>innerHeight+1))out.push([e.className,r.toJSON()])
    }
    // The turn strip has a decorative border that extends past both ends.
    for(const e of document.querySelectorAll('.order-strip .recharge-token')){
     const r=e.getBoundingClientRect()
     if(!r.width||r.left< -1||r.right>innerWidth+1)out.push([e.className,r.toJSON()])
    }
    return out
   })
   assert.deepEqual(clipped,[],label+' '+width+'px '+JSON.stringify(clipped))
   if([390,1440,568].includes(width))await snap('recharge/'+label+'-'+width)
  }
 }
 await tap('skills')
 assert.equal(await page.locator('.palette .move-time.recharge').count(),2)
 assert.match(await button('aim:Hyper Beam').innerText(),/Skip next turn/i)
 await views('moves')
 await tap('moveGuide:0')
 assert.match(await page.locator('.move-ledger').innerText(),/Recharge.*skip next turn/i)
 await views('guide')
 await tap('guideAim:0')
 await wait(()=>game.mode==='aim')
 const marker=page.locator('.order-strip .recharge-token')
 assert.match(await marker.getAttribute('aria-label'),new RegExp('Preview.*Snorlax.*'+first+' ticks'))
 await tap('aimAt:'+v.uid)
 await wait(()=>game.projection?.turn?.skip>0)
 assert.equal(await page.evaluate(()=>game.projection.delay),0)
 assert.match(await page.locator('.missed-turn').innerText(),new RegExp('Skip \\+'+first+' · Act \\+'+again))
 assert.match(await button('confirm').innerText(),/Hit now.*Skip next turn/i)
 await views('aim')
 assert.equal(await marker.locator('.face').count(),1)
 assert.match(await page.locator('.field-result.recharge').innerText(),/Recharging/)
 await marker.tap()
 await wait(()=>game.page==='orders')
 assert.match(await page.locator('.skipped-order').innerText(),/Preview · Recharging/)
 await views('queue')
 await tap('close')
 await tap('back')
 await wait(()=>game.mode==='skills')
 assert.equal(await marker.count(),0)
 assert.equal(await state(),initial)
 await tap('aim:Giga Impact');await tap('aimAt:'+v.uid)
 assert.match(await button('confirm').innerText(),/Skip next turn/i)
 await tap('back')
 await tap('aim:Hyper Beam');await tap('aimAt:'+v.uid)
 const hp=await page.evaluate(id=>game.projection.rows.find(r=>r.uid===id).hp,v.uid)
 await tap('confirm')
 await wait(id=>!game.acting&&game.player()&&game.b.cur===id,g.uid,25000)
 const verify=async()=>{
  const saved=await page.evaluate(()=>JSON.parse(JSON.stringify(game.snapshot())))
  assert.ok(validSave(saved))
  assert.equal(saved.b.units[0].status.recharge,1)
  assert.equal(saved.b.units[0].at,first)
  assert.equal(saved.b.units[4].hp,hp)
  assert.equal(saved.b.casts.length,0)
  assert.equal(saved.b.actions,1)
  assert.equal(await page.locator('.unit-hp [aria-label*="Recharging"]').count(),1)
  assert.equal(await marker.count(),1)
  assert.ok(!await marker.evaluate(n=>n.classList.contains('planned')))
 }
 await verify()
 await page.reload();await ready()
 await verify()
 await tap('partyNow')
 await wait(()=>game.page==='battleParty')
 assert.match(await page.locator('.live-mon').first().innerText(),/Recharging.*\s+Skips next turn/i)
 await views('party')
 await tap('close')
 await tap('skills')
 assert.match(await button('aim:Blast Burn').innerText(),/Skip next turn/i)
 await tap('aim:Blast Burn');await tap('aimAt:'+v.uid)
 await wait(()=>game.projection?.turn?.skip>0)
 await tap('orders');await wait(()=>game.page==='orders')
 assert.equal(await page.locator('.skipped-order').count(),2)
 await tap('close')
 await tap('back')
 assert.equal(await marker.count(),1)
 console.log('Recharge controls and order previews passed five layouts, cancel, confirm, an actual reload and overlapping recoveries.')
},1440,900,null,true)
