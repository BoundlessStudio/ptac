// Exercise the touch path and responsive sizing of an empty and returning slot.
const {chromium}=require('playwright')
const fs=require('node:fs')
const {resolve}=require('node:path')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const address=process.env.SITE_URL||pathToFileURL(resolve('index.html')).href
const dir='.work/opening/'+(address.startsWith('https:')?'touch-public':'touch')
fs.mkdirSync(dir,{recursive:true})
async function run(){
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1.25,reducedMotion:'reduce',offline:address.startsWith('file:')})
 page.setDefaultTimeout(20000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const wait=sel=>page.locator(sel).first().waitFor()
 const tap=k=>page.locator('[data-act="'+k+'"]').last().tap()
 const shot=async label=>{await page.waitForTimeout(260);await page.screenshot({path:dir+'/'+label+'.png',scale:'css'})}
 const check=async(label,selector)=>{
  await page.waitForTimeout(100)
  const report=await page.evaluate(selector=>{
   const failures=[]
   const caption=document.querySelector('.story-caption')?.getBoundingClientRect()
   const ribbon=document.querySelector('.league-view aside')?.getBoundingClientRect()
   if(ribbon&&caption&&ribbon.bottom>caption.top)failures.push(['Badge case behind Oak',ribbon.bottom,caption.top])
   if(caption&&document.querySelector('.prologue-2')&&caption.top/innerHeight<.43)failures.push(['First partners behind Oak',caption.top/innerHeight])
   for(const el of document.querySelectorAll(selector)){
    const {x,y,width:w,height:h}=el.getBoundingClientRect()
    if(!w||!h||getComputedStyle(el).visibility==='hidden')continue
    const pt=document.elementFromPoint(x+w/2,y+h/2)
    if(el.classList.contains('story-tick')){
     for(const dx of [.2,.5,.8])for(const dy of [-1,0,1]){
      if(!el.contains(document.elementFromPoint(x+w*dx,y+h/2+dy)))failures.push(['wrong scene target',el.dataset.act,dx,dy])
     }
    }
    if(x<-.5||x+w>innerWidth+.5||y<-.5||y+h>innerHeight+.5||el.tagName==='BUTTON'&&!el.disabled&&!el.contains(pt))
     failures.push([el.dataset.act||el.tagName,Math.round(x),Math.round(y),Math.round(w),Math.round(h),pt?.className])
   }
   return failures
  },selector)
  if(report.length){await shot('mismatch-'+label);errors.push([label,report])}
 }
 const sizes=[[320,568],[568,320],[360,640],[360,740],[844,390],[375,667],[768,1024],[1024,768],[390,844]]
 const size=([width,height])=>page.setViewportSize({width,height})
 try{
  await page.goto(address)
  await wait('.title-choice')
  const title=async prefix=>{
   for(const s of sizes){
    await size(s)
    await check(prefix+s.join('x'),'.opening-menu button,.opening-logo h1,.opening-logo p')
    if(s[0]===390||s[0]===320||s[0]===568)await shot(prefix+s[0])
   }
  }
  await title('fresh')
  await tap('settings');await wait('.settings-grid')
  assert.ok(await page.locator('[data-act="switch:reduced"]').evaluate(e=>e.classList.contains('on')))
  await tap('back')
  await tap('firstGame')
  await wait('.manual')
  for(let i=0;i<3;i++){
   await wait('.prologue-'+i)
   if(i===1)assert.equal(await page.locator('.league-view .gym-badge').count(),8)
   for(const s of sizes.concat([[1440,900]])){
    await size(s)
    await check('scene'+i+'-'+s.join('x'),'.prologue button,.story-caption,.story-caption .person,.league-view aside,.league-view .gym-badge')
    if([390,568,320,1440].includes(s[0]))await shot('scene'+i+'-'+s[0])
   }
   await tap('storyNext')
  }
  await wait('#trainerName')
  for(const s of sizes){
   await size(s)
   await check('name-'+s.join('x'),'.trainer-start button,#trainerName')
  }
  await tap('meetStarters')
  await wait('.partner-choice')
  for(const s of sizes){
   await size(s)
   await check('choice-'+s.join('x'),'.trainer-start button,.trainer-start h1,.partner-title h2')
   if([320,568,390,768].includes(s[0]))await shot('pick'+s[0])
  }
  await tap('beginJourney')
  await wait('.cutscene')
  await tap('enterBattle');await wait('.oak-coach')
  for(const s of sizes){
   await size(s)
   await check('guide-'+s.join('x'),'.oak-coach,.oak-coach button,.dock button')
  }
  await tap('menu');await tap('returnTitle');await wait('.title-choice')
  await title('return')
  await tap('continueSlot:1')
  await wait('.oak-coach')
  assert.match(await page.locator('.vitals').first().innerText(),/Bulbasaur/)
  assert.deepEqual(errors,[])
  console.log('Touch checks passed at nine viewport sizes. The story respected reduced motion and Continue restored Oak’s lesson.')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

