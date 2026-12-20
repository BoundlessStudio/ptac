// Exercise production controls in the bundled game. Fixtures provide only
// preconditions, never the expected text, open dialog or control state.
const fs=require('node:fs')
const launch=require('./launch.cjs')
const dir='.work/kanto/story'
fs.mkdirSync(dir,{recursive:true})
const devices=[[1366,768],[320,568],[844,390]]
module.exports=function run(story){
 launch(async session=>{
  const {page,wait,ready,assert}=session
  const {save,verify,viridian,visit,clear,rocketRoute}=await import('./kanto-path.mjs')
  const {bookKey}=await import('../src/community/records.js')
  const at=key=>wait(k=>game.page===k,key)
  const world=()=>at('world')
  const state=()=>page.evaluate(()=>game.c)
  const book=async()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),bookKey(await state()))
  const modal=()=>page.locator('#modal').innerText()
  const action=a=>page.locator('[data-act="'+a+'"]:visible').last()
  const tap=async el=>{
   await el.scrollIntoViewIfNeeded()
   if(page.viewportSize().width>=1000){
    await el.focus()
    await page.keyboard.press('Enter')
   }else await el.tap()
  }
  const hit=async a=>{
   const shown=await require('./kanto-open-group.cjs')(page,a,true)
   const row=action(shown)
   try{await tap(row)}
   catch(e){throw new Error(a+' on '+await page.evaluate(()=>game.page)+' · '+e.message)}
  }
  const put=async(c,b,ctx)=>{
   verify(c,b,ctx)
   await page.evaluate(async data=>{
    game.settings.speed=2.5;game.settings.reduced=true
    await game.load(data)
    game.save()
   },save(c,b,ctx))
   if(!b)await world()
  }
  const reload=async key=>{await page.reload();await ready();if(key)await at(key)}
  const read=async key=>{
   await at(key)
   return modal()
  }
  const resize=async([width,height])=>{
   await page.setViewportSize({width,height});await page.waitForTimeout(210)
  }
  const view=async (key,look={})=>{
   await page.waitForTimeout(240)
   const {width,height}=page.viewportSize()
   const errors=await page.evaluate(scrollDetail=>{
    const bad=[]
    if(/\b(?:undefined|null|NaN)\b|\[object Object\]|Silph Co\.\./.test(document.body.innerText))bad.push('Broken text')
    for(const el of document.querySelectorAll('.dialog,.dialog-body,.foot,.cl-mail,.cl-questions,.cl-confirmation,.region-title,.region-title p,.speech,.k-priority,.k-detail,.k-focus,.battle-note,.cl-desk,.story-line,.k-last-word')){
     if(el.clientWidth&&el.scrollWidth>el.clientWidth+2)bad.push([el.className,el.scrollWidth,el.clientWidth])
    }
    for(const el of document.querySelectorAll('.foot button,.k-priority')){
     if(!el.offsetWidth)continue
     // When paths have been scrolled into view, the objective is deliberately
     // above the fold. Check the detail here, then return and hit-test the objective.
     if(scrollDetail&&el.matches('.k-priority'))continue
     const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
     if(!el.contains(document.elementFromPoint(x,y)))bad.push([el.dataset.act,'covered or clipped',x,y])
    }
    if(scrollDetail){
     const note=document.querySelector('.k-fold[data-hub="paths"][open] .k-detail')
     const r=note.getBoundingClientRect()
     if(!note.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))bad.push('Return directions obscured')
    }
    return bad
   },!!look.scrollDetail)
   const name=key+'-'+width+'x'+height
   if(look.capture!==false||errors.length)await page.screenshot({path:dir+'/'+name+'.png'})
   assert.deepEqual(errors,[],name+' '+JSON.stringify(errors))
  }
  const renders=async key=>{
   const {width,height}=page.viewportSize()
   for(const size of devices){await resize(size);await view(key)}
   await resize([width,height])
  }
  const journal=async(key,group='story')=>{
   await hit('journal');await at('journal')
   if(group!=='story')await hit('journal:'+group)
   const el=page.locator('.k-list [data-act="mission:'+key+'"]').first()
   if(!await el.isVisible()){
    const details=page.locator('details:not([open]):has([data-act="mission:'+key+'"]) > summary').first()
    await tap(details)
   }
   await tap(el)
   return read('mission')
  }
  const seed=(id=25,seed=43)=>{const c=viridian(id,seed);c.cityStep=5;return c}
  await story({...session,at,world,state,book,modal,action,tap,hit,put,reload,read,resize,view,renders,journal,seed,devices,save,verify,visit,clear,rocketRoute})
 },1366,768,undefined,true,async()=>{
  const {save,viridian}=await import('./kanto-path.mjs')
  const c=viridian(25,41);c.cityStep=5
  return save(c)
 })
}
