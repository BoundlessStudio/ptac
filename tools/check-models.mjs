// Render the real game rigs, including locked ones, in a local development bundle.
import {chromium} from 'playwright'
import {build} from 'esbuild'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'

const args=process.argv.slice(2)
const group=args.find(k=>k.startsWith('--out='))?.slice(6)||'renders'
assert.match(group,/^[a-z0-9_-]+$/i)
const folder=path.resolve('.work/review',group)
fs.mkdirSync(folder,{recursive:true})
const manifest=JSON.parse(fs.readFileSync('assets/manifest.json'))
const chosen=args.filter(k=>/^\d+$/.test(k)).map(Number)
const rows=chosen.length?chosen:Object.keys(manifest).map(Number)
const testURL=args.find(k=>k.startsWith('--url='))?.slice(6)
const keys=testURL?rows.filter(k=>k<=151):rows
const bundle=await build({entryPoints:['tools/model-inspector.js'],write:false,format:'iife',bundle:true,define:{__HOSTED__:String(!!testURL),__MODEL_AUDIT__:String(!testURL)}})
const html=path.join(folder,'inspector.html')
const home=pathToFileURL(path.resolve('.')+path.sep).href
fs.writeFileSync(html,'<!doctype html><base href="'+home+'"><body></body>')
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
const warnings=[],errors=[],series=[]
try{
 const page=await browser.newPage()
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',msg=>{
  if(msg.type()==='error')errors.push(msg.text())
  if(msg.type()==='warning'&&!/GPU stall|ReadPixels/.test(msg.text()))warnings.push(msg.text())
 })
 if(testURL){
  await page.route(new URL('inspect.html',testURL).href,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'}))
  await page.goto(new URL('inspect.html',testURL).href)
 }else await page.goto(pathToFileURL(html).href)
 await page.addScriptTag({content:bundle.outputFiles[0].text})
 for(const key of keys){
  const f=path.join(folder,String(key))
  fs.mkdirSync(f,{recursive:true})
  const stat=path.join(f,'stats.json')
  if(!args.includes('--resume')||!fs.existsSync(stat)){
   const {dex:id,clips}=manifest[key]
   const {stats,frames}=await page.evaluate(cfg=>window.inspectRig(cfg),{key,id,clips:Object.keys(clips),samples:args.includes('--fast')?3:9,spin:args.includes('--fast')?8:16}).catch(e=>{throw Error(key+' '+e.stack)})
   for(const [pose,d] of Object.entries(frames))fs.writeFileSync(path.join(f,pose+'.png'),Buffer.from(d,'base64'))
   if(stats.issues.length)console.log(key,stats.issues)
   fs.writeFileSync(stat,JSON.stringify(stats))
  }
  series.push(JSON.parse(fs.readFileSync(stat)))
  if(series.length%10===0||series.length===keys.length)console.log(series.length,'/',keys.length,series.at(-1).name,series.at(-1).memory)
 }
}finally{
 fs.writeFileSync(path.join(folder,'report.json'),JSON.stringify({warnings,errors,series}))
 await browser.close()
}
const clips=series.flatMap(m=>Object.values(m.clips))
console.log(series.length,'models',clips.length,'motions',clips.reduce((a,c)=>a+c.poses.length,0),'poses')
console.log('Warnings:',warnings.length,warnings.slice(0,2))
assert.deepEqual(errors,[])
assert.deepEqual(series.filter(m=>m.issues.length).map(m=>[m.key,m.issues]),[])

