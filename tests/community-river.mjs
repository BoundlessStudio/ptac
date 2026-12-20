// An end-to-end beta fixture. The six species, their cells and the Badge
// match the 2.1 share artwork. The game renders and signs off the creator
// test itself in an isolated local browser. Public checks use an isolated trainer save.
import {challengeTemplate,seedLeagueProfile} from './community-fixture.mjs'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {chromium,firefox,webkit} from 'playwright'
import {preview} from '../tools/server.mjs'
import {newBook} from '../src/community/records.js'
import {pngLink} from '../src/community/png.js'
import {cardId} from '../src/community/codec.js'
import {applyFormat,loaners} from '../src/community/design.js'
import {publishable,openCard,buildMatch,executeCommand,summary} from '../src/community/match.js'
const card=applyFormat(challengeTemplate(1),'Gym')
Object.assign(card,{
 name:'Riverbend Gym',author:'Route 1',limit:12,active:3,allies:loaners([25,1,7]),team:loaners([133,4,37]),
 strategy:'Combination',badge:{name:'Riverbend',color:'Azure',symbol:'Wave',shape:'Diamond',gem:'Sapphire',border:'Gold'},
 opening:'Eevee holds the bridge. Can your three partners find a way across?',
 victory:'That was some teamwork! Wear your Riverbend Badge with pride.',
 loss:'Try sending Squirtle up the river. It’s a good place to surprise a Fire type.'
})
card.map.starts=[[37,15,60],[39,29,62]]
card.allies[0].moves=['Thunderbolt','Quick Attack','Electroweb','Thunder Wave']
card.allies[1].moves=['Vine Whip','Sludge Bomb','Synthesis','Sleep Powder']
card.allies[2].moves=['Water Pulse','Surf','Aura Sphere','Rain Dance']
card.team[0].moves=['Swift','Quick Attack','Helping Hand','Tackle']
card.team[2].moves=['Ember','Sunny Day','Fire Spin','Quick Attack']
card.allies[0].held='Magnet'
card.allies[1].held='Sitrus Berry'
card.allies[2].held='Mystic Water'
assert.deepEqual(card.map.starts.flat().map(i=>card.map.tiles[i].kind),['road','grass','water','bridge','grass','grass'])
// Fire threatens Bulbasaur before its first action. Keep this case as a
// guard against treating a losing recording as a verified Gym challenge.
const original=buildMatch(card),failed=[]
while(!original.end&&failed.length<1200)failed.push(...executeCommand(original,[0]))
assert.equal(original.end,'loss')
assert.equal(original.units[1].turns,0)
assert.throws(()=>publishable(card,failed),/winning solution/)
// Eviolite gives the unevolved partner time to respond.
card.allies[1].held='Eviolite'
const b=buildMatch(card),tape=[]
while(!b.end&&tape.length<1200)tape.push(...executeCommand(b,[0]))
const outcome=summary(b)
assert.equal(outcome.outcome,'win')
assert.ok(b.units[1].turns&&outcome.combos&&outcome.effective)
const link=publishable(card,tape),id=cardId(card)
assert.deepEqual(openCard(link).card,card)
const live=process.argv.includes('--live')
const write=process.argv.includes('--write')
assert.ok(!live||!write,'Only export in a local release build')
const dist=process.argv.includes('--candidate')
const engine=process.argv.includes('--firefox')?firefox:process.argv.includes('--webkit')?webkit:chromium
const publicPNG='preview/community/Riverbend-Gym.png'
const dir='.work/league/riverbend-'+(live?'live':dist?'candidate':'local')+'-'+engine.name()
mkdirSync(dir,{recursive:true})
const sizes=engine===webkit?{width:390,height:844}:engine===firefox?{width:1396,height:868}:{width:844,height:390}
const browser=await engine.launch(engine===chromium?{channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']}:{})
const server=live?null:await preview(dist?resolve(process.env.TACTICS_SITE_DIR||'.work/kanto/candidate','dist'):undefined)
const url=live?'https://ptac.rgbknights.com/?v=2.1':'http://127.0.0.1:'+server.address().port+'/'
const errors=[]
async function session(creator){
 const p=await browser.newPage({acceptDownloads:true,viewport:creator?{width:1470,height:900}:sizes,hasTouch:!creator&&engine!==firefox})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('response',r=>{if(r.status()>=400&&new URL(r.url()).pathname.startsWith('/assets/'))errors.push(r.status()+' '+r.url().split('?')[0])})
 p.setDefaultTimeout(55000)
 const wait=selector=>p.locator(selector).first().waitFor({state:'visible'})
 const act=k=>p.locator('[data-act="'+k+'"]:visible').last().click()
 const club=k=>act('club:'+k)
 const book=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),profile.key)
 const shot=name=>p.screenshot({path:dir+'/'+name+'.png'})
 const run=async(suffix='')=>{
  await wait('[data-render="arena"] canvas')
  assert.match(await p.locator('.cl-panel').innerText(),/Riverbend Gym/)
  await shot(creator?'proof':'visitor'+suffix)
  await club('start')
  await wait('[data-act="auto"]')
  await shot(creator?'creator-field':'visitor-field'+suffix)
  await act('auto')
  await p.locator('[data-render="result"] canvas').waitFor({timeout:150000})
  await shot(creator?'solved':'victory'+suffix)
  assert.equal(await p.locator('.cl-panel h2').innerText(),'Victory')
  const text=await p.locator('.cl-panel').innerText()
  assert.ok(text.includes(outcome.turns+' total turns')&&text.includes(outcome.combos+' coordinated hits')&&text.includes(outcome.effective+' super-effective hits'),text)
 }
 console.log(engine.name(),creator?'Creator':'Visitor',url)
 const profile=await seedLeagueProfile(p)
 await p.goto(url,{timeout:90000})
 await wait('.opening-menu [data-act="modes"]')
 await p.locator('.opening-menu [data-act="modes"]').click()
 await wait('[data-act="club:enter:home"]')
 if(creator)await p.evaluate(([key,data])=>localStorage.setItem(key,JSON.stringify(data)),[profile.key,{...newBook(),draft:card}])
 await club('enter:home')
 if(creator){
  await club('draft')
  await club('test')
  await run()
  const verified=await book()
  assert.deepEqual(verified.records,{})
  assert.equal(verified.solution.id,id)
  await club('shareTest')
  await wait('[data-render="challenge"] canvas')
  const actual=await p.locator('[data-club="link"]').inputValue()
  const decoded=openCard(actual)
  assert.deepEqual(decoded.card,card)
  const [download]=await Promise.all([p.waitForEvent('download'),club('saveChallenge')])
  const file=resolve(dir,'created.png')
  await download.saveAs(file)
  const image=readFileSync(file)
  assert.equal(pngLink(new Uint8Array(image)),actual)
  assert.deepEqual(errors,[])
  mkdirSync('preview/community',{recursive:true})
  writeFileSync(publicPNG,image)
  console.log('Creator verified',id,actual.length+' URL characters',image.length+' bytes')
 }else{
  const image=readFileSync(publicPNG)
  const data=pngLink(new Uint8Array(image))
  const decoded=openCard(data)
  assert.deepEqual(decoded.card,card)
  await club('import')
  const file=p.locator('input[data-club="file"]')
  await file.setInputFiles(resolve(publicPNG))
  await run()
  const entered=await book(),result=entered.records[id]
  assert.deepEqual(result.badge,card.badge)
  assert.deepEqual(result.team.map(v=>v.id),[25,1,7])
  assert.equal(result.best,outcome.turns)
  assert.equal(result.wins,1)
  assert.equal(result.attempts,1)
  assert.deepEqual(entered.profile.show,[id])
  await club('home')
  await club('import')
  // Flatten at a chat preview width. The game now has to read only pixels.
  const jpg=await p.evaluate(async content=>{
   const im=new Image()
   im.src='data:image/png;base64,'+content
   await im.decode()
   const cv=document.createElement('canvas')
   cv.width=1280;cv.height=Math.round(im.height*cv.width/im.width)
   cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height)
   return cv.toDataURL('image/jpeg',.84).split(',')[1]
  },image.toString('base64'))
  await file.setInputFiles({buffer:Buffer.from(jpg,'base64'),name:'resized.jpg',mimeType:'image/jpeg'})
  await wait('[data-render="arena"] canvas')
  assert.match(await p.locator('.cl-panel').innerText(),/Riverbend Gym/)
  assert.deepEqual((await book()).records,entered.records)
  const replay=async(suffix,count)=>{
   await run(suffix)
   const played=await book()
   assert.deepEqual(Object.keys(played.records),[id])
   const entry=played.records[id]
   assert.equal(entry.attempts,count)
   assert.equal(entry.wins,count)
   assert.equal(entry.best,outcome.turns)
   assert.deepEqual(entry.team.map(v=>v.id),[25,1,7])
   assert.deepEqual(entry.badge,card.badge)
   assert.deepEqual(played.profile.show,[id])
   return played
  }
  const twice=await replay('-qr',2)
  if(process.argv.includes('--dense')){
   const dense=JSON.parse(readFileSync('.work/league/dense1440.json','utf8'))
   await club('home')
   await club('import')
   await file.setInputFiles(resolve('.work/league/dense1440.jpg'))
   await wait('[data-render="arena"] canvas')
   assert.equal(await p.locator('.cl-panel h2').innerText(),dense.name)
   assert.equal((await book()).records[dense.id],undefined)
   console.log('Restored a playable challenge with all 12 Pokémon from a metadata-free 1440 px JPEG')
  }
  const pasted=new URL(data)
  await p.goto('about:blank')
  await p.goto(url.split('?')[0]+pasted.hash,{timeout:90000})
  await wait('[data-render="arena"] canvas')
  assert.match(await p.locator('.cl-panel').innerText(),/Riverbend Gym/)
  assert.equal(await p.evaluate(()=>location.hash),'')
  assert.deepEqual((await book()).records,twice.records)
  await replay('-link',3)
  console.log('Visiting trainer verified',id,outcome.turns+' turns',outcome.combos+' combinations',outcome.effective+' super-effective',sizes,'3 wins, 1 Badge. PNG, QR-only 1280px JPEG and URL.')
 }
 await p.close()
}
try{
 if(write)await session(true)
 await session(false)
 assert.deepEqual(errors,[])
}finally{
 await browser.close()
 server?.close()
}
