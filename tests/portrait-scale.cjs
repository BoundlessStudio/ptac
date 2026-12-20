// Check the actual dialogue, independent of battle state and turn costs.
const fs=require('node:fs')
const dir='.work/kanto/dialogue'
fs.mkdirSync(dir,{recursive:true})
require('./launch.cjs')(async({page,assert,cmd,wait})=>{
 const {cast,storyline,requests}=await import('../src/story.js')
 const {person,portraitRole}=await import('../src/portraits.js')
 const {elite}=await import('../src/kanto/leaders.js')
 const lines=[...storyline,...requests].flatMap(q=>q.talk||[])
 const speakers=cast.map(([name,role],i)=>{
  const words=lines.filter(([k])=>k===i).map(([,s])=>s).sort((a,b)=>b.length-a.length)
  const line=words[0]||elite.find(q=>q.npc===i)?.line||'Team Rocket is moving the stolen Pokémon. You’re too late to stop us!'
  return {name,role,who:i===11?'rocket':portraitRole(i),line}
 })
 const dialog=speakers.map(({line},i)=>[i,line])
 await page.addStyleTag({content:'.cutscene,.cutscene *{animation:none!important;transition:none!important}'})
 await cmd('menu');await cmd('retire');await cmd('leave');await wait(()=>game.page==='world')
 await cmd('mission:viridian0');await cmd('deploy');await wait(()=>game.ready&&game.page==='scene')
 for(const [width,height] of [[1440,900],[320,568],[390,844],[568,320],[844,390],[768,1024]]){
  await page.setViewportSize({width,height})
  await page.waitForTimeout(130)
  const problems=await page.evaluate(async({speakers,dialog})=>{
   const missed=[]
   for(const [i,row] of speakers.entries()){
    game.conversation(dialog,'world','Kanto',i)
    const root=document.querySelector('.cutscene'),image=root.querySelector('.person'),pic=image.querySelector('img')
    await pic.decode()
    const b=image.getBoundingClientRect()
    if(image.dataset.role!==row.who||image.getAttribute('aria-label')!==row.name||root.querySelector('.speech h2').textContent!==row.name)missed.push([i,'identity',row.name])
    const actual=root.querySelector('.speech .overline').textContent
    if(actual!==(i===11?'Team Rocket boss':row.role))missed.push([i,'role',actual,row.role])
    if(Math.abs(b.height-b.width)>1||b.width<60||b.left<0||b.bottom>innerHeight||b.top<0||b.right>innerWidth)missed.push([i,'portrait',b.width,b.height,b.x,b.y])
    if(Math.abs(-pic.offsetLeft/image.clientWidth-i%6)>.08||Math.abs(-pic.offsetTop/image.clientHeight-Math.floor(i/6))>.08)missed.push([i,'slot'])
    const box=root.querySelector('.dialog-body')
    if(box.scrollWidth>box.clientWidth+1)missed.push([i,'overflow'])
    for(const btn of root.querySelectorAll('.row button')){
     const r=btn.getBoundingClientRect()
     if(!btn.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))missed.push([i,'hidden',btn.dataset.act,r.top])
    }
   }
   return missed
  },{speakers,dialog})
  assert.deepEqual(problems,[],width+' × '+height+' · '+JSON.stringify(problems.slice(0,6)))
  if([390,844,1440].includes(width)){
   for(const i of [0,8,11,20]){
    await page.evaluate(({dialog,i})=>game.conversation(dialog,'world','Kanto',i),{dialog,i})
    await page.screenshot({path:dir+'/'+width+'-'+i+'.png'})
   }
  }
 }
 // Verify the menu-sized image source and cast sheet geometry at the
 // same pixel sizes used by the Oak hints, world map and character cards.
 await page.setViewportSize({width:1480,height:1095})
 const rows=cast.map(([name,role],i)=>'<article>'+person(i,136)+'<section>'+[35,45,72].map(n=>person(i,n)).join('')+'<b>'+name+'</b><small>'+role+'</small></section></article>')
 const check=await page.evaluate(async rows=>{
  const section=document.createElement('aside')
  section.id='speaker-samples'
  section.innerHTML='<style>#speaker-samples{position:fixed;inset:0;background:#0d2034;color:#fff;z-index:99999;padding:22px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px}#speaker-samples article{display:flex;align-items:center;gap:14px;padding:8px 14px;border:1px solid #d7b4675e;border-radius:16px;background:#183047}#speaker-samples section{display:flex;align-items:center;gap:9px;flex-wrap:wrap}#speaker-samples b,#speaker-samples small{flex-basis:100%}#speaker-samples b{font:600 19px var(--serif);color:#ffdf9d}#speaker-samples small{font:14px var(--sans);margin-top:-6px}</style>'+rows.join('')
  document.body.append(section)
  const errors=[]
  for(const [i,el] of [...section.querySelectorAll('img')].entries()){
   await el.decode()
   const actor=el.parentElement,j=Math.floor(i/4)
   // Chromium may prefer the full-size sheet that the dialogue already
   // decoded. Check the offered candidates, then also exercise the 1x
   // pixels explicitly in this isolated menu sample.
   if(i%4){
    if(el.srcset.replace(/\?v=[a-f0-9]{16}/g,'')!=='assets/icons-cast.webp 1x, assets/cast.webp 2x')errors.push([i,'variants'])
    if(!/\/(icons-)?cast\.webp$/.test(new URL(el.currentSrc).pathname))errors.push([i,'unknown source'])
    el.src=el.srcset.split(' ')[0];el.removeAttribute('srcset')
    await el.decode()
   }
   if(!new URL(el.currentSrc).pathname.endsWith(i%4?'icons-cast.webp':'/cast.webp')||
    Math.abs(-el.offsetLeft/actor.clientWidth-j%6)>.08||
    Math.abs(-el.offsetTop/actor.clientHeight-Math.floor(j/6))>.08||
    actor.offsetWidth!==actor.offsetHeight||actor.getBoundingClientRect().bottom>innerHeight)errors.push([i,'menu crop',el.currentSrc.split('/').at(-1),el.offsetLeft,el.offsetTop,actor.clientWidth,actor.clientHeight])
  }
  return errors
 },rows)
 assert.deepEqual(check,[],JSON.stringify(check.slice(0,4)))
 await page.screenshot({path:dir+'/cast.png'})
 console.log('24 labels, role colors, portraits and longest lines of dialogue at 6 sizes. Verified 96 cuts including the 35px hints.')
},1440,900,null,true)
