// Test tapping an objective across an orbit, including cases where a unit
// stands directly behind it or an accessible tile lines up with its label.
const fs=require('node:fs')
require('./launch.cjs')(async({page,cmd,assert,wait,snap})=>{
 const {fortSetup}=await import('./fort-fixture.mjs')
 const {encounter}=await import('../src/campaign.js')
 const {fieldParty}=await import('./kanto-fixtures.mjs')
 const {visit}=await import('./kanto-path.mjs')
 const {contextOf,catalogByKey}=await import('../src/story.js')
 fs.mkdirSync('.work/pins',{recursive:true})
 const c=fieldParty(483),ctx=contextOf(catalogByKey.beacon)
 visit(c,'pewter')
 const fixtures=[fortSetup({clear:false}),fortSetup({clear:false,ctx:contextOf(catalogByKey.raid)}),{c,ctx,b:encounter(c,ctx)}]
 const errors=[]
 let checked=0
 for(const d of fixtures){
  await page.evaluate(async d=>{
   game.c=d.c;game.autosave=false;game.settings.reduced=true
   await game.start(d.b,d.ctx)
  },d)
  await wait(()=>game.ready&&game.player())
  for(const [width,height] of [[1440,900],[844,390],[390,844],[320,568]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(175)
   const result=await page.evaluate(()=>{
    const s=game.stage,b=game.b
    const issue=[],old={...s.pose}
    for(let i=0;i<25;i++){
     s.pose.angle=.507+Math.PI*i/12
     s.pose.pitch=i===24?1.52:.58;s.layout();s.updateLabels(.05)
     const a=document.querySelector('.beacon-pin span').getBoundingClientRect()
     const x=(a.left+a.right)/2,y=(a.top+a.bottom)/2
     const path=[...game.paths.keys()],picked=s.pick(x,y,true,path)?.i
     if(picked!==b.goal)issue.push(['pick',i,picked,b.goal])
     const over=document.elementFromPoint(x,y)
     if(over?.closest('button'))issue.push(['hud',i,over.closest('button').dataset.act])
     for(const j of path){
      const t=s.point(b.tiles[j],.035)
      if(Math.abs(t.x-x)>45||Math.abs(t.y-y)>25)continue
      if(s.pick(t.x,t.y,true,path)?.i!==j)issue.push(['walk',i,j])
     }
     if(a.left<0||a.right>innerWidth||a.top<0||a.bottom>innerHeight)issue.push(['edge',i])
     for(const el of document.querySelectorAll('.unit-hp .health,.unit-hp .ailment')){
      const r=el.getBoundingClientRect()
      if(r.width&&a.left<r.right&&a.right>r.left&&a.top<r.bottom&&a.bottom>r.top)issue.push(['HP',i])
     }
    }
    Object.assign(s.pose,old);s.layout();s.updateLabels(.5)
    return issue
   })
   checked+=25
   if(result.length)errors.push([d.b.label,width,result.slice(0,4)])
   if(width===390||width===1440)await snap('pins/'+d.ctx.main+'-'+width)
   const box=await page.locator('.beacon-pin span').boundingBox()
   await page.mouse.click(box.x+box.width/2,box.y+box.height/2)
   await wait(()=>['fort','mission'].includes(game.page))
   await cmd('close');await wait(()=>!game.page)
  }
 }
 assert.deepEqual(errors,[])
 console.log(checked,'camera positions. Targets clear HP bars and controls. Nearby legal moves still accept taps.')

 // Walkable flags turn into a sliver edge-on and disappear from above.
 // Their replacement must never redirect the tap to a mission panel.
 for(const key of ['harbor','boulder','tunnel','fuji','advanced']){
  const ctx=contextOf(catalogByKey[key])
  await page.evaluate(async d=>{
   game.c=d.c;game.autosave=false;game.settings.reduced=true
   await game.start(d.b,d.ctx)
  },{c,ctx,b:encounter(c,ctx)})
  await wait(()=>game.ready&&game.player())
  for(const [width,height] of [[1080,810],[810,1080]]){
   await page.setViewportSize({width,height});await page.waitForTimeout(175)
   const issues=await page.evaluate(()=>{
    const s=game.stage,b=game.b,pin=s.goalPin,old={...s.pose}
    const path=[...game.paths.keys()],issues=[]
    for(const [angle,pitch] of [[Math.PI/2,.58],[Math.PI*1.5,.58],[.507,1.52],[2.078,1.52]]){
     s.pose.angle=angle;s.pose.pitch=pitch;s.layout();s.updateLabels(.05)
     if(pin?.node.hidden||!pin?.node.matches('.flag-pin')){issues.push('missing flag');continue}
     const rect=pin.node.firstElementChild.getBoundingClientRect(),p=s.point(b.tiles[b.goal],.035)
     if(pin.tx!==Math.round(p.x)||pin.ty!==Math.round(p.y))issues.push('wrong tile')
     for(const el of document.querySelectorAll('.unit-hp .health,#hud button')){
      const r=el.getBoundingClientRect()
      if(r.width&&rect.left<r.right&&rect.right>r.left&&rect.top<r.bottom&&rect.bottom>r.top)issues.push(['overlap',angle,pitch,el.className])
     }
     const pick=()=>s.pick(pin.x,pin.y,true,path)?.i
     const tile=pick()
     s.goalPin=null
     if(pick()!==tile)issues.push('tap')
     s.goalPin=pin
    }
    Object.assign(s.pose,old);s.layout();s.updateLabels(.05)
    return issues
   })
   assert.deepEqual(issues,[],key+' '+width+' '+JSON.stringify(issues))
  }
 }
 console.log('Gate, banner, escape, escort and stealth flags stay visible from above and edge-on in both tablet orientations.')
})

