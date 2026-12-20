// Load actual encounter data into the renderer without advancing turns.
// The launch fixture uses temporary browser storage. These are presentation
// checks. The routing and battle suites own legal play and progression.
const fs=require('node:fs')
const dir='.work/kanto/venues'
const full=process.argv.includes('--all')
const keep=process.argv.includes('--captures')
const filter=process.argv.slice(2).filter(s=>!s.startsWith('--'))
fs.mkdirSync(dir,{recursive:true})
require('./launch.cjs')(async({page,assert,wait})=>{
 const {fieldSamples}=await import('./kanto-fields.mjs')
 const scenes=fieldSamples().filter(({key,b,site})=>!filter.length||[site.key,key,String(b.id)].some(id=>filter.includes(id)))
 assert.ok(scenes.length)
 const screens=[[1360,816],[390,844],[844,390]]
 const output=[]
 await page.addStyleTag({content:'#hud,#hud *,#labels,#labels *,#sky{animation:none!important;transition:none!important}'})
 for(const [width,height] of screens){
  await page.setViewportSize({width,height})
  await wait(([w,h])=>game.stage.w===w&&game.stage.h===h,[width,height])
  for(const {b,key,tag,site} of scenes){
   const info=await page.evaluate(async b=>{
    const f=game.stage
    // Freeze the action at the first controllable unit. Keep both the
    // mission's actual three-dimensional models and the regular HUD.
    clearTimeout(game.autoTimer);game.auto=false;game.acting=false
    game.home=false;game.formation=false
    game.modalState(false);game.modal.innerHTML='';game.page=''
    game.hud.innerHTML='';game.float.innerHTML=''
    game.introduce=[];game.target=game.hover=game.frame=null
    game.ctx={};game.b=b;game.editor=null
    b.cur=b.units.find(v=>!v.side&&!v.reserve&&!v.npc&&v.hp).uid
    f.guided=f.rehearsal=false
    await f.bind(b)
    game.select('move')
    await document.fonts.ready
    f.refreshPhone()
    const sky=document.querySelector('#sky').style.backgroundImage
    const img=new Image()
    img.src=sky.slice(5,-2)
    await img.decode()
    const landmarks=f.garden.occluders.filter(o=>o.landmark)
    const box=landmarks.flatMap(o=>o.parts.map(v=>v.obj.geometry.boundingBox))
    const protect=box.every(({min,max})=>min.x>=b.w*.5-1e-5||max.x<=-b.w*.5+1e-5||min.z>=b.h*.5-1e-5||max.z<=-b.h*.5+1e-5)
    const blocked=b.tiles.filter(t=>t.prop).map(t=>t.i)
    return {site:f.garden.site.key,sky:new URL(img.src).pathname.split('/').pop(),loaded:f.models.size,phone:f.phone.enabled,
     landmarks:landmarks.length,protect,blockers:blocked.join()===f.garden.blockers.map(u=>u.t.i).join(),
     storm:f.particles.showRain,ok:img.naturalWidth>=1000,live:game.player()}
   },b)
   const id=width+'/'+key+' '+tag
   assert.equal(info.sky,site.sky+'.webp',id)
   assert.ok(info.live&&info.ok&&info.blockers&&info.protect,id+' '+JSON.stringify(info))
   assert.equal(info.storm,!site.sheltered&&['Rain','Thunder'].includes(b.weather),id)
   assert.equal(info.loaded,b.units.filter(v=>v.hp&&!v.reserve).length,id)
   assert.equal(info.phone,width<1000,id)
   assert.equal(info.site,site.key,id)
   assert.equal(info.landmarks,3,id)
   const count=full?16:4
   for(let i=0;i<count;i++){
    const angle=i%4,night=full?!!(i&8):!!(i&1),close=full?!!(i&4):i>=2
    const out=await page.evaluate(async({angle,night,close})=>{
     const f=game.stage,b=f.b
     b.night=night;f.climate()
     const focus=f.models.get(b.cur)
     for(const obj of [f.pose,f.view])Object.assign(obj,{angle:.507+angle*Math.PI/2,pitch:close?.455:.58,zoom:close?1.84:1,x:0,y:0})
     f.phone.manual=false;f.phone.overview=!close;f.layout()
     if(close&&!f.phone.enabled){
      const {x,y}=f.point(b.tiles[focus.u.i],.31)
      for(const obj of [f.pose,f.view])Object.assign(obj,{x:x/f.w-.5,y:.5-y/f.h})
      f.layout()
     }
     await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
     const gl=f.gfx.getContext(),camera=f.camera
     const points=[...f.models.values()].map(a=>f.point(b.tiles[a.u.i],.045))
     const number=points.filter(v=>v.x>=0&&v.y>=0&&v.x<f.w&&v.y<f.h).length
     const point=f.point(b.tiles[focus.u.i],.045)
     const good=points.every(q=>Number.isFinite(q.x)&&Number.isFinite(q.y))
     return {night:document.body.classList.contains('night'),valid:good&&camera.projectionMatrix.elements.every(Number.isFinite),error:gl.getError(),number,
      actor:point.x>0&&point.x<f.w&&point.y>0&&point.y<f.h,zoom:f.pose.zoom,drawn:f.post.stats.triangles}
    },{night,angle,close})
    assert.ok(out.night===night&&out.valid&&!out.error&&out.number>0&&out.actor,id+' view '+i+' '+JSON.stringify(out))
    if(!close)assert.equal(out.number,info.loaded,id+' overview '+i)
    output.push({key,tag,width,height,angle,close,...out})
    if(keep&&(i===0||i===(full?13:3))){
     await page.waitForTimeout(180)
     await page.screenshot({path:dir+'/'+key+'-'+width+(i?'-night':'-day')+'.jpg',quality:89})
    }
   }
   console.log(width,key,count,tag)
  }
 }
 fs.writeFileSync(dir+'/report-'+scenes.length+'-'+(full?'full':'quick')+'.json',JSON.stringify(output))
 console.log(scenes.length,'settings across',screens.length,'viewports ·',output.length,'views passed')
},1360,816,require('./seeded.cjs')(483),true)
