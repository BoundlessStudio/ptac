import * as T from 'three'
import {createGarden,coord} from '../garden.js'
import {skyKey} from '../weather.js'
import {buildMatch} from './match.js'
import {loaners,fixedParty} from './design.js'
import {surface,materials,face,rect,disk,ink,paper,teal,gold,text,grad} from './art.js'
import {cardId} from './codec.js'

let renderer=null,last=null
function capture(b){
 const w=1360,h=850
 if(!renderer||renderer.getContext().isContextLost()){
  renderer?.dispose()
  renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'})
  renderer.setSize(w,h,false)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
 }
 const overcast=['Rain','Thunder','Snow'].includes(b.weather)
 const scene=new T.Scene(),size=14
 const eye=new T.OrthographicCamera(-size/2,size/2,size*h/w/2,-size*h/w/2,.1,120)
 const sun=new T.DirectionalLight(b.night?0xabbfff:b.weather==='Sun'?0xffde9f:0xfff5e1,b.night?1.38:overcast?1.32:2.17)
 const fill=new T.HemisphereLight(b.night?0xb2baff:overcast?0xcbe3ff:0xfffbf5,0xa4a8e7,b.night?1.3:1.68)
 sun.position.set(-6,10,4);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10})
 sun.shadow.mapSize.set(1536,1536);sun.shadow.bias=-.00036;sun.shadow.normalBias=.014
 scene.add(sun,fill)
 const garden=createGarden(scene,b)
 try{
  const high=Math.max(...b.tiles.map(t=>coord(b,t).y))
  eye.position.set(-8,19,23)
  eye.lookAt(0,high*.55+.36,0)
  eye.updateMatrixWorld()
  garden.animate(1.12)
  renderer.render(scene,eye)
  const frame=surface(w,h)
  frame.drawImage(renderer.domElement,0,0)
  return {canvas:frame.canvas,point:i=>{
   const p=coord(b,b.tiles[i],.18).project(eye)
   return [Math.round((p.x+1)*w/2),Math.round((1-p.y)*h/2)]
  }}
 }finally{garden.dispose();sun.shadow.dispose();renderer.renderLists.dispose()}
}
// Use the same landscape and actual placement as a match, with compact,
// numbered markers instead of an animated line-up hiding the terrain.
export async function previewField(c,choice=null){
 const key=cardId(c)+'/'+(choice?JSON.stringify(choice):'')
 if(last?.key===key)return last.canvas
 const b=buildMatch(c,choice||loaners())
 const a=await materials(skyKey(b))
 const {canvas,point}=capture(b)
 const ctx=surface(canvas.width,canvas.height)
 ctx.drawImage(a.sky,0,0,canvas.width,canvas.height)
 ctx.drawImage(canvas,0,0)
 if(b.night||['Rain','Thunder'].includes(b.weather))rect(ctx,0,0,canvas.width,canvas.height,0,b.night?'#0f19565e':'#162d5529')
 rect(ctx,0,0,canvas.width,canvas.height,0,grad(ctx,0,0,0,canvas.height,['#00162f18','#16385500','#00132735']))
 const marker=(i,tag,color,mon)=>{
  const [x,y]=point(i)
  disk(ctx,x,y,15,ink,color,5)
  rect(ctx,x-3,y-36,6,29,3,color)
  const r=mon?37:30
  if(mon)face(ctx,a,mon,x,y-56,r,color)
  else{
   disk(ctx,x,y-56,r,ink,color,5)
   text(ctx,tag,x,y-44,35,color,54,'center')
  }
 }
 if(b.goal!=null)marker(b.goal,'★',gold)
 for(const v of b.units){
  if(v.reserve||!v.hp)continue
  const visible=v.npc||(v.side?!c.blind:!c.blind&&(choice||fixedParty(c)))
  marker(v.i,v.npc?'★':String(v.index+1),v.npc?paper:v.side?'#ff9e85':teal,visible?v:null)
 }
 last={key,canvas:ctx.canvas}
 return ctx.canvas
}
