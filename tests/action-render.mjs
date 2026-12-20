import {chromium} from 'playwright'
import {build} from 'esbuild'
import {pathToFileURL} from 'node:url'
import {resolve,sep} from 'node:path'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {extraNames} from '../src/motion-library.js'

const args=process.argv.slice(2)
const label=args.find(k=>k.startsWith('--out='))?.slice(6)||'poses'
assert.match(label,/^[a-z\d-]+$/)
const dir=resolve('.work/kanto/acting',label)
mkdirSync(dir,{recursive:true})
const sources=JSON.parse(readFileSync('tools/action-sources.json'))
const ids=args.filter(k=>/^\d+$/.test(k)).map(Number)
if(!ids.length)for(let i=1;i<=151;i++)ids.push(i)
const poses=!args.includes('--berries')
const columns=['early','mid','late',...(poses?extraNames:[])]
const bundle=await build({entryPoints:['tests/action-lens.js'],write:false,format:'iife',bundle:true,define:{__HOSTED__:'false'}})
const html=resolve(dir,'inspect.html')
writeFileSync(html,'<!doctype html><base href="'+pathToFileURL(resolve('.')+sep).href+'"><body></body>')
const browser=await chromium.launch({channel:process.env.BROWSER==='bundled'?undefined:process.env.BROWSER||'chrome',
 args:['--enable-gpu','--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
const errors=[],sensor=[],missing=[]
try{
 const page=await browser.newPage()
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'||m.type()==='warning'&&!/GPU stall|ReadPixels/.test(m.text()))errors.push(m.text().slice(0,180))})
 await page.goto(pathToFileURL(html).href)
 await page.addScriptTag({content:bundle.outputFiles[0].text})
 for(const id of ids){
  if(args.includes('--guide')){
   const {data,png}=await page.evaluate(id=>window.mouthGuide(id),id)
   sensor.push(data)
   writeFileSync(resolve(dir,id+'.png'),Buffer.from(png,'base64'))
   if(sensor.length%25===0||id===ids.at(-1))console.log('Check anatomy',sensor.length)
   continue
  }
  const {detail,png}=await page.evaluate(data=>window.inspectActions(data),{id,poses,slots:extraNames})
  sensor.push(detail)
  writeFileSync(resolve(dir,id+'.png'),Buffer.from(png,'base64'))
  if(poses){
   assert.equal(detail.frames.length,Object.keys(sources[id].sources).length*3)
   for(const f of detail.frames)if(f.visible<45||f.triangles<5)missing.push([id,f])
  }
  if(sensor.length%20===0||id===ids.at(-1))console.log(sensor.length,ids.length,detail.name)
 }
}finally{await browser.close()}
writeFileSync(resolve(dir,'render.json'),JSON.stringify({columns,poses,sensor,errors,missing}))
if(args.includes('--guide')){assert.deepEqual(errors,[]);process.exit()}
// The berry must reach the visible side of the face and stay there as
// it shrinks. A single clear shot at the start can hide a bad attachment.
const trouble=[]
for(const d of sensor)for(const t of [.19,.39,.56]){
 const views=d.brief.filter(r=>r.t===t)
 assert.equal(views.length,3)
 assert.equal(new Set(views.map(v=>v.angle)).size,3)
 if(views.filter(r=>r.fraction>.45&&r.full>=12).length<2)trouble.push(d.id+'@'+t)
}
console.log(sensor.length+' species, '+sensor.reduce((n,d)=>n+d.frames.length,0)+' motion views, '+sensor.length*9+' berry samples, '+missing.length+' failed frames')
console.log('Bites with fewer than two clear angles:',trouble.length,trouble.join(' '))
assert.deepEqual(errors,[])
assert.deepEqual(missing,[])
if(!args.includes('--inspect'))assert.equal(trouble.length,0)
