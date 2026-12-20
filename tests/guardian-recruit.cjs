const fs=require('node:fs')
require('./launch.cjs')(async({page,cmd,wait,ready,assert,snap})=>{
 fs.mkdirSync('.work/wild31',{recursive:true})
 const {postgame}=await import('./kanto-fixtures.mjs')
 const {allContent,visit,save,verify}=await import('./kanto-path.mjs')
 const {catalogByKey}=await import('../src/story.js')
 const {ids}=await import('../src/roster.js')
 const {validSave}=await import('../src/saves.js')
 // Complete the other four trust fights and Oak’s research. Keep
 // just Mew’s two trials open for the final Pokédex entry.
 const initial=allContent(postgame(),{check:false})
 visit(initial,'garden')
 initial.side=initial.side.filter(n=>![catalogByKey.legend151a.n,catalogByKey.legend151b.n].includes(n))
 initial.seed=7052
 initial.box=initial.box.slice(0,4);initial.order=[1,2,3,0]
 initial.caught=ids.filter(i=>i!==151)
 initial.seen=initial.caught.slice()
 delete initial.bag['Expert Belt']
 for(const m of initial.box)m.level=48
 initial.cityStep=5
 verify(initial)
 await page.evaluate(async data=>{
  game.settings.speed=2.5;game.settings.reduced=true
  await game.load(data)
  game.save()
 },save(initial))
 const modal=()=>page.locator('#modal').innerText()
 const screen=name=>wait(n=>game.page===n,name)
 const saved=async()=>{
  const d=await page.evaluate(()=>JSON.parse(JSON.stringify(game.snapshot())))
  assert.ok(validSave(d))
  return d
 }
 const reload=async name=>{await page.reload();await ready();if(name)await screen(name)}
 const layouts=async(key,selector)=>{
  for(const [width,height] of [[390,844],[844,390],[320,568],[568,320],[1366,768]]){
   await page.setViewportSize({width,height})
   await page.waitForTimeout(160)
   const element=page.locator(selector).first()
   await element.scrollIntoViewIfNeeded()
   const problems=await page.evaluate(()=>{
    const out=[]
    for(const el of document.querySelectorAll('.dialog,.dialog-body,.foot,.guardian-progress,.guardian-clues,.prize-trial,.new-partner')){
     if(el.clientWidth&&el.scrollWidth>el.clientWidth+2)out.push(el.className+' clipped horizontally')
    }
    for(const el of document.querySelectorAll('.foot button')){
     if(!el.offsetWidth)continue
     const r=el.getBoundingClientRect()
     if(!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))out.push(el.dataset.act+' covered')
    }
    return out
   })
   assert.deepEqual(problems,[],key+' '+width+' '+problems.join(', '))
   if([390,1366].includes(width))await snap('wild31/'+key+'-'+width)
  }
 }
 const dex=async n=>{
  await cmd('dex');await cmd('entry:151')
  assert.ok((await page.locator('.guardian-progress').innerText()).includes(n+'/2 victories'))
  assert.equal(await page.locator('.guardian-clues li.cleared').count(),n)
  if(n===1)await layouts('guardian-dex','#trail-box')
  await cmd('dex');await cmd('world');await screen('world')
 }
 const win=async(side,last)=>{
  await cmd('mission:legend151'+side);await screen('brief')
  assert.match(await modal(),last?/Trial of trust/:/Trial of respect/)
  if(last){
   assert.match(await modal(),/Wild growth returns/)
   assert.match(await modal(),/vines block nearby tiles.*⅓ HP.*Light shift.*refills its energy/s)
   await layouts('guardian-brief','.guardian-progress')
  }
  await cmd('deploy');await cmd('enterBattle');await ready()
  const d=await saved()
  assert.equal(d.b.firstEdict,last?'seed':undefined)
  const mark=d.b.units.find(u=>u.uid===d.b.mark)
  assert.equal(mark.luminous,false)
  await cmd('objective')
  assert.match(await modal(),/Legendary encounter/)
  assert.match(await modal(),last?/Mew will join you without a Poké Ball/:/Defeat Mew in both encounters/)
  assert.doesNotMatch(await modal(),/Trainer battle/)
  await page.keyboard.press('Escape')
  await ready()
  if(last){assert.equal(d.c.seed,4162199931);assert.equal(mark.level,54)}
  // Isolate the last hit. The turn, the attack, settlement, post-battle
  // feedback and autosaves use the normal game screens.
  await page.evaluate(async()=>{
   game.auto=false;clearTimeout(game.autoTimer);game.seq++
   const b=game.b,u=b.units[0],v=b.units.find(x=>x.uid===b.mark)
   b.cur=u.uid;b.casts=[];b.events=[];b.lightning=null
   for(const t of b.tiles)if([47,48,49].includes(t.i))Object.assign(t,{kind:'grass',prop:'',h:1})
   for(const x of b.units){x.at=b.time+65;x.status={}}
   u.hp=u.max;u.i=47;u.at=b.time;u.moved=false;u.energy=u.cap
   v.phase=3;v.hp=1;v.i=49
   await game.stage.sync();game.begin()
  })
  await wait(()=>game.player()&&!game.page)
  await cmd('skills');await cmd('aim:Quick Attack');await cmd('aimAt:'+mark.uid);await cmd('confirm')
  await screen('result')
  assert.match(await modal(),last?/Trust earned · 2\/2/:/Respect earned · 1\/2/)
  const reward=await saved()
  assert.ok(reward.c.seen.includes(151))
  assert.equal(reward.c.caught.includes(151),last)
  assert.equal(reward.c.box.filter(m=>m.id===151).length,last?1:0)
  assert.equal(reward.c.bag['Expert Belt'],1)
  assert.equal(((await modal()).match(/Expert Belt/g)||[]).length,last?0:1)
  assert.equal(await page.locator('.new-partner').count(),last?1:0)
  assert.equal(await page.locator('.complete-prize').count(),last?1:0)
  if(last){
   const m=reward.c.box.at(-1)
   assert.ok(m.luminous&&m.met.guardian)
   assert.deepEqual(m.iv,mark.iv)
   assert.equal(m.nature,mark.nature)
  }
  await layouts(last?'guardian-join':'guardian-respect','.prize-trial')
  await reload('result')
  assert.deepEqual((await saved()).c,reward.c)
  await cmd('review');await cmd('world');await screen('world')
 }
 await dex(0)
 await win('a',false)
 await reload('world')
 await dex(1)
 await win('b',true)
 await reload('world')
 await dex(2)
 console.log('Guardian progress, respect reward, second challenge, final hit, shiny recruitment, diploma and repeated reloads passed in five layouts.')
},1366,768,require('./seeded.cjs')(1),true)
