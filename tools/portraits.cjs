const {chromium}=require('playwright')
const {buildSync}=require('esbuild')
const {pathToFileURL}=require('url')
const fs=require('fs'),sharp=require('sharp')
const args=process.argv.slice(2)
const forms=args.includes('--forms'),shiny=args.includes('--shiny')
const set=forms?'forms':shiny?'shiny':'faces'
const folder='.work/'+set
fs.mkdirSync(folder,{recursive:true})
buildSync({define:{__MODEL_AUDIT__:'true'},entryPoints:['tools/portraits.js'],outfile:'.work/portraits.js',format:'iife',bundle:true})
fs.writeFileSync('.work/portraits.html','<!doctype html><base href="../"><body><script src=".work/portraits.js"></script>')
;(async()=>{
 const ids=forms?Object.keys((await import('../src/variants.js')).variants).map(Number):Array.from({length:151},(_,i)=>i+1)
 const choices=args.filter(v=>/^\d+$/.test(v)).map(Number)
 if(!args.includes('--pack')){
 const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']})
 try{
 const page=await browser.newPage()
 page.on('pageerror',e=>console.error(e))
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,250))})
 await page.exposeFunction('saveArt',(id,b64)=>{fs.writeFileSync(folder+'/'+id+'.webp',Buffer.from(b64,'base64'));if(id%10===0)console.log('Portrait',id)})
 await page.goto(pathToFileURL(process.cwd()+'/.work/portraits.html').href)
 await page.evaluate(([ids,shiny])=>window.renderPortraits(ids,shiny),[choices.length?choices:ids,shiny])
 }finally{await browser.close()}
 }
 for(const n of [112,188]){
  const images=[]
  const columns=forms?10:13,rows=forms?10:12
  for(const [index,id] of ids.entries()){
   const name=folder+'/'+id+'.webp'
   if(!fs.existsSync(name))throw Error('Missing '+name+'. Run this set once without any ID filter.')
   images.push({input:await sharp(name).resize(n,n).png().toBuffer(),left:(index%columns)*n,top:Math.floor(index/columns)*n})
  }
  const dst=n===112?'.work/'+set+'.jpg':'assets/'+set+'.webp'
  await sharp({create:{channels:3,width:n*columns,height:n*rows,background:'#1b1c23'}}).composite(images).toFormat(n===112?'jpeg':'webp',{quality:n===112?91:94}).toFile(dst)
 }
})().catch(e=>{console.error(e);process.exitCode=1})
