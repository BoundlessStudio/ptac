// Put every species in front of Rattata. Use the same animation frame
// for all five renders so a moving flame cannot count as a revealed pixel.
const fs=require('node:fs')
require('./launch.cjs')(async({page,assert})=>{
 const {battle}=await import('../src/combat.js')
 const all=[]
 for(let start=1;start<=151;start+=5){
  const ids=Array.from({length:Math.min(5,152-start)},(_,j)=>start+j)
  const b=battle({map:0,level:25,team:ids.map(()=>19),enemy:ids,manual:true,weather:'Clear',wild:false})
  b.cur=b.units[0].uid
  for(const t of b.tiles)Object.assign(t,{h:1,kind:'grass',prop:''})
  b.units.forEach((u,j)=>{u.i=(u.side?45:34)+2*(j%ids.length);u.dir=u.side?2:0})
  const rows=await page.evaluate(async b=>{
   const f=game.stage,gfx=f.gfx
   game.b=b;game.acting=true;game.settings.quality='Low';game.settings.reduced=true
   f.resize()
   await f.bind(b)
   f.selected=-1;f.cells('acting')
   for(const p of [f.view,f.pose])Object.assign(p,{angle:0,pitch:.391,x:0,y:.061,zoom:1.46})
   f.layout()
   const gl=gfx.getContext(),width=gl.drawingBufferWidth,height=gl.drawingBufferHeight
   // Subtract the unobstructed scene to count the hidden pixels. Then
   // compare the normal and faded pictures to check the actual change.
   const rows=[]
   const n=b.units.length/2
   const d=Math.ceil(f.pix*1.15*width/f.w)
   for(let i=0;i<n;i++){
    const target=f.models.get(b.units[i].uid),actor=f.models.get(b.units[i+n].uid)
    f.selectionFade.reset()
    for(const v of f.models.values()){v.cover=0;v.select(false)}
    target.select(true,.017)
    const p=f.project(target.root.position.clone().setY(target.root.position.y+target.height*.48))
    const x=Math.round(p.x*width/f.w-d/2),y=Math.round(height-p.y*height/f.h-d/2)
    for(let j=0;j<6;j++)f.selectionFade.render(f,target,1/30)
    const box=actor.occlusion.behindBox.value,alpha=box.w
    const render=(front,back,w=0)=>{
     box.w=w
     actor.root.visible=front;target.root.visible=back
     gfx.render(f.scene,f.camera)
     const bytes=new Uint8Array(d*d*4)
     gl.readPixels(x,y,d,d,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
     return bytes
    }
    const normal=render(true,true),noRat=render(true,false),empty=render(false,false),alone=render(false,true),effect=render(true,true,alpha)
    let body=0,hidden=0,changed=0,outside=0
    for(let j=0;j<normal.length;j+=4){
     const delta=(a,b)=>Math.abs(a[j]-b[j])+Math.abs(a[j+1]-b[j+1])+Math.abs(a[j+2]-b[j+2])
     if(delta(empty,alone)>12){
      body++
      if(delta(noRat,normal)<8)hidden++
     }
     if(delta(effect,normal)>8){
      changed++
      const r=Math.hypot((j/4%d+.5)/d-.5,(Math.floor(j/4/d)+.5)/d-.5)
      if(r>.477)outside++
     }
    }
    const size=a=>Math.max(a.height,a.radius*1.55)
    const larger=size(actor)>size(target)*1.025
    const problem=outside!==0||larger&&hidden>100&&changed<hidden*.55||!larger&&changed!==0
    rows.push({id:actor.u.id,name:actor.u.name,larger,alpha,body,hidden,changed,outside,problem,error:gl.getError()})
   }
   return rows
  },b)
  all.push(...rows)
  if(start%25===1)console.log(start,'through',start+ids.length-1,'issues',all.filter(r=>r.problem||r.error).length)
 }
 fs.writeFileSync('.work/roster-fade.json',JSON.stringify(all,null,2))
 const blocked=all.filter(r=>r.larger&&r.hidden>100),issues=all.filter(r=>r.problem||r.error)
 console.log('Tested',all.length,'distinct foreground rigs, including',blocked.length,'larger models blocking Rattata and',all.filter(r=>!r.larger).length,'equal or smaller.')
 console.log('Unexpected changes',issues.length,issues.slice(0,5))
 assert.equal(all.length,151)
 assert.ok(blocked.length>75)
 assert.equal(issues.length,0)
},1280,800)

