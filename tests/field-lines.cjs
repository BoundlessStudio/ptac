const {mkdirSync}=require('node:fs')
mkdirSync('.work/kanto/lines',{recursive:true})
require('./launch.cjs')(async({page,snap,assert})=>{
 const {viridian}=await import('./kanto-path.mjs')
 const {catalogByKey,cast}=await import('../src/story.js')
 const {missionAt,leagueEncounter}=await import('../src/kanto/progress.js')
 const {closingLine}=await import('../src/kanto/plot.js')
 const {fieldLines}=await import('../src/kanto/field-lines.js')
 const c={...viridian(),commitment:'Research',heat:10}
 const scenes=[]
 for(const source of Object.values(catalogByKey)){
  const q=missionAt(c,source)
  scenes.push({id:q.key,title:q.title,lines:fieldLines(q,c)})
  scenes.push({id:q.key+'-after',title:q.title,lines:[closingLine(q)]})
 }
 for(const rematch of [true,false])for(let n=0;n<5;n++){
  c.league={n,rematch}
  const q=leagueEncounter(c)
  scenes.push({id:q.key+(rematch?'-again':''),title:q.title,lines:fieldLines(q,c)})
 }
 const prompts=scenes.flatMap(s=>s.lines.map(([who],step)=>({...s,who:cast[who][0],step})))
 // Sample the same dialogue component used on deployment and return. Render
 // each page synchronously at rest, without measuring a portrait mid-slide.
 await page.addStyleTag({content:'#modal,#modal *{animation:none!important;transition:none!important}'})
 await page.evaluate(async p=>{
  game.conversation(p.lines,'world',p.title,p.step)
  await document.querySelector('.speech img').decode()
  await document.fonts.ready
 },prompts[0])
 const sizes=[[320,568],[375,667],[390,844],[480,320],[568,320],[736,414],[844,390],[768,1024],[1440,900]]
 for(const [width,height] of sizes){
  await page.setViewportSize({width,height})
  await page.waitForTimeout(120)
  const {problems,worst}=await page.evaluate(prompts=>{
   const problems=[],round=n=>Math.round(n)
   let worst={n:0}
   for(const [i,p] of prompts.entries()){
    game.conversation(p.lines,'world',p.title,p.step)
    const root=document.querySelector('.cutscene')
    const body=root.querySelector('.dialog-body')
    const pic=root.querySelector('.person')
    const offset=body.scrollHeight-body.clientHeight
    const misses=[]
    if(offset>1)misses.push(['vertical',offset])
    for(const e of root.querySelectorAll('.dialog-body,.speech,.scene-caption,.speech>div,h2,p,.row')){
     if(e.scrollWidth>e.clientWidth+1)misses.push(['horizontal',e.className||e.tagName,e.scrollWidth-e.clientWidth])
    }
    if(pic.offsetWidth!==pic.offsetHeight||pic.offsetWidth<60||pic.getAttribute('aria-label')!==p.who)misses.push(['portrait',pic.offsetWidth,pic.offsetHeight])
    if(root.querySelector('.speech p').textContent!==p.lines[p.step][1])misses.push(['words'])
    for(const el of root.querySelectorAll('.speech button')){
     const r=el.getBoundingClientRect()
     if(!el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))misses.push([el.dataset.act,round(r.x),round(r.y)])
    }
    if(misses.length)problems.push({id:p.id,step:p.step,misses,i})
    if(body.scrollHeight>worst.n)worst={i,n:body.scrollHeight}
   }
   return {problems,worst}
  },prompts)
  const idx=problems[0]?.i??worst.i
  await page.evaluate(p=>game.conversation(p.lines,'world',p.title,p.step),prompts[idx])
  if(problems.length||[320,568,1440].includes(width))await snap('kanto/lines/'+width+'-'+prompts[idx].id)
  console.log(width,height,prompts.length,'pages, tallest',prompts[worst.i].id,worst.n,problems.length,'issues')
  assert.deepEqual(problems.slice(0,5),[])
 }
 console.log(prompts.length*sizes.length,'readable pages with square speaker portraits and reachable controls.')
},320,568,null,true)
