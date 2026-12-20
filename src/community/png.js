import qrcode from 'qrcode-generator'
import jsQR from 'jsqr'
import {crc32,prefix,maxUrl,decodeCard} from './codec.js'
import {requireRule} from './design.js'

const signature=[137,80,78,71,13,10,26,10],keyword='ptac.challenge'
const text=new TextEncoder(),decode=b=>new TextDecoder('utf-8',{fatal:true}).decode(b)
const starts=(b,key,i=0)=>key.every((v,j)=>b[i+j]===v)
const isPng=b=>starts(b,signature)
const read32=(b,i)=>new DataView(b.buffer,b.byteOffset,b.byteLength).getUint32(i)
const maxImage=20*1024*1024
const dimensions=(w,h)=>requireRule(w>0&&h>0&&w<=8192&&h<=8192&&w*h<=24000000,'Image exceeds the supported dimensions.')
function parsePng(b){
 requireRule(isPng(b)&&b.length<=maxImage)
 let pos=8,links=[],image=false,header=false
 while(pos+12<=b.length){
  const size=read32(b,pos),end=pos+8+size
  requireRule(end+4<=b.length&&read32(b,end)===crc32(b.subarray(pos+4,end)),'This PNG is incomplete or damaged.')
  const type=String.fromCharCode(...b.subarray(pos+4,pos+8))
  if(!header||type==='IHDR'){
   requireRule(!header&&type==='IHDR'&&size===13)
   dimensions(read32(b,pos+8),read32(b,pos+12));header=true
  }
  if(type==='IDAT')image=true
  if(type==='tEXt'&&starts(b,text.encode(keyword+'\0'),pos+8)){
   requireRule(size<=maxUrl+keyword.length+1)
   links.push(decode(b.subarray(pos+9+keyword.length,end)))
  }
  if(type==='IEND'){
   requireRule(!size&&image&&header&&end+4===b.length)
   requireRule(links.length<=1,'Conflicting challenge information in this PNG.')
   return {at:pos,link:links[0]}
  }
  pos=end+4
 }
 throw Error('This PNG is incomplete.')
}
export const pngLink=b=>parsePng(b).link
export function embed(b,link){
 decodeCard(link)
 const {at,link:old}=parsePng(b)
 requireRule(old===undefined,'A challenge is already embedded in this image.')
 const payload=text.encode('tEXt'+keyword+'\0'+link)
 const result=new Uint8Array(b.length+payload.length+8),view=new DataView(result.buffer)
 result.set(b.subarray(0,at))
 view.setUint32(at,payload.length-4);result.set(payload,at+4)
 view.setUint32(at+4+payload.length,crc32(payload))
 result.set(b.subarray(at),at+payload.length+8)
 return result
}
export const qrBox={x:1172,y:212,size:564,w:1800,h:1120}
export function drawQR(ctx,link,x,y,size){
 requireRule(link.length<=maxUrl)
 const q=qrcode(0,'M')
 q.addData(link,'Byte');q.make()
 const n=q.getModuleCount()
 ctx.fillStyle='#fff';ctx.fillRect(x,y,size,size)
 const step=Math.floor(size/(n+8))
 const padding=Math.round((size-n*step)/2)
 requireRule(step>=3,'This QR is too large for the card.')
 ctx.fillStyle='#09121e'
 for(let row=0;row<n;row++)for(let col=0;col<n;col++)if(q.isDark(row,col))
  ctx.fillRect(x+padding+col*step,y+padding+row*step,step,step)
 return n
}
const qr=(pixels,w,h)=>jsQR(pixels,w,h,{inversionAttempts:'dontInvert'})?.data
export function scanPixels(image){
 const W=image.videoWidth||image.naturalWidth||image.width,H=image.videoHeight||image.naturalHeight||image.height
 if(!W||!H)return
 const canvas=document.createElement('canvas')
 const context=canvas.getContext('2d',{willReadFrequently:true})
 function area(x,y,w,h,long,restore=false){
  const f=restore?long/Math.max(w,h):Math.min(1,long/Math.max(w,h))
  canvas.width=Math.round(w*f);canvas.height=Math.round(h*f)
  if(canvas.width<64||canvas.height<64)return
  context.fillStyle='white';context.fillRect(0,0,canvas.width,canvas.height)
  context.drawImage(image,x,y,w,h,0,0,canvas.width,canvas.height)
  const pixels=context.getImageData(0,0,canvas.width,canvas.height)
  return qr(pixels.data,pixels.width,pixels.height)
 }
 const b=qrBox
 if(Math.abs(W/H-b.w/b.h)<.03){
  const fast=area(b.x*W/b.w,b.y*H/b.h,b.size*W/b.w,b.size*H/b.h,940)
  if(fast)return fast
  // A resized 1,800 px card can turn a three-pixel module into alternating
  // two- and three-pixel bars. Retry just the known square at export scale.
  if(W!==b.w||H!==b.h){
   const rebuilt=area(b.x*W/b.w,b.y*H/b.h,b.size*W/b.w,b.size*H/b.h,b.size,true)
   if(rebuilt)return rebuilt
  }
 }
 if(image.videoWidth)return area(0,0,W,H,800)
 // Search full screenshots as well as an isolated or resized card.
 return area(0,0,W,H,2200)||area(W*.5,0,W*.5,H,1600)||area(0,0,W,H,1010)
}
export function reconcile(metadata,qrValue){
 if(metadata!=null&&qrValue!=null)requireRule(metadata===qrValue,'The QR and embedded challenge disagree. Ask for the original file.')
 const link=metadata??qrValue
 requireRule(typeof link==='string'&&link.startsWith(prefix),'No Challenge Card found. Try the original PNG, a clearer QR or a challenge link.')
 decodeCard(link)
 return link
}
function checkPhoto(b){
 if(starts(b,[0xff,0xd8,0xff])){
  for(let i=2;i+10<b.length;){
   requireRule(b[i]===255)
   const tag=b[i+1]
   if(tag===255){i++;continue}
   const n=b[i+2]*256+b[i+3]
   requireRule(n>=2&&i+n+2<=b.length)
   if([192,193,194].includes(tag)){dimensions(b[i+7]*256+b[i+8],b[i+5]*256+b[i+6]);return 'image/jpeg'}
   i+=n+2
  }
 }
 if(b.length>=30&&starts(b,text.encode('RIFF'))&&starts(b,text.encode('WEBP'),8)){
  const view=new DataView(b.buffer,b.byteOffset,b.byteLength)
  const type=decode(b.slice(12,16))
  if(type==='VP8X')dimensions((view.getUint32(24,true)&0xffffff)+1,(view.getUint32(27,true)&0xffffff)+1)
  else if(type==='VP8 ')dimensions(view.getUint16(26,true)&0x3fff,view.getUint16(28,true)&0x3fff)
  else if(type==='VP8L'){const n=view.getUint32(21,true);dimensions((n&0x3fff)+1,((n>>>14)&0x3fff)+1)}
  else throw Error('Unsupported WebP image.')
  return 'image/webp'
 }
 throw Error('Choose a PNG, JPEG or WebP with a readable Challenge Card QR.')
}
export async function importImage(blob){
 requireRule(blob?.size>0&&blob.size<=maxImage,'Choose an image under 20 MiB.')
 const bytes=new Uint8Array(await blob.arrayBuffer())
 const png=isPng(bytes),metadata=png?pngLink(bytes):undefined
 const type=png?'image/png':checkPhoto(bytes)
 const url=URL.createObjectURL(new Blob([bytes],{type}))
 const image=new Image()
 try{
  image.src=url
  await image.decode()
  dimensions(image.naturalWidth,image.naturalHeight)
  return reconcile(metadata,scanPixels(image))
 }finally{URL.revokeObjectURL(url)}
}
export async function pngBlob(canvas,link){
 const file=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('PNG export failed.')),'image/png'))
 if(!link)return file
 requireRule(scanPixels(canvas)===link,'QR verification failed. Try shortening the challenge. No file was exported.')
 return new Blob([embed(new Uint8Array(await file.arrayBuffer()),link)],{type:'image/png'})
}
export function download(blob,name){
 const a=document.createElement('a'),url=URL.createObjectURL(blob)
 a.href=url;a.download=name+'.png';document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),45000)
}
