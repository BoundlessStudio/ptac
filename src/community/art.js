import {medal} from '../badges.js'
import {artPath} from '../art-path.js'
import {fieldSkies} from '../kanto/field-sites.js'
import {paints} from './design.js'

export const ink='#0a2134',paper='#fff5da',gold='#ffda85',teal='#8cedde',mist='#c6dae8'
const images=new Map()
async function image(key,url){
 if(!images.has(key)){
  const pic=new Image()
  pic.src=url
  images.set(key,pic.decode().then(()=>pic).catch(()=>{images.delete(key);throw Error('Could not load the card art. Please retry.')}))
 }
 return images.get(key)
}
export function plate(file){
 const offline=typeof __PLATES__==='undefined'?null:__PLATES__
 return image(file,offline&&location.protocol==='file:'?'data:image/webp;base64,'+offline[file]:artPath(file))
}
export async function materials(background,badges=[]){
 const [cast,faces,shiny,sky,medals]=await Promise.all([
  plate('cast.webp'),plate('faces.webp'),plate('shiny.webp'),plate((fieldSkies.includes(background)?background:'sky-'+background)+'.webp'),
  Promise.all(badges.map(i=>image('medal'+i,'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(medal(i,192).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '))))),
  document.fonts.load('800 28px Nunito'),document.fonts.load('600 36px Lora'),document.fonts.load('700 35px Cinzel')
 ])
 return {cast,faces,shiny,sky,medals}
}
export function surface(w,h){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 return c.getContext('2d')
}
export function grad(ctx,x,y,x2,y2,stops){
 const g=ctx.createLinearGradient(x,y,x2,y2)
 stops.forEach((col,i)=>g.addColorStop(i/(stops.length-1),col))
 return g
}
export function rect(ctx,x,y,w,h,r,color,stroke,lineWidth=2){
 ctx.beginPath();ctx.roundRect(x,y,w,h,r)
 if(color){ctx.fillStyle=color;ctx.fill()}
 if(stroke){ctx.lineWidth=lineWidth;ctx.strokeStyle=stroke;ctx.stroke()}
}
export function disk(ctx,x,y,r,color,stroke,lineWidth=2){
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2)
 if(color){ctx.fillStyle=color;ctx.fill()}
 if(stroke){ctx.lineWidth=lineWidth;ctx.strokeStyle=stroke;ctx.stroke()}
}
export function text(ctx,value,x,y,size=28,color=paper,max=1500,align='left',font='Nunito'){
 ctx.save()
 ctx.textAlign=align
 ctx.font=(font==='Lora'?600:font==='Cinzel'?700:800)+' '+size+'px '+font+',sans-serif'
 ctx.fillStyle=color;ctx.fillText(String(value),x,y,max)
 ctx.restore()
}
export function rule(ctx,x,y,w,color='#a2d6f144'){rect(ctx,x,y,w,2,0,color)}
export function portrait(ctx,assets,id,x,y,sz){
 const pic=assets.cast,w=pic.width/6,h=pic.height/4
 ctx.drawImage(pic,w*(id%6),h*Math.floor(id/6),w,h,x,y,sz,sz)
}
export function face(ctx,art,mon,x,y,r,stroke=gold){
 const id=mon.id-1
 const pic=mon.luminous?art.shiny:art.faces,w=pic.width/13,h=pic.height/12
 disk(ctx,x,y,r+4,ink,mon.luminous?'#fff0a1':stroke,3.5)
 ctx.save()
 disk(ctx,x,y,r,'#275372');ctx.clip()
 ctx.drawImage(pic,w*(id%13)+1,h*Math.floor(id/13)+1,w-2,h-2,x-r,y-r,r*2,r*2)
 ctx.restore()
 if(mon.luminous){
  disk(ctx,x+r*.72,y-r*.64,r*.25,ink,gold)
  text(ctx,'✦',x+r*.72,y-r*.50,r*.42,gold,r*.43,'center')
 }
}
export function flare(ctx,x,y,r,c=gold){
 ctx.save();ctx.translate(x,y);ctx.scale(r,r)
 const shape=new Path2D('M0 -1 Q.08 -.08 .78 0 Q.08 .08 0 1 Q-.08 .08 -.78 0 Q-.08 -.08 0 -1Z')
 ctx.fillStyle=c;ctx.fill(shape);ctx.restore()
}
const dies={Crest:'M0 -48L42 -31V0Q37 32 0 49Q-37 32 -42 0V-31Z',Diamond:'M0 -49L46 0L0 49L-46 0Z',
 Star:'M0 -49L15 -19L48 -14L25 9L31 44L0 28L-31 44L-25 9L-48 -14L-15 -19Z',
 Coin:'M0 -45a45 45 0 1 0 .1 0Z',Bloom:'M0 -31C-20 -66 -57 -29 -32 -11C-66 4 -38 51 -15 27C-8 58 30 52 24 22C64 22 48 -23 28 -18C43 -47 6 -58 0 -31Z',
 Bolt:'M-7 -46H37L10 -9H40L-28 48L-9 6H-41Z'}
