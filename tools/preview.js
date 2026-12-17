import * as T from 'three'
import {modelFor,releaseModels} from '../src/models.js'
const w=340,h=314
const canvas=document.createElement('canvas')
canvas.width=w*4;canvas.height=h*3;document.body.append(canvas)
document.body.style='margin:0'
const ctx=canvas.getContext('2d')
const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
r.setSize(w,h)
const scene=new T.Scene()
const c=new T.OrthographicCamera(-.94,.94,.86,-.86,.05,100)
scene.add(new T.HemisphereLight(0xfff9f1,0xa8b2ec,1.9))
const key=new T.DirectionalLight(0xfff5de,2.2);key.position.set(-4,7,4);scene.add(key)
const back=new T.DirectionalLight(0xa7ccff,1.35);back.position.set(3,3,-5);scene.add(back)
async function draw(ids,angle=-.45,pitch=.12,clip='idle',t=.12,small=false){
 ctx.fillStyle='#86abb4';ctx.fillRect(0,0,canvas.width,canvas.height)
 const sums=[]
 for(let [j,id] of ids.entries()){
  const x=(j%4)*w,y=Math.floor(j/4)*h
  ctx.fillStyle=j%2?'#7e9fa6':'#afcbd4';ctx.fillRect(x,y,w,h)
  try{
   const a=await modelFor(id,{size:1.37,center:1})
   const {root,body,dim,actions}=a
   scene.add(root)
   root.rotation.y=-angle
   c.position.set(0,a.height/2+Math.sin(pitch)*6,Math.cos(pitch)*6)
   c.lookAt(0,a.height*.5,0)
   a.play(clip,1,true,0);a.update(t)
   r.render(scene,c)
   ctx.drawImage(r.domElement,x,y)
   ctx.fillStyle='#123';ctx.font='bold 17px Arial';ctx.fillText('#'+id,x+8,y+23)
   sums.push([id,dim.toArray().map(v=>v.toFixed(2)).join(','),Object.keys(actions).length])
   a.dispose()
  }catch(e){console.error(id,e);sums.push([id,'error'])}
 }
 releaseModels()
 return sums
}
window.draw=draw
