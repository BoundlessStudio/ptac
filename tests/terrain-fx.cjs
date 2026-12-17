require('./launch.cjs')(async({page,cmd,wait,snap,assert})=>{
 const {riverSetup,customBattle}=await import('../src/challenges.js')
 const b=customBattle(riverSetup())
 await cmd('menu');await cmd('modes');await cmd('gameMode:sandbox')
 const cells=[36,37,38,39,40,41,58,59,60,61,62,63]
 const conditions=[{prop:'wall',wallType:'Ice'},{prop:'vines'},{prop:'wall',wallType:'Steel'},{prop:'wall'},{burn:3},{cloud:1},{burn:2},{cloud:2},{burn:2,cloud:3},{burn:2},{cloud:2},{burn:2,cloud:3}]
 for(const [j,i] of cells.entries())Object.assign(b.tiles[i],{prop:'',kind:'grass'},conditions[j])
 await page.evaluate(async b=>{
  await game.start(b,{kind:'sandbox'})
  const f=game.stage
  f.view.zoom=f.pose.zoom=1.47
  f.view.angle=f.pose.angle=.28
  f.layout()
 },b)
 await wait(()=>game.ready&&game.stage.models.size===8)
 await snap('tile-effects')
 const stats=await page.evaluate(async()=>{
  const f=game.stage;const samples=[]
  const paints=()=>f.garden.group.children.filter(m=>m.isInstancedMesh&&m.name)
  const layer=paints().map(m=>m.name)
  for(const t of [0,.1,.39,.57,.85,1.15,100]){
   f.garden.animate(t)
   if(paints().some(m=>!m.instanceMatrix.array.every(Number.isFinite)))throw Error('Bad hazard transform')
   samples.push(paints().reduce((s,m)=>s+m.instanceMatrix.array[0],0))
  }
  game.b.night=true;await f.sync()
  return {layer,samples}
 })
 assert.equal(new Set(stats.samples).size,stats.samples.length)
 assert.deepEqual(stats.layer,['Scorched grass','Grass fire','Cinders','Toxic mist','Venom bubbles','Miasma'])
 await snap('tile-effects-night')
 const left=await page.evaluate(async()=>{
  for(const t of game.b.tiles){delete t.burn;delete t.cloud}
  await game.stage.sync()
  return game.stage.garden.group.children.filter(m=>m.name==='Grass fire'||m.name==='Venom bubbles').length
 })
 assert.equal(left,0)
 // Changing one tile can affect bridge posts, neighbouring plants, cliff
 // cutaways and the shade on the next section. Check the actual meshes.
 const changes=await page.evaluate(()=>{
  const f=game.stage
  const inspect=garden=>{
   const values=[],meshes=[]
   garden.group.traverse(o=>{
    if(!o.isMesh)return
    meshes.push(o.name)
    const g=o.geometry
    if(g.index)values.push(g.index.array)
    for(const key of Object.keys(g.attributes).sort())values.push(g.attributes[key].array)
   })
   const objects=garden.occluders.map(o=>o.key)
   return {values,meshes,objects}
  }
  const steps=[
   [39,{prop:'',burn:2}],
   [38,{kind:'water',h:0,prop:'',wallType:''}],
   [37,{kind:'bridge',prop:''}],
   [38,{kind:'wood'}],
   [49,{h:3,kind:'stone'}],
   [50,{h:2,kind:'road'}],
   [49,{h:1,kind:'grass',prop:'vines'}],
   [38,{kind:'ice',prop:'wall',wallType:'Ice'}],
   // Adjacent falls at a four-plot corner. Opening the diagonal outlet
   // must release the pinned side of the first waterfall too.
   [27,{kind:'water',h:0,prop:''}],
   [28,{kind:'water',h:0,prop:''}],
   [38,{kind:'void',prop:'',wallType:''}],
   [39,{kind:'void',burn:0}],
   [39,{kind:'grass',h:1}],
   [28,{kind:'ice',h:0}],
   [28,{kind:'water',h:3}],
   [27,{kind:'bridge',h:1}],
   [28,{kind:'lava',h:0}],
   [28,{kind:'marsh'}],
   [27,{kind:'wood',h:1}],
   [38,{kind:'wood',h:1}],
   [38,{kind:'water',h:0}]
  ]
  for(const [i,update] of steps){
   const previous=f.garden
   Object.assign(f.b.tiles[i],update)
   f.rebuild()
   const retained=[...f.garden.plots.values()].filter(p=>p.part===previous.plots.get(p.key)?.part)
   if(!retained.length)throw Error('Lost all unchanged tiles at '+i)
   const changed=inspect(f.garden)
   f.rebuild(true)
   const fresh=inspect(f.garden)
   if(changed.objects.join('|')!==fresh.objects.join('|')||changed.meshes.join('|')!==fresh.meshes.join('|')||
    changed.values.length!==fresh.values.length)throw Error('Different objects after edit at '+i)
   for(const [k,src] of changed.values.entries()){
    const dst=fresh.values[k]
    if(src.length!==dst.length||src.some((v,n)=>v!==dst[n]))throw Error('Geometry mismatch at '+i+' on array '+k)
   }
  }
  return steps.length
 })
 console.log('Matched',changes,'incremental terrain changes against fresh geometry.')
 console.log('Verified solid barriers, both hazards, overlapping tiles, day and night, and disappearance on expiry.')
},1320,810)
