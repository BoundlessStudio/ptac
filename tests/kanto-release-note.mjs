import {strict as assert} from 'node:assert'
import {readFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {assertKanto} from './kanto-text.mjs'

const file='release/Pokemon-Tactics-Update-43'
const copy=readFileSync(file+'-Discord.txt','utf8').trim().replaceAll('\r','')
assert.ok(copy.length<2000)
assertKanto(copy,'Update 43 for Discord')
for(const phrase of ['Keep playing your Update 41 save','Your Challenge Cards still work','Clear Smog','Haze','Iron Tail','Growl','Volt Switch','Seismic Toss'])assert.ok(copy.includes(phrase),phrase)
const out='.work/kanto/notes-43'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome'})
try{
 for(const [width,height] of [[1366,768],[1024,768],[720,875],[360,745]]){
  const page=await browser.newPage({viewport:{width,height},offline:true})
  const problems=[]
  page.on('pageerror',e=>problems.push(e.message))
  page.on('request',r=>{if(/^https?:/i.test(r.url()))problems.push(r.url())})
  await page.goto(pathToFileURL(resolve(file+'.html')).href)
  await page.evaluate(async()=>Promise.all([...document.images].map(i=>i.decode())))
  const material=await page.evaluate(()=>({
   text:[...document.querySelectorAll('h2,p')].map(n=>n.innerText),
   outside:[...document.querySelectorAll('html,body,main,section,h1,h2,p,figure,footer')].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.tagName),
   pictures:[...document.images].filter(i=>i.src.startsWith('data:image/')&&i.alt&&i.naturalWidth>=640).length
  }))
  assert.deepEqual(material.outside,[])
  assert.equal(material.pictures,4)
  for(const line of material.text)assert.ok(copy.includes(line),line)
  assert.equal(await page.locator('a.play').getAttribute('href'),'https://ptac.rgbknights.com/')
  await page.keyboard.press('Tab')
  assert.equal(await page.locator('a.play:focus').count(),1)
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await page.waitForFunction(()=>scrollY===0)
  assert.deepEqual(problems,[])
  await page.screenshot({fullPage:true,path:out+'/'+width+'.png'})
  await page.close()
  console.log('Chrome',browser.version(),width,'offline images, keyboard and Discord wording passed')
 }
}finally{await browser.close()}
