import * as T from 'three'
import {RenderSurface} from './render-surface.js'
import {modelFor,releaseModels,releaseGraphics} from './models.js'
import {clamp} from './rules.js'
import {evolutionScene} from './evolution-fx.js'
import {viewerSetup,viewerFrame,viewerLens} from './framing.js'

// One reusable 3D viewport. Geometry and textures stay shared with the field.
export class Viewer{
 constructor(){
  const g=this.gfx=new T.WebGLRenderer({alpha:true,antialias:true})
  this.surface=new RenderSurface(g)
  const scene=this.scene=new T.Scene()
  const camera=this.camera=new T.OrthographicCamera(-1,1,1,-1,.04,32)
  camera.position.set(0,.92,6);camera.lookAt(0,0,0)
  scene.add(new T.HemisphereLight(0xfff9ef,0xbab0ec,1.53))
  const light=(color,strength,x,y,z)=>{const l=new T.DirectionalLight(color,strength);l.position.set(x,y,z);scene.add(l)}
  light(0xfff0db,2.46,2,4,4);light(0xffdb92,3.4,-4,3,-3);light(0x93caff,2.27,4,2,-4)

  const touches=new Map(),canvas=g.domElement
  canvas.addEventListener('webglcontextlost',()=>{this.lost=true;releaseGraphics(scene)})
  canvas.addEventListener('webglcontextrestored',()=>{this.lost=false;this.resize()})
  const span=()=>{const [a,b]=touches.values();return Math.hypot(a.x-b.x,a.y-b.y)}
  canvas.setAttribute('aria-label','3D model. Drag to rotate and tilt, scroll or pinch to zoom.')
  canvas.addEventListener('pointerdown',e=>{
   canvas.setPointerCapture(e.pointerId)
   touches.set(e.pointerId,{x:e.clientX,y:e.clientY});this.auto=false
  })
  canvas.addEventListener('pointermove',e=>{
   const last=touches.get(e.pointerId);if(!last)return
   const d=touches.size===2?span():0
   touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
   if(d>1){this.zoom=clamp(this.zoom*span()/d,.6,2.5);this.resize()}
   else if(touches.size===1){
    this.angle+=(e.clientX-last.x)*.016
    this.pitch=clamp(this.pitch+(e.clientY-last.y)*.011,-1.35,1.54)
    this.orbit()
   }
  })
  for(const k of ['pointerup','lostpointercapture','pointercancel'])canvas.addEventListener(k,e=>touches.delete(e.pointerId))
  this.clearTouches=()=>touches.clear()
  canvas.addEventListener('wheel',e=>{e.preventDefault();this.zoom=clamp(this.zoom*Math.exp(-e.deltaY*.0015),.6,2.5);this.resize()},{passive:false})
  this.resizeObserver=new ResizeObserver(()=>this.resize());this.stage=0
 }
 orbit(){
  this.camera.position.set(0,Math.sin(this.pitch)*6,Math.cos(this.pitch)*6)
  this.camera.lookAt(0,0,0)
 }
 reset(){
  this.auto=false;this.zoom=1;this.lens=null
  const {angle,pitch}=viewerSetup(this.id)
  this.angle=angle;this.pitch=pitch
  this.orbit()
 }
 resize(){
  const w=this.panel?.clientWidth,h=this.panel?.clientHeight
  if(!w||!h)return
  this.aspect=w/h;this.lens=null
  this.surface.size(w,h,Math.min(devicePixelRatio,2))
 }
 stop(){
  this.stage++;this.resizeObserver.disconnect();this.clearTouches()
  cancelAnimationFrame(this.frame)
  this.reveal?.finish();this.reveal=null
  this.actor?.dispose();this.actor=null
  this.panel=null
 }
 async show(panel,id,luminous,keep,former=0,onReveal){
  this.stop()
  const token=this.stage
  this.panel=panel;this.id=id;this.reset()
  const load=k=>modelFor(k,{...viewerSetup(k),shiny:luminous})
  const [next,prev]=await Promise.allSettled([load(id),former?load(former):null])
  const prior=prev.value
  if(next.status==='rejected'){prior?.dispose();throw next.reason}
  const a=next.value
  if(this.stage!==token){a.dispose();prior?.dispose();return}
  panel.replaceChildren(this.gfx.domElement)
  this.resizeObserver.observe(panel);this.resize()
  this.actor=a;this.scene.add(a.root)
  if(prior)this.reveal=evolutionScene(this.scene,prior,a,id)
  else if(onReveal){onReveal();onReveal=null}
  let last=performance.now()-16
  const draw=t=>{
   if(token!==this.stage)return
   this.frame=requestAnimationFrame(draw)
   if(this.lost)return
   const dt=Math.min(.1,(t-last)*.001);last=t
   if(this.auto)this.angle+=dt*.7
   const frame=this.reveal?.tick(dt)||a
   if(onReveal&&this.reveal?.changed){onReveal();onReveal=null}
   if(this.reveal?.done)this.reveal=null
   frame.root.rotation.y=this.angle
   frame.update(dt)
   const aspect=this.aspect||1
   const view=viewerFrame(frame,this.angle,this.pitch,aspect)
   this.lens=viewerLens(this.camera,view,aspect,this.zoom,this.lens,dt)
   this.reveal?.frame(this.lens,this.pitch,aspect)
   this.gfx.render(this.scene,this.camera)
   this.surface.present()
  }
  this.frame=requestAnimationFrame(draw)
  releaseModels([...keep,id,former])
 }
 play(clip){
  if(!this.actor)return
  this.reveal?.finish();this.reveal=null
  if(clip==='spin')this.auto=!this.auto
  else if(clip==='reset'){this.reset();this.resize();this.actor.play('idle',null,true)}
  else this.actor.play(clip,null,clip==='idle')
 }
}

