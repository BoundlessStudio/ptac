const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const {resolve}=require('node:path')
const {mkdirSync,readFileSync}=require('node:fs')
const assert=require('node:assert/strict')
async function main(){
 const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
 try{
  const base='feedback/combat-update/'
  const page=await browser.newPage({offline:true,viewport:{width:1440,height:940}})
  const problems=[]
  page.on('request',req=>{if(/^https?:/.test(req.url()))problems.push(req.url())})
  page.on('pageerror',e=>problems.push(e.message))
  page.setDefaultTimeout(5000)
  const view=page.locator('#detail h2')
  const loc=s=>page.locator(s)
  const count=()=>loc('#count').innerText()
  const title=async text=>page.waitForFunction(s=>document.querySelector('#detail h2')?.textContent===s,text)
  mkdirSync('.work/combat-guide',{recursive:true})
  const shot=async name=>page.screenshot({path:'.work/combat-guide/'+name+'.png'})
  const check=async label=>{
   const errors=await page.evaluate(()=>{
    const report=[]
    for(const e of document.querySelectorAll('body,main,.paper,.user,.tools,.entry,.move,.stats,.description,.profile,.titleLine,.row,nav,.over,h2,input,dd,dt, .caption')){
     if(e.clientWidth&&e.scrollWidth>e.clientWidth+2)report.push([e.className||e.tagName,e.scrollWidth,e.clientWidth])
    }
    const visible=document.querySelector('main').innerText
    if(/undefined|NaN|\[object Object\]/.test(visible))report.push('unresolved value')
    return report
   })
   assert.deepEqual(errors,[],label+' '+page.viewportSize().width)
  }
  const href=pathToFileURL(resolve(base+'Battle-guide.html')).href
  await page.goto(href)
  await page.evaluate(()=>document.fonts.ready)
  assert.deepEqual(problems,[])
  assert.equal(await count(),'151 of 151')
  assert.equal(await view.innerText(),'Pikachu')
  assert.equal(await loc('.move').count(),23)
  assert.match(await loc('.move').filter({hasText:'Thunderbolt'}).innerText(),/Immune · 0×/)
  assert.match(await loc('.move').filter({hasText:'Trailblaze'}).innerText(),/Super effective · 4×/)
  assert.match(await loc('.move').filter({hasText:'Thunder Wave'}).innerText(),/Immune/)
  assert.doesNotMatch(await loc('.move').filter({hasText:'Thunderbolt'}).innerText(),/Same type/)
  assert.equal(await page.evaluate(()=>document.querySelector('header img').naturalWidth>0),true)
  // Keep one static image. Putting the data URL in a shorthand with
  // var(--x) and var(--y) makes the browser reparse it on each entry.
  const faces=await page.evaluate(async()=>{
   const rule=[...document.styleSheets[0].cssRules].find(r=>r.selectorText==='.face')
   const url=rule?.style.backgroundImage
   if(!url?.startsWith('url("data:image/webp;base64,'))throw Error('Missing shared portrait sheet')
   const image=new Image()
   image.src=url.slice(5,-2)
   await image.decode()
   if(image.naturalWidth*12!==image.naturalHeight*13)throw Error('Incorrect portrait proportions')
   return [...document.querySelectorAll('#index .entry')].map(link=>{
    const id=Number(link.hash.split('/')[1])
    const css=getComputedStyle(link.querySelector('.face'))
    const col=parseFloat(css.backgroundPositionX)*12/100,row=parseFloat(css.backgroundPositionY)*11/100
    if(css.backgroundSize!=='1300% 1200%'||Math.abs(col-(id-1)%13)>.001||Math.abs(row-Math.floor((id-1)/13))>.001)
     throw Error('Misaligned portrait for #'+id)
    return id
   })
  })
  assert.deepEqual(faces,Array.from({length:151},(_,i)=>i+1))
  await shot('roster')
  await check('roster')
  await loc('#foe').selectOption('7')
  assert.match(await loc('.move').filter({hasText:'Thunderbolt'}).innerText(),/Super effective · 2×/)
  await loc('#level').selectOption('1')
  await loc('#focus').selectOption('initial')
  assert.equal(await loc('.move').count(),4)
  await loc('#level').selectOption('5')
  await loc('#focus').selectOption('coverage')
  assert.ok(await loc('.move').filter({hasText:'Trailblaze'}).isVisible())
  assert.equal(await loc('.move').filter({hasText:'Thunderbolt'}).count(),0)
  await loc('.move').filter({hasText:'Trailblaze'}).click()
  await title('Trailblaze')
  assert.equal(await count(),'257 of 257')
  assert.match(await loc('.profile').innerText(),/Speed \+35%/)
  await shot('move')
  await loc('.user').filter({hasText:'Pikachu'}).click()
  await title('Pikachu')
  await loc('#kind').selectOption('coverage')
  assert.equal(await count(),'144 of 151')
  await loc('#clear').click()
  await loc('#query').fill('eevee'); await title('Eevee')
  await loc('#query').fill('???')
  assert.equal(await count(),'0 of 151')
  assert.match(await loc('#detail').innerText(),/No results/)
  await loc('#query').fill('#025');await title('Pikachu')
  await loc('[data-section=moves]').click(); await title('Trailblaze')
  assert.equal(await loc('[data-section=moves] b').innerText(),'257')
  for(const [timing,n] of [['instant',248],['charge',6],['recharge',3]]){
   await loc('#kind').selectOption(timing)
   assert.equal(await count(),n+' of 257')
  }
  assert.match(await loc('.range').innerText(),/Skip next turn/)
  await loc('#kind').selectOption('new')
  assert.equal(await count(),'52 of 257')
  await loc('#kind').selectOption('known')
  assert.equal(await count(),'139 of 257')
  await loc('#query').fill('Raincall');await title('Rain Dance')
  assert.match(await loc('.profile').innerText(),/Previously called Raincall/)
  await loc('#clear').click()
  await loc('#query').fill('Tail Whip');await title('Tail Whip')
  assert.match(await loc('.profile').innerText(),/Defense −⅓/)
  const audited=await page.evaluate(()=>{
   let entries=0,users=0
   for(const s of roster){
    showSpecies(s)
    const cards=document.querySelectorAll('.move')
    const bad=s.learn.length!==cards.length||document.querySelectorAll('.move .titleLine .over').length!==s.learn.length||
     document.querySelectorAll('.stats strong').length!==6||/undefined|NaN/.test($('detail').innerText)
    if(bad)throw Error(s.name+' '+cards.length+' expected '+s.learn.length)
    entries+=cards.length
   }
   for(const m of list){
    showMove(m)
    const actual=document.querySelectorAll('.user').length
    if(!actual||actual!==roster.filter(s=>s.learn.some(l=>l.name===m.name)).length||/undefined|NaN/.test($('detail').innerText))throw Error(m.name)
    users+=actual
   }
   return {users,entries}
  })
  assert.deepEqual(audited,{users:3560,entries:3560})
  for(const [width,height] of [[320,568],[390,844],[568,320],[820,640],[1440,900]]){
   await page.setViewportSize({width,height})
   await page.goto(href+'#pokemon/25')
   await title('Pikachu')
   await check('Pikachu')
   if(width<790){
    assert.ok(await loc('#mini').isVisible())
    await loc('#mini').selectOption('133')
    await title('Eevee');await check('Eevee')
   }
   if(width===390)await shot('phone')
   await loc('[data-section=moves]').click()
   await page.waitForFunction(()=>document.querySelectorAll('.user').length>0)
   await check('moves')
   await loc('[data-section=rules]').click()
   await loc('#rules').waitFor({state:'visible'})
   assert.match(await loc('#glossary').innerText(),/Speed −32%/)
   assert.match(await loc('#glossary').innerText(),/Movement points per turn/)
   await check('field rules')
   if(width===1440)await shot('terms')
   await loc('#rules a').filter({hasText:'Tail Whip'}).click()
   await title('Tail Whip');await check('Tail Whip')
  }
  for(const [name,rows] of [['Learnsets',3561],['Move-list',258]]){
   const lines=readFileSync(base+name+'.csv','utf8').trim().split(/\r?\n/)
   assert.equal(lines.length,rows)
   if(name==='Move-list'){
    assert.equal(lines.filter(line=>line.includes(',"Recharge",')).length,3)
    assert.equal(lines.filter(line=>line.includes(',"Charge",')).length,6)
    assert.equal(lines.filter(line=>line.includes(',"Instant",')).length,248)
   }
  }
  assert.deepEqual(problems,[])
  console.log('151 entries and portraits, 257 moves, 3,560 links each direction, matchup, filters, legacy names, rules and both CSVs verified offline in five layouts.')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
