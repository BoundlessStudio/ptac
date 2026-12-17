// Deliberately fill the board with the most detailed rigs in the collection.
const fs=require('node:fs')
const manifest=require('../assets/manifest.json')
require('./launch.cjs')(async({page,cmd,assert})=>{
 await cmd('menu');await cmd('modes');await cmd('gameMode:sandbox')
 const ids=Array.from({length:151},(_,k)=>k+1).sort((a,b)=>manifest[b].triangles-manifest[a].triangles).slice(0,12)
 const test=await page.evaluate(async ids=>{
  const o=game.setup
  o.map=0;o.teams=[ids.slice(0,6),ids.slice(6)];o.weather='Rain';o.manual=true
  await game.launchCustom()
  const stage=game.stage,models=[...stage.models.values()],out=[]
  const snapshot=()=>{
   const a=[]
   for(const v of models)v.body.traverse(m=>{if(m.isSkinnedMesh&&!m.parent.isSkinnedMesh)a.push(m.geometry)})
   return a
  }
  const originals=snapshot()
  const renderer=stage.gfx.getContext(),info=renderer.getExtension('WEBGL_debug_renderer_info')
  for(const [quality,zoom] of [['Balanced',.79],['High',1.6],['Low',.79],['Balanced',1]]){
   stage.settings.quality=quality;stage.resize();stage.view.zoom=zoom
   await new Promise(r=>setTimeout(r,750))
   let previous=stage.last,times=[]
   const end=performance.now()+1700
   while(performance.now()<end){
    await new Promise(r=>requestAnimationFrame(r))
    if(stage.last===previous)continue
    times.push(stage.last-previous);previous=stage.last
   }
   const geometry=snapshot()
   const faces=geometry.reduce((n,g)=>n+g.index.count/3,0)
   const fps=Math.round(times.length*1000/times.reduce((a,b)=>a+b,0))
   const p95=Math.round(times.sort((a,b)=>a-b)[Math.floor(times.length*.95)])
   out.push({quality,zoom,faces,fps,p95,changed:geometry.filter((g,i)=>g!==originals[i]).length})
  }
  return {units:models.length,gpu:info?renderer.getParameter(info.UNMASKED_RENDERER_WEBGL):'unknown',ids,out}
 },ids)
 console.log(test)
 await page.screenshot({path:'.work/crowd.png'})
 fs.writeFileSync('.work/crowd.json',JSON.stringify(test,null,2))
 assert.equal(test.units,12)
 for(const row of test.out){
  assert.equal(row.faces,ids.reduce((n,i)=>n+manifest[i].triangles,0))
  assert.equal(row.changed,0)
  assert.ok(row.fps>0)
 }
},1366,820)
