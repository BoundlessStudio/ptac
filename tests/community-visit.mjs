import {challengeTemplate,seedLeagueProfile} from './community-fixture.mjs'
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {applyFormat,fromTemplate,rental} from '../src/community/design.js'
import {publishable} from '../src/community/match.js'
import {prefix,cardId} from '../src/community/codec.js'
import {preview} from '../tools/server.mjs'
import {pngLink,qrBox} from '../src/community/png.js'

const live=process.argv.includes('--live'),candidate=process.argv.includes('--candidate')
const output='.work/league/'+(live?'live':candidate?'candidate':'offline')
mkdirSync(output,{recursive:true})
const server=candidate?await preview(resolve(process.env.TACTICS_SITE_DIR||'.work/kanto/candidate','dist')):null
const base=live?'https://ptac.rgbknights.com/':candidate?'http://127.0.0.1:'+server.address().port+'/':pathToFileURL(resolve('index.html')).href
const card=applyFormat(challengeTemplate(5),'Gym')
card.name='Cove Gym';card.author='Mira';card.team=[rental(129,1)];card.levels='Original'
card.map=fromTemplate(41);card.specialty='Water';card.badge.name='Lagoon';card.badge.symbol='Wave'
const link=publishable(card),id=cardId(card)
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']})
const ctx=await browser.newContext({viewport:{width:1366,height:848},acceptDownloads:true})
const profile=await seedLeagueProfile(ctx)
const page=await ctx.newPage()
const errors=[]
page.on('pageerror',error=>errors.push(error.message))
page.on('response',res=>{if(res.status()>=400&&new URL(res.url()).pathname.startsWith('/assets/'))errors.push(res.status()+' '+res.url().split('?')[0])})
page.setDefaultTimeout(30000)
const act=k=>page.locator('[data-act="'+k+'"]:visible').last().click()
const club=k=>act('club:'+k)
const wait=what=>page.locator(what).first().waitFor({state:'visible',timeout:40000})
const capture=k=>page.screenshot({path:output+'/'+k+'.png'})
const ready=async()=>{
 await wait('[data-act="club:start"]')
 await wait('[data-render="arena"] canvas')
 assert.ok((await page.locator('.cl-panel').innerText()).includes('Cove Gym'))
}
const book=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),profile.key)
const save=async(name,command)=>{
 const [f]=await Promise.all([page.waitForEvent('download'),club(command)])
 const path=output+'/'+name+'.png'
 await f.saveAs(path)
 return new Uint8Array(readFileSync(path))
}
const go=async()=>{
 await club('start')
 await wait('[data-act="auto"]')
 await act('auto')
 await wait('[data-render="result"] canvas')
 assert.equal(await page.locator('.cl-panel h2').innerText(),'Victory')
}
try{
 await page.goto(base+'#c='+link.slice(prefix.length),{timeout:70000})
 await ready()
 assert.equal(await page.evaluate(()=>location.hash),'')
 assert.equal(await page.locator('meta[name=description]').getAttribute('content').then(t=>t.includes('Community League')),true)
 await capture('direct')
 await go()
 const first=await book()
 assert.ok(first.records[id].badge)
 assert.equal(first.records[id].attempts,1)
 assert.equal(first.records[id].wins,1)
 await capture('victory')
 assert.equal(pngLink(await save('result','saveResult')),undefined)
 await club('again')
 await ready()
 await go()
 assert.equal((await book()).records[id].wins,2)
 assert.equal((await book()).profile.show.length,1)
 await club('new:back')
 await club('share')
 await wait('[data-render="challenge"] canvas')
 const reciprocal=await page.locator('[data-club="link"]').inputValue()
 const png=await save('return-card','saveChallenge')
 assert.equal(pngLink(png),reciprocal)
 await club('attach')
 await wait('[data-render="result"] canvas')
 assert.equal(pngLink(await save('return-result','saveResult')),reciprocal)
 await club('home')
 await club('exit')
 await wait('.opening-menu [data-act="modes"]')
 assert.equal(await page.locator('.opening-menu [data-act^="club:"]').count(),0)
 for(const [width,height] of [[1366,848],[320,568],[844,390]]){
  await page.setViewportSize({width,height})
  const positions=await page.locator('.opening-menu button').evaluateAll(list=>list.map(b=>{
   const r=b.getBoundingClientRect()
   return [b.dataset.act,r.x>=-1&&r.y>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))]
  }))
  await capture('title-'+width)
  assert.ok(positions.length===7&&positions.every(p=>p[1]&&p[2]),JSON.stringify(positions))
 }
 await page.setViewportSize({width:1280,height:768})
 await page.locator('.opening-menu [data-act="modes"]').focus()
 await page.keyboard.press('Enter')
 await page.locator('[data-act="club:enter:home"]').focus()
 await page.keyboard.press('Enter')
 await wait('[data-act="club:import"]')
 await page.keyboard.press('Tab')
 assert.ok(await page.evaluate(()=>document.activeElement.closest('[role=dialog]')!==null))
 await club('import')
 const paste=async v=>page.evaluate(text=>{
  const data=new DataTransfer()
  data.setData('text/plain',text)
  document.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}))
 },v)
 await paste(link)
 await ready()
 await club('home')
 await club('import')
 const image64=Buffer.from(png).toString('base64')
 for(const k of ['drop','paste']){
  await page.evaluate(({image64,k})=>{
   const file=new File([Uint8Array.from(atob(image64),ch=>ch.charCodeAt(0))],'challenge.png',{type:'image/png'})
   const dt=new DataTransfer()
   dt.items.add(file)
   document.dispatchEvent(k==='drop'?new DragEvent('drop',{dataTransfer:dt,bubbles:true,cancelable:true}):new ClipboardEvent('paste',{clipboardData:dt,bubbles:true,cancelable:true}))
  },{image64,k})
  await wait('[data-render="arena"] canvas')
  assert.equal(await page.locator('.cl-panel h2').innerText(),'Indigo friendly')
  await club('home')
  await club('import')
 }
 // Emulate a rejected permission request and a QR stream locally. No real camera.
 await page.evaluate(()=>Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async()=>{throw new DOMException('Denied','NotAllowedError')}},configurable:true}))
 await club('scan')
 await wait('.cl-import-status:not(:empty)')
 assert.match(await page.locator('.cl-import-status').innerText(),/Camera access unavailable/)
 await page.evaluate(async({image64,q})=>{
  const picture=new Image();picture.src='data:image/png;base64,'+image64;await picture.decode()
  const c=document.createElement('canvas');c.width=c.height=q.size
  const draw=()=>c.getContext('2d').drawImage(picture,q.x,q.y,q.size,q.size,0,0,q.size,q.size)
  draw()
  navigator.mediaDevices.getUserMedia=async({audio})=>{
   if(audio!==false)throw Error('Unexpected audio')
   const s=c.captureStream(6)
   window.localStream=s
   const t=setInterval(()=>{if(s.active)draw();else clearInterval(t)},120)
   return s
  }
 },{image64,q:qrBox})
 await club('scan')
 await wait('[data-render="arena"] canvas')
 assert.ok(await page.evaluate(()=>!window.localStream.active))
 await club('home');await club('import')
 await page.locator('[data-club="paste"]').fill('https://invalid.example/#c=untrusted')
 await club('read')
 await wait('.cl-import-status:not(:empty)')
 assert.ok((await page.locator('.cl-import-status').innerText()).includes('Challenge'))
 assert.equal(await page.evaluate(()=>localStorage.getItem('ptac-kanto-3-1')),profile.raw)
 // An unused pre-overhaul card is never interpreted against the new move or item indices.
 const prior=readFileSync(new URL('./fixtures/v1-card.txt',import.meta.url),'utf8').trim()
 const oldStatus=page.getByRole('alert').filter({hasText:/Unsupported Challenge Card version.*new card/})
 const records=(await book()).records
 await paste(prior)
 await oldStatus.waitFor()
 assert.equal(await page.locator('[data-act="club:start"]').count(),0)
 await page.goto(base+'#c='+prior.slice(prefix.length))
 await page.waitForFunction(()=>location.hash==='')
 await oldStatus.waitFor()
 assert.deepEqual((await book()).records,records)
 assert.equal(await page.evaluate(()=>localStorage.getItem('ptac-kanto-3-1')),profile.raw)
 await paste(link)
 await ready()
 assert.deepEqual((await book()).records,records)
 assert.deepEqual(errors,[])
 writeFileSync(output+'/summary.json',JSON.stringify({id,base,wins:2,awards:1,reciprocal:true,permission:'simulated',imagePaste:true,drop:true,keyboard:true,errors}))
 console.log('Visitor flow OK ·',output,'· direct Gym · rematch · one Badge · reciprocal QR · keyboard · image paste/drop · simulated camera and denial')
}catch(e){
 await capture('failure')
 console.error(errors,(await page.locator('body').innerText()).slice(0,690))
 throw e
}finally{await browser.close();server?.close()}
