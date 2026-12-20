const fs=require('node:fs')
require('./launch.cjs')(async({page,cmd,wait,ready,snap,assert})=>{
 fs.mkdirSync('.work/calls',{recursive:true})
 const watch=async()=>page.evaluate(()=>{
  const a=game.audio,play=a.cry
  window.heard=[]
  a.cry=function(id,...args){
   const old=a.voice
   play.call(this,id,...args)
   if(a.voice&&old!==a.voice)heard.push(id)
  }
 })
 await cmd('menu');await cmd('retire');await cmd('leave')
 await wait(()=>game.page==='world')
 await page.evaluate(()=>{
  game.c.trail=10;game.c.clues={10:2};game.world()
  game.settings.sound=true;game.options();game.audio.unlock();game.audio.toggle()
 })
 await watch()
 await cmd('explore')
 await cmd('formation')
 await wait(()=>game.ready&&game.formation?.choices?.size&&!game.acting)
 assert.deepEqual(await page.evaluate(()=>heard),[])
 await cmd('formStart')
 await wait(()=>game.ready&&!game.formation&&heard.length>0)
 const state=await page.evaluate(()=>{
  const b=game.b,shown=b.units.filter(u=>u.wild&&u.hp&&!u.reserve)
  return {calls:heard,id:(shown.find(u=>u.luminous)||shown.find(u=>u.uid===b.trailUid)||shown[0]).id,
   message:document.querySelector('#toast').textContent}
 })
 assert.deepEqual(state.calls,[state.id]);assert.match(state.message,/appeared!$/)
 await snap('calls/tracking')
 await page.reload();await ready()
 assert.equal(await page.evaluate(()=>!!game.audio.voices?.size),false,'resume is silent')
 await watch()
 await page.evaluate(async()=>{
  const b=game.b,foes=b.units.filter(u=>u.wild)
  for(const u of foes)u.luminous=false
  b.trailUid=foes[0].uid
  foes[1].luminous=true
  await game.start(b,game.ctx,true)
 })
 assert.deepEqual(await page.evaluate(()=>heard),[await page.evaluate(()=>game.b.units.filter(u=>u.wild)[1].id)])
 assert.match(await page.locator('#toast').innerText(),/Shiny/)
 await page.setViewportSize({width:390,height:844});await snap('calls/shiny')
 const overlaps=[]
 for(const [width,height] of [[390,844],[320,568],[412,892],[640,720],[660,540],[568,320],[667,375],[720,390],[844,390],[932,430],[1366,768]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(250)
  for(const first of [true,false]){
   const issue=await page.evaluate(first=>{
    game.toast(first?'✦ Shiny Jigglypuff appeared!':'Blastoise · Hydro Pump',1800,first)
    const a=document.querySelector('#toast').getBoundingClientRect()
    return [...document.querySelectorAll('.order,.mission-title,.field-order,.obj,.tools,.camera-tools')].filter(el=>{
     const b=el.getBoundingClientRect()
     return b.width&&a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top
    }).map(el=>el.className)
   },first)
   if(issue.length)overlaps.push([width,height,first,...issue])
   if(first&&[320,390,568,844].includes(width))await snap('calls/cue-'+width)
  }
 }
 assert.deepEqual(overlaps,[])
 await page.evaluate(async()=>{
  const b=game.b,foes=b.units.filter(u=>u.wild)
  foes[1].reserve=true
  game.audio.stopCry();heard.length=0
  await game.start(b,game.ctx,true)
 })
 assert.deepEqual(await page.evaluate(()=>heard),[await page.evaluate(()=>game.b.units.filter(u=>u.wild)[0].id)])
 // A faded attack label should not reappear as the last item during
 // screen reader navigation of an unrelated command or dialogue.
 const notice=page.locator('#toast')
 await page.evaluate(()=>game.toast('Squirtle · False Swipe',4000))
 assert.match(await notice.ariaSnapshot(),/Squirtle · False Swipe/)
 await page.evaluate(()=>game.toast('Pidgey · Gust',120))
 await page.waitForFunction(()=>!document.querySelector('#toast.on'))
 await page.waitForFunction(()=>getComputedStyle(document.querySelector('#toast>span')).visibility==='hidden')
 assert.doesNotMatch(await notice.ariaSnapshot(),/Squirtle|Pidgey/)
 await cmd('menu');await cmd('settings')
 for(const [width,height] of [[320,568],[390,844],[480,320],[568,320],[844,390],[1280,800]]){
  await page.setViewportSize({width,height});await page.waitForTimeout(125)
  const errors=await page.evaluate(()=>[...document.querySelectorAll('.settings-grid,.settings-grid>div,.settings-grid button,.dialog,.foot')]
   .filter(x=>x.clientWidth&&x.scrollWidth>x.clientWidth+1).map(x=>x.className))
  assert.deepEqual(errors,[],width+' × '+height+' '+errors)
  const controls=await page.evaluate(()=>{
   const body=document.querySelector('.game-settings .dialog-body').getBoundingClientRect()
   return [...document.querySelectorAll('.sound-level input')].map(el=>{
    const r=el.getBoundingClientRect()
    return [el.dataset.opt,r.width>=92&&r.top>=body.top-1&&r.bottom<=body.bottom+1&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el]
   })
  })
  assert.deepEqual(controls,['music','effects','cries','ui'].map(k=>[k,true]),width+' × '+height+' audio controls')
  if(width===390||width===1280||width===480)await snap('calls/settings-'+width)
 }
 console.log('Wild, tracked and Shiny entry calls, reserves, formation, reload and eleven battle layouts and six settings layouts passed.')
})

