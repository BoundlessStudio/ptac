const fs=require('node:fs')
fs.mkdirSync('.work/kanto/analysis',{recursive:true})
require('./launch.cjs')(async({page,ready,cmd,assert,wait})=>{
 const {partnerSetup}=await import('./partner-fixture.mjs')
 const {act}=await import('../src/combat.js')
 const {moves}=await import('../src/rules.js')
 const {followThrough}=await import('../src/teamwork.js')
 const {save,verify,visit}=await import('./kanto-path.mjs')
 const {expedition,encounter}=await import('../src/campaign.js')
 const {fieldParty}=await import('./kanto-fixtures.mjs')
 const load=async(c,b,ctx)=>{
  verify(c,b,ctx)
  await page.evaluate(d=>game.load(d),save(c,b,ctx))
  await is('result')
 }
 const is=key=>wait(k=>game.page===k,key)
 const tap=key=>page.locator('[data-act="'+key+'"]:visible').last().tap()
 const screen=async key=>{
  for(const [width,height] of [[1430,801],[568,320],[844,390],[320,568],[390,844]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(130)
   const issues=await page.evaluate(()=>{
    const problems=[]
    for(const e of document.querySelectorAll('.dialog,.dialog-body,.report-link,.report-strikes,.strike,.report-totals,.retry-oak,.foot')){
     if(e.clientWidth&&e.scrollWidth-e.clientWidth>1)problems.push(e.className)
    }
    for(const el of document.querySelectorAll('.foot button')){
     const r=el.getBoundingClientRect()
     if(!el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))problems.push(el.dataset.act)
    }
    return problems
   })
   if(issues.length||width===1430||width===390)await page.screenshot({path:'.work/kanto/analysis/'+key+'-'+width+'.png'})
   assert.deepEqual(issues,[],key+' '+width+' '+issues)
  }
 }
 const {b,c,ctx,u,m,i,v,x,y}=partnerSetup()
 y.status.guard=1
 assert.ok(act(b,m,i))
 x.hp=1
 const f=followThrough(b,v)
 assert.ok(act(b,moves[f.move],f.i))
 const summary=structuredClone(b.report)
 b.end='win';b.reason='Team victory'
 await load(c,b,ctx)
 await screen('won')
 const after=await page.evaluate(()=>game.c)
 await tap('breakdown');await is('breakdown')
 await screen('hits')
 const text=await page.locator('.dialog-body').innerText()
 assert.match(text,/Surf/)
 assert.match(text,/Thunderbolt/)
 assert.ok(text.includes(u.name)&&text.includes(v.name))
 assert.equal((await page.locator('.report-totals tbody tr').nth(2).locator('td').first().innerText()),'2')
 await tap('resultLog');await is('log');await page.keyboard.press('Escape');await is('breakdown')
 await tap('result');await is('result')
 await page.reload();await ready();await is('result')
 await cmd('breakdown')
 assert.deepEqual(await page.evaluate(()=>game.b.report),summary)
 assert.deepEqual(await page.evaluate(()=>game.c),after)
 const next=fieldParty(713,[25,50,7,1])
 visit(next,'r1')
 const context={expedition:expedition(next)},wild=encounter(next,context)
 const enemy=wild.units.find(t=>t.side)
 const user=wild.units.find(t=>!t.side)
 const totals=()=>({faints:0,kos:0,assists:0,damage:0,prevented:0})
 const hit={user:enemy.uid,move:'Thunderbolt',target:user.uid,hp:28,round:1,ko:true}
 wild.report=[{...totals(),faints:1},{...totals(),kos:1,damage:28,last:hit,best:hit}]
 wild.end='loss';wild.reason='Your party is unable to battle.'
 await load(next,wild,context)
 assert.match(await page.locator('.retry-oak').innerText(),/Diglett is immune/)
 await screen('retry')
 await tap('breakdown');await screen('mistake')
 assert.equal(await page.locator('.report-strikes .team-1 article').count(),1)
 console.log('Counts, highlights, actual party advice, untampered reload, history and touch navigation passed on five layouts.')
},390,844,undefined,true)
