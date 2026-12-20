// Browser-only checks against the same materials, skeletons and playback
// used by the field. Keep thumb sheets out of the downloaded game.
import * as T from 'three'
import {modelFor,releaseModels} from '../src/models.js'
import {fieldSetup} from '../src/framing.js'
import {eatBerry} from '../src/pose-fx.js'
import {species} from '../src/roster.js'

const n=160
const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
renderer.setSize(n,n)
const scene=new T.Scene()
const camera=new T.OrthographicCamera(-1,1,1,-1,.01,60)
const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
canvas.width=canvas.height=n
const panel=document.createElement('canvas'),sheet=panel.getContext('2d')
scene.add(new T.HemisphereLight(0xfffbf5,0xa4a8e7,1.67))
for(const [color,energy,x,y,z]of [[0xfff5e1,2.17,-6,10,4],[0xaaccff,.85,5,4,-7]]){
 const light=new T.DirectionalLight(color,energy);light.position.set(x,y,z);scene.add(light)
}
const draw=()=>{
 renderer.render(scene,camera)
 ctx.clearRect(0,0,n,n)
 ctx.drawImage(renderer.domElement,0,0)
 return ctx.getImageData(0,0,n,n).data
}
function view(a,angle,frame){
 const middle=a.height*.5
 camera.top=camera.right=frame;camera.left=camera.bottom=-frame;camera.updateProjectionMatrix()
 camera.position.set(Math.sin(angle)*8,middle+3.9,Math.cos(angle)*8)
 camera.lookAt(0,middle,0)
}
// A large wing, tail or leap can leave the resting portrait's bounds.
// Only widen the test camera, never translate the actor or hide drift.
function fullView(a,angle,span,name,item){
 for(let zoom=1;zoom<2.5;zoom*=1.24){
  view(a,angle,span*zoom)
  const pixels=draw()
  if(item){
   const p=item.clone().project(camera)
   if(Math.max(Math.abs(p.x),Math.abs(p.y))>.84)continue
  }
  const solid=(x,y)=>pixels[(y*n+x)*4+3]>40
  let cropped=false
  for(let i=0;i<n;i++)if(solid(0,i)||solid(n-1,i)||solid(i,0)||solid(i,n-1)){cropped=true;break}
  if(!cropped)return pixels
 }
 throw Error('Cropped '+name+' for #'+a.model+' from angle '+angle)
}
window.inspectActions=async({id,slots,poses})=>{
 const a=await modelFor(id,fieldSetup(species[id]))
 a.model=id
 a.head=a.body.getObjectByName('head')||a.body.getObjectByName('Head')
 if(!await a.ready)throw Error('No field clips for #'+id)
 scene.add(a.root)
 const anchor=a.root.position.clone(),brief=[],frames=[]
 panel.width=n*Math.max(6,poses?slots.length+3:6)
 panel.height=poses?3*n:2*n
 const inspect=(x,y)=>sheet.drawImage(canvas,x*n,y*n)
 await eatBerry({scene,settings:{},fxToken:1},a,{name:'Sitrus Berry'},800,async(ms,step)=>{
  const item=scene.getObjectByName('Berry')
  let now=0
  for(const [x,t]of [.19,.39,.56].entries()){
   a.update((t-now)*.8);now=t;step(t)
   const slot=item.children[0]
   for(const [y,angle]of [.02,-.96,1.02].entries()){
    const at=slot.position.clone()
    const on=fullView(a,angle,Math.max(.61,a.height*.83,a.radius*.95,a.reach*1.17),'berry',at)
    if(y<2)inspect(x,y)
    item.visible=false
    const off=draw()
    item.visible=true
    a.root.visible=false
    const alone=draw()
    a.root.visible=true
    let full=0,shown=0
    for(let i=0;i<on.length;i+=4){
     if(alone[i+3]<110)continue
     full++
     if(Math.abs(on[i]-off[i])+Math.abs(on[i+1]-off[i+1])+Math.abs(on[i+2]-off[i+2])+Math.abs(on[i+3]-off[i+3])>20)shown++
    }
    brief.push({t,angle,at:at.toArray().map(v=>+v.toFixed(3)),shown,full,fraction:full?+(shown/full).toFixed(3):0})
   }
  }
  step(1)
 })
 if(scene.getObjectByName('Berry'))throw Error('Fruit leaked')
 if(poses){
  for(const [x,name]of slots.entries()){
   if(!a.actions[name])continue
   // Check both the clip's local clock and the game clock. A visible,
   // correctly anchored first frame alone can mask a frozen actor.
   const seconds=[.28,.6,1.2][(id+x)%3]
   const action=a.play(name,seconds,false,.02)
   let now=0
   for(const [i,t]of [.28,.54,.77].entries()){
    a.update((t-now)*seconds);now=t
    if(a.motion!==name||!a.root.position.equals(anchor))throw Error('Unexpected playback for #'+id+' '+name)
    if(!(Math.abs(action.time/action.getClip().duration-t)<.00001))throw Error('Stalled clip for #'+id+' '+name)
    const pixels=fullView(a,[.34,-1.14,2.5][i],Math.max(.75,a.height*.95,a.radius*1.26,a.reach*.81),name)
    let visible=0
    for(let i=3;i<pixels.length;i+=4)if(pixels[i]>120)visible++
    frames.push({name,t,seconds,visible,triangles:renderer.info.render.triangles})
    inspect(x+3,i)
   }
   a.update((1-now)*seconds+.002)
   if(!a.settled||a.motion!=='idle'||!a.root.position.equals(anchor))throw Error('Did not settle for #'+id+' '+name)
  }
 }
 const detail={id,name:species[id].name,brief,frames}
 a.dispose()
 releaseModels()
 return {detail,png:panel.toDataURL().split(',')[1]}
}

window.mouthGuide=async id=>{
 const a=await modelFor(id,fieldSetup(species[id]))
 a.model=id
 if(!await a.ready)throw Error('Missing bank '+id)
 scene.add(a.root)
 panel.width=3*n;panel.height=n
 const drawTwo=(offset,span,mid)=>{
  for(const index of [0,1]){
   if(index&&offset===2)continue
   camera.top=camera.right=span;camera.left=camera.bottom=-span;camera.updateProjectionMatrix()
   camera.position.set(index?-9:0,mid,index?0:9)
   camera.lookAt(0,mid,0)
   draw();sheet.drawImage(canvas,(offset+index)*n,0)
  }
 }
 const span=Math.max(.53,a.height*.73,a.radius*1.04)
 const mid=a.height*.5
 drawTwo(2,span,mid)
 if(a.actions.eat)a.play('eat',.8)
 a.update(.19*.8);a.update(.2*.8);a.update(.09*.8)
 drawTwo(0,span,mid)
 const bones={}
 a.body.traverse(o=>{
  if(o.isBone&&/head|mouth|beak|jaw|nose|spine|waist|neck|center|origin|feeler_01$|^feeler$|^body$/i.test(o.name))bones[o.name]=o.matrixWorld.toArray()
 })
 const data={id,span,mid,bones,height:a.height,radius:a.radius,reach:a.reach}
 a.dispose();releaseModels()
 return {png:panel.toDataURL().split(',')[1],data}
}
