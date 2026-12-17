// Render the card at build time with the game's 3D asset pipeline.
// No external fonts or images are fetched. Only the finished JPEG ships.
import {chromium} from 'playwright'
import {build} from 'esbuild'
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import sharp from 'sharp'
mkdirSync('.work',{recursive:true})
await build({entryPoints:['tools/social-scene.js'],outfile:'.work/share.js',bundle:true,format:'iife'})
writeFileSync('.work/share.html',`<!doctype html><html lang="en"><meta charset="UTF-8">
<base href="../"><title>Legends of the Wild • Card studio</title>
<style>
@font-face{font-family:Cinzel;src:url('assets/cinzel700.woff2');font-weight:700}
@font-face{font-family:Lora;src:url('assets/lora600.woff2');font-weight:600}
*{margin:0}body{background:#12304b;overflow:hidden}
canvas,#sky{position:absolute;inset:0;width:1200px;height:630px;display:block}
#sky{object-fit:cover;object-position:50% 0%;transform:scaleX(-1)}
</style><body><img id="sky" alt="" src="assets/valley.webp"><script src=".work/share.js"></script></body></html>`)
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1200,height:630},deviceScaleFactor:2,offline:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
 await page.goto(pathToFileURL(resolve('.work/share.html')).href)
 const actors=await page.evaluate(()=>window.renderCard())
 assert.equal(actors.length,7)
 for(const {species,extent,center:[x,y],height} of actors){
  assert.ok(extent.every(n=>n>0&&n<1),species+' exceeds one tile')
  assert.ok(x>580&&x<1150&&y-height>42&&y<580,species+' falls outside the art area')
 }
 console.log('Verified all seven Sunbrook Bridge models fit their cells and the card.')
 assert.deepEqual(errors,[])
 const card=await page.screenshot({type:'jpeg',quality:95,scale:'css'})
 const info=await sharp(card).metadata()
 assert.equal(info.width,1200)
 assert.equal(info.height,630)
 assert.equal(info.format,'jpeg')
 const file='assets/pokemon-tactics.jpg'
 writeFileSync(file,card)
 console.log('Rendered',file,info.width,info.height,card.length,'bytes.')
}finally{await browser.close()}
