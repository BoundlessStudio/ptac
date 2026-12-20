const openGroup=require('./kanto-open-group.cjs')
// Exercise sound in a temporary Chrome context. The first pass only uses
// the game's visible player. The second measures Web Audio inside the page.
const {chromium}=require('playwright')
const {resolve}=require('node:path')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const url=process.env.SITE_URL||pathToFileURL(resolve('index.html')).href
const run=async()=>{
 const {songs,piece,titleTheme}=await import('../src/music/catalog.js')
 const {coverArt}=await import('../src/music/covers.js')
 const artwork=async key=>{
  const {art,no,night}=coverArt(key)
  const shape=await page.locator('.score-art').evaluate(async node=>{
   const image=new Image(),f=node.querySelector('.sheet-image')
   image.src=getComputedStyle(node).backgroundImage.split('"')[1]
   await Promise.all([f.decode(),image.decode()])
   return [new URL(image.src).pathname.split('/').pop(),node.dataset.time,1-parseFloat(f.style.left)/100-13*parseFloat(f.style.top)/100]
  })
  assert.deepEqual(shape,[art+'.webp',night?'night':'day',no])
 }
 const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:1440,height:900},hasTouch:true,offline:url.startsWith('file:')})
 page.setDefaultTimeout(20000)
 const errors=[]
 const shot=async name=>{
  await page.waitForTimeout(355)
  const dir=process.env.SCORE_CAPTURE||'.work/music'
  fs.mkdirSync(dir,{recursive:true})
  await page.screenshot({path:dir+'/'+name+'.png'})
 }
 const cmd=k=>page.locator('[data-act="'+k+'"]').last()
 const tap=async k=>{await openGroup(page,k,true);return cmd(k).tap()}
 const wait=sel=>page.locator(sel).first().waitFor()
 const seek=page.locator('[data-opt="listenSeek"]')
 const volume=page.locator('[data-opt="listenVolume"]')
 const position=async()=>Number(await seek.inputValue())
 const change=(locator,value)=>locator.evaluate((el,v)=>{
  el.value=v
  el.dispatchEvent(new Event('input',{bubbles:true}))
 },value)
 const storage=()=>page.evaluate(()=>Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)]))
 const check=async()=>{
  await page.waitForTimeout(105)
  const bad=await page.evaluate(()=>{
   const result=[]
   const list=document.querySelector('.repertoire')
   if(list.scrollHeight<=list.clientHeight)result.push('list unreachable')
   const bounds=list.getBoundingClientRect()
   const chosen=list.querySelector('[aria-current=true]').getBoundingClientRect()
   if(chosen.top<bounds.top-1||chosen.bottom>bounds.bottom+1)result.push(['current track hidden',innerWidth,innerHeight])
   for(const el of document.querySelectorAll('.listening .dialog-head button,.record-view button:not([hidden]),.record-view input,.record-label')){
    const r=el.getBoundingClientRect(),p=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
    if(!el.contains(p)||r.top<0||r.bottom>innerHeight||r.left<0||r.right>innerWidth)result.push(el.outerHTML.slice(0,110))
   }
   const picture=document.querySelector('.record').getBoundingClientRect()
   const title=document.querySelector('.record-label').getBoundingClientRect()
   const vol=document.querySelector('.listen-volume').getBoundingClientRect()
   if(picture.bottom>title.top||vol.bottom>document.querySelector('.record-view').getBoundingClientRect().bottom+2)result.push(['overlap',innerWidth,innerHeight,picture.bottom,title.top,vol.bottom])
   return result
  })
  assert.deepEqual(bad,[])
 }
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.on('response',r=>{if(r.status()>=400&&r.url().includes('/assets/'))errors.push(r.url())})
 try{
  await page.goto(url)
  await wait('.opening-menu')
  assert.equal(await page.evaluate(()=>typeof window.game),'undefined')
  const before=await storage()
  await tap('listen')
  assert.equal(await page.locator('.track-row').count(),songs.length)
  assert.equal(await cmd('listen:toggle').getAttribute('aria-label'),'Play')
  await tap('listen:toggle')
  await page.waitForFunction(()=>+document.querySelector('[data-opt=listenSeek]').value>.4)
  await shot('music-room')
  await tap('listen:toggle')
  const pos=await position()
  await page.waitForTimeout(280)
  assert.equal(await position(),pos)
  await change(volume,.19)
  await change(seek,5.6)
  assert.ok(Math.abs((await position())-5.6)<.11)
  await tap('listen:toggle')
  await page.waitForFunction(()=>+document.querySelector('[data-opt=listenSeek]').value>5.8)
  await tap('listen:previous')
  await wait('[aria-current="true"][data-act="listen:'+(songs.length-1)+'"]')
  await tap('listen:next');await wait('[aria-current="true"][data-act="listen:0"]')
  await change(seek,Number(await seek.getAttribute('max'))-.3)
  await wait('[aria-current="true"][data-act="listen:1"]')
  for(const [i,s] of songs.entries()){
   await tap('listen:'+i)
   await artwork(s.id)
   assert.equal(await page.locator('.record-label h3').innerText(),s.title)
   assert.equal(await cmd('listen:'+i).getAttribute('aria-current'),'true')
   assert.equal(await cmd('listen:night').isVisible(),s.alternate)
   assert.equal(await cmd('listen:lift').isVisible(),s.id==='finale')
   if(s.alternate){
    const alt=piece(s.id,true,true)
    await tap('listen:night')
    await artwork(s.id+'-night')
    assert.equal(await page.locator('.record-label h3').innerText(),alt.title)
    assert.equal(await cmd('listen:'+i).getAttribute('aria-description'),alt.title+' · '+s.label)
    const exposed=await cmd('listen:'+i).ariaSnapshot()
    assert.ok(exposed.includes(alt.title)&&exposed.includes(s.label),exposed)
    assert.ok(Math.abs(Number(await seek.getAttribute('max'))-alt.duration)<.01)
    assert.match(await page.locator('.record-label .overline').innerText(),/night/i)
    await tap('listen:night')
   }
  }
  await tap('listen:0');await tap('listen:night')
  for(const [width,height] of [[1440,900],[320,568],[568,320],[360,740],[844,390],[740,400],[375,667],[768,1024],[1024,768],[390,844]]){
   await page.setViewportSize({width,height})
   await check()
   if(width===390)await shot('music-phone')
  }
  await tap('close')
  await wait('.opening-menu')
  assert.equal(await cmd('titleSound').getAttribute('aria-label'),'Enable sound')
  assert.deepEqual(await storage(),before)
  console.log('Music room, pause, seek, volume, wrap and automatic advance. All '+songs.length+' tracks, '+songs.filter(s=>s.alternate).length+' night arrangements, ten viewports. No changes to saves or preferences.')
  await page.setViewportSize({width:1400,height:810})
  await page.goto(url+'#test')
  await page.reload()
  await wait('.opening-menu')
  await tap('titleSound')
  const track=async id=>page.waitForFunction(id=>game.audio.player?.current?.song.key===id&&game.audio.player.song?.key===id&&game.audio.ctx?.state==='running',id)
  await track(titleTheme)
  await page.evaluate(()=>{
   const a=game.audio,output=a.ctx.createAnalyser()
   a.master.connect(output)
   window.measure=()=>{
    const v=new Float32Array(output.fftSize)
    output.getFloatTimeDomainData(v)
    return Math.sqrt(v.reduce((n,x)=>n+x*x,0)/v.length)
   }
  })
  await page.waitForFunction(()=>measure()>.008)
  await tap('listen');await tap('listen:'+songs.findIndex(s=>s.id==='gym'))
  await track('gym')
  await page.keyboard.press('Escape')
  await wait('.opening-menu')
  await track(titleTheme)
  await tap('titleSound')
  await page.waitForFunction(()=>measure()<.00002)
  assert.equal(await page.evaluate(()=>game.audio.player.song),null)
  await tap('titleSound')
  await track(titleTheme)
  const intro=await page.evaluate(()=>game.audio.player.zero)
  assert.deepEqual(await page.evaluate(()=>{const s=game.audio.player.current.source;return [s.loop,s.loopStart,s.loopEnd]}),[true,3,159])
  const continuous=async()=>{
   assert.deepEqual(await page.evaluate(()=>[game.audio.player.current?.song.key,game.audio.player.zero]),[titleTheme,intro])
  }
  await tap('firstGame')
  await tap('storyPause')
  for(const action of ['storyNext','storyNext','storyPrev','storyPage:1','storyPage:0','storyPage:2']){
   await tap(action);await continuous()
  }
  await tap('mainTitle');await wait('.opening-menu');await continuous()
  await tap('firstGame');await tap('storySkip')
  await wait('#trainerName');await continuous()
  await tap('meetStarters');await continuous()
  await tap('partnerPick:4');await tap('beginJourney');await continuous()
  await tap('enterBattle');await wait('.oak-coach');await continuous()
  for(const key of ['duel','catch','catch2','relay']){
   await tap('oakSkip');await tap('skipOakYes:'+key)
   if(key!=='relay')await continuous()
  }
  console.log('Unbroken title music through forward/back, scene jumps, registration, the rival and Route 1.')
  await tap('citySkip');await track('vale')
  await tap('mission:viridian0');await tap('formation');await track('prep')
  await tap('formCancel');await tap('deploy');await tap('enterBattle')
  await wait('.dock');await track('battle')
  await page.waitForTimeout(806)
  await page.evaluate(()=>{game.battleMusic();window.cursor=game.audio.position})
  const resumed=await page.evaluate(()=>{
   const allies=game.b.units.filter(m=>!m.side),hp=allies.map(m=>m.hp)
   for(const u of allies)u.hp=1
   game.battleMusic()
   const crisis=game.audio.track
   allies.forEach((u,i)=>u.hp=hp[i])
   game.battleMusic()
   return [crisis,game.audio.track,game.audio.position,cursor]
  })
  assert.equal(resumed[0],'danger')
  assert.equal(resumed[1],'battle')
  assert.ok(resumed[3]>.6&&Math.abs(resumed[2]-resumed[3])<.25)
  await tap('menu');await tap('retire');await tap('leave');await track('vale')
  await tap('centre');await track('centre');await tap('rest:dusk');await tap('confirmRest');await track('vale-night')
  await page.waitForFunction(()=>game.audio.signal?.id==='heal'&&game.audio.signal.end>0)
  await page.waitForFunction(()=>!game.audio.signal)
  await page.waitForTimeout(340)
  assert.ok((await page.evaluate(()=>game.audio.duck.gain.value))>.97)
  await page.waitForFunction(()=>measure()>.005)
  await tap('menu');await tap('returnTitle');await wait('.opening-menu');await track(titleTheme)
  assert.deepEqual(errors,[])
  console.log('Signal and silence measured on the Web Audio bus. Story, full lesson, combat, low HP, restoration, formation, town, healing and night music passed.')
 }catch(err){
  console.error(errors,(await page.locator('body').innerText()).slice(0,470))
  await shot('score-failure')
  throw err
 }finally{await browser.close()}
}
run().catch(err=>{console.error(err);process.exitCode=1})

