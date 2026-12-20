// The city services use task rows, not the in-battle Move Reminder.
// Check the actual clips, their surrounding buttons and the species shown.
const reveal=require('./kanto-open-group.cjs')
const layout=require('./portrait-layout.cjs')
require('./launch.cjs')(async({page,wait,assert,snap})=>{
 const cmd=async k=>{await reveal(page,k,true);await page.locator('[data-act="'+k+'"]:visible').last().tap()}
 const {createMon}=await import('../src/roster.js')
 const {postgame}=await import('./kanto-fixtures.mjs')
 const {clear,verify}=await import('./kanto-path.mjs')
 const show=async name=>wait(k=>game.page===k,name)
 const sizes=[[1440,900],[1040,680],[844,390],[736,414],[568,320],[480,320],[768,1024],[430,932],[393,803],[375,667],[320,568]]
 await cmd('menu');await cmd('retire');await cmd('leave');await show('world')
 const c=postgame()
 c.cityStep=5
 for(const name of ['Clover & Co','WWWWWWWWWWWWWWW']){
  const m=createMon(69,7,81,name.startsWith('C'))
  m.nickname=name
  c.order.push(c.box.push(m)-1)
 }
 if(!c.caught.includes(69))c.caught.push(69)
 if(!c.seen.includes(69))c.seen.push(69)
 verify(c)
 const open=async()=>{await page.evaluate(c=>{game.c=c;game.world()},c);await show('world')}
 const check=async(label,row,order,size)=>{
  const rows=page.locator(row)
  await rows.first().waitFor()
  await page.locator(row+' .face img').evaluateAll(imgs=>Promise.all(imgs.map(x=>x.decode())))
  for(const [width,height] of sizes){
   await page.setViewportSize({width,height});await page.waitForTimeout(110)
   const issues=await page.evaluate(layout,'.dialog,.dialog-head,.dialog-body,.dialog-head>div,.foot,.dialog .face,'+row)
   if(issues.length||width===393||width===844)await snap('kanto/portraits/'+label+'-'+width)
   assert.deepEqual(issues,[],[label,width,height].join(' '))
   const shown=await rows.evaluateAll(buttons=>buttons.map(b=>{
    const el=b.querySelector('.face'),img=el.querySelector('img'),box=el.getBoundingClientRect()
    const a=b.getBoundingClientRect(),style=getComputedStyle(el)
    return [el.offsetWidth,el.offsetHeight,Math.abs(box.width-box.height)<.1,style.borderRadius,1+Math.round(-13*img.offsetLeft/img.offsetWidth)+13*Math.round(-12*img.offsetTop/img.offsetHeight),new URL(img.src).pathname.endsWith('shiny.webp'),box.left>=a.left-1&&box.right<=a.right+1]
   }))
   assert.deepEqual(shown,order.map(i=>[size,size,true,'50%',c.box[i].id,!!c.box[i].luminous,true]),label+' '+width)
  }
 }
 await open()
 await cmd('reminder');await show('reminder')
 await check('move-reminder','[data-act^="recallMoves:"]',c.order,43)
 assert.match(await page.locator('[data-act="recallMoves:4"]').innerText(),/Clover & Co/)
 await cmd('world');await show('world')
 await cmd('partyHome');await show('team')
 for(const i of [4,5]){
  await cmd('detail:'+i);await cmd('swap');await show('swap')
  const name=c.box[i].nickname
  assert.equal(await page.locator('.dialog-head h2').textContent(),'Switch '+name+' with…')
  assert.match(await page.locator('.dialog-head .overline').textContent(),new RegExp('Party 0'+(i+1)+' · Bellsprout'))
  await check('switch-'+i,'.swap-grid .location',c.order.filter(k=>k!==i),48)
  if(i===4){await cmd('profile:bio');await cmd('team:party')}
 }
 await page.locator('[data-act="replace:4"]').tap()
 await show('team')
 assert.deepEqual(await page.evaluate(()=>game.c.order),[...c.order.slice(0,4),5,4])
 for(const key of ['cinnabar0','cinnabar1','cinnabar2'])clear(c,key)
 await open()
 await cmd('visitLab');await show('lab')
 await check('lab','[data-act^="labTrain:"]',c.order,34)
 assert.match(await page.locator('[data-act="labTrain:4"]').innerText(),/Clover & Co/)
 console.log('City Move Reminder, duplicate partners, party order and Cinnabar training kept the correct round portraits across',sizes.length,'sizes.')
},1440,900,null,true)
