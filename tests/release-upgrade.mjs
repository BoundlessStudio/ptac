// Serve the previous hosted HTML, JS and CSS for the first visit. Reload the
// same local origin with this release and keep its browser storage intact.
// This test never touches a player's Chrome profile or the public Site.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {getLearn,v12Moves} from '../src/roster.js'
import {updateMoveNames,currentName} from '../src/move-names.js'
import {preview} from '../tools/server.mjs'

const repo=resolve('sites/legends-of-the-wild')
if(process.argv.includes('--candidate')){
 process.env.TACTICS_SITE_DIR=resolve('.work/upgrade-candidate')
 await import('../tools/site.mjs')
}
const filter=process.argv.find(s=>s.startsWith('--version='))?.slice(10)
if(filter)assert.match(filter,/^(4|5|[7-9]|[12][0-9]|3[01])$/)
await check(4,'0bd79dc540f38fcb506e202301232c7250ecdc8b')
await check(5,'9277a85dc13d9063b006be8af4c1c563923828cd')
await check(7,'533a447b08e3617e8294fbd0f09b86cd95412814')
await check(8,'0431fd0348b10c522835cd246ea4212fd2ee9d67')
await check(9,'4764d7fd0f62fb6f1a25a2a9706a1d758b2c3282')
await check(10,'86bfe3a70df20f8ef817ebadf13ef81070277a53')
await check(11,'fb1ab4c54d6237a31e4e28a4bb122ace9a7b9e7a')
await check(12,'6df7ea770b20ed49d70c4818be6624f6568c0771')
await check(13,'f8a01b17c7ab8a5352f1d1aeca0b8d510c322488')
await check(14,'abd189c79ba004570dc6a7862f43aa617c73053d')
await check(15,'a4acf74731c1e372ca823e2a31ce60dc1fee8285')
await check(16,'13926bf6bc33020b0e0405c293aa99054402c4e6')
await check(17,'df8ad6fa7737b47812e1623bea5942dc827e8fd6')
await check(18,'c25aaff60c6d727960d0ff69d212f189e3a6c6ed')
await check(19,'b09e2376b6bb332e24719af31b85345a46b0b928')
await check(20,'c6002441d6c0c68178a8ba85738b54a1cc76a169')
await check(21,'cee215ac9273184eeebad20fd1f9310006deb433')
await check(22,'91812f20e9c50c9196d5b8f84bcc8f171abf2000')
await check(23,'2ef57b8aaf600b6ac9897db2b35a9c0f5e54a8e3')
await check(24,'e9f93f95d5a4c34188adbc7f015f5675ebc3b8e7')
await check(25,'a45954f9d6cc66db4ae60cccea3867f729556c95')
await check(26,'3535a5436707e870594592b3ec12ebabd3cfbaba')
await check(27,'0f5c7f162ff11f173f2ffb3eaf9e1001bfc4ec7a')
await check(28,'5d5d7c5e5332381fd551f704fc40fc99a0454569')
await check(29,'d19f342e75fc1d67acad94e4f2bdc9ea944ff440')
await check(30,'616e840f07d4702ecd207f45749bcd1e22999fe5')
await check(31,'a2f3a6a7be99bbfa9cfec3d4ac69a48624363313')
async function check(version,previous){
if(filter&&Number(filter)!==version)return
function fromGit(path){
 return execFileSync('git',['-C',repo,'show',previous+':dist/'+(path==='index.html'?'':'assets/')+path],{windowsHide:true,maxBuffer:4*1024*1024})
}
const scripts={'game.js':fromGit('game.js'),'game.css':fromGit('game.css')}
const server=await preview(resolve(process.env.TACTICS_SITE_DIR||repo,'dist'))
const url='http://127.0.0.1:'+server.address().port+'/'
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1440,height:900}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.setDefaultTimeout(16000)
const wait=(f)=>page.waitForFunction(f)
const cmd=key=>page.locator('[data-act="'+key+'"]').last().click()
const ready=async()=>{
 await wait(()=>window.game&&(game.ready||game.page==='title')&&document.querySelector('#boot.gone'))
 if(await page.locator('.opening-menu').count()){
  if(await page.locator('[data-act="continueSlot:1"]').count())await cmd('continueSlot:1')
  else{
   assert.equal(await page.evaluate(()=>localStorage.getItem('pwt-story-v2-1')===null),true,'Existing test slot could not resume')
   await cmd('firstGame');if(version>=12)await cmd('beginJourney');await cmd('storySkip');await cmd('skipLesson')
  }
 }
 await wait(()=>game.ready&&!game.entering&&document.querySelector('#boot.gone'))
}
const snapshot=()=>page.evaluate(()=>{
 const {c:{moveEdition,...c},b,ctx,slot}=game
 const box=c.box.map(({role,mastery,inherit,iv,legacy,skills,...m})=>({...m,iv:iv.slice(0,3)}))
 return {c:{...c,box},ctx,slot,i:b.units[0].i,at:b.time,hp:b.units.map(a=>a.hp),moves:b.units.map(a=>a.moves),undo:b.units[0].undo,log:b.log}
})
try{
 let old=true
 await page.route(u=>u.pathname==='/',route=>old?route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:fromGit('index.html')}):route.continue())
 await page.route('**/assets/game.*',async route=>{
  const path=new URL(route.request().url()).pathname.split('/').pop()
  if(!old||!Object.hasOwn(scripts,path))return route.continue()
  return route.fulfill({status:200,contentType:path.endsWith('.js')?'text/javascript':'text/css',body:scripts[path]})
 })
 await page.goto(url+'#test');await ready()
 assert.equal(await page.locator('[data-act="orders"]').count(),version===4?0:1)
 const pos=await page.evaluate(()=>game.stage.point(game.b.tiles[49],.04))
 await page.mouse.click(pos.x,pos.y)
 await wait(()=>game.player()&&game.b.units[0].i===49&&game.b.units[0].moved)
 await cmd('menu');await cmd('settings');await cmd('bind:move');await page.keyboard.press('o')
 await wait(()=>game.key('move')==='O')
 await cmd('back');await cmd('close')
 const before=await snapshot()
 const modern=version>=10&&await page.evaluate(()=>game.c.box)
 // The only expected differences in equipped moves are the eleven
 // renamed keys. Keep the raw localStorage check below byte-for-byte.
 updateMoveNames(before.c)
 before.moves=before.moves.map(names=>names.map(currentName))
 if(modern)updateMoveNames(modern)
 assert.equal(before.undo[0],47)
 const prior=await page.evaluate(()=>localStorage.getItem('pwt-story-v2-1'))
 old=false
 await page.reload()
 await page.locator('.opening-menu').waitFor()
 assert.equal(await page.evaluate(()=>localStorage.getItem('pwt-story-v2-1')),prior)
 await ready()
 await page.locator('[data-act="orders"]').waitFor()
 assert.deepEqual(await snapshot(),before)
 assert.equal(await page.evaluate(()=>game.c.moveEdition),1)
 assert.ok(await page.evaluate(()=>game.c.box.every(m=>m.iv.length===6&&!m.role&&m.moves.length===(m.id===132?1:4))&&game.b.units.every(u=>u.defense>0&&u.spAttack>0&&u.spDefense>0)))
 if(version<10)assert.ok(await page.evaluate(()=>game.c.box.every(m=>m.moves.every(k=>m.legacy.includes(k)))))
 else{
  const upgraded=await page.evaluate(()=>game.c.box)
  assert.equal(upgraded.length,modern.length)
  for(const [index,m] of upgraded.entries()){
   const {legacy,...prior}=modern[index],{legacy:kept,...current}=m
   assert.deepEqual(current,prior,'All six IVs, moves, equipment and training should survive unchanged')
   const known=getLearn(m),before=version>=13?getLearn(prior):v12Moves(prior)
   if(version>=13)assert.deepEqual(m,modern[index])
   for(const k of [...before,...legacy||[],...prior.moves])assert.ok(known.includes(k),prior.id+' lost '+k)
   assert.ok((kept||[]).every(k=>[...before,...legacy||[],...prior.moves].includes(k)))
  }
 }
 assert.equal(await page.evaluate(()=>game.key('move')),'O')
 const orderKey=await page.evaluate(()=>game.key('orders'))
 assert.ok(orderKey&&orderKey!=='O')
 await page.keyboard.press(orderKey)
 await wait(()=>game.page==='orders')
 await cmd('close')
 await page.keyboard.press('o')
 await wait(()=>game.b.units[0].i===47&&!game.b.units[0].moved)
 await cmd('skills');await cmd('aim:Thunderbolt');await cmd('compare')
 await wait(()=>!!game.positions?.selected)
 await page.keyboard.press('Escape')
 await page.reload();await ready()
 assert.equal((await snapshot()).i,47)
 if(version>=30){
  const session={page,wait,cmd,ready,loadVersion:async useOld=>{
   old=useOld
   // Each independent scenario starts from the same genuine prior slot.
   // Downgrading an upgraded save can put new moves in the old reward log,
   // reject the slot and silently create a different campaign in slot 2.
   if(useOld)await page.evaluate(raw=>{
    localStorage.setItem('pwt-story-v2-1',raw)
    localStorage.setItem('pwt-slot','1')
   },prior)
   await page.reload()
   await ready()
   assert.equal(await page.evaluate(()=>game.slot),1)
  }}
  if(version===30){
   const {checkExpeditionUpgrade}=await import('./expedition-upgrade.mjs')
   const {checkTowerUpgrade}=await import('./tower-upgrade.mjs')
   const {checkTimingUpgrade}=await import('./timing-upgrade.mjs')
   await checkTimingUpgrade(session)
   await checkExpeditionUpgrade(session)
   await checkTowerUpgrade(session)
  }else if(version===31){
   const {checkTransformUpgrade}=await import('./transform-upgrade.mjs')
   await checkTransformUpgrade(session)
  }
 }
 assert.deepEqual(errors,[])
 console.log('Site v'+version+' save resumed, party, HP, moves, log and undo matched. Remapped O retained. New order key',orderKey,'works. Undo, comparison and reload passed.')
}finally{await browser.close();server.close()}
}
