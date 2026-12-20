require('./launch.cjs')(async({page,cmd,wait,snap,ready,assert,cell})=>{
 await cell(49);await wait(()=>game.mode==='skills')
 await cmd('menu');await cmd('modes');await cmd('riverLesson');await ready()
 const status=()=>page.evaluate(()=>({lesson:game.b.lesson,current:game.b.cur,wet:game.b.tiles[51].kind,prop:game.b.tiles[39].prop,burn:game.b.tiles[39].burn,hp:game.b.units.slice(5,7).map(v=>v.hp),pika:game.b.units[1].i,lapras:game.b.units[2].i}))
 await snap('riverLesson')
 let last=await status()
 for(let i=0;i<5;i++){
  assert.equal(last.lesson,i)
  await cmd('lessonAim')
  if(i===1){
   // The design book shows the real Route 1 forecast. Never leave Surf's
   // previous hit numbers in the callouts for the next attack.
   await page.locator('#float [data-act="confirm"]:visible').waitFor()
   const text=(await page.locator('#float').innerText()).replace(/\s+/g,' ')
   assert.match(text,/Snorlax .*?−26 HP/)
   assert.match(text,/Golduck .*?−62 HP/)
   const markers=await page.locator('.field-result').evaluateAll(rows=>rows.map(r=>r.getAttribute('aria-label')))
   assert.ok(markers.some(label=>/Snorlax · −26 HP/.test(label)))
   assert.ok(markers.some(label=>/Golduck · −62 HP/.test(label)))
   assert.deepEqual(await page.evaluate(()=>{
    const marked=new Set([...document.querySelectorAll('.field-result')].map(r=>r.dataset.result))
    return [...document.querySelectorAll('.field-receipt')].filter(r=>marked.has(r.dataset.actor)).map(r=>r.innerText)
   }),[])
  }
  if(i===1||i===2)await snap('lessonAim'+i)
  await cmd('confirm')
  if(i===2){await page.waitForTimeout(713);await snap('riding')}
  await wait(()=>!game.acting)
  const next=await status()
  console.log(next)
  if(i===0)assert.equal(next.wet,'water')
  if(i===1){
   assert.ok(next.hp.every((n,j)=>n<last.hp[j]))
   assert.deepEqual(next.hp.map((n,j)=>last.hp[j]-n),[26,62])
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

