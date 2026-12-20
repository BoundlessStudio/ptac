// Exercise the real touch input path. Use the game hook to measure projected
// positions and state only. No direct commands or camera setters in this test.
const fs=require('node:fs')
const dir='.work/phone-field'
fs.mkdirSync(dir,{recursive:true})
require('./launch.cjs')(async({page,wait,assert})=>{
 const sizes=[[320,568],[360,740],[375,667],[390,844],[412,915],[430,932]]
 const touch=await page.context().newCDPSession(page)
 const input=(type,pts)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y],id)=>({x,y,id}))})
 const el=n=>page.locator('[data-act="'+n+'"]:visible').last()
 const tap=n=>el(n).tap()
 const size=async(width,height)=>{
  await page.setViewportSize({width,height})
  await wait(([w,h])=>game.stage.w===w&&game.stage.h===h&&game.stage.phone.enabled,[width,height])
  await page.waitForTimeout(160)
 }
 const pos=i=>page.evaluate(i=>{
  const f=game.stage,p=f.point(game.b.tiles[i],.035)
  return [p.x,p.y]
 },i)
 const settle=()=>wait(()=>Object.keys(game.stage.view).every(k=>Math.abs(game.stage.view[k]-game.stage.pose[k])<.0006))
 const view=()=>page.evaluate(()=>game.stage.view)
 const state=()=>page.evaluate(()=>JSON.stringify(game.b))
 const check=async(label,options={})=>{
  const r=await page.evaluate(({overview,planner,insets={}})=>{
   const {top=0,left=0,right=0,bottom=0}=insets
   const f=game.stage,b=game.b,issues=[]
   const canvas=(x,y)=>document.elementFromPoint(x,y)===f.canvas
   const clear=i=>{const {x,y}=f.point(b.tiles[i],.035);return canvas(x,y)}
   const ui='.field-view,.field-tools-toggle,.menu-toggle,.dock .command,.end-buttons button,.turn-label,.party-strip,.aim-panel .confirm,.palette [data-act=back],.aim-panel [data-act=back]'
   for(const btn of document.querySelectorAll(ui)){
    const a=btn.getBoundingClientRect()
    if(!a.width)continue
    if(a.width<32||a.height<32||a.x<left-.5||a.y<top-.5||a.right>innerWidth-right+.5||a.bottom>innerHeight-bottom+.5||
     !btn.contains(document.elementFromPoint(a.x+a.width/2,a.y+a.height/2)))
     issues.push([btn.dataset.act,'covered or small',...[a.x,a.y,a.width,a.height].map(Math.round)])
   }
   const active=b.units.find(v=>v.uid===b.cur)
   if(!clear(active.i))issues.push(['active',active.i])
   if(game.target!=null&&!clear(game.target))issues.push(['target',game.target])
   if(planner&&document.querySelector('.dock')?.offsetHeight)issues.push('stacked controls')
   if(overview){
    const missing=b.tiles.filter(t=>t.kind!=='void'&&!clear(t.i)).map(t=>t.i)
    if(missing.length)issues.push(['offscreen',missing])
   }
   let all=0,taps=0
   for(let y=5;y<innerHeight;y+=12)for(let x=5;x<innerWidth;x+=12){all++;if(canvas(x,y))taps++}
   return {issues,pixels:Math.round(f.pix*10)/10,usable:Math.round(100*taps/all)}
  },options)
  const {width,height}=page.viewportSize()
  const id=label+'-'+width+'x'+height
  if(r.issues.length||[390,844].includes(width)||options.insets)await page.screenshot({path:dir+'/'+id+'.png'})
  assert.deepEqual(r.issues,[],id+' '+JSON.stringify(r))
  return r
 }
 if(process.argv.includes('--compact')){
  await tap('menu');await tap('settings');await tap('switch:compact');await tap('back');await tap('close')
  await wait(()=>document.body.classList.contains('compact-field')&&!game.page)
 }
 const start=await state()
 for(const pair of sizes){
  for(const [width,height] of [pair,[...pair].reverse()]){
   await size(width,height)
   const close=await check('focused')
   assert.ok(close.usable>=61,width+' usable area '+close.usable)
   await tap('fieldView')
   const wide=await check('overview',{overview:true})
   assert.ok(close.pixels>1.24*wide.pixels,width+' tile sizes '+JSON.stringify({close,wide}))
   assert.equal(await el('fieldView').getAttribute('aria-pressed'),'true')
   await tap('fieldView')
   await tap('skills')
   const choices=await check('moves',{planner:true})
   assert.ok(choices.usable>=43,width+' space to choose a move '+choices.usable)
   await tap('aim:Thunderbolt')
   await tap('aimAt:7')
   const forecast=await check('target',{planner:true})
   assert.ok(forecast.usable>=44,width+' space to aim '+forecast.usable)
   await tap('back');await tap('back')
   console.log(width+' × '+height,'tile',close.pixels,'field %',close.usable,'moves %',choices.usable,'target %',forecast.usable)
  }
 }
 // Exercise browser chrome and cutouts independently of the viewport.
 for(const [width,height,side,top,bottom] of [[393,852,0,59,34],[852,393,59,0,21],[390,740,0,47,34],[844,322,47,0,21],[640,300,16,0,12],[360,640,0,28,18],[480,320,0,0,0]]){
  const insets={top,left:side,right:side,bottom}
  await touch.send('Emulation.setSafeAreaInsetsOverride',{insets})
  await size(width,height)
  await check('insets',{insets})
  await tap('skills');await check('insets-moves',{insets,planner:true})
  await tap('aim:Thunderbolt');await tap('aimAt:7')
  await check('insets-aim',{insets,planner:true})
  await tap('back');await tap('back')
 }
 await touch.send('Emulation.setSafeAreaInsetsOverride',{insets:{}})
 assert.ok(await state()===start,'aiming changed combat state')
 for(const [w,h] of [[390,844],[844,390]]){
  await size(w,h)
  const beforeGestures=await state()
  const first=await pos(49),[x,y]=first
  const orig=await view()
  await input('touchStart',[first]);await input('touchMove',[[x+36,y-21]]);await input('touchEnd',[])
  await settle()
  const moved=await pos(49),pan=await view()
  assert.equal(orig.angle,pan.angle)
  assert.ok(Math.abs(moved[0]-x-36)<1&&Math.abs(moved[1]-y+21)<1,'single-finger pan '+[first,moved])
  const [cx,cy]=moved
  await input('touchStart',[[cx-38,cy],[cx+38,cy]])
  await input('touchMove',[[cx-55,cy],[cx+55,cy]])
  await input('touchEnd',[])
  await settle()
  const zoom=await view(),[zx,zy]=await pos(49)
  assert.ok(zoom.zoom>1.35&&Math.hypot(zx-cx,zy-cy)<3,'pinch pivot '+[cx,cy,zx,zy,zoom.zoom])
  await tap('fieldTools')
  await page.locator('#field-controls').waitFor()
  await page.screenshot({path:dir+'/tools-'+w+'.png'})
  await tap('rotateR');await settle()
  assert.ok(Math.abs((await view()).angle-orig.angle-Math.PI/2)<.001)
  await tap('top');await settle()
  assert.ok((await view()).pitch>1.5)
  await tap('resetView');await settle()
  await page.touchscreen.tap(...first)
  assert.equal(await el('fieldTools').getAttribute('aria-expanded'),'false')
  assert.ok(await state()===beforeGestures,'camera or hold changed combat state')
  await input('touchStart',[first])
  await page.locator('.step-report').waitFor()
  await page.screenshot({path:dir+'/hold-'+w+'.png'})
  const [hx,hy]=await pos(49)
  assert.ok(Math.hypot(hx-x,hy-y)<1,'tile drifted during long press')
  await input('touchEnd',[])
  assert.ok(await state()===beforeGestures,'camera or hold changed combat state')
  await page.touchscreen.tap(...first)
  await wait(()=>game.mode==='skills'&&!game.acting)
  const undo=page.locator('.palette [data-act=move]')
  await undo.waitFor()
  await page.screenshot({path:dir+'/undo-'+w+'.png'})
  await undo.tap()
  await wait(()=>game.mode==='move'&&!game.acting)
  assert.equal(await page.evaluate(()=>game.b.units[0].i),47)
 }
 await size(390,844)
 await tap('skills');await tap('aim:Thunderbolt');await tap('aimAt:7')
 const before=await state()
 await size(844,390);await check('rotated',{planner:true})
 assert.ok(await state()===before,'rotation changed combat state')
 await tap('confirm');await wait(()=>!game.acting&&game.mode==='move')
 assert.ok(await page.evaluate(()=>game.b.units.find(v=>v.uid===7).hp)<JSON.parse(before).units.find(v=>v.uid===7).hp)
 await check('next-turn')
 console.log('Touch pan, pinch, rotate, tactical view, reset, outside dismissal, hold, walk, undo, aim and confirm passed.')
},390,844,require('./seeded.cjs')(483),true,'route')
