// Render the actual garden in Chrome. Compare its alpha with the projected
// solid part of each tile. Empty cells, fog below the island and intentional
// sightline fades must not be mistaken for missing triangles.
const fs=require('node:fs')
const low=process.argv.includes('--low'),hd=process.argv.includes('--hd')
const folder='.work/terrain-views'+(low?'-low':'')+(hd?'-hd':'')
const save=(path,data)=>fs.writeFileSync(path,Buffer.from(data.split(',')[1],'base64'))
const wet=t=>t&&['bridge','wood','marsh','water'].includes(t.kind)
const height=t=>!t||t.kind==='void'?-1.1:['bridge','wood'].includes(t.kind)?-.045:.365*t.h-(wet(t)||t.kind==='lava'?.045:0)
function shots(b){
 const edges=[],shots=[],half=Math.PI/2
 const distance=e=>Math.abs(e.x-(b.w-1)/2)+Math.abs(e.z-(b.h-1)/2)
 for(const t of b.tiles)if(t.kind!=='void'){
  for(const [i,[dx,dz]] of [[0,1],[1,0],[0,-1],[-1,0]].entries()){
   const n=b.tiles.find(v=>v.x===t.x+dx&&v.z===t.z+dz)
   const rim=!n||n.kind==='void',fall=wet(t)&&rim,drop=height(t)-height(n)
   if(drop>0)edges.push({i,t:t.i,x:t.x+.49*dx,z:t.z+.49*dz,y:height(t)-Math.min(drop*.35,.22),fall,rim,water:wet(n),drop})
  }
 }
 for(let j=0;j<4;j++){
  const sides=edges.filter(e=>e.i===j)
  const shore=sides.find(e=>e.water)||sides.find(e=>e.fall)
  const outer=sides.find(e=>e.fall)||sides.filter(e=>e.rim&&b.tiles[e.t].prop==='').sort((a,b)=>distance(a)-distance(b))[0]||sides[0]
  const high=sides.filter(e=>!e.rim).sort((a,c)=>c.drop-a.drop)[0]
  const focus=shore||high||outer
  const shot=(key,angle,pitch,zoom,target,keep=false)=>shots.push({key,angle:angle+j*half,pitch,zoom,target,keep})
  shot('wide'+j,.507,.58,.78,null,j===0)
  shot('play'+j,0,.72,1,null,j===2)
  shot('bank'+j,-.61,.41,1.65,focus,j===1)
  shot('zoom'+j,.57,.36,2.65,outer,j===0)
  shot('detail'+j,-.38,.46,4.15,high||focus,j===3)
 }
 // Sample a continuous orbit from the real minimum to the maximum
 // game zoom. The other shots push in farther for trailer close-ups.
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6
  shots.push({key:'orbit'+i,angle:.507+a,pitch:.58+.2*Math.sin(a),zoom:1.645-1.005*Math.cos(a),keep:i===0})
 }
 shots.push({key:'top',angle:.31,pitch:1.52,zoom:1})
 for(const edge of edges.filter(e=>e.fall))for(const side of [-1,1])
  shots.push({key:'fall-'+edge.t+'-'+edge.i+'-'+side,angle:edge.i*half+side*.78,pitch:.335,zoom:3.8,target:edge})
 // Include both banks of each span. This also exercises long docks,
 // bridges over lava and the openings underneath the elevated road.
 for(const t of b.tiles)if(['bridge','wood'].includes(t.kind)){
  for(const end of [-1,1])shots.push({key:'deck-'+t.i+'-'+end,angle:end>0?.46:3.45,
   pitch:.32,zoom:3.8,target:{x:t.x,y:.365*t.h-.11,z:t.z,t:t.i},keep:end===1})
 }
 if(b.id===0)for(const [i,zoom] of [2.2842,2.65,4.15].entries())
  shots.push({key:'river-'+i,angle:i?.52:.542625,pitch:i?.4:.400875,zoom,target:{x:3.5,z:7.1,y:.13},keep:true})
 return shots
}

