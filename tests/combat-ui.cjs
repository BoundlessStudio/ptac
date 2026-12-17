// Exercise the shipped controls, including confirmation, with the same stat
// comparison on a wide desktop, phone portrait and landscape touch screens.
const fs=require('node:fs')
require('./launch.cjs')(async({page,wait,snap,assert})=>{
 fs.mkdirSync('.work/stat-ui',{recursive:true})
 const {partnerSetup}=await import('./partner-fixture.mjs')
 const {at}=await import('../src/boards.js')
 const {battleStat}=await import('../src/battle-stats.js')
 const {forecast,speedDelay}=await import('../src/combat.js')
 const {getLearn}=await import('../src/roster.js')
 const {moves}=await import('../src/rules.js')
 const {b,c,ctx,u,v,y}=partnerSetup('Helping Hand')
 u.moves=['Tail Whip','Calm Mind','Growl','Trailblaze']
 v.moves=['Quick Attack','Thunder Shock','Trailblaze','Nasty Plot']
 for(const [index,a] of [u,v].entries()){
  assert.ok(a.moves.every(k=>getLearn(c.box[index]).includes(k)))
  c.box[index].moves=a.moves
 }
 y.i=at(b,3,3).i
 const state=()=>page.evaluate(()=>JSON.stringify(game.b))
 const button=key=>page.locator('[data-act="'+key+'"]:visible').last()
 const tap=key=>button(key).tap()
 const content=sel=>page.locator(sel).innerText()
 const fit=async()=>{
  const clipped=await page.evaluate(()=>{
   const problems=[]
   for(const e of document.querySelectorAll('.turn-cost,.hit-row,.tactics-scroll,.aim-panel,.confirm,.skill-choice,.move-ico,.follow-row,.palette,.aim-panel .panel-head')){
    if(!e.clientWidth)continue
    if(e.scrollWidth>e.clientWidth+2)problems.push([e.className,e.scrollWidth,e.clientWidth])
    if(e.matches('.aim-panel,.confirm,.palette')){
     const r=e.getBoundingClientRect()
     if(r.left< -1||r.right>innerWidth+1||r.top< -1||r.bottom>innerHeight+1)problems.push([e.className,r.toJSON()])
    }
   }
   return problems
  })
  assert.deepEqual(clipped,[],page.viewportSize().width+'px')
 }
 const views=async(label)=>{
  for(const [width,height] of [[1440,900],[844,390],[568,320],[390,844],[320,568]]){
   await page.setViewportSize({width,height})
   await page.waitForTimeout(150)
   await fit()
   if(label==='tail'||width===390)await snap('stat-ui/'+label+'-'+width)
  }
 }
 await page.evaluate(async d=>{
  game.settings.reduced=true;game.settings.sound=false;game.settings.speed=2.5
  game.c=d.c;await game.start(d.b,{...d.ctx,read:true},true)
 },{b,c,ctx})
 await wait(()=>game.player()&&game.ready&&!game.page)
 const initial=await state()
 const order=()=>page.locator('.order-strip .order-face').evaluateAll(els=>els.map(e=>e.title))
 const originalOrder=await order()
 await tap('skills')
 assert.equal(await page.locator('.palette .skill-choice').count(),4)
 await views('moves')
 await tap('moveGuide:0')
 assert.match(await content('.move-ledger'),/Defense/)
 await tap('close')
 for(const [name,check] of [['Calm Mind',/Sp\. Atk \d+ → \d+ for 2 turns · Sp\. Def \d+ → \d+ for 2 turns/],['Growl',/Attack \d+ → \d+ for 2 turns/],['Trailblaze',/Speed \d+ → \d+ for 2 turns/]]){
  await tap('aim:'+name)
  if(moves[name].r)await tap('aimAt:'+y.uid)
  await wait(()=>game.projection?.rows?.some(r=>r.stats))
  assert.match(await content('.aim-panel'),check,name)
  if(name==='Trailblaze'){
   const tick=speedDelay(b,{...u,status:{haste:2}})
   const listed=(await order()).filter(label=>label.startsWith(u.name+' · '))
   assert.equal(listed.length,2,'Trailblaze brings Eevee’s second turn into view')
   assert.ok(listed[1].endsWith(tick+' ticks'),listed[1])
  }else assert.deepEqual(await order(),originalOrder)
  await fit()
  await tap('back')
  await wait(()=>game.mode==='skills')
  assert.deepEqual(await order(),originalOrder)
  assert.equal(await state(),initial)
 }
 await tap('aim:Tail Whip');await tap('aimAt:'+y.uid)
 await wait(()=>game.projection?.follow?.bonus==='defenseDown')
 const changed={...y,status:{defenseDown:2}}
 const newDef=battleStat(changed,'defense',b)
 const damage=a=>forecast(b,v,moves.Trailblaze,a).power
 const victim=page.locator('.hit-row[data-hit="'+y.uid+'"]')
 const row=await victim.innerText()
 assert.equal(await victim.locator('.stat-sample.linked').count(),1)
 await victim.locator('.term').filter({hasText:'Defense'}).first().tap()
 assert.match(await content('.term-tip:visible'),/physical moves/)
 await victim.locator('b').tap()
 assert.ok(row.includes('Defense '+y.defense+' → '+newDef+' for 2 turns'),row)
 assert.ok(row.includes('Pikachu’s Trailblaze')&&row.includes(damage(y)+' → '+damage(changed)+' damage here'),row)
 const same=forecast(b,v,moves['Thunder Shock'],y).power
 assert.equal(same,forecast(b,v,moves['Thunder Shock'],changed).power)
 assert.equal(await victim.locator('.stat-alt').innerText(),'Thunder Shock (Special) stays at '+same+' damage')
 await views('tail')
 assert.equal(await state(),initial)
 await tap('confirm')
 await wait(uid=>game.player()&&game.b.cur===uid,v.uid)
 const after=JSON.parse(await state())
 assert.equal(after.units.find(a=>a.uid===u.uid).energy,u.energy-moves['Tail Whip'].c)
 assert.equal(after.units.find(a=>a.uid===y.uid).status.defenseDown,2)
 await tap('skills');await views('follow')
 assert.match(await content('.follow-row'),/After Tail Whip/)
 await tap('orders');await tap('followMove')
 await wait(()=>game.mode==='aim'&&game.skill.name==='Trailblaze')
 const target=await content('.hit-row[data-hit="'+y.uid+'"]')
 assert.ok(target.includes('Def '+newDef)&&target.includes('−'+damage(changed)+' HP'),target)
 await tap('confirm')
 await wait(()=>!game.acting&&game.b.units[1].status.haste>0)
 assert.equal(await page.evaluate(()=>game.b.units[1].steps),v.steps)
 // A fast Pokémon cannot keep denying turns by alternating sleep
 // with stun. Show why Thunder Wave would fail before paying its EP.
 u.at=100;v.at=b.time;b.cur=v.uid
 v.moves[3]='Thunder Wave';y.status.alert=1
 assert.ok(getLearn(c.box[1]).includes(v.moves[3]))
 c.box[1].moves=v.moves
 await page.evaluate(async d=>{
  game.c=d.c;await game.start(d.b,{...d.ctx,read:true},true)
 },{b,c,ctx})
 await wait(uid=>game.player()&&game.ready&&game.b.cur===uid&&!game.page,v.uid)
 const recovery=await state()
 await tap('skills')
 await tap('moveGuide:3')
 assert.match(await content('.move-ledger'),/A turn lost to stun grants Alert, blocking sleep and stun until it acts\./)
 await tap('close')
 await tap('aim:Thunder Wave')
 await tap('aimAt:'+y.uid)
 await wait(uid=>game.projection?.rows?.some(r=>r.uid===uid&&r.immune),y.uid)
 const blocked=await content('.hit-row[data-hit="'+y.uid+'"]')
 assert.match(blocked,/Alert blocks stun/)
 assert.match(blocked,/Blocked/)
 assert.doesNotMatch(blocked,/Immune/)
 await page.locator('.hit-row .term').filter({hasText:'Alert'}).first().tap()
 assert.match(await content('.term-tip:visible'),/Blocks new sleep and stun/)
 await page.locator('.hit-row b').first().tap()
 await views('recovery')
 assert.equal(await state(),recovery)
 // Now give the target a pending cast and no Alert. The strip and
 // expanded order must both remove the interrupted attack on preview.
 delete y.status.alert
 b.casts=[{uid:y.uid,name:'Thunder',i:u.i,at:b.time+35,full:true,first:true}]
 await page.evaluate(async d=>{
  game.c=d.c;await game.start(d.b,{...d.ctx,read:true},true)
 },{b,c,ctx})
 await wait(uid=>game.player()&&game.ready&&game.b.cur===uid&&!game.page,v.uid)
 await page.setViewportSize({width:390,height:844})
 const beforeStun=await state()
 const beforeStrip=await order()
 assert.equal(await page.locator('.order-strip .impact-token').count(),1)
 await tap('skills');await tap('aim:Thunder Wave');await tap('aimAt:'+y.uid)
 await wait(uid=>game.projection?.rows.some(r=>r.uid===uid&&r.interrupted),y.uid)
 assert.equal(await page.locator('.order-strip .impact-token').count(),0)
 assert.notDeepEqual(await order(),beforeStrip)
 await tap('orders')
 assert.match(await content('.skipped-order'),/Stunned · Misses this turn/)
 assert.equal(await page.locator('.impact-order').count(),0)
 await snap('stat-ui/stun-order-390')
 await tap('close')
 await tap('back')
 await wait(()=>game.mode==='skills')
 assert.deepEqual(await order(),beforeStrip)
 assert.equal(await state(),beforeStun)
 console.log('Four moves, cancel, stat previews, linked attack, energy, Alert, charge interruption and Speed vs Steps verified.')
},1440,900,undefined,true)
