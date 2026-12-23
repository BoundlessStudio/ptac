require('./launch.cjs')(async({page,cmd,wait,snap,assert})=>{
 const fs=require('node:fs')
 await cmd('menu');await cmd('modes');await cmd('gameMode:sandbox')
 const logs=[]
 const {battlefields,regions}=await import('../src/boards.js')
 const maps=process.argv.slice(2).length?process.argv.slice(2).map(Number):battlefields.map(m=>m.id)
 for(const id of maps){
  const record=await page.evaluate(async ({id,weather})=>{
   const o=game.setup
   o.map=id;o.teams=[[25,6,9],[143,94,95]];o.manual=true
   o.weather=weather
   o.night=[8,16,18,29,39,43,45,47].includes(id)
   const before=performance.now()
   await game.launchCustom()
   const bind=Math.round(performance.now()-before)
   const field=game.stage
   const b=game.b
   if(!game.player())throw Error('Unexpected automatic turn')
   const units=[...field.models.values()]
   const health=units.every(a=>{
    const anchor=field.anchor(a.u)
    anchor.y+=a.stance.lift
    return a.hp.isConnected&&a.height>0&&a.root.position.distanceTo(anchor)<.15&&
     a.show.scale.toArray().every(v=>v===a.scale)&&a.root.scale.toArray().every(v=>v===1)
   })
   // One centered ring and contact shadow follow the height of the same tile.
   const markers=units.every(a=>{
    const arcs=a.ring.children.filter(m=>m.geometry.type==='RingGeometry')
    const ground=field.anchor(a.u)
    const base=a.ring.children.find(m=>m.geometry.type==='CylinderGeometry')
    if(base&&(base.visible!==(a.stance.lift>.08)||base.scale.y!==a.stance.lift))return false
    if(arcs.length!==1||a.shadow.children.length!==1)return false
    return Math.abs(arcs[0].position.y-.039)<.0001&&Math.abs(a.shadow.children[0].position.y-.016)<.0001&&
     a.ring.position.distanceTo(ground)<.0001&&a.shadow.position.distanceTo(ground)<.0001
   })
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
   const samples=[]
   for(let j=0;j<12;j++){
    const t=performance.now();await new Promise(r=>requestAnimationFrame(r));samples.push(performance.now()-t)
   }
   const frames=Math.round(1000/samples.sort((a,b)=>a-b)[6])
   const {calls,triangles}=field.post.stats
   return {id,name:b.name,health,markers,loaded:units.length,calls,triangles,...field.gfx.info.memory,frames,bind}
  },{id,weather:regions[battlefields[id].region].weather})
  assert.equal(record.id,id);assert.equal(record.loaded,6);assert.ok(record.health)
  assert.ok(record.markers,'Ground contact on '+record.name)
  logs.push(record)
  console.log(id,record.name,record.frames,record.geometries,record.textures,record.calls,record.triangles)
  await page.screenshot({path:'.work/field'+id+'.png'})
 }
 fs.writeFileSync('.work/perf-'+(maps.length===battlefields.length?'full':'partial')+'.json',JSON.stringify(logs,null,1))
},1366,820)

