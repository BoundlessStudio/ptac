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
    for(const e of document.querySelectorAll('body,main,.paper,.user,.tools,.entry,.move,.stats,.description,.profile,.titleLine,.row,#archive,#retired>div,nav,.over,h2,input,dd,dt, .caption')){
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
  const {ids,species,passives,createMon,getLearn}=await import('../src/roster.js')
  const {moves,fieldGear,gear,moveInfo}=await import('../src/rules.js')
  const {stone}=await import('../src/bag.js')
  const {statRule}=await import('../src/battle-stats.js')
  const data=await page.evaluate(()=>({terms:Object.fromEntries(terms),moves:Object.fromEntries(list.map(m=>[m.name,m.info])),example:document.querySelector('#rules .lesson').textContent}))
  assert.deepEqual(data.moves,Object.fromEntries(Object.entries(moves).map(([k,m])=>[k,moveInfo(m)])))
  assert.deepEqual(Object.fromEntries(data.terms.Abilities),passives)
  const held=data.terms['Held items'],evolution=data.terms['Evolution items']
  assert.equal(held.length,35)
  for(const [k,[note]] of Object.entries(fieldGear)){
   const actual=Object.fromEntries(stone(k)?evolution:held)[k]
   assert.equal(actual,note+(gear[k]?'':' Battle Tower loan.'),k)
   assert.ok(!(stone(k)?held:evolution).some(([key])=>key===k))
  }
  assert.ok(data.example.includes(statRule))
  assert.doesNotMatch(data.example,/for two turns|wears off/i)
  assert.match(data.example,/Alakazam loses one stage of Defense.*Healing won’t undo/)
  for(const [id,level,names] of [[133,15,['Tail Whip','Fake Tears']],[25,6,['Thunderbolt','Trailblaze']]]){
   const known=getLearn(createMon(id,level))
   for(const name of names)assert.ok(known.includes(name),name)
  }
  const actual=await page.evaluate(()=>roster.map(s=>[s.id,s.learn.map(l=>[l.name,l.level])]))
  const expected=ids.map(id=>[id,species[id].learn.map((k,i)=>[k,species[id].levels[i]])])
  assert.deepEqual(actual,expected)
  const names=await page.evaluate(()=>list.map(m=>m.name))
  assert.deepEqual(names.sort(),Object.keys(moves).sort())
  assert.ok(!names.some(k=>['Wisp','Call wisp','Colony'].includes(k)))
  assert.equal(await loc('.move').count(),27)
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
  assert.equal(await loc('#level option').count(),55)
  await loc('#focus').selectOption('coverage')
  assert.equal(await loc('.move').filter({hasText:'Trailblaze'}).count(),0)
  assert.ok(await loc('.move').filter({hasText:'Iron Tail'}).isVisible())
  await loc('#level').selectOption('6')
  assert.ok(await loc('.move').filter({hasText:'Trailblaze'}).isVisible())
  assert.equal(await loc('.move').filter({hasText:'Thunderbolt'}).count(),0)
  await loc('.move').filter({hasText:'Trailblaze'}).click()
  await title('Trailblaze')
  assert.equal(await count(),'192 of 192')
  assert.match(await loc('.profile').innerText(),/Speed \+1/)
  await shot('move')
  await loc('.user').filter({hasText:'Pikachu'}).click()
  await title('Pikachu')
  await loc('#kind').selectOption('coverage')
  assert.equal(await count(),'143 of 151')
  await loc('#clear').click()
  await loc('#query').fill('eevee'); await title('Eevee')
  await loc('#query').fill('???')
  assert.equal(await count(),'0 of 151')
  assert.match(await loc('#detail').innerText(),/No results/)
  await loc('#query').fill('#025');await title('Pikachu')
  await loc('[data-section=moves]').click(); await title('Trailblaze')
  assert.equal(await loc('[data-section=moves] b').innerText(),'192')
  for(const [timing,n] of [['instant',185],['charge',4],['recharge',3]]){
   await loc('#kind').selectOption(timing)
   assert.equal(await count(),n+' of 192')
  }
  assert.match(await loc('.range').innerText(),/Skip next turn/)
  await loc('#kind').selectOption('new')
  assert.equal(await count(),'45 of 192')
  await loc('#kind').selectOption('known')
  assert.equal(await count(),'184 of 192')
   await loc('#kind').selectOption('tactical')
   assert.equal(await count(),'8 of 192')
   assert.deepEqual((await loc('#index .entry').allInnerTexts()).map(s=>s.split('\n')[0]).sort(),['Air lift','Cyclone','Ferry','Fault line','Rock Wall','Storm Call','Transpose','Vine Wall'].sort())
   await loc('#kind').selectOption('known')
  await loc('#query').fill('Raincall');await title('Rain Dance')
  assert.match(await loc('.profile').innerText(),/Previously called Raincall/)
  await loc('#clear').click()
  await loc('#query').fill('Tail Whip');await title('Tail Whip')
  assert.match(await loc('.profile').innerText(),/Defense −1/)
   await loc('#query').fill('Vault')
   assert.equal(await count(),'0 of 192')
   await loc('#clear').click()
   await page.goto(href+'#pokemon/68')
   await title('Machamp')
   const toss=loc('.move').filter({hasText:'Seismic Toss'})
   await loc('#foe').selectOption('92')
   assert.match(await toss.innerText(),/Immune · 0×/)
   await loc('#foe').selectOption('52')
   assert.match(await toss.innerText(),/Fixed · HP = level/)
   assert.doesNotMatch(await toss.innerText(),/Same type|Super effective/)
  const audited=await page.evaluate(()=>{
   let entries=0,users=0
   for(const s of roster){
    showSpecies(s)
    const cards=document.querySelectorAll('.move')
    const bad=s.learn.length!==cards.length||document.querySelectorAll('.move .titleLine .over').length!==s.learn.length||
     document.querySelectorAll('.stats strong').length!==6||/undefined|NaN/.test($('detail').innerText)
    if(bad)throw Error(s.name+' '+cards.length+' expected '+s.learn.length)
    for(const [i,card] of cards.entries()){
     const item=s.learn[i],level=i<4?'Start · '+(i+1):'Lv. '+item.level
     if(card.querySelector('.over').textContent!==level||card.querySelector('strong').textContent!==item.name)
      throw Error(s.name+' · '+item.name+' expected '+level)
    }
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
  assert.deepEqual(audited,{users:2982,entries:2982})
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
   assert.match(await loc('#glossary').innerText(),/Speed −1/)
   assert.match(await loc('#glossary').innerText(),/Movement points per turn/)
   await check('field rules')
   if(width===1440)await shot('terms')
   const input=loc('#ruleQuery')
   for(const [term,result] of [['pressure',/Pressure/],['Focus Sash',/Battle Tower loan/],['linking cord',/Evolve Kadabra/],['no-such-term',/^$/]]){
    await input.fill(term)
    assert.match(await loc('#glossary').innerText(),result)
    await check('term '+term)
    if(term==='Focus Sash'&&width===390){
     await input.evaluate(e=>e.scrollIntoView({block:'center'}))
     await shot('sash')
    }
   }
   assert.match(await loc('#ruleCount').innerText(),/No match/)
   await input.fill('')
   await loc('#archive summary').click()
   assert.equal(await loc('#retired>div').count(),110)
   await check('retired moves')
   for(const [term,why] of [['Colony',/Generic summons retired/],['Wisp',/inflicts a burn/],['Shockwave',/Fighting attack.*separate Electric/],['Vault',/no universal dash/]]){
    await loc('#former').fill(term)
    assert.match(await loc('#retired').innerText(),why)
   }
   await loc('#retired a').filter({hasText:'Quick Attack'}).click()
   await title('Quick Attack');await check('alternative')
   await loc('[data-section=rules]').click()
   await loc('#former').fill('')
   await loc('#archive summary').click()
   await loc('#rules a:visible').filter({hasText:'Tail Whip'}).click()
   await title('Tail Whip');await check('Tail Whip')
  }
  for(const [name,rows] of [['Learnsets',2983],['Move-list',193],['Retired-moves',111]]){
   const lines=readFileSync(base+name+'.csv','utf8').trim().split(/\r?\n/)
   assert.equal(lines.length,rows)
   if(name==='Move-list'){
    assert.equal(lines.filter(line=>line.includes(',"Recharge",')).length,3)
    assert.equal(lines.filter(line=>line.includes(',"Charge",')).length,4)
    assert.equal(lines.filter(line=>line.includes(',"Instant",')).length,185)
   }
   if(name==='Learnsets'){
    const rows=lines.slice(1).map(line=>{
     const [id,,,move,level,slot]=line.slice(1,-1).split('","')
     return [+id,move,+level,+slot]
    })
    assert.deepEqual(rows,expected.flatMap(([id,learn])=>learn.map(([name,level],i)=>[id,name,level,i<4?i+1:0])))
   }
  }
  assert.deepEqual(problems,[])
  console.log('151 entries and portraits, 192 moves, 2,982 links each direction, matchup, filters, legacy names, rules and all three CSVs verified offline in five layouts.')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
