// Render the actual battlefield at a fixed world scale for art review.
// Five partners per row, two cell centres apart. No individual auto-framing.
const fs=require('node:fs')
const output=process.argv[2]||'.work/field-size'
fs.mkdirSync(output,{recursive:true})
require('./launch.cjs')(async({page,assert})=>{
 const {battle}=await import('../src/combat.js')
 const {species,ids}=await import('../src/roster.js')
 const all=process.argv.includes('--all')
 const rows=all?Array.from({length:31},(_,i)=>ids.slice(i*5,i*5+5)):
  [[19,25,5,6,95],[1,2,3,143,130]]
 const measurements=[]
 await page.evaluate(()=>{
  game.settings.grid=true
  const sheet=document.createElement('section')
  sheet.id='lineup'
  sheet.style='position:fixed;left:0;top:0;z-index:99999;width:1600px;background:linear-gradient(110deg,#0c2337,#153952);color:#fff1d2;text-align:left;'
  document.body.appendChild(sheet)
  sheet.innerHTML=`<header style="height:92px;padding:0 45px;display:flex;align-items:center;border-bottom:2px solid #d1aa66">
    <strong style="font:700 39px Lora;color:#fff1cc">Pokémon on the field</strong>
    <span style="margin-left:auto;font:800 23px Nunito;color:#ffcf73;letter-spacing:2px">ONE TILE EACH</span>
    <span style="margin-left:26px;font:700 24px Nunito;color:#d3ecfd">Same camera and zoom throughout</span>
  </header>`
 })
 for(let start=0;start<rows.length;start+=2){
  await page.evaluate(()=>{document.querySelectorAll('#lineup article').forEach(a=>a.remove())})
  for(const ids of rows.slice(start,start+2)){
   const b=battle({map:0,team:ids,enemy:[1],manual:true,level:36,weather:'Clear',wild:false})
   for(const t of b.tiles)Object.assign(t,{kind:'grass',prop:'',h:1})
   b.units=b.units.filter(u=>!u.side)
   b.units.forEach((u,j)=>{u.i=45+j*2;u.dir=2})
   const result=await page.evaluate(async ({b,names})=>{
    const f=game.stage
    game.b=b;game.acting=true
    await f.bind(b)
    f.selected=-1
    const pose={pitch:.485,angle:0,x:0,y:.061,zoom:1}
    pose.zoom=f.widthAt(pose)/10
    f.pose={...pose};f.view={...pose};f.layout();f.cells('acting')
    const px=f.pix,measure=[]
    for(const u of b.units){
     const a=f.models.get(u.uid)
     a.select(false)
     a.mixer.setTime(a.actions.idle.getClip().duration*.28)
     const center=f.point(b.tiles[u.i])
     measure.push({id:u.id,name:names[u.id],k:a.show.scale.x/a.scale,h:+a.height.toFixed(3),x:Math.round(center.x),px})
    }
    f.updateLabels(0);f.garden.animate(0,0)
    f.post.draw(f.gfx,f.scene,f.camera,pose.pitch)
    const box=document.createElement('article'),picture=document.createElement('canvas')
    picture.width=1600;picture.height=422;picture.style='display:block;width:100%;height:422px'
    const ctx=picture.getContext('2d')
    const bottom=f.point(b.tiles[45]).y+px*.53
    ctx.drawImage(f.canvas,0,Math.round(bottom)-422,1600,422,0,0,1600,422)
    box.appendChild(picture)
    const labels=document.createElement('div')
    labels.style='display:grid;grid-template-columns:repeat(5,1fr);text-align:center;border-top:2px solid #d1aa66;height:74px;align-items:center'
    for(const m of measure){
     const name=document.createElement('div')
     name.style='font:800 31px Nunito;line-height:1.2;color:#fff4da'
     name.textContent=m.name;labels.append(name)
    }
    box.append(labels)
    document.querySelector('#lineup').append(box)
    return measure
   },{b,names:Object.fromEntries(ids.map(id=>[id,species[id].name]))})
   for(const [j,m] of result.entries()){
    assert.equal(m.k,1,m.name)
    assert.equal(m.x,160+320*j,m.name)
    assert.ok(Math.abs(m.px-160)<.001)
   }
   measurements.push(...result)
  }
  await page.evaluate(()=>document.fonts.ready)
  const suffix=all?'-'+String(start*5+1).padStart(3,'0'):''
  await page.locator('#lineup').screenshot({path:output+'/size-lineup'+suffix+'.png'})
 }
 assert.equal(measurements.length,all?151:10)
 fs.writeFileSync(output+'/size-lineup'+(all?'-all':'')+'.json',JSON.stringify(measurements,null,1))
 console.log('Reviewed',measurements.length,'at',measurements[0].px,'pixels per tile')
},1600,1100)

