// Visual checks on the live campaign geometry. The encounter and projection
// come from the engine. The only shortcut is setting up the pre-impact turn.
require('./kanto-story-driver.cjs')(async ui=>{
 const {page,wait,assert,hit,at,view,renders,resize,devices,put,visit,clear}=ui
 const {postgame}=await import('./kanto-fixtures.mjs')
 const {encounterFor,aim}=await import('./kanto-phase-field.mjs')
 const {catalogByKey,contextOf}=await import('../src/story.js')
 const {encounter}=await import('../src/campaign.js')
 const {unit,projectImpact}=await import('../src/combat.js')
 const {moves}=await import('../src/rules.js')
 const angles=[[0,false],[1,true],[2,false],[3,true]]
 const turn=async (angle,close,focus)=>{
  const metrics=await page.evaluate(async({angle,close,focus})=>{
   const s=game.stage,b=game.b
   for(const ref of [s.pose,s.view])Object.assign(ref,{angle:.507+angle*Math.PI/2,pitch:close?.48:.58,zoom:close?1.62:1,x:0,y:0})
   s.phone.manual=false;s.phone.overview=!close;s.layout()
   if(close&&!s.phone.enabled){
    const {x,y}=s.point(b.tiles[focus],.32)
    for(const ref of [s.pose,s.view])Object.assign(ref,{x:x/s.w-.5,y:.5-y/s.h})
    s.layout()
   }
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
   const p=s.point(b.tiles[focus],.045)
   return {landmarks:s.garden.occluders.filter(o=>o.landmark).length,site:s.garden.site.key,
    valid:s.camera.projectionMatrix.elements.every(Number.isFinite),error:s.gfx.getContext().getError(),
    visible:p.x>0&&p.x<s.w&&p.y>0&&p.y<s.h,triangles:s.post.stats.triangles}
  },{angle,close,focus})
  assert.equal(metrics.error,0)
  assert.ok(metrics.valid&&metrics.triangles>0)
  assert.equal(metrics.landmarks,3)
  if(!close)assert.ok(metrics.visible)
  return metrics.site
 }
 const visual=async (key,t,site)=>{
  for(const d of devices){
   await resize(d)
   for(const [angle,close] of angles){
    const actual=await turn(angle,close,t)
    if(site)assert.equal(actual,site)
    await view(key+'-'+angle+(close?'-close':''))
   }
  }
 }
 // The Grunt introduces both trucks. The Journal check confirms Jenny
 // gives the report after the same mission. Flag and beacon obey normal rules.
 for(const [key,site] of [['ambush','roadblock'],['celadon2','celadon'],['intercept','plant']]){
  await resize(devices[0])
  const c=postgame(),q=catalogByKey[key],ctx={...contextOf(q),intro:true}
  if(key==='intercept')clear(c,'warden')
  visit(c,q.place)
  c.cityStep=5
  const b=encounter(c,ctx)
  await put(c,b,ctx);await at('scene')
  let text=await ui.modal()
  await renders(key+'-intro')
  while(await ui.action('nextLine').count()){
   await hit('nextLine')
   text+=' '+await ui.modal()
  }
  if(key==='ambush')assert.match(text,/Rocket Grunt/)
  if(key==='celadon2')assert.match(text,/bridge/i)
  if(key==='intercept')assert.match(text,/beacon/i)
  await hit('enterBattle')
  await wait(()=>game.player()&&!game.page)
  await visual(key,b.goal??38,site)
  console.log(key+': introduction, landscape, portrait, two normal views and two rotated close-ups checked.')
 }
 // Inspect all twenty casts, including consecutive thresholds without
 // moving the boss. Check the actual WebGL overlay material on every cell.
 for(const id of [144,145,146,150,151])for(const side of ['a','b']){
  let b=encounterFor(id,side)
  aim(b)
  const key='legend'+id+side
  for(let phase=1;phase<=2;phase++){
   const v=unit(b,b.mark),u=b.units[0],target=b.tiles[v.i]
   const witness=b.units.find(m=>m.hp&&!m.side&&m!==u&&!m.reserve&&!m.npc)
   v.hp=Math.floor(v.max*(phase===1?.66:.33))+1
   for(const m of b.units)m.at=b.time+500
   Object.assign(u,{turns:3,energy:u.cap,at:b.time})
   b.cur=u.uid;witness.at=b.time+1
   const expected=projectImpact(b,u,moves.Swift,target)
   const effect=expected.events.find(e=>e.phase===phase+1)
   const name=key+'-phase'+(phase+1)
   await resize(devices[0])
   await page.evaluate(async data=>{
    game.autosave=false
    game.settings.speed=2.5;game.settings.reduced=true
    await game.start(data,{kind:'sandbox'})
   },b)
   await wait(()=>!game.page&&game.player())
   await hit('skills')
   await hit('compareFoe:'+v.uid)
   await hit('aim:Swift')
   await wait(()=>game.projection?.phase&&document.querySelector('.phase-warning'))
   const check=async()=>{
    const plan=await page.evaluate(()=>{
     const {phase,changes}=game.projection,s=game.stage,b=game.b
     const missing=phase.cells.filter(i=>{
      if(phase.edict==='echo')return false
      const t=b.tiles[i],type=changes.flood?.includes(i)?'flood':changes.freeze?.includes(i)?'freeze':phase.edict==='seed'?'growth':'danger'
      return !s.over.children.some(a=>a.material===s.markers[type]&&a.position.x===t.x-(b.w-1)/2&&a.position.z===t.z-(b.h-1)/2)
     })
     return {missing,phase,warning:document.querySelector('.phase-warning')?.textContent}
    })
    assert.deepEqual(plan.missing,[],name)
    assert.deepEqual(plan.phase.cells,effect.cells)
    assert.ok(plan.warning.includes(effect.warning))
   }
   await check()
   if(effect.edict==='storm'){
    const warnings=await page.locator('.battle-note.risk').allTextContents()
    assert.ok(warnings.some(x=>x.includes('Crosswind · Pikachu')))
    assert.ok(warnings.every(x=>!x.includes('Friendly fire')))
   }
   const cue=page.locator('.phase-warning').first()
   await cue.scrollIntoViewIfNeeded()
   await view(name)
   if(side==='b'||id===151){
    for(const d of devices.slice(1)){
     await resize(d)
     await check()
     await cue.scrollIntoViewIfNeeded()
     await view(name)
    }
   }
   if(phase===2&&side==='b'){
    await resize(devices[0]);await turn(1,true,v.i)
    await view(name+'-rotated')
   }
   await hit('confirm')
   await wait(p=>game.b.units.find(v=>v.uid===game.b.mark).phase===p&&game.player()&&!game.acting,phase+1,35000)
   const after=await page.evaluate(()=>({weather:game.b.weather,tiles:game.b.tiles,log:game.b.log}))
   assert.equal(after.weather,expected.weather)
   assert.deepEqual(after.tiles,JSON.parse(JSON.stringify(expected.tiles)))
   assert.ok(after.log.includes(effect.warning))
   await view(name+'-resolved')
   b=expected
   console.log(name+' · '+effect.name+' · '+effect.cells.length+' highlighted and resolved.')
  }
 }
})
