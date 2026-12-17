// A small selected partner directly behind a large opponent. The camera
// swings clear, selection changes and the same pair is tried at low quality.
const fs=require('node:fs')
const out='.work/review/selection-fade'
fs.mkdirSync(out,{recursive:true})
require('./launch.cjs')(async({page,assert,wait,cmd})=>{
 const {battle}=await import('../src/combat.js')
 const b=battle({map:0,team:[19,6],enemy:[9,95],level:24,weather:'Clear',manual:true,wild:false})
 const places=[37,47,48,40]
 for(const t of b.tiles)if(t.x>=2&&t.x<=8&&t.z>=1&&t.z<=6)Object.assign(t,{kind:'grass',h:1,prop:''})
 b.units.forEach((u,i)=>{u.i=places[i];u.dir=i<2?0:2})
 b.cur=b.units[0].uid
 await page.evaluate(async b=>{
  game.settings.grid=true;game.settings.reduced=true;game.settings.quality='High'
  await game.start(b,{kind:'sandbox'})
  const f=game.stage
  f.cells('grid')
  f.selected=b.units[0].uid
  for(const p of [f.view,f.pose])Object.assign(p,{pitch:.51,angle:0,x:-.045,y:.06,zoom:2.12})
  for(const a of f.models.values())f.hp(a)
  f.layout()
  window.switchFocus=(idx,angle=0,quality='High')=>{
   f.selected=idx<0?-1:b.units[idx].uid
   game.settings.quality=quality;f.resize()
   f.view.angle=f.pose.angle=angle
   for(const a of f.models.values())f.hp(a)
   f.layout()
  }
  window.readFocus=()=>b.units.map(u=>{
   const a=f.models.get(u.uid),o=a.occlusion
   const ring=f.point(b.tiles[u.i],.035),bar=a.hp.querySelector('.health').getBoundingClientRect()
   return {id:u.id,i:u.i,cover:a.cover,alpha:o.behindBox.value.w,mask:!!o.behindColor.value,
    width:a.show.scale.x,root:a.root.position.toArray(),
    pick:f.pick(ring.x,ring.y,true)?.i,hp:f.pick(bar.x+bar.width/2,bar.y+bar.height/2,true)?.i}
  })
 },b)
 const take=async name=>{
  await page.waitForTimeout(480)
  const row=await page.evaluate(()=>readFocus())
  await page.screenshot({path:out+'/'+name+'.png'})
  console.log(name,row.map(r=>[r.id,Math.round(r.cover*100),Math.round(r.alpha*100)]))
  assert.deepEqual(row.map(r=>r.pick),places)
  assert.deepEqual(row.map(r=>r.hp),places)
  return row
 }
 await wait(()=>readFocus()[2].cover===1)
 const initial=await take('hidden')
 assert.equal(initial[0].alpha,0)
 assert.ok(initial[2].mask&&initial[2].alpha>.37&&initial[2].alpha<.62)
 assert.ok(!initial[3].mask)
 // Compare the exact same frame with and without the fade. The selected
 // silhouette must become visible without dimming the rest of the shell.
 const pixels=await page.evaluate(()=>{
  const f=game.stage,gl=f.gfx.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
  const rat=f.models.get(game.b.units[0].uid),shell=f.models.get(game.b.units[2].uid)
  const mask=shell.occlusion.behindBox.value,strength=mask.w
  const center=f.project(rat.root.position.clone().setY(rat.root.position.y+rat.height*.48))
  const draw=value=>{
   mask.w=value
   f.gfx.render(f.scene,f.camera)
   const data=new Uint8Array(w*h*4)
   gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data)
   return data
  }
  const before=draw(0),after=draw(strength)
  let inside=0,outside=0
  for(let j=0;j<before.length;j+=4){
   if(Math.abs(before[j]-after[j])+Math.abs(before[j+1]-after[j+1])+Math.abs(before[j+2]-after[j+2])<5)continue
   const x=(j/4%w+.5)*f.w/w,y=f.h-(Math.floor(j/4/w)+.5)*f.h/h
   if(Math.hypot(x-center.x,y-center.y)<f.pix*.56)inside++
   else outside++
  }
  return {inside,outside}
 })
 console.log('Pixels changed',pixels)
 assert.ok(pixels.inside>500)
 assert.equal(pixels.outside,0)
 const sizes=initial.map(r=>r.width)
 const transition=await page.evaluate(async()=>{
  switchFocus(0,Math.PI/2)
  const steps=[]
  for(let i=0;i<8;i++){
   await new Promise(r=>requestAnimationFrame(r))
   steps.push(readFocus()[2].alpha)
  }
  return steps
 })
 assert.ok(transition.some(k=>k>.005&&k<initial[2].alpha))
 await wait(()=>readFocus()[2].cover===0&&readFocus()[3].cover>.9)
 const clear=await take('second')
 assert.equal(clear[2].alpha,0)
 assert.ok(clear[3].alpha>.25)
 await page.evaluate(()=>switchFocus(0,Math.PI))
 await wait(()=>readFocus().every(o=>!o.mask))
 const away=await take('clear')
 assert.ok(away.every(v=>!v.alpha))
 assert.deepEqual(clear.map(r=>r.width),sizes)
 await page.evaluate(()=>switchFocus(3))
 const other=await take('other')
 assert.ok(other.every(v=>!v.mask))
 await page.evaluate(()=>switchFocus(0,0,'Low'))
 await wait(()=>readFocus()[2].cover===1)
 const low=await take('low')
 assert.equal(low[2].alpha,initial[2].alpha)
 await page.evaluate(()=>switchFocus(-1))
 await wait(()=>readFocus().every(o=>!o.mask))
 // A real recall must retire the old silhouette and keep both markers
 // on their original tiles while a much larger partner takes that place.
 const swap=battle({map:0,team:[19,6,95,3,5,25],enemy:[9,143],fieldLimit:2,level:24,manual:true,wild:false})
 const where=[37,35,36,38,29,31,48,40]
 swap.units.forEach((u,j)=>{u.i=where[j];u.dir=u.side?2:0;u.at=swap.time+j*7})
 swap.cur=swap.units[0].uid
 await page.evaluate(async b=>{
  await game.start(b,{kind:'sandbox'})
  const f=game.stage
  for(const p of [f.view,f.pose])Object.assign(p,{pitch:.49,angle:0,zoom:1.6})
  f.layout()
 },swap)
 await wait(()=>game.stage.models.get(7).cover===1)
 await cmd('switch')
 await cmd('switchPick:3')
 await cmd('switchYes:3')
 await wait(()=>game.player()&&!game.acting&&game.b.cur===2)
 const changed=await page.evaluate(()=>{
  const f=game.stage,next=f.models.get(3),shell=f.models.get(7)
  return [f.models.size,f.models.has(1),next.u.id,next.u.i,next.ring.position.distanceTo(f.anchor(next.u)),
   shell.u.i,shell.occlusion.behindBox.value.w,shell.occlusion.behindColor.value===null]
 })
 assert.deepEqual(changed,[4,false,95,37,0,48,0,true])
 assert.ok(await page.evaluate(()=>game.stage.gfx.getContext().getError()===0))
 console.log('Selection fade and return checked at high and low quality.')
},1440,900)

