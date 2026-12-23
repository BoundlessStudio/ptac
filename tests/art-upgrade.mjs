// Cache obsolete sheets on a loopback origin with a long explicit lifetime.
// Simulate replacing the release on that origin while the cache is still warm.
import {chromium} from 'playwright'
import {readFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {preview,publicFiles} from '../tools/server.mjs'
import sharp from 'sharp'
const names=['cast.webp','atlas.webp','atlas-night.webp']
const site=publicFiles(resolve(process.env.TACTICS_SITE_DIR||'.work/kanto/candidate','dist'))
const hash=b=>createHash('sha256').update(b).digest('hex').slice(0,16)
const game=Object.fromEntries(names.map(name=>[name,hash(readFileSync(resolve(site,'assets',name)))]))
const placeholder=await sharp({create:{width:16,height:16,channels:3,background:'#CC4466'}}).webp().toBuffer()
const retired=Object.fromEntries(names.map(name=>{
 const file=resolve(publicFiles('sites/legends-of-the-wild/dist'),'assets',name)
 const old=existsSync(file)?readFileSync(file):placeholder
 return ['/assets/'+name,hash(old)===game[name]?placeholder:old]
}))
const server=await preview(site)
const address='http://127.0.0.1:'+server.address().port
const [send]=server.listeners('request')
server.removeListener('request',send)
let preparing=true,obsolete=0
server.on('request',(req,res)=>{
 if(preparing&&req.url==='/seed'){
  res.writeHead(200,{'Content-Type':'text/html'})
  res.end('<title>Earlier game</title>')
 }else if(preparing&&Object.hasOwn(retired,req.url)){
  obsolete++
  res.writeHead(200,{'Content-Type':'image/webp','Cache-Control':'public, max-age=86400'})
  res.end(retired[req.url])
 }else send(req,res)
})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1420,height:850},deviceScaleFactor:1.5,reducedMotion:'reduce'})
page.setDefaultTimeout(40000)
const loaded=new Set(),errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('response',r=>{
 const url=new URL(r.url())
 if(r.status()>=400)errors.push(r.status()+' '+url.pathname)
 if(!preparing&&url.pathname.endsWith('.webp'))loaded.add(url.pathname+url.search)
})
const loadSheets=()=>page.evaluate(async names=>Promise.all(names.map(async name=>{
 const img=new Image()
 img.src='/assets/'+name
 await img.decode()
 return img.width
})),names)
try{
 await page.goto(address+'/seed')
 const dimensions=await loadSheets()
 assert.equal(obsolete,3)
 await page.goto(address+'/seed')
 assert.deepEqual(await loadSheets(),dimensions)
 assert.equal(obsolete,3,'the test must use the browser cache')
 preparing=false
 await page.goto(address+'/')
 const click=async id=>page.locator('[data-act="'+id+'"]:visible').last().click()
 await click('firstGame')
 const paths=[]
 for(const [width,height] of [[1420,850],[390,844]]){
  await page.setViewportSize({width,height})
  await page.waitForTimeout(360)
  paths.push(...await page.evaluate(()=>{
   const atlas=getComputedStyle(document.querySelector('.opening-atlas>div')).backgroundImage.split('"')[1]
   const sheet=document.querySelector('.person img.sheet-image')
   return [atlas,sheet.src]
  }))
 }
 for(const name of names){
  const path='/assets/'+name+'?v='+game[name]
  const found=paths.filter(v=>v?.includes('/'+name)).map(v=>v.slice(v.indexOf('/assets/')))
  assert.ok(found.length&&found.every(url=>url===path),name+' · actual '+found+' requested '+[...loaded])
  assert.ok(loaded.has(path),'not fetched '+path)
  assert.ok(!loaded.has('/assets/'+name),'obsolete in-game request '+name)
 }
 assert.deepEqual(errors,[])
 console.log('Warm-cache upgrade passed · actual Kanto portrait and both atlas sizes loaded with content hashes.',game)
}finally{await browser.close();server.close()}
