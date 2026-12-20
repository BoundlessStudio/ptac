// Photograph the in-game cover art at album size with the shipped fonts.
// No network, new illustration or remaster of the audio is involved.
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {coverArt} from '../src/music/covers.js'
const root=fileURLToPath(new URL('../',import.meta.url))

export async function sleeves(entries,folder=resolve(root,'.work/kanto/sleeves')){
 mkdirSync(folder,{recursive:true})
 const html=resolve(folder,'print.html')
 writeFileSync(html,`<!doctype html><html lang="en"><meta charset="utf-8">
 <title>Pokémon Tactics · Album covers</title><base href="${pathToFileURL(root).href}">
 <style>
 @font-face{font-family:Cinzel;src:url('assets/cinzel700.woff2');font-weight:700}
 @font-face{font-family:Lora;src:url('assets/lora600.woff2');font-weight:600}
 @font-face{font-family:Sans;src:url('assets/nunito-sans800.woff2');font-weight:800}
 body{margin:0;background:#11263e}canvas{display:block}
 </style><body><canvas width="960" height="960"></canvas></body></html>`)
 const browser=await chromium.launch({channel:process.env.BROWSER||'chrome'})
 const out={}
 try{
  const page=await browser.newPage({viewport:{width:960,height:960},offline:true})
  await page.goto(pathToFileURL(html).href)
  await page.evaluate(async()=>{
   const loaded=new Map()
   const image=async(name)=>{
    if(!loaded.has(name)){
     const el=new Image()
     el.src='assets/'+name
     await el.decode()
     loaded.set(name,el)
    }
    return loaded.get(name)
   }
   await Promise.all(['600 66px Lora','700 53px Cinzel','800 26px Sans'].map(s=>document.fonts.load(s)))
   const faces=await image('faces.webp'),crest=await image('crest.svg')
   const c=document.querySelector('canvas').getContext('2d')
   c.imageSmoothingQuality='high'
   window.pressSleeve=async({title,number,art,no,x,y,night})=>{
    const bg=await image(art+'.webp')
    const w=bg.naturalWidth,h=bg.naturalHeight
    const side=Math.min(w,h)*(night?.52:1)
    const edge=(v,t)=>Math.max(0,Math.min(v-side,t*v/100-side/2))
    c.drawImage(bg,edge(w,x),edge(h,y),side,side,0,0,960,960)
    c.save()
    if(night){
     const blue=c.createLinearGradient(90,128,730,710)
     blue.addColorStop(0,'#121451aa');blue.addColorStop(.56,'#0a285e99');blue.addColorStop(1,'#221854bd')
     c.fillStyle=blue;c.fillRect(0,0,960,960)
    }
    const shade=c.createLinearGradient(0,0,0,960)
    for(const [k,col] of [[0,'#051629f8'],[.18,'#071b3284'],[.32,'#0d1f3e05'],[.6,'#10244546'],[.76,'#071a34e8'],[1,'#061726']])shade.addColorStop(k,col)
    c.fillStyle=shade;c.fillRect(0,0,960,960)
    c.textAlign='center';c.textBaseline='middle';c.shadowColor='#041421';c.shadowBlur=10
    const text=(s,y,font,space,color,max=829)=>{
     c.letterSpacing=space+'px';c.font=font;c.fillStyle=color;c.fillText(s,480,y,max)
    }
    c.strokeStyle='#ffdb8abe';c.lineWidth=2;c.strokeRect(25,25,910,910)
    text('Pokémon Tactics',102,'700 55px Cinzel',4,'#ffecb8')
    text('THE KANTO JOURNEY',161,'800 25px Sans',8,'#ffedce')
    const circle=r=>{c.beginPath();c.arc(480,457,r,0,2*Math.PI)}
    c.fillStyle='#081426';circle(223);c.shadowBlur=43;c.shadowOffsetY=22;c.fill()
    c.shadowBlur=c.shadowOffsetY=0
    const rim=c.createLinearGradient(245,237,706,615)
    for(const [t,v] of [[0,'#d3a756'],[.25,'#ffe2aa'],[.37,'#fffac6'],[.54,'#c68831'],[.83,'#ffd683'],[1,'#a96e21']])rim.addColorStop(t,v)
    c.strokeStyle=rim;c.lineWidth=6;c.stroke()
    c.save()
    c.setLineDash([1.5,5.5]);circle(211);c.lineWidth=9;c.stroke()
    c.restore()
    circle(196);c.lineWidth=4;c.stroke()
    c.save();circle(192);c.clip()
    const sw=faces.naturalWidth/13,sh=faces.naturalHeight/12
    c.drawImage(faces,(no-1)%13*sw,Math.floor((no-1)/13)*sh,sw,sh,288,265,384,384)
    c.restore()
    c.drawImage(crest,440,638,80,80)
    c.shadowBlur=12;c.shadowOffsetY=3
    text(title,780,'600 68px Lora',-.8,'#fff8dd')
    text('TRACK  '+String(number).padStart(2,'0')+'   /   35',870,'800 25px Sans',4,'#ffdb86')
    c.fillRect(145,869,157,2);c.fillRect(658,869,157,2)
    c.restore()
   }
  })
  for(const [index,[key,title]] of entries.entries()){
   await page.evaluate(options=>window.pressSleeve(options),{...coverArt(key),number:index+1,title})
   out[key]=await page.screenshot({type:'jpeg',quality:92,path:resolve(folder,key+'.jpg')})
  }
 }finally{await browser.close()}
 return out
}
