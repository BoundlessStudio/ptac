// Chromium renders the actual Journal, on-site briefing and completed
// Journal for a full journey. Check scrollability as well as text fitting.
// --captures collects the full layout set for editorial review.
const fs=require('node:fs')
const out='.work/kanto/quests'
fs.mkdirSync(out,{recursive:true})
const sample=new Set(['flute','cerulean0','ambush','eevee1','raid','takeover','fossils','starterB','legend145a','champion','catch2','silphTest','boulder','fossilLab'])
const capture=process.argv.includes('--captures')
require('./kanto-story-driver.cjs')(async({assert,page,resize})=>{
 const {journeySnapshots}=await import('./quest-snapshots.mjs')
 const {taskRules}=await import('../src/task-rules.js')
 const {questHeading}=await import('../src/kanto/mission-guide.js')
 const {closingLine}=await import('../src/kanto/plot.js')
 const {missionAt}=await import('../src/kanto/progress.js')
 const {cast,catalogByKey}=await import('../src/story.js')
 const rows=journeySnapshots()
 for(const [group,id] of [['Rescue',1],['League',7]])rows.push(journeySnapshots(id,group,69).find(r=>r.key==='silphTest'))
 assert.equal(new Set(rows.map(row=>row.key)).size,122)
 const subjects=rows.map(({key,here,remote,after,ctx,q})=>{
  const scene=missionAt(after,catalogByKey[key])
  for(const c of [here,remote,after])if(c)c.trainer.name='Christopher'
  return {key,here,remote,after,ctx,title:questHeading(here,q),action:taskRules(q).action,goal:q.objective,
   speaker:cast[q.speaker][0],closed:cast[closingLine(scene)[0]][0],tag:key==='silphTest'?key+'-'+here.commitment:key}
 })
 const bad=[],snapshots=[]
 await page.evaluate(rows=>{
  window.questCases=rows
  game.settings.reduced=true
  game.settings.difficulty='Standard'
 },subjects)
 for(const size of [[1366,768],[390,844],[844,390],[320,568]]){
  await resize(size)
  const stamp=size.join('x')
  let count=0
  for(const [i,row] of subjects.entries()){
   for(const type of ['remote','here','after']){
    if(!row[type])continue
    const name=stamp+'-'+row.tag+'-'+type
    const errors=await page.evaluate(({i,type})=>{
     const item=window.questCases[i]
     game.c=item[type]
     if(type==='here')game.brief(item.ctx,'world')
     else game.viewMission(item.key)
     const dialog=document.querySelector('#modal .dialog')
     const body=dialog.querySelector('.dialog-body')
     const normalize=t=>t.replace(/\s+/g,' ').trim()
     const text=normalize(dialog.innerText)
     const issues=[]
     if(!dialog.getAttribute('aria-label')||!body.clientHeight)issues.push('No title or scrolling region')
     if(/\b(null|undefined|NaN|Sunbrook|Tamsin|Redspire|Worldheart|Commons|Keepers)\b|Co\.\.|in Route \d+|\[object /.test(text))issues.push(text.slice(0,165))
     const title=normalize(body.querySelector('.region-title h3')?.textContent||'')
     if(!title.startsWith(type==='after'?item.closed:item.speaker))issues.push('Wrong speaker '+title)
     if(type!=='after'){
      const plan=body.querySelector('.task-guide')
      if(!plan||plan.dataset.goal!==item.goal||!normalize(plan.innerText).includes(item.action)||normalize(plan.querySelector('h3')?.textContent||'')!==item.title||normalize(plan.innerText).split(item.action).length!==2)
       issues.push('Missing goal '+item.action+' · '+text.slice(0,248))
      if(!dialog.querySelector('[data-act="'+(type==='here'?'deploy':'focusMission:'+item.key)+'"]'))issues.push('Missing action')
     }
     for(const e of dialog.querySelectorAll('.dialog-body,.foot,.dialog-head,.task-guide,.task-guide p,.task-helper,.region-title,.region-title p,.branch,.task-check,.note,.rule,.brief-team,.dialog-head h2,.companion-info p,.foot button')){
      if(!e.clientWidth)continue
      if(e.scrollWidth>e.clientWidth+2)issues.push(e.className+' horizontal '+e.clientWidth+'/'+e.scrollWidth)
      if(e!==body&&e.scrollHeight>e.clientHeight+3&&['clip','hidden'].includes(getComputedStyle(e).overflowY))issues.push(e.className+' vertical '+e.clientHeight+'/'+e.scrollHeight)
     }
     const r=dialog.getBoundingClientRect()
     if(r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5)issues.push('Off screen')
     for(const e of dialog.querySelectorAll('.foot button,.dialog-head button')){
      const box=e.getBoundingClientRect()
      if(!e.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)))issues.push('Cannot press '+e.dataset.act)
     }
     body.scrollTop=body.scrollHeight
     if(body.scrollTop+body.clientHeight<body.scrollHeight-1)issues.push('Bottom of text unreachable')
     body.scrollTop=0
     return issues
    },{i,type})
    if(errors.length){
     bad.push([name,errors])
     if(bad.length<=7)console.log(name,errors)
    }
    if((capture&&type!=='after')||(errors.length&&bad.length<=7)||(type!=='after'&&sample.has(row.key))){
     await page.evaluate(async()=>{
      const dialog=document.querySelector('#modal')
      await Promise.all([...dialog.querySelectorAll('img')].map(e=>e.decode()))
     })
     await page.screenshot({path:out+'/'+name+'.jpg',type:'jpeg',quality:87,animations:'disabled'})
     snapshots.push(name)
    }
    count++
   }
  }
  console.log(stamp,count,'rendered quest screens.',bad.length,'total problems')
 }
 fs.writeFileSync(out+'/issues.json',JSON.stringify(bad,null,1))
 fs.writeFileSync(out+'/screens.json',JSON.stringify(snapshots))
 assert.deepEqual(bad.slice(0,8),[])
})
