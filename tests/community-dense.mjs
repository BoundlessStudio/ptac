// Stress the image path separately from validation of the playable replay.
// No network, camera or external images are needed.
import {challengeTemplate} from './community-fixture.mjs'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {chromium,firefox,webkit} from 'playwright'
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {pngLink} from '../src/community/png.js'
import {loaners,applyFormat} from '../src/community/design.js'
import {encodeCard,decodeCard,maxUrl,prefix,rawCard} from '../src/community/codec.js'
import {openCard,publishable,buildMatch,executeCommand} from '../src/community/match.js'
import {rng} from '../src/rules.js'
const dense=(seed=43)=>{
 const rand=rng(seed)
 const n=max=>Math.floor(rand()*max)
 // Test full Unicode fields at their character limits, including astral symbols.
 const words=count=>Array.from({length:count},()=>String.fromCodePoint(0x20000+n(0x9e50))).join('')
 const c=applyFormat(challengeTemplate(21),'Gym')
 Object.assign(c,{revision:255,author:words(14),name:words(28),opening:words(100),victory:words(100),loss:words(100),team:loaners([9,65,59,149,34,68]),active:3})
 c.badge.name=words(20)
 c.map.name=words(36)
 c.allies=loaners([150,149,143,151,25,6])
 for(const m of [...c.team,...c.allies]){
  m.iv=m.iv.map(()=>n(4));m.bond=n(101);m.luminous=n(2)===1
  m.skills=[0,2,4,6].map(x=>x+n(2))
 }
 c.map.starts=[[37,15,60,2,36,49],[39,29,62,6,40,72]]
 for(const t of c.map.tiles){
  t.prop=''
  t.kind=['road','water','grass','bridge','sand','stone','snow','wood','marsh','ice'][n(10)]
  t.h=n(2)
 }
 return c
}
// The old 12-partner sample loses with this move pool. Keep its rejected
// solution as well as a complete winning example near the QR size limit.
const denied=dense(99),loss=buildMatch(denied),failed=[]
while(!loss.end&&failed.length<1200)failed.push(...executeCommand(loss,[0]))
assert.equal(loss.end,'loss')
assert.throws(()=>publishable(denied,failed),/winning solution/)
const card=dense(101)
const b=buildMatch(card),solution=[]
while(!b.end&&solution.length<1200)solution.push(...executeCommand(b,[0]))
assert.equal(b.end,'win')
const actual=publishable(card,solution)
assert.deepEqual(openCard(actual).card,card)
assert.ok(actual.length>2048&&actual.length<=maxUrl)
assert.deepEqual(openCard(actual).tape,solution)
console.log('Maximal dialogue, all 12 partners, 88 custom cells and a legal creator solution',rawCard(card,solution).length,'bytes',actual.length,'characters')
const ref=readFileSync('preview/community/Riverbend-Gym.png')
const ordinary=pngLink(new Uint8Array(ref))
const random=rng(2180)
const noise=Array.from({length:3200},()=>Math.floor(random()*256))
// The last legal URL length must round-trip through the transport. Random
// controller bytes are deliberately not a creator proof and must fail play.
const max=maxUrl-((maxUrl-prefix.length)%4===1?1:0)
let boundary,beyond
for(let n=2;n<180&&!boundary;n++){
 try{
  const v=encodeCard(card,noise.slice(0,n))
  if(v.length===max)boundary=v
 }catch(e){assert.match(e.message,/exceeds the QR limit/);beyond=n;break}
}
assert.ok(boundary||beyond)
if(!boundary){
 for(let n=0;n<64&&!boundary;n++){
  noise[0]=n
  for(let k=beyond-8;k<beyond+8;k++){
   try{
    const v=encodeCard(card,noise.slice(0,k))
    if(v.length===max){boundary=v;break}
   }catch(e){assert.match(e.message,/exceeds the QR limit/)}
  }
 }
}
assert.equal(boundary?.length,max)
assert.deepEqual(decodeCard(boundary).card,card)
assert.throws(()=>openCard(boundary))
assert.throws(()=>encodeCard(card,noise.slice(0,450)),/exceeds the QR limit/)
assert.throws(()=>encodeCard(card,[...noise,0]),/solution is too long/)
const {outputFiles}=await build({entryPoints:['src/community/png.js'],format:'iife',globalName:'Cards',bundle:true,write:false})
const engines=process.argv.includes('--all')?[chromium,firefox,webkit]:[chromium]
for(const engine of engines){
 const browser=await engine.launch(engine===chromium?{channel:process.env.BROWSER||'chrome'}:{})
 try{
  const page=await browser.newPage({viewport:{width:1860,height:1190}})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  await page.addScriptTag({content:outputFiles[0].text})
  const result=await page.evaluate(async({actual,boundary,ordinary,image})=>{
   const {qrBox:q,drawQR,pngBlob,importImage,scanPixels,pngLink}=Cards
   const makeCanvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c}
   const whenRejected=async work=>{try{await work();return false}catch{return true}}
   const pic=new Image()
   pic.src='data:image/png;base64,'+image;await pic.decode()
   const rows=[];let resized=''
   for(const [name,code] of Object.entries({ordinary,actual,boundary})){
    const c=makeCanvas(q.w,q.h)
    const ctx=c.getContext('2d')
    ctx.drawImage(pic,0,0)
    const modules=drawQR(ctx,code,q.x,q.y,q.size)
    const read=async blob=>{try{return await importImage(blob)===code}catch{return false}}
    const checks={name,modules,length:code.length}
    checks.native=scanPixels(c)===code
    checks.stripped=await read(await pngBlob(c))
    if(checks.native){
     const out=await pngBlob(c,code)
     checks.output=pngLink(new Uint8Array(await out.arrayBuffer()))===code&&await read(out)
    }else checks.output=false
    const temp=makeCanvas(q.size,q.size)
    const crop=temp.getContext('2d')
    crop.translate(q.size,0);crop.rotate(Math.PI/2)
    crop.drawImage(c,q.x,q.y,q.size,q.size,0,0,q.size,q.size)
    checks.rotated=scanPixels(temp)===code
    for(const w of [1800,1440,1280,1080]){
     const scaled=makeCanvas(w,Math.round(w*q.h/q.w))
     const sc=scaled.getContext('2d')
     sc.imageSmoothingQuality='high'
     sc.drawImage(c,0,0,w,scaled.height)
     for(const type of ['jpeg','webp']){
      const file=await new Promise(done=>scaled.toBlob(done,'image/'+type,.84))
      if(name==='actual'&&w===1440&&type==='jpeg')resized=await new Promise(resolve=>{
       const read=new FileReader()
       read.onload=()=>resolve(read.result.split(',')[1])
       read.readAsDataURL(file)
      })
      checks[type+w]=file?.type==='image/'+type?await read(file):'unavailable'
     }
    }
    rows.push(checks)
   }
   const blocked={
    empty:await whenRejected(()=>importImage(new Blob([]))),
    size:await whenRejected(()=>importImage(new Blob([new Uint8Array(20*1024*1024+1)]))),
    unsupported:await whenRejected(()=>importImage(new Blob(['A text file'],{type:'image/png'}))),
    tiny:await whenRejected(()=>importImage(new Blob([Uint8Array.of(137,80,78,71,13,10,26,10)]))),
    invalid:await whenRejected(()=>pngBlob(makeCanvas(24,24),ordinary))
   }
   return {rows,blocked,resized}
  },{actual,boundary,ordinary,image:ref.toString('base64')})
  console.log(engine.name(),JSON.stringify({rows:result.rows,blocked:result.blocked}))
  if(engine===chromium&&process.argv.includes('--fixture')){
   mkdirSync('.work/league',{recursive:true})
   writeFileSync('.work/league/dense1440.jpg',Buffer.from(result.resized,'base64'))
   writeFileSync('.work/league/dense1440.json',JSON.stringify({name:card.name,id:openCard(actual).id}))
  }
  for(const row of result.rows){
   for(const k of ['native','stripped','output','rotated','jpeg1800','jpeg1440','jpeg1280'])assert.equal(row[k],true,engine.name()+' '+row.name+' '+k)
   for(const w of [1800,1440,1280,1080]){
    assert.equal(row['jpeg'+w],true)
    if(row['webp'+w]!=='unavailable')assert.equal(row['webp'+w],true)
   }
  }
  assert.ok(Object.values(result.blocked).every(Boolean))
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
