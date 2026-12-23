// Export real in-engine WebGL renders at 192 pixels per tile for the size review.
// Keep a shared origin at (384,480), or (384,384) from above, in a transparent 768px square. The tile
// and model are separate layers so the reviewer can adjust one in place.
const fs=require('node:fs')
const root='sites/pokemon-field-scale/dist'
const args=process.argv.slice(2).map(Number)
const output=root+'/field'
fs.mkdirSync(output,{recursive:true})
const save=(name,data)=>fs.writeFileSync(output+'/'+name+'.webp',Buffer.from(data.split(',')[1],'base64'))
require('../tests/launch.cjs')(async({page,assert})=>{
 const {ids,species}=await import('../src/roster.js')
 const {battle}=await import('../src/combat.js')
 const {fieldSetup,floatsAtRest}=await import('../src/framing.js')
 const selected=args.length?args:ids
 const list=ids.map(id=>{
  const {name,height,types,parent}=species[id]
  return {id,name,height,types,parent,field:+fieldSetup({id}).size.toFixed(3)}
 })
 const setup=async ids=>{
  const b=battle({map:0,team:ids.slice(0,6),enemy:ids.length>6?ids.slice(6):[1],manual:true,level:35,weather:'Clear',wild:false})
  b.units=b.units.slice(0,ids.length)
  b.feature='none'
  for(const tile of b.tiles)Object.assign(tile,{kind:tile.i===38?'grass':'void',h:1,prop:''})
  b.units.forEach(v=>{v.i=38;v.dir=1;v.side=0;v.luminous=false;v.wild=false;v.hover=floatsAtRest(v)})
  await page.evaluate(async b=>{
   const f=game.stage
   game.settings.grid=true;game.settings.quality='High';game.acting=true;game.b=b
   await f.bind(b)
   f.selected=-1;f.cells('acting');f.particles.dust.visible=f.particles.rain.visible=false
   f.gfx.setPixelRatio(1);f.gfx.setSize(768,768,false);f.w=f.h=768
   for(const a of f.models.values()){
    a.select(false)
    a.mixer.setTime(a.actions.idle.getClip().duration*.28)
    a.root.visible=false;a.ring.visible=false;a.shadow.visible=false
   }
   f.b=null
  },b)
 }
 const draw=async (id)=>await page.evaluate(id=>{
  const f=game.stage,b=game.b
  const a=f.models.get((id?b.units.find(u=>u.id===id):b.units[0]).uid)
  const p=a.root.position.clone()
  p.y=a.ring.position.y
  f.garden.group.visible=f.layer.visible=a.ring.visible=!id
  a.root.visible=!!id
  const out={}
  const views=id?[['field',.64,.52,0],['side',.64,.52,.64-Math.PI/2],['top',0,1.53,0]]:[['tile',.64,.52,0],['above',0,1.53,0]]
  for(const [name,angle,pitch,yaw] of views){
   const cam=f.camera
   cam.top=2;cam.left=-2;cam.bottom=-2;cam.right=2
   cam.position.copy(p)
   cam.position.x+=Math.sin(angle)*Math.cos(pitch)*25
   cam.position.y+=Math.sin(pitch)*25
   cam.position.z+=Math.cos(angle)*Math.cos(pitch)*25
   cam.lookAt(p);cam.translateY(pitch>1.5?0:.5);cam.updateProjectionMatrix();cam.updateMatrixWorld()
   a.root.rotation.y=yaw
   a.root.position.copy(p)
   if(a.u.hover)a.root.position.y+=.105
   f.garden.animate(0,0)
   f.post.draw(f.gfx,f.scene,cam,pitch)
   out[name]=f.canvas.toDataURL('image/webp',.965)
  }
  a.root.visible=false;a.ring.visible=false;a.shadow.visible=false
  return {out,height:a.height,k:a.show.scale.x/a.scale}
 },id)
 for(let i=0;i<selected.length;i+=12){
  const batch=selected.slice(i,i+12)
  await setup(batch)
  if(!i)for(const [name,data] of Object.entries((await draw(0)).out))save(name,data)
  for(const id of batch){
   const {out,height,k}=await draw(id)
   assert.equal(k,1,species[id].name)
   assert.ok(Math.abs(list[id-1].field-height)<.003,species[id].name+' game needs a rebuild')
   for(const [view,data] of Object.entries(out))save(view+'-'+id,data)
  }
  console.log('Exported through',batch.at(-1))
 }
 fs.writeFileSync(root+'/roster.js','window.roster = '+JSON.stringify(list)+'\n')
},960,840)

