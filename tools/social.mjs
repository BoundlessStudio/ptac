// Render the card at build time with the game's 3D asset pipeline.
// No external fonts or images are fetched. Only the finished JPEG ships.
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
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
<base href="../"><title>The Kanto Journey • Card studio</title>
<style>
@font-face{font-family:Cinzel;src:url('assets/cinzel700.woff2');font-weight:700}
@font-face{font-family:Lora;src:url('assets/lora600.woff2');font-weight:600}
@font-face{font-family:Nunito;src:url('assets/nunito-sans800.woff2');font-weight:800}
*{margin:0}body{background:#12304b;overflow:hidden}
canvas,#sky{position:absolute;inset:0;width:1200px;height:630px;display:block}
#sky{object-fit:cover;object-position:50% 0%;transform:scaleX(-1)}
</style><body><img id="sky" alt="" src="assets/sky-greenway.webp"><script src=".work/share.js"></script></body></html>`)
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',args:['--enable-gpu','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1200,height:630},deviceScaleFactor:2,offline:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
 await page.goto(pathToFileURL(resolve('.work/share.html')).href)
 const actors=await page.evaluate(()=>window.renderCard())
 assert.equal(actors.length,6)
 assert.deepEqual(actors.map(m=>m.species),['Pikachu','Bulbasaur','Squirtle','Eevee','Charmander','Vulpix'])
 for(const {species,extent,center:[x,y],height} of actors){
  assert.ok(extent.every(n=>n>0&&n<1),species+' exceeds one tile')
  assert.ok(x>595&&x<1143&&y-height>41&&y<555,species+' falls outside the layout')
 }
 for(const a of actors)for(const b of actors)if(a!==b){
  assert.ok(Math.abs(a.center[0]-b.center[0])>138||Math.abs(a.center[1]-b.center[1])>117,'Overlapping partners')
 }
 assert.deepEqual(errors,[])
 const card=await page.screenshot({type:'jpeg',quality:95,scale:'css'})
 const info=await sharp(card).metadata()
 assert.deepEqual([info.width,info.height,info.format],[1200,630,'jpeg'])
 const file='assets/pokemon-tactics-community-league-21.jpg'
 const version=createHash('sha256').update(card).digest('hex').slice(0,16)
 const head=readFileSync('index.html','utf8')
 const target=/assets\/pokemon-tactics(?:-community-league-21)?\.jpg(?:\?v=[a-f0-9]+)?/g
 assert.equal(head.match(target)?.length,4)
 writeFileSync(file,card)
 writeFileSync('index.html',head.replace(target,file+'?v='+version))
 console.log('Route 1 · Six partners, four Community League Badges ·',file,version,info.width,info.height,card.length,'bytes.')
}finally{await browser.close()}
