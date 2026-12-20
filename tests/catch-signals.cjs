// Verify the actual mission control with two different simultaneous priorities.
// Leave the scheduler paused so rotation can be inspected between throws.
const fs=require('node:fs')
const dir='.work/kanto/acting'
fs.mkdirSync(dir,{recursive:true})
require('./launch.cjs')(async({page,wait,assert,cmd})=>{
 const {plainFight}=await import('./combat-fixture.mjs')
 const {act,itemMove}=await import('../src/combat.js')
 const {captureMoment}=await import('../src/catch-feedback.js')
 const {b,v,w,u}=plainFight({wild:true,team:[25,1],enemy:[83,115]})
 b.mode='Expedition';b.trailUid=v.uid
 v.status.poison=2;v.hp=1;v.turns=1
 b.casts=[{uid:u.uid,name:'Solar Beam',at:42,i:v.i}]
 w.luminous=true;w.status.burn=1
 const watch=page.locator('#hud .obj.catch-watch')
 await page.evaluate(async b=>{
  game.autosave=false;game.suspended=true
  await game.start(b,{main:0,read:true},true)
  game.ctx.expedition={}
  game.settings.autoCatch='Tracked & Shiny'
  window.showWatch=(on,n)=>{
   game.auto=on
   game.autoThrows=new Map([[game.b.units.find(u=>u.luminous).uid,n]])
   game.paint()
  }
  showWatch(true,1)
 },b)
 const expect=async (width,height)=>{
  const row=await watch.evaluate(el=>{
   const bounds=el.getBoundingClientRect(),slot=el.closest('.mission-block').getBoundingClientRect()
   const lines=[...el.querySelectorAll('b')].filter(n=>n.offsetHeight).map(n=>{
    const t=n.getBoundingClientRect()
    return [n.innerText,t.x,t.y,t.right,t.bottom,n.scrollWidth-n.clientWidth]
   })
   return {phone:document.body.classList.contains('phone-field'),line:lines,aria:el.getAttribute('aria-label'),
    x:bounds.x,y:bounds.y,w:bounds.width,h:bounds.height,slot:[slot.top,slot.bottom]}
  })
  const stamp=JSON.stringify({width,height,row})
  assert.ok(row.x>=0&&row.y>=0&&row.x+row.w<=width&&row.y+row.h<=height,stamp)
  if(row.phone)assert.ok(row.h>=38,stamp)
  for(const [txt,l,t,r,b,dx]of row.line){
   assert.ok(txt&&dx<1.1&&l>=row.x-1&&t>=row.y-1&&r<=row.x+row.w+1&&b<=row.y+row.h+1,stamp)
  }
  return row.line.map(a=>a[0]).join(' ')
 }
 for(const [width,height] of [[1366,768],[390,844],[844,390],[320,568],[568,320],[375,812],[812,375],[1024,768]]){
  await page.setViewportSize({width,height})
  await page.waitForTimeout(235)
  const txt=await expect(width,height)
  assert.match(txt,/Kangaskhan.*2 left/);assert.match(txt,/Farfetch.*Poison/)
  assert.match(await watch.getAttribute('aria-label'),/Solar Beam in 42 ticks/)
  await page.screenshot({path:dir+'/'+width+'-watch.png'})
  await watch.tap()
  await wait(()=>game.page==='mission')
  const lines=await page.locator('#modal').innerText()
  for(const q of ['Kangaskhan','2 of 3','Poison','Solar Beam','Burn','Try a ball'])assert.ok(lines.includes(q),lines)
  await cmd('close')
  await page.evaluate(()=>showWatch(false,1))
  const manual=await expect(width,height)
  assert.match(manual,/Tracked Farfetch.*Poison/)
  await page.evaluate(()=>showWatch(true,1))
  console.log(width+'×'+height,txt)
 }
 await page.setViewportSize({width:320,height:568})
 await page.waitForTimeout(200)
 await page.evaluate(()=>{
  game.b.casts=[];game.b.units.find(u=>u.uid===game.b.trailUid).status={}
  showWatch(true,2)
 })
 const line=await expect(320,568)
 assert.match(line,/Auto Catch.*1 left.*Kangaskhan.*Burn/)
 await page.evaluate(()=>{
  game.b.units.find(u=>u.luminous).status={}
  showWatch(true,0)
 })
 assert.match(await expect(320,568),/Auto Catch.*3 left.*Kangaskhan/)
 await page.evaluate(()=>showWatch(false,0))
 assert.equal(await watch.count(),0)
 for(const [kind,id]of [['first',16],['new',19],['shiny',19],['caught',16]]){
  const {b,v,w}=plainFight({team:[25,1],enemy:[id,43],wild:true})
  const caught=kind==='caught'?[id]:[]
  if(kind==='first')b.tutorial='catch'
  v.luminous=kind==='shiny'
  b.bag['Master Ball']=1
  const before=structuredClone(b)
  assert.ok(act(b,itemMove('Master Ball'),v.i))
  const throwEvent=b.events.find(e=>e.type==='capture')
  assert.ok(throwEvent?.success)
  throwEvent.moment=captureMoment({c:{caught},b,ctx:{expedition:{}}},before,throwEvent)
  assert.equal(throwEvent.moment.kind,kind)
  await page.evaluate(async ({before,throwEvent,peer})=>{
   await game.start(before,{main:0,read:true},true)
   const f=game.stage
   await Promise.all([...f.models.values()].map(a=>a.ready))
   f.settings.reduced=throwEvent.moment.kind==='caught'
   f.settings.speed=1.5
   window.reactions=[]
   const a=f.models.get(peer),play=a.play
   a.play=(name,...args)=>{reactions.push(name);return play(name,...args)}
   window.finished=f.animate([throwEvent],undefined,undefined,before)
  },{before,throwEvent,peer:w.uid})
  if(kind==='shiny'){
   await page.waitForTimeout(350)
   await page.setViewportSize({width:844,height:390})
  }
  await page.evaluate(()=>finished)
  const card=page.locator('.field-receipt[data-actor="'+v.uid+'"]')
  const txt=await card.innerText({timeout:1200})
  assert.ok(txt.includes(throwEvent.moment.title)&&txt.includes(v.name),txt)
  assert.equal(txt.includes('New Pokédex entry'),kind!=='caught')
  if(kind!=='caught')assert.ok((await page.evaluate(()=>reactions)).some(n=>n==='notice'||n==='snarl'))
  await page.screenshot({path:dir+'/'+kind+'-caught.png'})
  console.log('Reaction',kind,txt.replaceAll('\n',' '))
 }
},1366,768,undefined,true)
