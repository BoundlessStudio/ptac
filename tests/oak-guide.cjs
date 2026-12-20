const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const assert=require('node:assert/strict')
const dir='.work/kanto/opening'
require('node:fs').mkdirSync(dir,{recursive:true})
const url=(process.env.SITE_URL||pathToFileURL(path.resolve('index.html')).href)+'#test'
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
async function play(browser,width,height,starter,grass){
 const touch=width<960
 const shotWidth=width===320&&starter===4?'320-charmander':width
 const page=await browser.newPage({hasTouch:touch,isMobile:touch,viewport:{width,height},offline:url.startsWith('file:')})
 const errors=[]
 await require('./seeded.cjs')(483)(page)
 const cmd=async name=>{
  const button=page.locator('[data-act="'+name+'"]:visible').last()
  await button[touch?'tap':'click']()
 }
 page.setDefaultTimeout(18000)
 page.on('pageerror',e=>errors.push(e.stack))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,500))})
 const wait=async name=>page.waitForFunction(name=>window.game?.page===name&&!game.entering,name,{timeout:13000})
 async function shot(name){
  await sleep(200)
  console.log(name,await page.evaluate(()=>[game.page,game.home,game.c?.place,game.b?.tutorial,game.b?.cur,game.mode,document.querySelector('#toast.on')?.textContent]))
  await page.screenshot({path:dir+'/'+shotWidth+'-'+name+'.png'})
 }
 try{
  await page.addInitScript(()=>{localStorage.setItem('pwt-story-v2-1','{"version":2}');localStorage.setItem('pwt-options','{"reduced":true,"quality":"High","speed":2.5,"sound":false}')})
  await page.goto(url,{timeout:40000});await wait('newVersion')
  await shot('reset')
  await cmd('ackReset');await wait('title');await shot('menu')
  await cmd('firstGame');await wait('prologue');await shot('prologue')
  await cmd('storySkip');await wait('name');await shot('name')
  await page.locator('#trainerName').fill('Jamie')
  await cmd('meetStarters');await wait('register');await cmd('partnerPick:'+starter);await shot('starters')
  await cmd('beginJourney');await wait('scene');await shot('duel')
  await cmd('enterBattle')
  await page.waitForFunction(()=>game.player()&&!game.acting&&!game.page)
  await shot('turn')
  const hud=await page.evaluate(()=>{
   const title=document.querySelector('.obj>span:nth-child(2)'),terrain=document.querySelector('#terrain')
   const label=terrain.lastElementChild.getBoundingClientRect(),box=terrain.getBoundingClientRect()
   return {goal:title.textContent,width:title.clientWidth,needed:title.scrollWidth,
    height:terrain.lastElementChild.textContent,shown:label.width>0&&label.right<=box.right+1}
  })
  assert.match(hud.goal,/hal(f|ve).*HP/i)
  if(touch)assert.ok(hud.needed<=hud.width+1&&hud.shown,JSON.stringify(hud))
  assert.match(hud.height,/Ht\. \d/)
  const shotSet=new Set()
  // Both starters learn a real Lv. 6 move after Pidgey. Squirtle’s Surf
  // risks its partner, and Charmander’s Fire Spin would also KO Bellsprout.
  const compare=width===320&&grass===69&&({
   7:{learn:'Rain Dance',replace:'Water Gun',risk:'Surf'},
   4:{learn:'Iron Tail',replace:'Ember',risk:'Fire Spin',lethal:true}
  })[starter]
  let walked=false,learned=false,passedUpRisk=false
  for(let i=0;i<112;i++){
   await page.waitForFunction(()=>game.page&&!game.entering&&!game.acting||!game.page&&game.player()&&!game.acting&&document.querySelector('.oak-coach'),null,{timeout:30000})
   await sleep(touch?210:90)
   const p=await page.evaluate(()=>{
    const {b,mode,page,script}=game,hint=document.querySelector('.oak-coach'),cue=hint?.dataset?.cue
    const hit=game.stage.oakPin
    const buttons=[...document.querySelectorAll((page?'#modal':'#hud')+' [data-act]:not(:disabled)')].filter(x=>!!x.offsetWidth)
    const turn=b.units.find(v=>v.uid===b.cur)
    const pt=hit&&game.stage.point(b.tiles[hit.i],.04)
    return {lesson:b.tutorial,page,mode,target:game.target,hp:turn.hp,active:turn.name,click:buttons.map(el=>el.dataset.act),
    tip:hint?.querySelector('b')?.textContent,cue,cell:hint?.dataset?.cell,buttons:buttons.map(e=>e.dataset.act),
    pos:hit&&[hit.x,hit.y],pt:pt&&[pt.x,pt.y],step:script?.step,tag:game.titleSlots().entries[0]?.data?.c?.place,box:game.c.box.map(v=>v.id),lost:b.end==='loss'}
   })
   if(!p.tag)throw Error('Invalid save')
   const {lesson,page:view,mode,cue,tip,buttons}=p
   if(view==='lessonStart'&&buttons.includes('oakBegin:catch'))assert.deepEqual(p.box,[starter])
   if(view==='lessonStart'&&buttons.includes('oakBegin:catch2'))assert.deepEqual(p.box,[starter,16])
   if(view==='lessonStart'&&buttons.includes('oakBegin:relay'))assert.deepEqual(p.box,[starter,16,grass])
   if(!view&&lesson==='catch2')assert.deepEqual(await page.evaluate(()=>game.b.units.filter(v=>v.wild).map(v=>v.id)),[grass])
   if(!view&&['catch','catch2'].includes(lesson)&&mode==='aim'){
    assert.equal(await page.locator('.better-hit:visible').count(),0,'Catch previews should not push a stronger attack over Oak’s advice')
   }
   if(compare&&view==='result'&&lesson==='catch'&&!learned){
    assert.equal(await page.evaluate(()=>game.c.box[0].level),6)
    assert.deepEqual(buttons.filter(k=>k.startsWith('newMove:0:')),['newMove:0:'+compare.learn])
    await cmd('newMove:0:'+compare.learn);await wait('moveCompare')
    assert.match(await page.locator('[data-act="confirmTeach"]').textContent(),new RegExp('Replace '+compare.replace))
    await cmd('confirmTeach');await wait('result')
    const skills=await page.evaluate(()=>game.c.box[0].moves)
    assert.equal(skills.length,4);assert.equal(skills[0],compare.learn)
    learned=true
    continue
   }
   if(compare&&!view&&lesson==='catch2'&&mode==='skills'&&buttons.includes('aim:'+compare.risk)){
    assert.notEqual(cue,'aim:'+compare.risk)
    const move=page.locator('[data-act="aim:'+compare.risk+'"]:visible').first()
    const warning=await move.innerText()
    if(/friendly fire/i.test(warning)&&(!compare.lethal||/KO/.test(warning))){
     assert.equal(await move.locator('.best-hit').count(),0)
     assert.ok(cue,'Oak should offer a safe next action')
     passedUpRisk=true
    }
   }
   const mark='guided-'+lesson+'-'+(view||mode+'-'+(cue?.split(':')[0]||'tap'))
   if(!shotSet.has(mark)){await shot(mark);shotSet.add(mark)}
   if(view==='world')break
   let button
   if(view){
    if(view==='lessonStart'&&buttons.includes('oakBegin:catch')){
     const words=await page.locator('.oak-speech p').innerText()
     assert.match(words,/Jamie.*Pidgey/)
     assert.doesNotMatch(words,/False Swipe/)
    }
    if(view==='lessonStart'&&buttons.includes('pickTracks:69')){
     const words=await page.locator('.oak-speech p').innerText()
     assert.match(words,/Rattata.*Tackle.*Bellsprout.*Vine Whip/)
     if(grass===69)await cmd('pickTracks:69')
     const name=grass===19?'Rattata':'Bellsprout'
     assert.match(await page.locator('#modal .note').last().innerText(),new RegExp('follow '+name+' alone'))
     assert.match(await page.locator('[data-act="oakBegin:catch2"]').innerText(),new RegExp('Catch '+name))
    }
    if(view==='lessonStart')button=buttons.find(k=>k.startsWith('oakBegin:'))
    if(view==='scene')button=buttons.at(-1)
    if(view==='result'){
     const insight=await page.locator('.lesson-result').innerText()
     if(lesson==='relay')assert.match(insight,/Skill demonstrated/i)
     if(p.lost&&lesson!=='duel')throw Error('Lesson failed');button=buttons.at(-1)}
    if(view==='switch'||view==='switchList'||view==='switchPick'||view==='replace'||view==='replacePick')button=buttons.find(k=>/^(switchPick|switchYes|replacePick|sendNext):/.test(k))
    if(view==='cityLesson'){
     if(await page.evaluate(()=>game.c.cityStep===4)){
      assert.match(await page.locator('.oak-speech p').innerText(),/Choose your first Gym.*Viridian Forest/)
     }
     button='cityDo'
    }
    if(['inventory','shop','mart','centre','team','reminder'].includes(view))button=['world','back','close'].find(k=>buttons.includes(k))
   }else if(cue&&(!cue.startsWith('aimAt:')||i%2)){
    if(cue==='aim:Tackle')assert.match(await page.locator('[data-act="aim:Tackle"]').first().textContent(),/1 tile\b/)
    button=cue
   }
   else if(p.pos){
    if(mode==='move'&&!cue){
     const walk=page.getByRole('button',{name:'Move '+p.active+' to the gold footprints',exact:true})
     assert.equal(await walk.getAttribute('data-act'),'oakWalk:'+p.cell)
     const pos=await walk.boundingBox()
     assert.ok(pos&&pos.x>=0&&pos.x+pos.width<=width&&pos.y>=0&&pos.y+pos.height<=height,JSON.stringify(pos))
     if(!walked){
      const blocked=await page.evaluate(async i=>{
       const u=game.b.units.find(x=>x.uid===game.b.cur)
       const stale=[...game.paths.keys()].find(n=>n!==i&&n!==u.i)
       if(stale==null)return false
       await game.dispatch('oakWalk:'+stale)
       return !u.moved&&!game.acting
      },+p.cell)
      assert.ok(blocked)
      walked=true
      if(!touch||width>height){
       if(touch)await walk.tap()
       else await walk.press('Enter')
       await page.waitForFunction(i=>{
        const u=game.b.units.find(x=>x.uid===game.b.cur)
        return !game.acting&&u.moved&&u.i===i&&game.mode!=='aim'
       },+p.cell,{timeout:4000})
       assert.equal(await walk.count(),0)
       continue
      }
     }
    }
    const [x,y]=p.pos
    if(touch)await page.touchscreen.tap(x,y)
    else await page.mouse.click(x,y)
    continue
   }
   if(!button){console.log(JSON.stringify(p));throw Error('No test action')}
   await cmd(button)
  }
  if(!await page.evaluate(()=>game.page==='world'))throw Error('Never made it to Kanto')
  const result=await page.evaluate(()=>({
   ids:game.c.box.map(m=>m.id),done:game.c.done,skipped:game.c.skipped,step:game.c.cityStep,place:game.c.place,
   preferences:['duel','catch','catch2','relay','city'].map(k=>localStorage.getItem('ptac-kanto-3-taught-'+k)),
   legacy:localStorage.getItem('pwt-story-v2-1')
  }))
  assert.ok(walked,'Oak exposed a keyboard and touch alternative to the 3D waypoint')
  assert.deepEqual(result,{ids:[starter,16,grass],done:[0,1,2,3],skipped:[],step:5,place:'viridian',preferences:Array(5).fill('1'),legacy:'{"version":2}'})
  await page.reload({timeout:40000});await wait('title')
  await cmd('continueSlot:1');await wait('world')
  assert.deepEqual(await page.evaluate(()=>game.c.box.map(m=>m.id)),result.ids)
  if(compare){
   assert.ok(learned&&passedUpRisk,'Oak should avoid '+compare.risk+' during a catch')
   assert.equal(await page.evaluate(()=>game.c.box[0].moves[0]),compare.learn)
  }
  assert.deepEqual(errors,[])
  console.log('Oak guided opening, real catches, EP relay, city and resume',width,height,result.ids)
 }catch(e){console.log('FAIL',String(e).slice(0,480),await page.evaluate(()=>document.body.innerText.slice(0,500)));await page.screenshot({path:dir+'/'+shotWidth+'-fail.png'});process.exitCode=1}
 finally{await page.close()}
}
;(async()=>{
 const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
 try{
  const runs=process.argv.length>=6?[process.argv.slice(2,6).map(Number)]:[[1440,900,4,19],[390,844,1,69],[844,390,7,19],[320,568,7,69],[320,568,4,69],[412,915,25,69]]
  for(const args of runs)await play(browser,...args)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
