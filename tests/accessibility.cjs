// Test actual accessible names, relationships, landmarks and hit areas.
// This cannot establish conformance for the WebGL battlefield or replace
// playing with a screen reader. Keep the keyboard and real tap checks too.
require('./launch.cjs')(async({page,cmd,wait,assert})=>{
 const {postgame}=await import('./kanto-fixtures.mjs')
 const {save,visit}=await import('./kanto-path.mjs')
 const c=postgame(333)
 visit(c,'viridian')
 const checks=[],issues=[]
 const inject=()=>page.addScriptTag({path:require.resolve('axe-core/axe.min.js')})
 async function check(label,expected=label){
  await wait(expected=>[game.page,game.mode].includes(expected),expected)
  await page.mouse.move(0,0)
  // Wait for the actual entrance fade to finish. A fixed delay can
  // sample the first composited frame during a heavy group of battles.
  await page.evaluate(async()=>{
   await document.fonts.ready
   await new Promise(requestAnimationFrame)
   await Promise.allSettled(document.getAnimations().filter(a=>a.playState==='running'&&a.effect.getComputedTiming().endTime<=2000).map(a=>a.finished))
   await new Promise(requestAnimationFrame)
  })
  const result=await page.evaluate(async()=>{
   const audit=await axe.run(document,{
    preload:false,runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']},
    resultTypes:['violations']
   })
   return {rules:audit.passes.length,failures:audit.violations.map(v=>({
    id:v.id,targets:v.nodes.slice(0,4).map(n=>[n.target,n.failureSummary])
   }))}
  })
  assert.ok(result.rules>10,label+' had too few applicable rules')
  if(result.failures.length)issues.push({label,failures:result.failures})
  console.log(label,result.rules,'checks',result.failures.map(v=>v.id))
  checks.push(label)
 }
 await inject()
 await check('battle','move')
 await cmd('skills')
 await check('skills')
 await page.keyboard.press('Escape')
 await cmd('menu')
 await check('menu')
 await cmd('settings')
 await check('settings')
 const map=async()=>{
  await page.evaluate(data=>game.load(data),save(c))
  await wait(()=>game.page==='world')
 }
 await map()
 await check('world')
 for(const key of ['team','dex','trainer','journal','modes','saveMenu']){
  if(key==='modes')await cmd('menu')
  await page.evaluate(cmd=>game.dispatch(cmd),key)
  await check(key,key==='saveMenu'?'saves':key)
  await map()
 }
 for(const [width,height] of [[390,844],[844,390]]){
  await page.setViewportSize({width,height})
  await check('world '+width,'world')
 }
 await page.reload()
 await wait(()=>window.game?.page==='title',null,30000)
 await inject()
 await check('title')
 await cmd('modes')
 await check('Title game modes','modes')
 await page.keyboard.press('Escape')
 await wait(()=>game.page==='title')
 await cmd('listen')
 await check('musicRoom')
 await page.setViewportSize({width:390,height:844})
 await check('music portrait','musicRoom')
 assert.deepEqual(issues,[])
 console.log('Automated accessibility checks passed on',checks.length,'screens.')
},1440,900,undefined,true)
