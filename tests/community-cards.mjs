import {build} from 'esbuild'
import {preview} from '../tools/server.mjs'
import {postgame} from './kanto-fixtures.mjs'
import {newChallenge,loaners,applyFormat,fromTemplate} from '../src/community/design.js'
import {encodeCard,cardId} from '../src/community/codec.js'
import {newBook,startAttempt,finishAttempt} from '../src/community/records.js'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'

const out='.work/league'
mkdirSync(out,{recursive:true})
const host=await preview()
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
try{
 const errors=[]
 const page=await browser.newPage({viewport:{width:1920,height:1312}})
 page.on('pageerror',e=>errors.push(e.message))
 const result=await build({stdin:{contents:`export * from './src/community/cards.js';export * from './src/community/png.js';export * from './src/community/field-preview.js'`,resolveDir:process.cwd()},format:'iife',globalName:'Club',bundle:true,write:false})
 await page.route('**/cards-test',r=>r.fulfill({contentType:'text/html',body:'<!DOCTYPE html><meta charset="utf-8"><link rel="stylesheet" href="assets/game.css"><style>body{background:#111a2e}</style><main style="margin:75px auto;width:1800px"></main>'}))
 await page.goto('http://127.0.0.1:'+host.address().port+'/cards-test')
 await page.addScriptTag({content:result.outputFiles[0].text})
 const c=postgame(),p=newBook()
 c.trainer.name='Jules 光';c.box=loaners([25,6,9,3,94,143]);c.order=[0,1,2,3,4,5];c.box[3].luminous=true
 c.tower=11;c.wins=87;c.losses=7
 p.seconds=43706;Object.assign(p.profile,{portrait:14,ribbon:'Champion',title:'Kanto Champion',finish:'Foil'})
 const card=applyFormat(newChallenge(c,5),'Gym')
 card.name='Coral Coast Gym';card.author='Jules 光';card.specialty='Water';card.team=loaners([121,9,55,130,131,134]);card.strategy='Combination'
 card.map=fromTemplate(41);card.badge.name='Tidepool';card.badge.symbol='Wave';card.badge.gem='Sapphire'
 const link=encodeCard(card)
 const resultData={turns:31,team:c.box.map(m=>({...m,hp:91,max:171})),enemy:card.team.map(m=>({...m,hp:0,max:180})),effective:9,combos:4,outcome:'win',round:6,mvp:{...c.box[0],kos:2,damage:303}}
 startAttempt(p,card,{key:'demo',tape:[]});finishAttempt(p,card,'demo',resultData)
 assert.ok(p.records[cardId(card)].badge)
 const other=encodeCard({...card,revision:2})
 const prior=readFileSync(new URL('./fixtures/v1-card.txt',import.meta.url),'utf8').trim()
 const read=await page.evaluate(async({c,p,card,link,resultData,other,prior})=>{
  const {trainerPNG,challengePNG,resultPNG,pngBlob,pngLink,importImage,scanPixels,embed}=Club
  const images={}
  const png=async canvas=>new Promise(ok=>canvas.toBlob(ok))
  const bytes=async blob=>new Uint8Array(await blob.arrayBuffer())
  const put=async(k,canvas,url)=>{
   const blob=await pngBlob(canvas,url)
   images[k]=await new Promise(resolve=>{const f=new FileReader();f.onload=()=>resolve(f.result.split(',')[1]);f.readAsDataURL(blob)})
   return blob
  }
  const trainer=await trainerPNG(c,p)
  const profile=await put('trainer',trainer)
  const words=[],art=CanvasRenderingContext2D.prototype,draw=art.fillText
  let qr
  try{
   art.fillText=function(label,...args){words.push(String(label));return draw.call(this,label,...args)}
   qr=await challengePNG(card,link)
   await resultPNG(card,{...resultData,turns:1,round:1,effective:1,combos:1,mvp:{...resultData.mvp,kos:1}},c.trainer.name,true)
  }finally{art.fillText=draw}
  const challenge=await put('card',qr,link)
  document.querySelector('main').append(qr)
  const win=await resultPNG(card,resultData,c.trainer.name,true)
  await put('win',win)
  const back=await resultPNG(card,resultData,c.trainer.name,true,other)
  await put('reciprocal',back,other)
  const blind=await challengePNG({...card,format:'Duel',blind:true},null)
  await put('blind',blind)
  const bare=await png(qr)
  const conflict=new Blob([embed(await bytes(bare),other)],{type:'image/png'})
  const checks={}
  const reject=async f=>{try{await f();return false}catch{return true}}
  const old=document.createElement('canvas')
  old.width=old.height=564
  Club.drawQR(old.getContext('2d'),prior,0,0,564)
  const earlier=await png(old)
  const reason=e=>/Unsupported Challenge Card version.*new card/.test(e.message)
  checks.printedEdition=words.some(t=>/^Edition 1\s+•\s+[0-9A-F]{8}$/.test(t))
  checks.singularResult=['1 turn','1 knockout','1 super-effective hit','1 coordinated hit'].every(s=>words.some(t=>t.split('·').some(part=>part.trim()===s)))
  checks.oldQR=scanPixels(old)===prior&&await importImage(earlier).then(()=>false,reason)
  checks.oldMetadata=await bytes(earlier).then(v=>embed(v,prior)).then(()=>false,reason)
  checks.oldConflict=await reject(async()=>importImage(new Blob([embed(await bytes(earlier),link)])))
  checks.pure=!pngLink(await bytes(profile))&&!scanPixels(trainer)
  checks.original=await importImage(challenge)===link
  checks.qr=await importImage(bare)===link
  checks.back=await importImage(await png(back))===other
  checks.false=await reject(()=>importImage(profile))
  checks.conflict=await reject(()=>importImage(conflict))
  checks.damaged=await reject(()=>importImage(challenge.slice(0,challenge.size-16)))
  checks.svg=await reject(()=>importImage(new Blob(['<svg/>'],{type:'image/png'})))
  for(const w of [1600,1350,1280]){
   const temp=document.createElement('canvas')
   temp.width=w;temp.height=Math.round(w*qr.height/qr.width)
   temp.getContext('2d').drawImage(qr,0,0,w,temp.height)
   checks['resize'+w]=scanPixels(temp)===link
   const jpg=await new Promise(ok=>temp.toBlob(ok,'image/jpeg',.85))
   checks['jpeg'+w]=await importImage(jpg).then(k=>k===link,()=>false)
  }
  return {images,checks}
 },{c,p,card,link,resultData,other,prior})
 for(const [name,data] of Object.entries(read.images))writeFileSync(out+'/'+name+'.png',Buffer.from(data,'base64'))
 const shot=await page.screenshot({path:out+'/screenshot.png'})
 const actual=await page.evaluate(async b=>Club.importImage(new Blob([Uint8Array.from(atob(b),c=>c.charCodeAt(0))])),shot.toString('base64'))
 console.log('Card tests',read.checks,'QR screenshot',actual===link)
 assert.equal(actual,link)
 assert.deepEqual(Object.entries(read.checks).filter(([,v])=>!v),[])
 assert.deepEqual(errors,[])
}finally{await browser.close();host.close()}
