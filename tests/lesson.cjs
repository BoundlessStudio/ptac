require('./launch.cjs')(async({page,cmd,wait,snap,ready,assert,cell})=>{
 await cell(49);await wait(()=>game.mode==='skills')
 await cmd('menu');await cmd('modes');await cmd('riverLesson');await ready()
 const status=()=>page.evaluate(()=>({lesson:game.b.lesson,current:game.b.cur,wet:game.b.tiles[51].kind,prop:game.b.tiles[39].prop,burn:game.b.tiles[39].burn,hp:game.b.units.slice(5,7).map(v=>v.hp),pika:game.b.units[1].i,lapras:game.b.units[2].i}))
 await snap('riverLesson')
 let last=await status()
 for(let i=0;i<5;i++){
  assert.equal(last.lesson,i)
  await cmd('lessonAim')
  if(i===1||i===2)await snap('lessonAim'+i)
  await cmd('confirm')
  if(i===2){await page.waitForTimeout(713);await snap('riding')}
  await wait(()=>!game.acting)
  const next=await status()
  console.log(next)
  if(i===0)assert.equal(next.wet,'water')
  if(i===1){
   assert.ok(next.hp.every((n,j)=>n<last.hp[j]))
   await page.reload();await ready()
   assert.deepEqual(await status(),next)
  }
  if(i===2){assert.equal(next.pika,72);assert.equal(next.lapras,61)}
  if(i===3)assert.equal(next.prop,'vines')
  if(i===4){assert.equal(next.prop,'');assert.ok(next.burn>0)}
  last=next
 }
 await wait(()=>game.page==='lessonComplete');await snap('riverDone');await cmd('lessonEnd')
 await cmd('laboratory')
 await page.locator('[data-opt=lab-turn]').selectOption('3')
 await cmd('closeLab')
 assert.equal((await status()).current,3)
 await cmd('skills');await cmd('aim:Ice Beam');await cell(50);assert.equal(await page.evaluate(()=>game.target),50);await cmd('confirm');await wait(()=>!game.acting)
 assert.equal(await page.evaluate(()=>game.b.tiles[50].kind),'ice')
 await cmd('menu');await cmd('retire');await cmd('leave');await ready()
 assert.deepEqual(await page.evaluate(()=>[game.b.units[0].id,game.b.units[0].i,game.mode]),[25,49,'skills'])
})

