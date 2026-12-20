const fs=require('node:fs')
require('./launch.cjs')(async({page,cmd,ready,wait,assert})=>{
 const {createMon,ids,species}=await import('../src/roster.js')
 const folder='.work/trainer/switch-portraits'
 fs.mkdirSync(folder,{recursive:true})
 const roster=[26,134,8,2,5,17,71]
 const screen=k=>wait(name=>game.page===name,k)
 await cmd('menu');await cmd('retire');await cmd('leave');await screen('world')
 await page.evaluate(list=>{
  const c=game.c
  c.box.push(...list)
  c.order=[4,5,6,7,8,9]
  c.seen=c.caught=[...new Set(c.box.map(m=>m.id))]
  game.world()
 },roster.map(id=>createMon(id,25)))
 await cmd('team');await cmd('team:box');await cmd('detail:10');await cmd('deployMember');await screen('swap')
 const rows=page.locator('[data-act^="replace:"]')
 const read=async()=>rows.evaluateAll(buttons=>buttons.map(button=>{
  const f=button.querySelector('.face'),a=f.getBoundingClientRect(),b=button.querySelector('b').getBoundingClientRect()
  const style=getComputedStyle(f),img=f.querySelector('.sheet-image')
  return {name:button.textContent,slot:+button.dataset.act.split(':')[1],width:f.offsetWidth,height:f.offsetHeight,
   x:-img.offsetLeft/f.clientWidth,y:-img.offsetTop/f.clientHeight,shiny:new URL(img.src).pathname.endsWith('shiny.webp'),
   w:img.offsetWidth/f.clientWidth,h:img.offsetHeight/f.clientHeight,clip:style.overflow,
   gap:Math.round(b.x-a.right),round:style.borderRadius==='50%',overflow:button.scrollWidth>button.clientWidth+1}
 }))
 const check=async(list,skip=-1)=>{
  const info=await read()
  assert.equal(info.length,list.length-(skip<0?0:1))
  for(const f of info){
   assert.notEqual(f.slot,skip)
   const m=list[f.slot],pos=m.id-1
   assert.deepEqual([f.width,f.height,f.round],[48,48,true],f.name+' should use a circular portrait')
   assert.ok(f.gap>=5&&f.gap<=20&&!f.overflow,JSON.stringify(f))
   assert.match(f.clip,/hidden|clip/)
   assert.deepEqual([f.x||0,f.y||0,f.w,f.h],[pos%13,Math.floor(pos/13),13,12])
   assert.equal(f.shiny,!!m.luminous)
   assert.ok(f.name.includes(m.nickname||species[m.id].name))
  }
 }
 const party=roster.slice(0,6).map(id=>({id}))
 const screenshot=async key=>{
  await page.mouse.move(1,1);await page.waitForTimeout(180)
  await page.screenshot({path:folder+'/'+key+'.png'})
 }
 await page.setViewportSize({width:779,height:482})
 await screenshot('779')
 console.log('Victreebel choices:',(await read()).map(f=>f.name+' '+f.width+'×'+f.height).join(', '))
 await check(party)
 for(const [width,height] of [[1440,900],[1024,768],[844,390],[746,560],[745,560],[568,320],[390,844],[320,568]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(85)
  await check(party)
  const visible=await rows.evaluateAll(buttons=>buttons.every(btn=>{
   const r=btn.getBoundingClientRect(),p=btn.closest('.dialog-body').getBoundingClientRect()
   return r.top>=p.top-1&&r.bottom<=p.bottom+1
  }))
  assert.ok(visible,'All six positions should fit at '+width+' × '+height)
  if([1440,390,568,320].includes(width))await screenshot(String(width))
  if(width===1440)await page.locator('.dialog').screenshot({path:folder+'/switcher.png'})
 }
 await page.setViewportSize({width:1100,height:780})
 await cmd('replace:1');await screen('team')
 const order=()=>page.evaluate(()=>game.c.order)
 assert.deepEqual(await order(),[4,10,6,7,8,9])
 party[1]={id:71}
 await cmd('detail:10');await cmd('swap');await screen('swap')
 await check(party,1)
 await cmd('replace:4');await screen('team')
 assert.deepEqual(await order(),[4,8,6,7,10,9])
 await page.reload();await ready();await screen('world')
 assert.deepEqual(await order(),[4,8,6,7,10,9])
 // Inspect every base portrait and its shiny atlas cell in the actual chooser.
 await page.setViewportSize({width:320,height:568})
 for(const luminous of [false,true])for(let n=0;n<ids.length;n+=6){
  const list=Array.from({length:6},(_,j)=>createMon(ids[(n+j)%ids.length],28,73,luminous))
  list[0].nickname='WWWWWWWWWWWWWWW'
  await page.evaluate(list=>{
   const c=game.c
   c.order.forEach((v,j)=>{c.box[v]=list[j]})
   game.monIndex=5;game.swapMenu()
  },list)
  await check(list)
 }
 console.log('Both switch paths, 9 viewports, 151 standard and shiny portraits, long nicknames, swap and reload passed.')
},1440,900)


