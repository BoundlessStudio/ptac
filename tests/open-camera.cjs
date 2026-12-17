// Keep viewport size constant through each cut. A resize would hide a
// projection that accidentally retained the scale or pan of the last shot.
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const {resolve}=require('node:path')
const assert=require('node:assert/strict')
const url=process.env.SITE_URL||pathToFileURL(resolve('index.html')).href
async function run(){
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']})
 try{
  for(const [width,height] of [[1440,900],[390,844],[844,390]]){
   const page=await browser.newPage({viewport:{width,height},offline:url.startsWith('file:')})
   const click=act=>page.locator('[data-act="'+act+'"]').last().click()
   const title=()=>page.locator('.opening-menu').waitFor()
   const check=async selector=>{
    await page.locator(selector).first().waitFor()
    await page.waitForFunction(()=>game.ready&&!game.entering&&!game.acting)
    const {boxes,mismatch,focused}=await page.evaluate(()=>{
     const f=game.stage
     const points=()=>game.b.units.map(u=>f.point(game.b.tiles[u.i],.4))
     const positions=points(),size=f.camera.right-f.camera.left
     f.layout()
     return {
      mismatch:Math.max(Math.abs(f.camera.right-f.camera.left-size),...points().map((p,i)=>Math.hypot(p.x-positions[i].x,p.y-positions[i].y))),
      focused:f.phone.enabled?[...new Set([game.b.units.find(v=>v.uid===game.b.cur).i,...(game.b.lesson===0?[51]:[])])].map(i=>{
       const p=f.point(game.b.tiles[i],.035)
       return {i,clear:document.elementFromPoint(p.x,p.y)===f.canvas}
      }):null,
      boxes:positions.map(p=>[p.x/innerWidth,p.y/innerHeight])
     }
    })
    assert.ok(mismatch<.01,selector+' left a stale camera '+mismatch)
    // Phones follow the current actor and the lesson tile. Check the
    // full field in Overview, then make sure Follow restores the same shot.
    if(focused){
     assert.deepEqual(focused.filter(q=>!q.clear),[],selector+' inaccessible focus tile')
     await click('fieldView')
     const hidden=await page.evaluate(()=>{
      const f=game.stage
      return game.b.tiles.filter(t=>{
       if(t.kind==='void')return false
       const p=f.point(t,.035)
       return document.elementFromPoint(p.x,p.y)!==f.canvas
      }).map(t=>t.i)
     })
     assert.deepEqual(hidden,[],selector+' inaccessible Overview tile')
     await click('fieldView')
     const restored=await page.evaluate(()=>game.b.units.map(u=>{
      const p=game.stage.point(game.b.tiles[u.i],.4)
      return [p.x/innerWidth,p.y/innerHeight]
     }))
     assert.deepEqual(restored,boxes)
    }else for(const [x,y] of boxes)assert.ok(x>.03&&x<.97&&y>.12&&y<.81,selector+' '+width+'×'+height+' clipped fighter at '+[x,y])
   }
   await page.goto(url+'#test')
   await title()
   await click('firstGame');await click('beginJourney');await click('storyPage:2')
   await page.waitForTimeout(420)
   await click('storySkip');await check('.lesson-guide')
   await click('menu');await click('returnTitle');await title()
   await click('continueSlot:1');await check('.lesson-guide')
   await click('skipLesson');await check('.dock')
   await page.reload();await title()
   await click('continueSlot:1');await check('.dock')
   console.log(width+'×'+height,'first frame, lesson resume and Chapter 1 all matched the expected field projection.')
   await page.close()
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

