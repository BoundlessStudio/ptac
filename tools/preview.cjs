const {chromium}=require('playwright')
const {buildSync}=require('esbuild')
const fs=require('fs')
const {pathToFileURL}=require('url')
buildSync({define:{__MODEL_AUDIT__:'true'},entryPoints:['tools/preview.js'],outfile:'.work/preview.js',format:'iife',bundle:true})
fs.writeFileSync('.work/preview.html','<!doctype html><base href="../"><body><script src=".work/preview.js"></script>')
;(async()=>{
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1360,height:942}})
 page.on('console',msg=>{if(msg.type()==='error'||msg.type()==='warning')console.log(msg.text().slice(0,600))})
 page.on('pageerror',e=>console.log(e))
 await page.goto(pathToFileURL(process.cwd()+'/.work/preview.html').href)
 const args=process.argv.slice(2),all=args[0]==='all',ids=all?Array.from({length:151},(_,i)=>i+1):args[0]==='forms'?Object.keys(require('../assets/manifest.json')).filter(k=>+k>151).map(Number):args[0]?args[0].split(',').map(Number):[25,6,9,95,94,143,1,4,7,16,19,133]
 for(let i=0;i<ids.length;i+=12){
  let info=await page.evaluate(a=>window.draw(...a),[ids.slice(i,i+12),+(args[1]??-.55),+(args[2]??.2),args[3]||'idle',+(args[4]??.17)])
  console.log(JSON.stringify(info))
  await page.screenshot({path:'.work/'+(args[0]==='forms'?'alt':'qa')+i+'.png'})
 }
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})

