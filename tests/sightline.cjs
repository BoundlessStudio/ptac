// Measure actual rendered materials through both sides of an orbit and a
// terrain rebuild. Never force props on or off to produce the test.
require('./launch.cjs')(async({page,cmd,assert,snap,wait,cell})=>{
 const pose=async(angle,pitch=.5)=>{
  await page.evaluate(({angle,pitch})=>{
   const f=game.stage
   f.pose.angle=f.view.angle=angle;f.pose.pitch=f.view.pitch=pitch;f.layout()
  },{angle,pitch})
 }
 const read=()=>page.evaluate(()=>game.stage.garden.occluders.map(o=>({
  key:o.key,alpha:o.obj.material.opacity,target:o.target,fade:o.fade,allVisible:o.parts.every(p=>p.obj.visible),
  transparent:o.obj.material.transparent,parts:o.parts.length
 })))
 await snap('fade-day')
 await pose(0,1.52)
 await wait(()=>game.stage.garden.occluders.every(o=>o.applied&&o.fade===0))
 const full=await read()
 assert.ok(full.length>4)
 assert.deepEqual(full.filter(o=>!o.allVisible||o.alpha!==1),[])
 const log=await page.evaluate(async()=>{
  const f=game.stage
  const sequence=[]
  for(let n=0;n<=168;n++){
   f.pose.angle=f.view.angle=n*Math.PI/84
   f.pose.pitch=f.view.pitch=.37;f.layout()
   await new Promise(requestAnimationFrame)
   sequence.push(f.garden.occluders.map(o=>[o.obj.material.opacity,o.parts.every(({obj})=>obj.visible)]))
  }
  return sequence
 })
 const stats=full.map((o,i)=>{
  const a=log.map(row=>row[i][0])
  return {key:o.key,min:Math.min(...a),between:a.filter(v=>v>.15&&v<.98).length,
   delta:Math.max(...a.slice(1).map((v,j)=>Math.abs(v-a[j]))),visible:log.every(row=>row[i][1])}
 })
 assert.ok(stats.every(o=>o.visible&&o.delta<.31))
 for(const kind of ['prop','view','ledge']){
  const hits=stats.filter(o=>o.key.startsWith(kind)&&o.min<.82)
  console.log(kind,hits.length,'faded',Math.min(...hits.map(x=>x.min)),'largest step',Math.max(...hits.map(x=>x.delta)))
  if(kind!=='ledge')assert.ok(hits.some(o=>o.between>=3),kind)
 }
 const idx=stats.findIndex(o=>o.key.startsWith('prop')&&o.min<.17)
 assert.ok(idx!==-1)
 const picked=log.findIndex(row=>row[idx][0]<.17)
 await pose(picked*Math.PI/84,.37)
 await page.waitForTimeout(460)
 await snap('fade-through')
 const same=await page.evaluate(()=>{
  const f=game.stage
  const before=f.garden.occluders.map(o=>o.obj.material.opacity)
  f.rebuild();f.updateLabels()
  return f.garden.occluders.every((o,i)=>Math.abs(o.obj.material.opacity-before[i])<.001)
 })
 assert.ok(same)
 await cmd('resetView')
 await page.waitForTimeout(1200)
 const {fieldParty}=await import('./kanto-fixtures.mjs'),{save}=await import('./kanto-path.mjs')
 await page.evaluate(data=>game.load(data),save(fieldParty(127)))
 await wait(()=>game.page==='world')
 await snap('atlas-new')
 await page.evaluate(()=>{game.c.hour=22;game.world()})
 await wait(()=>!!document.querySelector('.k-map.k-night'))
 await snap('atlas-night')
 await page.evaluate(()=>game.dispatch('locate:pewter'))
 await snap('atlas-district')
 await page.evaluate(()=>game.dispatch('mission:coach0'))
 await snap('atlas-brief')
 const {template,validateMap}=await import('../src/workshop.js')
 const {setup,customBattle}=await import('../src/challenges.js')
 const {at,valid}=await import('../src/boards.js')
 const {fieldSite}=await import('../src/kanto/field-sites.js')
 const def=template(-1),{map}=def
 def.teams=[[25],[19]];def.objective='defeat'
 map.starts=[[at(map,1,3).i],[at(map,8,5).i]]
 at(map,5,4).prop='tree'
 // Changing starts keeps Route 1's scenery. Select a workshop windmill
 // explicitly for the paired pines and use the editor's real save context.
 assert.equal(fieldSite(map).key,'meadow')
 map.feature='mill'
 const rules={...setup('sandbox'),...validateMap(def),edit:true,wild:false}
 const b=customBattle(rules),tree=at(b,5,4),end=at(b,5,3)
 assert.equal(fieldSite(b),null)
 await page.evaluate(async ({b,rules})=>{
  game.settings.reduced=false
  await game.start(b,{kind:rules.kind,edit:true,rules})
 },{b,rules})
 assert.doesNotMatch(await page.locator('body').innerText(),/Save paused/)
 await pose(0,.46)
 await page.waitForTimeout(430)
 // Two decorative pines share the western shelf. A single threatened
 // cell behind the first pine must not hide its neighbor or the island.
 const edge=at(b,0,1)
 const fringe=()=>page.evaluate(()=>{
  const {occluders,blockers}=game.stage.garden
  return occluders.filter(o=>o.tree&&!o.t&&o.x< -5).sort((a,c)=>a.x-c.x).map(o=>({
   alpha:o.parts.map(p=>p.obj.material.opacity),solid:blockers.includes(o),visible:o.obj.material.visible,
   separate:!occluders.some(m=>m.landmark&&m.parts.some(p=>p.obj===o.obj))
  }))
 })
 await pose(-1.7,.46)
 await page.evaluate(i=>game.stage.cells('none',[],-1,[],{orders:[{cells:[i]}]}),edge.i)
 await page.waitForTimeout(520)
 const pines=await fringe()
 assert.deepEqual(pines.map(p=>p.alpha),[[0,.2,1],[1,.54,1]])
 assert.ok(pines.every(p=>p.separate&&!p.solid)&&!pines[0].visible)
 await pose(0,.46)
 await page.evaluate(()=>game.stage.cells())
 await page.waitForTimeout(520)
 assert.ok((await fringe()).every(p=>p.visible&&p.alpha[0]===1))
 const inspect=()=>page.evaluate(i=>{
  const f=game.stage,o=f.garden.blockers.find(o=>o.t.i===i)
  return {opacity:o.parts.map(p=>p.obj.material.opacity),canopy:o.obj.material.visible,
   rooted:o.parts[2].obj.material.visible&&!o.parts[2].obj.material.transparent,
   contact:o.parts[1].contact,shadow:!!o.obj.customDepthMaterial,tile:o.t}
 },tree.i)
 const check=async hidden=>{
  const state=await inspect()
  assert.deepEqual(state.opacity,hidden?[0,.2,1]:[1,.54,1])
  assert.equal(state.canopy,!hidden)
  assert.ok(state.rooted&&state.contact&&state.shadow)
  assert.equal(state.tile.prop,'tree')
  assert.equal(valid(state.tile),false)
 }
 await check(false)
 // A highlighted path or target behind this tree is enough even when
 // neither actor occupies the cell yet. A range grid alone isn't.
 for(const mode of ['move','attack']){
  await page.evaluate(({i,mode})=>game.stage.cells(mode,[i],i,[i]),{i:end.i,mode})
  await page.waitForTimeout(440)
  await check(true)
  await pose(Math.PI,.46)
  await page.waitForTimeout(520)
  await check(false)
  await page.evaluate(i=>game.stage.cells('move',[i]),end.i)
  await pose(0,.46)
 }
 await check(false)
 await page.evaluate(i=>{
  const f=game.stage
  const o=f.garden.blockers.find(o=>o.t.i===i)
  game.trees=[]
  const log=()=>{
   if(!game.trees)return
   game.trees.push({alpha:o.obj.material.opacity,shown:o.parts.every(p=>p.obj.visible),angle:f.pose.angle,
    contact:o.parts[1].obj.material.opacity,stump:o.parts[2].obj.material.opacity})
   requestAnimationFrame(log)
  }
  log()
 },tree.i)
 await cell(end.i)
 await wait(()=>!game.acting&&game.b.units[0].moved)
 await page.waitForTimeout(400)
 await check(true)
 await snap('walk-occluded')
 await cmd('move')
 await wait(()=>!game.b.units[0].moved)
 await page.waitForTimeout(520)
 await check(false)
 const frames=await page.evaluate(()=>{const frames=game.trees;delete game.trees;return frames})
 const min=frames.reduce((best,s,i)=>frames[best].alpha<s.alpha?best:i,0)
 const middle=s=>s.alpha>.08&&s.alpha<.94
 assert.ok(frames.every(s=>s.shown&&s.angle===0))
 assert.ok(frames.every(s=>s.stump===1&&Math.abs(s.contact-(.2+.34*s.alpha))<1e-7))
 assert.ok(frames[min].alpha<.08&&frames[0].alpha===1&&frames.at(-1).alpha===1)
 assert.ok(frames.slice(0,min).filter(middle).length>=3&&frames.slice(min).filter(middle).length>=3)
 console.log('Rebuild, a stationary camera with a moving unit, undo and world art checked.',frames.length,'frames.')
},1440,900)
