const fs=require('node:fs')
fs.mkdirSync('.work/kanto/forecasts',{recursive:true})
require('./launch.cjs')(async({page,wait,assert})=>{
 const {template}=await import('../src/workshop.js')
 const {battle}=await import('../src/combat.js')
 const map=template(-1).map
 map.starts=[[46,38,69],[49,50,60]]
 const b=battle({map,team:[25,7,1],enemy:[8,27,2],level:20,weather:'Clear',wild:false,fieldLimit:3,manual:true})
 b.cur=b.units[0].uid;b.units[0].moves=['Thunderbolt','Thunder','Swift','Quick Attack']
 for(const i of [38,49,50])b.tiles[i].kind='water'
 await page.evaluate(async b=>{game.autosave=false;await game.start(b,{kind:'sandbox'})},b)
 const tap=act=>page.locator('[data-act="'+act+'"]:visible').last().tap()
 const read=()=>page.evaluate(()=>JSON.stringify([game.b,game.mode,game.target,game.skill?.name,game.projection?.cells,game.projection?.risks]))
 await tap('skills')
 await tap('compareFoe:'+b.units[3].uid)
 await tap('aim:Thunderbolt')
 await wait(()=>game.target===49&&document.querySelector('.confirm-risk'))
 const expected=await read()
 const ids=await page.evaluate(()=>game.projection.rows.map(r=>r.uid))
 assert.ok(ids.length>=3)
 assert.equal(await page.locator('.hit-link.danger').count(),1)
 assert.ok(await page.locator('.hit-link[aria-label*=Immune]').count())
 assert.match(await page.locator('.confirm-risk').textContent(),/1 ally/)
 for(const compact of [false,true]){
  await page.evaluate(value=>{
   game.settings.compact=value
   document.body.classList.toggle('compact-field',value)
   game.stage.refreshPhone()
  },compact)
  for(const [width,height] of [[1440,900],[390,844],[844,390],[320,568],[568,320],[480,320]]){
   await page.setViewportSize({width,height})
   await page.waitForTimeout(163)
   for(const id of ids){
    await tap('impact:'+id)
    const point=await page.evaluate(id=>{
     const row=document.querySelector('.hit-row.reading'),box=row?.getBoundingClientRect()
     const panel=document.querySelector('.aim-panel .tactics-scroll').getBoundingClientRect()
     const button=document.querySelector('.confirm-risk'),r=button.getBoundingClientRect()
     const link=document.querySelector('.hit-link[aria-pressed="true"]')
     return {id:row?.dataset.hit,act:link?.dataset.act,confirm:button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),
      within:box.top+1>=panel.top&&box.top+25<=panel.bottom&&r.bottom<=innerHeight+1,box:[box.top,box.bottom,panel.top,panel.bottom,r.bottom]}
    },id)
    assert.deepEqual([point.id,point.act,point.confirm,point.within],[String(id),'impact:'+id,true,true],width+' '+id+' '+JSON.stringify(point))
    assert.equal(await read()===expected,true)
   }
   await page.screenshot({path:'.work/kanto/forecasts/'+width+'-'+compact+'.png'})
  }
 }
 await page.keyboard.press('Enter')
 assert.equal(await read()===expected,true)
 console.log('Forecast links expose friendly fire, immunity and damage without changing aim. Two densities and six phone or desktop screens passed.')
},390,844,require('./seeded.cjs')(483),true)
