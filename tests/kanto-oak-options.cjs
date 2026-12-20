// A real Chrome run for every subject and every topic offered by Call Oak.
// Fixture data changes only which Pokémon and campaign point open the call.
const fs=require('node:fs')
require('./kanto-story-driver.cjs')(async({page,assert,hit,at,put,seed,state,resize})=>{
 const {champion}=await import('./kanto-path.mjs')
 const {adviceFor,topics}=await import('../src/kanto/advice.js')
 const {species}=await import('../src/roster.js')
 const {assertKanto}=await import('./kanto-text.mjs')
 await resize([1366,768])
 const dir='.work/kanto/oak-options'
 fs.mkdirSync(dir,{recursive:true})
 assert.equal(Object.keys(topics).length,7)
 const summary=[]
 for(const phase of ['Viridian','Champion']){
  const c=seed(25,43)
  if(phase==='Champion')champion(c,{check:false})
  await put(c)
  await hit('dex')
  await hit('entry:92')
  await hit('oakMon')
  await at('oak')
  const before=await state()
  const answers=[]
  for(let id=1;id<=151;id++){
   for(const [topic,name] of Object.entries(topics)){
    const a=adviceFor(before,topic,{id})
    const lines=a.notes?[a.intro,...a.notes.map(n=>n[2])]:a.paragraphs||[a.text]
    assertKanto(lines.join(' '),phase+' · '+id+' · '+name)
    answers.push({id,topic,lines,name:species[id].name})
   }
  }
  let count=0,followUps=0
  for(let i=0;i<answers.length;i+=35){
   const result=await page.evaluate(async rows=>{
    const bad=[],norm=t=>t.replace(/\s+/g,' ').trim()
    let shown=0,extra=0
    for(const row of rows){
     const {id,topic,lines,name}=row
     if(game.oakSubject?.id!==id)game.oak('Types',{id,tab:'stats',shiny:false})
     const dlg=document.querySelector('#modal')
     const button=dlg.querySelector('[data-act="oak:'+topic+'"]')
     if(!button?.offsetWidth){bad.push([id,topic,'missing topic']);continue}
     button.click()
     await Promise.resolve()
     const speech=Array.from(dlg.querySelectorAll('.oak-speech p,.oak-advice-note p'),p=>norm(p.textContent))
     const currentButton=dlg.querySelector('[data-act="oak:'+topic+'"]')
     const back=dlg.querySelector('.foot button[data-act=oakReturn]')
     if(JSON.stringify(speech)!==JSON.stringify(lines.map(norm))||!currentButton||currentButton.getAttribute('aria-pressed')!=='true'||!back||!back.innerText.includes(name)||game.oakSubject?.id!==id)bad.push([id,topic,game.oakSubject?.id,name,back?.innerText,back?.textContent,currentButton?.outerHTML,speech,lines])
     const details=Array.from(dlg.querySelectorAll('.oak-facts details'))
     if(details.length!==(topic==='Moves'?4:0))bad.push([id,topic,'Missing question'])
     for(const el of details){
      const trigger=el.querySelector('summary')
      trigger.click()
      const answer=el.querySelector('p')
      if(!el.open||!answer.innerText||!answer.offsetHeight||answer.scrollWidth>answer.clientWidth+2)bad.push([id,topic,'Hidden or clipped question'])
      trigger.click()
      extra++
     }
     for(const v of dlg.querySelectorAll('.oak-speech,.oak-advice-note,.dialog-body,.oak-topics,.foot'))if(v.clientWidth&&v.scrollWidth>v.clientWidth+2)bad.push([id,topic,'overflow',v.className])
     shown++
    }
    return {shown,extra,bad}
   },answers.slice(i,i+35))
   assert.deepEqual(result.bad,[],JSON.stringify(result.bad.slice(0,2)))
   count+=result.shown
   followUps+=result.extra
  }
  assert.equal(count,1057)
  assert.equal(followUps,604)
  assert.deepEqual(await state(),before)
  await hit('oakReturn')
  await at('dexEntry')
  assert.equal(await page.evaluate(()=>game.entryId),151)
  summary.push({phase,count,followUps})
  console.log(phase,count,'topic panels and',followUps,'expanded move answers with correct Back, no save changes.')
 }
 fs.writeFileSync(dir+'/checked.json',JSON.stringify(summary))
})