async function render({b,shots,low}){
 const f=game.stage,gfx=f.gfx,gl=gfx.getContext()
 game.acting=true
 game.b=b
 game.settings.grid=false
 f.guided=false
 await f.bind(b,true)
 f.layer.clear();f.over.clear()
 // Use the generated landmark bounds, including secondary towers,
 // to see the base from both inside and outside the battlefield.
 for(const [j,o] of f.garden.occluders.filter(o=>o.landmark).entries()){
  const base=o.parts.find(p=>p.obj.geometry.boundingBox?.min.y< -2).obj.geometry.boundingBox.max.y
  const target={x:o.x+(b.w-1)/2,y:base+.34,z:o.z+(b.h-1)/2}
  for(const side of [0,1])shots.push({key:'landmark-'+j+'-'+side,
   angle:Math.atan2(o.x,o.z)+(side?Math.PI-.57:.45),pitch:side?.51:.38,zoom:side?2.65:3.8,target,keep:true})
 }
 const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 const pixels=new Uint8Array(4*w*h)
 const point=f.camera.position.clone()
 const results=[]
 for(const {key,angle,pitch,zoom,target,keep} of shots){
  for(const p of [f.pose,f.view])Object.assign(p,{x:0,y:0,angle,pitch,zoom})
  f.layout()
  if(target){
   const v=f.project(point.set(target.x-(b.w-1)/2,target.y,target.z-(b.h-1)/2))
   for(const p of [f.pose,f.view])Object.assign(p,{x:v.x/f.w-.5,y:.5-v.y/f.h})
   f.layout()
  }
  const at=(x,y,z)=>{
   const p=f.project(point.set(x,y,z))
   return [p.x*w/f.w,h-p.y*h/f.h]
  }
  // Project the convex silhouette above the mist line. The surface under
  // a bridge is at river level, regardless of the height of its deck.
  const dx=Math.sin(angle)>=0?.5:-.5,dz=Math.cos(angle)>=0?.5:-.5
  ctx.clearRect(0,0,w,h)
  for(const t of b.tiles){
   if(t.kind==='void')continue
   const x=t.x-(b.w-1)/2,z=t.z-(b.h-1)/2,y=t.surface
   ctx.beginPath()
   ctx.moveTo(...at(x-dx,y,z-dz))
   ctx.lineTo(...at(x+dx,y,z-dz))
   ctx.lineTo(...at(x+dx,-1.08,z-dz))
   ctx.lineTo(...at(x+dx,-1.08,z+dz))
   ctx.lineTo(...at(x-dx,-1.08,z+dz))
   ctx.lineTo(...at(x-dx,y,z+dz))
   ctx.closePath();ctx.fill()
  }
  const mask=ctx.getImageData(0,0,w,h).data
  f.garden.animate(results.length*.113,1.15+results.length*.17)
  if(low)gfx.render(f.scene,f.camera)
  else f.post.draw(gfx,f.scene,f.camera,pitch)
  gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
  let missing=0,partial=0,coverage=0,left=w,top=h,right=0,bottom=0
  for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
   const k=(y*w+x)*4+3
   if(!mask[k])continue
   coverage++
   if(pixels[k]===255||mask[k]<235||!mask[k-8]||!mask[k+8]||!mask[k-w*8]||!mask[k+w*8])continue
   if(pixels[k]>8)partial++
   else missing++
   left=Math.min(left,x);top=Math.min(top,h-1-y);right=Math.max(right,x);bottom=Math.max(bottom,h-1-y)
  }
  const result={key,angle,pitch,zoom,focus:target?.t,coverage,missing,partial,glError:gl.getError()}
  if(missing||partial)result.bounds=[left,top,right,bottom]
  if(keep||missing||partial){
   ctx.fillStyle='#88afc5';ctx.fillRect(0,0,w,h);ctx.drawImage(f.canvas,0,0)
   result.image=canvas.toDataURL('image/jpeg',.92)
  }
  results.push(result)
 }
 return results
}

require('./launch.cjs')(async({page,assert})=>{
 const {battlefields,board}=await import('../src/boards.js')
 const selected=process.argv.slice(2).filter(v=>!v.startsWith('--')).map(Number)
 const maps=selected.length?selected:battlefields.map(b=>b.id)
 const quality=low?'Low':hd?'High':'Balanced'
 await page.evaluate(q=>{
  game.stage.settings.quality=game.settings.quality=q
  game.stage.resize()
 },quality)
 fs.mkdirSync(folder,{recursive:true})
 const log=[],errors=[]
 for(const id of maps){
  const b={...board(id),weather:'Clear',night:false,units:[],casts:[],round:1,log:[],goalHP:0}
  for(const t of b.tiles)t.surface=height(t)
  const views=await page.evaluate(render,{b,shots:shots(b),low})
  for(const {image,...v} of views){
   if(image)save(folder+'/'+id+'-'+v.key+'.jpg',image)
   if(v.glError||v.coverage<1000||v.missing||v.partial)errors.push({id,...v})
   log.push({id,name:b.name,quality,...v,saved:!!image})
  }
  const bad=views.filter(v=>v.missing)
  console.log(id,b.name,views.length,'views,',bad.length,'with gaps,',bad.reduce((s,v)=>s+v.missing,0),'pixels,',views.reduce((s,v)=>s+v.partial,0),'partially covered pixels')
 }
 fs.writeFileSync(folder+'/report.json',JSON.stringify(log))
 console.log('Checked',maps.length,'maps in',log.length,'views. Issues',errors.length,errors.slice(0,2))
 assert.equal(errors.length,0)
},hd?1920:1152,hd?1080:720)