const marks={Bolt:'M-3 -21H17L2 -4H16L-12 19L-4 1H-18Z',Leaf:'M-12 14Q-29 -13 20 -20Q27 21 -9 17L13 -12Z',
 Wave:'M-26 5Q-15 -4 -1 -3Q17 -4 6 -18Q28 -11 21 8Q10 24 -8 13Q-17 7 -26 11Z',
 Flame:'M-1 -22Q21 -5 17 10Q0 30 -16 12Q-24 0 -12 -14Q-14 -4 -6 1Q0 -5 -1 -22Z',
 Crown:'M-22 -14L-10 1L0 -19L11 1L22 -14L16 14H-16Z',
 Moon:'M10 -20A21 21 0 1 0 19 14Q-11 14 10 -20Z',
 Peak:'M-26 13L-10 -17L0 -4L9 -21L25 13Z',
 Sun:'M0 -22L7 -12L21 -14L15 -2L23 9L9 10L1 22L-7 12L-21 14L-15 2L-23 -9L-9 -10Z',
 Star:'M0 -24L7 -9L23 -7L11 5L14 21L0 13L-14 21L-11 5L-23 -7L-7 -9Z'}
export function drawBadge(ctx,b,x,y,size){
 ctx.save();ctx.translate(x,y);ctx.scale(size/108,size/108)
 const path=new Path2D(dies[b.shape]),mark=new Path2D(marks[b.symbol])
 ctx.lineJoin='round';ctx.lineWidth=10;ctx.strokeStyle=ink;ctx.stroke(path)
 ctx.strokeStyle=grad(ctx,0,-46,0,47,[paints[b.border],'#fff7cf',paints[b.border],'#b4793d',paints[b.border]])
 ctx.lineWidth=7;ctx.stroke(path)
 ctx.fillStyle=grad(ctx,-28,-36,30,44,['#bbfbff',paints[b.color],paints[b.color],ink]);ctx.fill(path)
 ctx.save();ctx.clip(path)
 ctx.beginPath();ctx.moveTo(-60,-49);ctx.lineTo(53,-49);ctx.lineTo(-60,29);ctx.fillStyle='#ffffff39';ctx.fill()
 ctx.restore()
 ctx.strokeStyle=ink;ctx.lineWidth=4;ctx.stroke(mark)
 ctx.fillStyle=grad(ctx,-9,-14,7,15,['#fffce6',paints[b.gem],paints[b.gem]])
 ctx.fill(mark);flare(ctx,-15,-23,7,'#fff');ctx.restore()
}
export function enamel(b,n=96){
 const ctx=surface(n,n);drawBadge(ctx,b,n/2,n/2,n*.96)
 return ctx.canvas.toDataURL()
}
export function foil(ctx,w,h,finish){
 if(finish==='Satin')return
 ctx.save()
 ctx.globalCompositeOperation='screen'
 ctx.globalAlpha=finish==='Foil'?.12:.20
 ctx.fillStyle=grad(ctx,0,h*.8,w,0,finish==='Foil'?['#061b29','#91702d','#07152b','#f9d45c','#061b29']:['#329bfa','#b847ca','#ffdb81','#28fad9','#0a2b65','#d87ff6'])
 ctx.fillRect(0,0,w,h)
 for(let i=-7;i<18;i++){
  const x=i*107
  ctx.beginPath();ctx.moveTo(x,h);ctx.lineTo(x+570,0);ctx.lineTo(x+576,0);ctx.lineTo(x+2,h)
  ctx.fillStyle='#ffda8580';ctx.fill()
 }
 ctx.restore()
}
export function frame(ctx,border='Gold'){
 const {width:w,height:h}=ctx.canvas
 const color=paints[border]
 rect(ctx,17,17,w-34,h-34,34,null,grad(ctx,0,0,w,h,[color,paper,color,'#fff3ce',color]),5)
 rect(ctx,27,27,w-54,h-54,26,null,'#ffedc454',1.6)
}
