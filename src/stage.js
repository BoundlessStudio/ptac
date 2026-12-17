import * as T from 'three'
import {roleOf,roleBadge,ink,markHTML,resultMark,protectiveLinks,showLinks,placeLinks,placeResults} from './field-cues.js'
import {conditionMarks} from './status-ui.js'
import {fadeScene} from './sightline.js'
import {SelectionFade,prepareFade} from './selection-fade.js'
import {createGarden,coord} from './garden.js'
import {disposeGroup} from './sculpt.js'
import {groundPoint,makeFooting} from './footing.js'
import {stand,poseAt,placeStance} from './stance.js'
import {incoming} from './planning.js'
import {shieldTiles,bannerZone,waveTiles,waveBlocked} from './objectives.js'
import {protectsBeacon,travelerGuard,active,where,alive,skyborn,unit,footprint,watched} from './combat.js'
import {modelId} from './forms.js'
import {fieldSetup,floatsAtRest,fieldCrown,stackLabels} from './framing.js'
import {barrierUp} from './barriers.js'
import {makePin,pointToGoal,pinAt,previewGoal} from './objective-pin.js'
import {clamp,color} from './rules.js'
import {Finish} from './finish.js'
import {captureFX,switchFX} from './capture.js'
import {PhoneField} from './phone-field.js'
import {choreography} from './skill-style.js'
import {skillArt} from './fx-paint.js'
import {elementFX,chargeAura,crossingWake,shinyEntrance} from './effects.js'
import {WeatherLayer} from './weather.js'
import {modelFor,releaseModels} from './models.js'
const terrainKey=t=>t.kind+t.h+t.prop+(t.wallType||'')+(t.burn?'b':'')+(t.cloud?'c':'')
const mix=(a,b,k)=>a+(b-a)*k
const turnAngle=dir=>[Math.PI*.5,0,-Math.PI*.5,Math.PI][dir]
const v3=(...v)=>new T.Vector3(...v)
const TAU=Math.PI*2
function wrap(a){return Math.atan2(Math.sin(a),Math.cos(a))}
const wait=ms=>new Promise(r=>setTimeout(r,ms))
function tw(ms,fn){
 return new Promise(resolve=>{
  const t0=performance.now()
  function f(t){const p=clamp((t-t0)/Math.max(ms,1),0,1);fn(p);if(p<1)requestAnimationFrame(f);else resolve()}
  requestAnimationFrame(f)
 })
}
// Every side that meets a different height or the edge of the blast is
// outlined. Shared edges stay thin so the whole splash reads as one area.
function areaTexture(ctx,style,sides){
 const [fill,edge]={
  strike:['#ff7d2b62','#ffe496'],aid:['#19cc9963','#abffdb'],
  danger:['#eb18357d','#ffadb2'],current:['#8460ff21','#fff7b2']
 }[style]
 ctx.fillStyle=fill;ctx.fillRect(0,0,192,192)
 if(style==='danger'){
  ctx.beginPath()
  for(let j=-180;j<192;j+=36){ctx.moveTo(j,192);ctx.lineTo(j+192,0)}
  ctx.strokeStyle='#ffced278';ctx.lineWidth=12;ctx.stroke()
 }
 for(let side=0;side<4;side++){
  const outer=sides&(1<<side)
  if(outer){
   ctx.fillStyle='#40243ab3';ctx.fillRect(0,0,192,13)
   ctx.fillStyle=edge;ctx.fillRect(0,2,192,8)
  }else{
   ctx.fillStyle='#fffbe671';ctx.fillRect(0,0,192,2)
  }
  ctx.translate(192,0);ctx.rotate(Math.PI/2)
 }
}

export function surfaceTexture(mode){
 const c=document.createElement('canvas');c.width=c.height=192
 const ctx=c.getContext('2d')
 if(mode.startsWith('zone-')){
  const [,style,sides]=mode.split('-')
  areaTexture(ctx,style,+sides)
  return texture(c)
 }
 const pal={
  move:['#4bdfff','#1595ff','#1b6ad8'],attack:['#ffd79d','#ff6531','#dc3920'],support:['#baffce','#09d789','#228654'],
  target:['#fff8c4','#ff9f31','#ed571e'],hover:['#fffefa','#ffec9f','#ffc536'],origin:['#fffdef','#ffea91','#ffd133'],
  reach:['#ffaf98','#f65d51','#9e334c'],approach:['#ffe49c','#ffc356','#ffaa4a'],
  flood:['#abffff','#0be1f2','#067aee'],conduct:['#ffefa6','#8c7afb','#214daa'],
  freeze:['#dcffff','#5cdbff','#088ecb'],landing:['#dbffc5','#73fa9b','#1aba8b'],
  seal:['#fff6ae','#ffc322','#985021'],beacon:['#fff0a8','#55d7f6','#004d81'],redBeacon:['#ffe9b4','#ff7763','#8e261d'],shield:['#fff7cd','#6df7ea','#063a57'],wave:['#ffecb3','#ff7952','#89162b'],barred:['#cdffdf','#42d8b0','#103f55'],banner:['#fff5af','#ffcf51','#8e5916'],escort:['#ffe9a9','#eac461','#754715'],
  alarm:['#ffffbe','#fc4836','#851b44'],path:['#ffffff','#66faff','#0acce6'],danger:['#fff5b1','#ff3d63','#da436b'],grid:['#fff9c9','#ffffff','#ffffff']
 }[mode]
 const outline=mode==='grid',focus=mode==='origin'||mode==='hover'
 const grad=ctx.createRadialGradient(96,96,23,96,96,125)
 grad.addColorStop(0,pal[2]+(focus?'4a':'84'))
 grad.addColorStop(.76,pal[1]+'cc');grad.addColorStop(1,pal[0]+'ed')
 ctx.fillStyle=grad
 if(mode==='beacon'||mode==='redBeacon'||mode==='seal'){
  // Preserve the goal on the ground even when its flag becomes transparent
  // because a Pokémon is directly behind it.
  ctx.fillStyle=pal[2]+'92';ctx.fillRect(8,8,176,176)
  ctx.lineJoin='round';ctx.lineCap='round';ctx.lineWidth=14;ctx.strokeStyle=pal[2]
  ctx.strokeRect(14,14,164,164);ctx.strokeStyle=pal[0];ctx.lineWidth=7;ctx.strokeRect(14,14,164,164)
  ctx.beginPath();ctx.arc(96,96,56,0,TAU);ctx.fillStyle=pal[1]+'aa';ctx.fill()
  ctx.lineWidth=7;ctx.strokeStyle=pal[1];ctx.stroke()
  for(let j=0;j<4;j++){
   ctx.beginPath();ctx.moveTo(74,24);ctx.lineTo(96,43);ctx.lineTo(118,24);ctx.closePath()
   ctx.fillStyle=pal[0];ctx.fill();ctx.translate(96,96);ctx.rotate(Math.PI/2);ctx.translate(-96,-96)
  }
  return texture(c)
 }
 if(mode==='shield'){
  ctx.lineJoin='round';ctx.lineCap='round'
  ctx.shadowColor='#042335';ctx.shadowBlur=8
  ctx.beginPath();ctx.moveTo(96,44);ctx.lineTo(139,60);ctx.lineTo(139,93)
  ctx.quadraticCurveTo(138,124,96,148);ctx.quadraticCurveTo(54,124,53,93)
  ctx.lineTo(53,60);ctx.closePath()
  ctx.fillStyle='#07456fe0';ctx.fill()
  ctx.strokeStyle=pal[2];ctx.lineWidth=18;ctx.stroke()
  ctx.strokeStyle=pal[0];ctx.lineWidth=9;ctx.stroke()
  ctx.shadowBlur=0;ctx.beginPath();ctx.moveTo(96,56);ctx.lineTo(128,68);ctx.lineTo(128,92)
  ctx.quadraticCurveTo(126,115,96,134);ctx.closePath()
  ctx.fillStyle=pal[1];ctx.fill()
  return texture(c)
 }
 if(['wave','barred','banner','escort'].includes(mode)){
  const entry=mode==='wave'||mode==='barred'
  ctx.shadowColor=pal[2];ctx.shadowBlur=5;ctx.strokeStyle=pal[0];ctx.lineJoin='round';ctx.lineCap='round'
  ctx.lineWidth=entry?8:5
  if(mode==='banner'){
   ctx.fillStyle='#ffa72533';ctx.fillRect(12,12,168,168)
   ctx.strokeStyle='#64310dc9';ctx.lineWidth=14
   ctx.strokeRect(16,16,160,160)
   ctx.lineWidth=8;ctx.strokeStyle='#ffdf75';ctx.setLineDash([23,17])
   ctx.strokeRect(16,16,160,160)
   ctx.setLineDash([]);ctx.fillStyle='#ffec95'
   for(const x of [16,176])for(const z of [16,176]){
    ctx.beginPath();ctx.moveTo(x-14,z);ctx.lineTo(x,z-14);ctx.lineTo(x+14,z);ctx.lineTo(x,z+14);ctx.fill()
   }
  }else if(mode!=='escort')ctx.strokeRect(10,10,172,172)
  if(mode==='escort'){
   ctx.fillStyle='#3c2917a3';ctx.beginPath();ctx.arc(96,96,23,0,TAU);ctx.fill()
   ctx.fillStyle=pal[0];ctx.beginPath();ctx.arc(96,96,12,0,TAU);ctx.fill()
  }else if(entry){
   ctx.fillStyle=pal[2]+'e6'
   ctx.beginPath();ctx.arc(96,96,58,0,TAU);ctx.fill()
   ctx.lineWidth=7;ctx.strokeStyle=pal[1];ctx.stroke()
   ctx.beginPath();ctx.lineWidth=12;ctx.strokeStyle=pal[0]
   if(mode==='wave'){
    for(const y of [68,100]){ctx.moveTo(64,y);ctx.lineTo(96,y+22);ctx.lineTo(128,y)}
   }else{ctx.moveTo(65,99);ctx.lineTo(87,120);ctx.lineTo(128,74)}
   ctx.stroke()
  }
  return texture(c)
 }
 if(mode==='reach'||mode==='approach'){
  ctx.fillStyle=mode==='reach'?'#c2234255':'#f8902129'
  ctx.fillRect(4,4,184,184)
  ctx.strokeStyle=pal[0];ctx.lineWidth=5
  if(mode==='approach')ctx.setLineDash([22,15])
  ctx.strokeRect(6,6,180,180)
  if(mode==='reach'){
   ctx.lineWidth=9;ctx.lineCap='round'
   ctx.beginPath();ctx.moveTo(71,71);ctx.lineTo(121,121);ctx.moveTo(71,121);ctx.lineTo(121,71);ctx.stroke()
  }
  return texture(c)
 }
 if(!outline)ctx.fillRect(4,4,184,184)
 ctx.strokeStyle=pal[0]
 ctx.shadowColor=pal[1];ctx.shadowBlur=outline?0:10;ctx.lineWidth=outline?2.7:focus?8:4
 ctx.strokeRect(5,5,182,182)
 if(!outline){
  ctx.shadowBlur=0
  ctx.lineWidth=focus?5:2.6;ctx.strokeStyle='#ffffff'
  for(let a=0;a<4;a++){
   ctx.translate(96,96);ctx.rotate(Math.PI/2);ctx.translate(-96,-96)
   ctx.beginPath();ctx.moveTo(13,42);ctx.lineTo(13,13);ctx.lineTo(42,13);ctx.stroke()
  }
 }
 if(mode==='alarm'||mode==='danger'){
  ctx.lineWidth=9;ctx.strokeStyle='#fff194ab';ctx.beginPath()
  for(let i=0;i<=144;i+=36){
   ctx.moveTo(10,182-i);ctx.lineTo(182-i,10)
   ctx.moveTo(10+i,182);ctx.lineTo(182,10+i)
  }
  ctx.stroke();ctx.fillStyle='#601634';ctx.beginPath();ctx.arc(96,96,38,0,TAU);ctx.fill()
  ctx.font='bold 64px sans-serif';ctx.textAlign='center';ctx.fillStyle='#fff5b9';ctx.fillText('!',96,120)
 }
 if(['flood','conduct','freeze','landing'].includes(mode)){
  ctx.shadowBlur=5;ctx.shadowColor=pal[2];ctx.strokeStyle=pal[0];ctx.fillStyle=pal[0]
  ctx.lineWidth=8;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath()
  if(mode==='conduct'){
   ctx.moveTo(108,38);ctx.lineTo(61,103);ctx.lineTo(94,103);ctx.lineTo(79,151)
   ctx.lineTo(134,84);ctx.lineTo(100,84);ctx.closePath();ctx.fill()
  }else if(mode==='flood'){
   for(const y of [71,96,121]){ctx.moveTo(45,y);ctx.bezierCurveTo(78,y-29,111,y+29,147,y)}
  }else if(mode==='freeze'){
   ctx.translate(96,96)
   for(let i=0;i<6;i++){ctx.rotate(Math.PI/3);ctx.moveTo(0,0);ctx.lineTo(0,51);ctx.moveTo(-12,37);ctx.lineTo(0,27);ctx.lineTo(12,37)}
  }else{
   ctx.arc(96,96,47,0,TAU);ctx.moveTo(113,96);ctx.arc(96,96,17,0,TAU)
  }
  ctx.stroke()
 }
 return texture(c)
}
function texture(c){
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}
function particleTexture(){
 const c=document.createElement('canvas');c.width=c.height=64
 const ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,2,32,32,32)
 g.addColorStop(0,'#fff');g.addColorStop(.23,'#fff8b6');g.addColorStop(1,'#ffd66400')
 ctx.fillStyle=g;ctx.fillRect(0,0,64,64);return new T.CanvasTexture(c)
}
export class Field{
 constructor(canvas,labels,options={}){
  this.canvas=canvas;this.labels=labels;this.settings=options
  const gfx=this.gfx=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})
  gfx.shadowMap.enabled=true;gfx.shadowMap.type=T.PCFSoftShadowMap
  this.scene=new T.Scene();this.post=new Finish()
  this.camera=new T.OrthographicCamera(-9,9,5,-5,.1,135)
  this.sun=new T.DirectionalLight(0xfff3cc,2.18)
  this.sun.position.set(-6,10,4)
  this.sun.castShadow=true
  Object.assign(this.sun.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:.5,far:36})
  this.sun.shadow.mapSize.set(2048,2048);this.sun.shadow.bias=-.00036;this.sun.shadow.normalBias=.014
  this.hemi=new T.HemisphereLight(0xfffbf5,0xa4a8e7,1.72)
  this.fill=new T.DirectionalLight(0xaaccff,.85);this.fill.position.set(5,4,-7)
  // Keep one light in the scene. Adding/removing lights per cast would
  // force a shader recompile for every Pokémon and piece of the map.
  skillArt()
  this.skillLight=new T.PointLight(0xffffff,0,2.6,1.45)
  this.scene.add(this.sun,this.hemi,this.fill,this.skillLight)
  this.selectionFade=new SelectionFade()
  for(const lamp of [this.sun,this.hemi,this.fill,this.skillLight])lamp.layers.enable(2)
  this.ray=new T.Raycaster();this.models=new Map()
  this.layer=new T.Group();this.over=new T.Group();this.scene.add(this.layer,this.over)
  this.stageToken=0;this.fxToken=0
  this.idle=0;this.last=0
  this.phone=new PhoneField()
  this.resetCamera(true)
  this.markers={};this.texture=particleTexture()
  this.particles=new WeatherLayer(this.scene)
  this.resize();this.draw=this.draw.bind(this)
  this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(canvas)
  this.draw(performance.now())
 }
 resetCamera(instant=false){
  this.phone.overview=this.phone.manual=false
  if(this.phone.enabled)this.phone.label()
  this.view={angle:.507,pitch:.58,zoom:1,x:0,y:0}
  if(instant)this.pose={...this.view}
 }
 refreshPhone(){
  const was=this.phone.enabled
  this.phone.measure(this)
  if(was||this.phone.enabled)this.layout()
 }
 resize(){
  this.w=this.canvas.clientWidth;this.h=this.canvas.clientHeight
  if(!this.w||!this.h)return
  this.gfx.setPixelRatio(Math.min(window.devicePixelRatio||1,this.settings.quality==='High'?2:this.settings.quality==='Low'?.85:1.4))
  this.gfx.shadowMap.enabled=this.settings.quality!=='Low'
  this.gfx.setSize(this.w,this.h,false)
  this.phone.measure(this)
  this.layout()
 }
 widthAt(p){
  const w=this.w,h=this.h,tall=h>w
  // A diagonal, top-down projection spans more rows than the initial view.
  // Reserve the space occupied by the ribbon and command bar at either end.
  const depth=Math.abs(Math.sin(p.angle))*(this.b?.w||11)+Math.abs(Math.cos(p.angle))*(this.b?.h||8)
  const safeY=(depth-1)*Math.sin(p.pitch)*(h<500?1.62:1.45)+1.15*Math.cos(p.pitch)
  const span=this.guided&&tall?11.84:tall?15.8:15.35
  return Math.max(span,Math.max(tall?9.5:10.05,safeY)*(w/h))/p.zoom
 }
 // Reframe once when planning opens. Selecting another tile must not
 // move the board under the pointer or change the player's orbit and zoom.
 planningFrame(p){
  const w=this.w,h=this.h
  if(!this.planning||this.shot)return {x:0,y:0,size:0}
  const lower=(w<=719||w<=1120&&w<=h)&&!(h<=530&&w>h)
  const phone=w<=660&&h>=520
  const sideWidth=h<=530?clamp(w*.4,264,350):w>1000?clamp(w*.24,312,367):clamp(w*.23,288,365)
  const left=lower?0:sideWidth+clamp(w*.0162,14,36)+8,right=lower?0:Math.min(62,w*.05)
  const top=lower?(this.guided?104:phone?167:112):0
  const bottom=lower?(this.guided?h*.4+12:phone?h*.36+93:h*.32+134):0
  const a=Math.abs(Math.sin(p.angle)),c=Math.abs(Math.cos(p.angle))
  const width=this.guided&&lower&&h>w?8*c+5*a+.15:11*c+8*a+.15
  const height=(this.guided&&lower&&h>w?8*a+5*c:11*a+8*c)*Math.sin(p.pitch)+2*Math.cos(p.pitch)
  const size=Math.max(width*w/Math.max(200,w-left-right),height*w/Math.max(150,h-top-bottom))/p.zoom
  return {x:(right-left)/(2*w),y:(top-bottom)/(2*h),size}
 }
 layout(){
  const c=this.camera,p=this.pose,w=this.w,h=this.h,tall=h>w
  const phone=this.phone.enabled&&!this.shot&&!this.editor
  const frame=phone?this.phone.frame(this,p):this.planningFrame(p)
  const size=phone?frame.size:Math.max(this.widthAt(p),frame.size),v=size*h/w
  c.left=-size/2;c.right=size/2;c.top=v/2;c.bottom=-v/2
  const f=v3(0,.69,0)
  c.position.set(Math.sin(p.angle)*Math.cos(p.pitch)*25,Math.sin(p.pitch)*25+.69,Math.cos(p.angle)*Math.cos(p.pitch)*25)
  c.lookAt(f);c.translateX((p.x+frame.x)*size);c.translateY((p.y+frame.y+(phone?0:(tall?-.02:-.017)*Math.min(1,1.25*Math.cos(p.pitch))))*v)
  c.updateProjectionMatrix();c.updateMatrixWorld()
  c.dispatchEvent({type:'change'})
  this.pix=w/size
  if(phone&&this.phone.report)this.phone.placeReport(this)
  // Keep all facing controls aligned with the projected axes of the board.
  for(let d=0;d<4;d++){
   const a=p.angle+d*Math.PI/2
   document.body.style.setProperty('--face-'+d,Math.atan2(Math.sin(a)*Math.sin(p.pitch),Math.cos(a))+'rad')
  }
  const sky=document.getElementById('sky')
  sky.style.transform=this.settings.reduced?'':'translate('+(-1.4*Math.sin(p.angle-.507)-p.x)+'%,'+((p.pitch-.58)*1.7+p.y*.5)+'%)'
 }
 zoom(d,x=this.w/2,y=this.h/2){
  if(this.phone.enabled&&this.phone.origin){
   const p=this.view,o=this.phone.origin,z=clamp(p.zoom*d,.42,2.65),amount=z/p.zoom-1
   this.phone.pan(this,-(x/this.w-.5+p.x-o.x)*amount*this.w,(.5-y/this.h+p.y+o.y)*amount*this.h)
   p.zoom=z
   return
  }
  const p=this.view,z=clamp(p.zoom*d,.64,2.65),amount=z/p.zoom-1
  p.x=clamp(p.x+(x/this.w-.5+p.x)*amount,-.55,.55)
  p.y=clamp(p.y+(.5-y/this.h+p.y-.017)*amount,-.55,.55)
  p.zoom=z
 }
 rotate(d){this.view.angle+=d*Math.PI/2}
 top(){
  const p=this.view
  if(p.pitch>1.21){p.pitch=this.lastPitch??.58;return}
  this.lastPitch=p.pitch;p.pitch=1.52
 }
 pan(dx,dy){
  if(this.phone.enabled&&this.phone.limits)return this.phone.pan(this,dx,dy)
  this.view.x=clamp(this.view.x-dx/this.w,-.55,.55);this.view.y=clamp(this.view.y+dy/this.h,-.55,.55)
 }
 project(v){
  const p=v.clone().project(this.camera)
  return {x:(1+p.x)*this.w/2,y:(1-p.y)*this.h/2,z:p.z}
 }
 point(t,dy=0){return this.project(coord(this.b,t,dy))}
 // Compose a conversation around the traveler, opponent or lead partner.
 // Save the player's orbit so the next interactive turn reopens at that view.
 frameScene(step){
  const b=this.b
  if(!this.shot){
   this.shot={returnTo:{...this.view}}
   this.layer.clear();this.over.clear()
   for(const a of this.models.values())a.ring.visible=false
  }
  if(this.settings.reduced)return
  const cast=alive(b)
  const lead=cast.find(v=>!v.side&&!v.npc)
  const other=cast.find(v=>v.boss||v.escort)||cast.find(v=>v.side)
  const actor=(step%2===0?other:lead)||lead||cast[0]
  if(!actor)return
  const a=this.models.get(actor.uid)
  const pos=this.anchor(actor)
  pos.y+=(a?.height||1)*.56-.69
  const direction=actor.side?-1:1
  const narrow=this.h>this.w
  const angle=direction*.665,pitch=.415
  const p={angle,pitch,zoom:(narrow?1.77:1.45)*Math.min(1,1.85/(a?.height||1))}
  const w=this.widthAt(p),h=w*this.h/this.w
  p.x=clamp((pos.x*Math.cos(angle)-pos.z*Math.sin(angle))/w+direction*.069,-.51,.51)
  p.y=clamp((pos.y*Math.cos(pitch)-(pos.x*Math.sin(angle)+pos.z*Math.cos(angle))*Math.sin(pitch))/h-(narrow?.126:.151),-.47,.47)
  this.view={...p}
  if(!step){this.pose={...p};this.layout()}
  this.shot={...this.shot,origin:p,sign:direction,start:performance.now()}
 }
 endScene(){
  if(!this.shot)return
  this.view=this.shot.returnTo;this.shot=null
  for(const a of this.models.values())a.ring.visible=true
 }
 bind(b,editor=false){
  this.b=b;this.editor=editor;this.playing=false
  this.phone.reset()
  if(editor)this.guided=false
  document.getElementById('fx').replaceChildren()
  this.stageToken++;this.fxToken++;this.inCapture=null
  this.skillLight.intensity=0;this.skillLight.userData.cast=null
  this.clearUnits();this.resetCamera(true)
  // An instant reset changes both pose and view. With no easing left, the
  // draw loop won't otherwise reproject a new field after a cinematic.
  this.planning=false
  if(this.w&&this.h)this.layout()
  this.rebuild(true)
  this.cells()
  this.climate()
  return this.sync()
 }
 rebuild(fresh=false){
  const previous=this.garden
  this.garden=createGarden(this.scene,this.b,fresh?null:previous)
  // Retained sections have moved under the new garden by this point.
  previous?.dispose()
  this.key=this.terrains()
  this.tileKeys=this.b.tiles.map(terrainKey)
 }
 terrains(){const b=this.b;return b.tiles.map(terrainKey).join('')+!!b.goalHP+b.goal+b.feature+(barrierUp(b)?b.barrier:'')}
 clearUnits(){
  this.selectionFade.reset()
  for(const a of this.models.values())this.remove(a)
  this.models.clear()
  this.labels.innerHTML='';this.goalPin=null;this.links=null;this.linkKey=null;this.resultLayout=null
 }
 remove(a){a.glint?.dispose();a.aura?.dispose();a.dispose();a.hp?.remove();disposeGroup(a.shadow);disposeGroup(a.ring)}
 climate(){
  const weather=this.b.weather,night=this.b.night
  this.weather=weather;this.night=night
  const overcast=['Rain','Thunder','Snow'].includes(weather)
  this.hemi.intensity=night?1.46:overcast?1.8:1.67
  this.hemi.color.setHex(night?0xb2baff:overcast?0xcbe3ff:0xfffbf5)
  this.sun.intensity=night?1.38:overcast?1.32:2.17
  this.sun.color.setHex(night?0xaabbff:weather==='Sun'?0xffde9f:0xfff5e1)
  this.particles.set(this)
  document.body.dataset.weather=weather
  document.body.classList.toggle('night',!!night)
 }
 async sync(arrivals){
  const b=this.b,token=this.stageToken
  if(this.key!==this.terrains())this.rebuild()
  if(this.weather!==b.weather||this.night!==b.night){this.climate();this.weather=b.weather;this.night=b.night}
  for(const [id,a] of this.models)if(!unit(b,id)?.hp||unit(b,id).reserve){this.remove(a);this.models.delete(id)}
  const living=alive(b)
  await Promise.all(living.map(u=>this.syncActor(u,arrivals)))
  if(token!==this.stageToken)return
  releaseModels(living.map(modelId))
  this.markBeacon()
  this.updateLabels()
 }
 async syncActor(u,arrivals){
   const b=this.b,token=this.stageToken,id=modelId(u)
   let a=this.models.get(u.uid)
   if(!a||a.model!==id){
    const replacement=await modelFor(id,fieldSetup(u))
    if(token!==this.stageToken||this.models.get(u.uid)!==a||id!==modelId(u)){replacement.dispose();return}
    if(a)this.remove(a)
    a=replacement
    a.model=id;this.models.set(u.uid,a);this.scene.add(a.root)
    prepareFade(a)
    a.head=a.body.getObjectByName('head')||a.body.getObjectByName('Head')
    makeFooting(this.scene,a,u)
    a.hp=document.createElement('div');this.labels.appendChild(a.hp)
    a.update(u.uid*.183)
   }
   a.u=u
   if(u.luminous&&!a.glint)a.glint=shinyEntrance(a)
   if(!u.luminous&&a.glint){a.glint.dispose();a.glint=null}
   let pos=this.anchor(u)
   a.root.position.copy(pos)
   stand(b,a,pos)
   const charging=b.casts.find(c=>c.uid===u.uid)
   if(a.aura?.name!==charging?.name){
    a.aura?.dispose()
    a.aura=charging?chargeAura(a,charging):null
   }
   a.placeMarker(pos,turnAngle(u.dir))
   this.hp(a)
   if(arrivals?.has(u.uid)){
    a.root.scale.setScalar(.001);a.shadow.visible=a.ring.visible=false;a.hp.style.opacity='0'
   }
   return a
 }
 markBeacon(){
  const b=this.b
  this.goalPin?.node.remove()
  this.goalPin=b.goalHP&&!b.end&&!this.editor?makePin(b,this.labels):null
 }
 anchor(u){return groundPoint(this.b,u)}
 hp(a){
  const b=this.b,u=a.u,is=u.uid===(this.selected??b.cur)
  a.labelBox=null
  a.hp.className='unit-hp '+(u.side?'red':'blue')+(is?' active':'')+(u.npc&&!u.side?' ally':'')
  const statuses=(u.transformed?'<span class="form-tag" title="Transformed until recalled">◆ '+(u.id===132?'Ditto':u.id===151?'Mew':'Copy')+'</span> ':'')+conditionMarks(u)
  const protectedGuest=u.escort&&travelerGuard(b,u)
  const note=(u.luminous?u.wild?'✦ Shiny ':'✧ ':'')+(u.uid===b.trailUid?'◎ Tracked ':u.boss?'◆ '+u.phase+' ':u.uid===b.mark&&b.objective==='capture'?'◎ ':'')+(b.casts.some(c=>c.uid===u.uid)?'◷ ':'')+statuses
  a.hp.classList.toggle('shielding',!!protectedGuest||protectsBeacon(b,u))
  a.hp.classList.toggle('rare-wild',!!(u.wild&&u.luminous))
  a.forecast=null;a.resultNode=null
  a.hp.innerHTML='<div class="field-tags">'+roleBadge(roleOf(u))+(note?'<span class="ailment">'+note+'</span>':'')+'</div><div class="health"><i style="width:'+clamp(u.hp/u.max*100,0,100)+'%"></i></div>'+(is?'<b class="pointer"></b>':'')
 }
 cellMaterial(type){
  if(type.startsWith('dim-')){
   const source=type.slice(4)
   return this.markers[type]??=new T.MeshBasicMaterial({map:this.cellMaterial(source).map,transparent:true,opacity:.34,depthWrite:false,side:T.DoubleSide})
  }
  return this.markers[type]??=new T.MeshBasicMaterial({map:surfaceTexture(type),transparent:true,opacity:type==='grid'?.43:type==='move'?.85:.92,depthWrite:false,side:T.DoubleSide})
 }
 cells(mode='none',indices=[],hover=-1,highlights=[],plan={}){
  const {projection,orders,coverage,scout}=plan
  previewGoal(this.goalPin,projection)
  this.reading=plan.reading?.uid
  this.focusTarget=plan.focus??(coverage?scout:undefined)
  const planning=!!(plan.reading||plan.compare||['attack','support','reach','guard'].includes(mode))&&!this.editor
  const changed=planning!==this.planning
  this.planning=planning
  const wasPhone=this.phone.enabled
  this.phone.track(this,mode,plan)
  this.phone.measure(this,wasPhone&&!changed&&planning&&plan.anchor==null&&hover>=0&&!plan.compare)
  if(changed||wasPhone||this.phone.enabled)this.layout()
  this.layer.clear();this.over.clear()
  this.treeFocus=[]
  const b=this.b,u=this.selected?unit(b,this.selected):active(b)
  if(!this.plane){this.plane=new T.PlaneGeometry(.987,.987);this.plane.rotateX(-Math.PI/2)}
  const draw=(t,kind,layer=this.layer,num=2)=>{
   const m=new T.Mesh(this.plane,this.cellMaterial(kind))
   m.position.copy(coord(b,t,.022+num*.002))
   m.renderOrder=num;layer.add(m)
   // Keep paths, aimed tiles and incoming danger visible. Merely opening
   // the movement range should not clear every tree in the forest.
   if(!this.editor&&(layer===this.over||kind==='danger'))this.treeFocus.push({point:m.position,cell:t.i,height:.32,radius:.48})
  }
  if(this.settings.grid!==false||this.editor)for(const t of b.tiles)if(t.kind!=='void'||this.editor)draw(t,'grid')
  const dim=projection&&['attack','support'].includes(mode)
  for(const i of indices)if(b.tiles[i])draw(b.tiles[i],dim?'dim-'+mode:mode,this.layer,3)
  if(b.objective==='sneak'&&u&&!u.side&&mode!=='attack'&&!this.editor)for(const t of b.tiles)if(t.kind!=='void'&&!t.prop&&watched(b,u,t))draw(t,'alarm',this.layer,4)
  if(plan.reading)draw(b.tiles[plan.reading.i],'target',this.over,7)
  if(coverage){
   for(const [i,k] of coverage)draw(b.tiles[i],k.moving?'approach':'reach',this.layer,3)
   const v=unit(b,scout)
   if(v)for(const p of footprint(b,v))draw(p,'target',this.layer,4)
  }
  if(!this.editor&&mode!=='acting'){
   const warning=new Set((orders||incoming(b)).flatMap(c=>c.cells))
   for(const i of warning)draw(b.tiles[i],'danger',this.layer,4)
  }
  if(u&&u.hp&&!this.editor&&mode!=='acting')for(const t of footprint(b,u))draw(t,'origin',this.layer,4)
  if(!projection)for(const i of highlights)if(b.tiles[i])draw(b.tiles[i],mode==='move'?'path':'target',this.over,5)
  if(plan.compare&&projection){
   for(const i of plan.walk||[])draw(b.tiles[i],'path',this.over,5)
   draw(b.tiles[plan.aim],'hover',this.over,7)
   for(const p of footprint(b,u,b.tiles[plan.source]))draw(p,'landing',this.over,8)
  }
  if(projection){
   for(const k of ['flood','conduct','freeze'])for(const i of projection.changes[k]||[])draw(b.tiles[i],k,this.over,6)
   for(const i of projection.landings)draw(b.tiles[i],'landing',this.over,7)
   const cells=new Set(projection.cells)
   const unsafe=new Set(projection.risks.map(id=>unit(b,id)?.i))
   const aids=mode==='support'||plan.support
   if(projection.ownBeacon)unsafe.add(b.goal)
   for(const i of cells){
    const t=b.tiles[i]
    let mask=0
    for(const [k,j] of [i-b.w,i+1,i+b.w,i-1].entries()){
     const other=b.tiles[j]
     if(!cells.has(j)||other.h!==t.h||Math.abs(other.x-t.x)>1||unsafe.has(j)!==unsafe.has(i))mask|=1<<k
    }
    const style=unsafe.has(i)?'danger':aids?'aid':projection.changes.conduct?.includes(i)?'current':'strike'
    draw(t,'zone-'+style+'-'+mask,this.over,9)
   }
  }
  const connecting=!this.editor&&mode!=='acting'&&!b.end
  const step=plan.step??(plan.compare?plan.source:null)
  const links=connecting?protectiveLinks(b,u,b.tiles[step]):[]
  showLinks(this,links,step!=null&&step!==u?.i?u?.uid:null)
  for(const a of this.models.values()){
   const r=projection?.rows.find(q=>q.uid===a.u.uid)
   const mark=resultMark(r,!!projection?.delay,a.u.side!==u?.side)
   if(a.forecast?.label!==mark?.label||a.forecast?.kind!==mark?.kind){
    a.forecast=mark;a.labelBox=null;this.resultLayout=null
    a.resultNode?.previousElementSibling.remove()
    a.resultNode?.remove();a.resultNode=null
    if(mark){
     a.hp.insertAdjacentHTML('beforeend',markHTML(mark,a.u))
     a.resultNode=a.hp.lastElementChild
    }
   }
   const bar=a.hp.querySelector('.health')
   if(!bar)continue
   if(r?.delta){
    bar.classList.add('forecast')
    bar.style.setProperty('--expected',clamp(100*r.hp/a.u.max,0,100)+'%')
    bar.style.setProperty('--current',clamp(100*a.u.hp/a.u.max,0,100)+'%')
    bar.style.setProperty('--change',r.delta>0?'#86ffab':'#ffe791')
   }else bar.classList.remove('forecast')
  }
  if(!this.editor&&mode!=='acting'){
   if(b.rescue&&!projection?.cells.includes(b.goal))draw(b.tiles[b.goal],b.rescue.uid?'beacon':'seal',this.over,5)
   if(b.goalHP&&!projection?.cells.includes(b.goal))draw(b.tiles[b.goal],b.goalSide?'redBeacon':'beacon',this.over,5)
   if(!planning)for(const t of shieldTiles(b))if(!plan.escort?.includes(t.i))draw(t,'shield',this.over,5)
   for(const t of bannerZone(b))draw(t,'banner',this.over,6)
   if(mode==='move')for(const i of plan.escort||[])draw(b.tiles[i],'escort',this.over,6)
   for(const t of waveTiles(b))draw(t,waveBlocked(b)?'barred':'wave',this.over,7)
  }
  if(b.tiles[hover])draw(b.tiles[hover],'hover',this.over,8)
 }
 pick(x,y,units=true,focus=null){
  if(!this.b)return
  const b=this.b
  const onPin=units&&!this.editor&&pinAt(this.goalPin,x,y)
  // A legal landing, an HP bar and a unit can all project onto one
  // patch of screen. Compare their centers before testing silhouettes.
  let direct,nearest=Infinity
  if(focus?.length){
   for(const i of focus){
    const p=this.point(b.tiles[i],.035),r=Math.hypot(p.x-x,p.y-y)
    if(r<this.pix*.176&&r<nearest){direct=b.tiles[i];nearest=r}
   }
  }
  if(onPin&&Math.hypot(x-this.goalPin.x,y-this.goalPin.y)<=nearest)return b.tiles[b.goal]
  if(units&&!this.editor){
   let body,score=1
   const point=(p,t,r,ry=r)=>{
    const gap=Math.hypot(p.x-x,p.y-y)
    if(gap<nearest&&Math.abs(p.x-x)<r&&Math.abs(p.y-y)<ry){nearest=gap;direct=t}
   }
   for(const a of this.models.values()){
    if(a.root.userData.fainted||a.root.scale.x<.05)continue
    const t=where(b,a.u),h=a.height
    const p=this.project(a.root.position.clone().add(v3(0,h*.48,0)))
    point(this.point(t,.035),t,this.pix*.18)
    point(p,t,this.pix*.105)
    if(a.labelPoint&&a.labelBox)point(a.labelPoint,t,a.labelBox.barWidth/2+2,Math.max(5,a.labelBox.bar*.85))
    const w=clamp(a.radius*.84,.32,.48)
    const d=Math.hypot((p.x-x)/(this.pix*w),(p.y-y)/(this.pix*Math.max(.32,h*.46*Math.cos(this.pose.pitch))))
    if(d<score){body=t;score=d}
    if(a.head&&h>1.05){
     const head=this.project(a.head.getWorldPosition(v3()))
     const near=Math.hypot(head.x-x,head.y-y)/(this.pix*.29)
     if(near<score){body=t;score=near}
    }
   }
   if(body&&!direct)return body
  }
  if(direct)return direct
  this.ray.setFromCamera(new T.Vector2(x*2/this.w-1,1-y*2/this.h),this.camera)
  const {origin,direction}=this.ray.ray
  let closest=Infinity,chosen
  for(const t of b.tiles){
   if(t.kind==='void'&&!this.editor)continue
   const pos=coord(b,t)
   const f=(pos.y+.03-origin.y)/direction.y
   if(f>closest)continue
   const a=origin.x+direction.x*f-pos.x,d=origin.z+direction.z*f-pos.z
   if(Math.abs(a)<=.51&&Math.abs(d)<=.51){closest=f;chosen=t}
  }
  return chosen
 }
 updateLabels(dt=0){
  if(!this.b)return
  const labels=[]
  if(this.editor)for(const n of this.labels.querySelectorAll('[data-tile]')){
   const t=this.b.tiles[+n.dataset.tile];if(!t)continue
   const p=this.point(t,.16);n.style.left=p.x+'px';n.style.top=p.y+'px'
  }
  for(const a of this.models.values()){
   const base=this.project(a.root.position)
   const top=Math.max(fieldCrown(a,this.pose),.42*Math.sin(this.pose.pitch))
   // Read the actual responsive CSS dimensions after a resize or status change.
   if(!a.labelBox||a.labelBox.w!==this.w||a.labelBox.h!==this.h){
    const bar=a.hp.querySelector('.health').getBoundingClientRect(),badge=a.hp.querySelector('.field-tags'),pointer=a.hp.querySelector('.pointer')
    const width=Math.ceil(Math.max(bar.width,badge?.offsetWidth||0))
    if(pointer)pointer.style.setProperty('--label-lift',(badge?.offsetHeight||0)+'px')
    const pointHeight=pointer?pointer.offsetHeight+parseFloat(getComputedStyle(pointer).bottom)+4:0
    const height=Math.ceil(Math.max(bar.height+(badge?.offsetHeight||0)+2,pointHeight))
    if(a.resultNode)a.resultSize={width:a.resultNode.offsetWidth,height:a.resultNode.offsetHeight}
    if(width)a.labelBox={w:this.w,h:this.h,width,height,bar:bar.height,barWidth:bar.width}
   }
   const bottom=Math.round(base.y-top*this.pix-5)
   labels.push({id:a.u.uid,node:a.hp,x:Math.round(base.x),y:bottom,half:this.pix*Math.max(.45,Math.min(.94,a.radius)),floor:base.y+this.pix*.2,
    width:a.labelBox?.width||0,height:a.labelBox?.height||0})
  }
  for(const {id,node,x,y} of stackLabels(labels)){
   node.style.transform='translate('+x+'px,'+y+'px)'
   const a=this.models.get(id)
   a.labelPoint={x,y:y-(a.labelBox?.bar||6)/2}
  }
  placeLinks(this,labels)
  placeResults(this,labels)
  if(this.goalPin)pointToGoal(this,this.goalPin,labels)
  fadeScene(this.garden.occluders,this.models,this.pose,dt,this.camera,this.garden.mask,this.treeFocus)
 }
 draw(ts){
  requestAnimationFrame(this.draw)
  if(!this.b||document.hidden||!this.w||!this.h)return
  if(ts-this.last<(this.covered&&!this.playing?155:this.settings.quality==='Low'?30:12))return
  const dt=Math.min(.1,(ts-this.last)*.001);this.last=ts
  let time=ts*.001
  const p=this.pose
  let changed=false
  this.openingCamera?.(ts)
  if(this.shot?.origin&&!this.settings.reduced){
   const {origin,sign,start}=this.shot
   const travel=Math.min(1,Math.max(0,(ts-start)/9800))
   this.view.angle=origin.angle+sign*.115*travel
   this.view.zoom=origin.zoom*(1+.074*travel)
  }
  for(const k in this.view){
   let d=this.view[k]-p[k];if(Math.abs(d)>.00001){p[k]+=d*(this.settings.reduced?1:Math.min(1,dt*(this.shot?4.75:13)));changed=true}
  }
  if(changed)this.layout()
  const focus=!this.shot&&!this.playing&&!this.covered&&!this.b.end&&this.models.get(this.selected??this.b.cur)
  for(const a of this.models.values()){
   const mark=focus&&a.forecast
   const match=focus&&this.reading===a.u.uid
   a.select(a===focus||!!mark||!!match,clamp((mark||match?2.8:1.6)/this.pix,.008,(mark||match) ? .075 : .036),mark?ink[mark.kind]:undefined)
   a.aura?.paint(this.settings.reduced?.36:time)
   a.glint?.tick(dt,this.camera,this.covered||this.playing,this.settings.reduced)
   a.update(dt*(this.settings.reduced&&!this.playing?.5:1))
   if(!a.walking&&!a.root.userData.fainted){
    a.root.rotation.y=a.stance.yaw
    if(floatsAtRest(a.u,a.model))a.root.position.y=this.anchor(a.u).y+a.stance.lift+.105+Math.sin(time*2.6+a.u.uid)*.038
   }
  }
  this.updateLabels(dt)
  const breeze=this.settings.reduced?0:time
  this.garden.animate(breeze,this.reverseWater?-breeze:breeze)
  if(this.markers.origin)this.markers.origin.opacity=.83+.15*Math.sin(time*5)
  this.particles.draw(this,time)
  this.selectionFade.render(this,focus&&(this.models.get(this.focusTarget)||focus),dt)
  if(this.settings.quality==='Low')this.gfx.render(this.scene,this.camera)
  else this.post.draw(this.gfx,this.scene,this.camera,p.pitch)
 }
}

Field.prototype.flyText=function(i,text,cls='',offset=0){
 const t=this.b.tiles[i];if(!t)return
 const n=document.createElement('div');n.className='fly-text '+cls;n.textContent=text
 const p=this.point(t,.71);n.style.left=p.x+'px';n.style.top=(p.y-20*offset)+'px'
 document.querySelector('#fx').appendChild(n);setTimeout(()=>n.remove(),1250)
}
// For a single impact, let the permanent terrain catch up while the
// particles are still playing. If the turn also ticks a weather change,
// a collapse or another cast, preserve their order through normal sync.
async function impactTerrain(field,ev,duration){
 const {b,fxToken:token}=field
 if(!ev.cells?.length||field.key===field.terrains())return
 const affected=new Set(ev.cells)
 if(ev.name==='Surf')for(const t of b.tiles){
  if(ev.cells.some(i=>Math.abs(t.x-b.tiles[i].x)+Math.abs(t.z-b.tiles[i].z)===1))affected.add(t.i)
 }
 if(b.tiles.some(t=>field.tileKeys[t.i]!==terrainKey(t)&&!affected.has(t.i)))return
 const was=new Set(field.garden.blockers.map(o=>o.key))
 const broken=field.garden.blockers.filter(o=>!o.t.prop)
 function size(o,k){
  const w=Math.max(.001,Math.sqrt(k))
  // Prop vertices are batched in board coordinates, so scale about the
  // foot of the object and leave its contact shadow on the ground.
  for(const {obj,contact} of o.parts){
   if(contact){obj.scale.setScalar(w);continue}
   obj.scale.set(w,Math.max(.001,k),w)
   obj.position.set(o.x*(1-w),o.y*(1-obj.scale.y),o.z*(1-w))
  }
 }
 if(broken.length)await tw(duration*.195,p=>{
  if(field.fxToken===token)for(const o of broken)size(o,1-p*p)
 })
 if(field.fxToken!==token)return
 field.rebuild()
 const growing=field.garden.blockers.filter(o=>!was.has(o.key))
 if(!growing.length)return
 for(const o of growing)size(o,0)
 await tw(duration*.34,p=>{
  if(field.fxToken===token)for(const o of growing)size(o,1-(1-p)**3)
 })
}

// The board already contains both final positions. Move their visible
// counterparts together during the cast so a swap never teleports an
// opponent or leaves a second wall on the landing square.
function exchange(field,ev,a,path,dig){
 const partner=field.models.get(ev.partner)
 const cover=ev.cover&&field.garden.blockers.find(o=>o.t.i===ev.path[1])
 const swapping=!!(partner||cover)
 const delta=path[0].clone().sub(path[1])
 const across=v3(-delta.z,0,delta.x).normalize()
 const source=partner?.root.position.clone()
 const start=cover&&v3(cover.x,cover.top,cover.z)
 const pieces=cover?cover.parts.map(({obj})=>({obj,base:obj.position.clone()})):[]
 if(partner){partner.walking=true;partner.ring.visible=false;partner.shadow.visible=false}
 if(cover)cover.key='prop-'+ev.path[0]+'-'+ev.cover
 return p=>{
  const arch=p===1?0:Math.sin(p*Math.PI)
  if(dig&&!swapping){
   // Sink through the departure surface and rise at the far end. Hide
   // the underground crossing even above a gap or a lower river bed.
   const depth=clamp(arch*1.81,0,1)
   a.root.position.y=mix(path[0].y,path[1].y,p)
   // placeStance restores the unmodified pose at the start of every step.
   // Move the model below the marker so its HP bar stays above the surface.
   a.show.position.y-=(a.height+.26)*depth
   a.show.scale.multiplyScalar(1-.999*clamp((arch-.47)*5,0,1))
   return
  }
  a.root.position.addScaledVector(across,(swapping ? .46 : 0)*arch)
  a.root.position.y+=arch*.18
  a.root.scale.setScalar(1-arch*(swapping ? .58 : .96))
  if(partner){
   partner.root.position.lerpVectors(source,path[0],p).addScaledVector(across,-arch*.46)
   partner.root.position.y+=arch*.49
   partner.root.scale.setScalar(1-.5*arch)
   if(p===1){
    partner.walking=false;partner.shadow.visible=partner.ring.visible=true
    stand(field.b,partner,path[0])
   }
  }
  if(cover){
   const offset=delta.clone().multiplyScalar(p).addScaledVector(across,-arch*.32)
   for(const {obj,base} of pieces){
    obj.position.copy(base).add(offset)
    if(obj===cover.obj)obj.position.y+=arch*.72
   }
   offset.y+=arch*.72
   cover.x=start.x+offset.x;cover.z=start.z+offset.z;cover.top=start.y+offset.y
  }
 }
}
Field.prototype.castFX=function(ev,len,playback=tw){return elementFX(this,ev,len,playback)}
Field.prototype.animate=async function(events,announce=()=>{},sound=()=>{}){
 this.playing=true
 this.phone.action(this,events)
 const b=this.b,token=this.fxToken,pace=this.settings.reduced?.12:1/(this.settings.speed||1)
 let offset=0
 const effects=[]
 // A voluntary switch already has a return and release. Forced send-outs
 // and a guest emerging from the seal get the same release on their own.
 const arrivals=new Set()
 if(!b.end&&!this.settings.reduced){
  const recalled=new Set(events.filter(e=>e.type==='recall').map(e=>e.to))
  for(const e of events){
   if(e.type!=='arrive'||recalled.has(e.uid))continue
   const v=unit(b,e.uid)
   if(v?.hp&&!v.reserve&&(v.escort||v.index!=null&&!v.wild&&!v.npc))arrivals.add(v.uid)
  }
 }
 const simple=events.filter(e=>e.type==='cast').length===1&&!events.some(e=>e.type==='walk'&&e.cover)
 for(const ev of events){
  if(token!==this.fxToken)break
  const a=this.models.get(ev.uid)
  if(ev.type==='walk'&&a){
   a.walking=true
   const path=ev.path.map(i=>groundPoint(b,a.u,b.tiles[i]))
   const steps=path.length-1
   const goal=poseAt(b,a,ev.path.at(-1),path.at(-1).y)
   const passenger=this.models.get(ev.ride?.uid)
   const riderStart=passenger?.root.position.clone()
   const carapace=passenger&&a.model===131?a.body.getObjectByName('waist'):null
   const landing=passenger?coord(b,b.tiles[ev.ride.to]):null
   if(passenger){passenger.walking=true;passenger.ring.visible=false;passenger.shadow.visible=false}
   const hop=ev.style==='hop',rest=hop&&a.show.rotation.clone()
   const lift=ev.style==='throw'||ev.style==='shift'
   const forced=lift||ev.style==='pull'||ev.style==='push'
   const dig=ev.style==='warp'&&events.some(e=>e.type==='cast'&&e.name==='Dig'&&e.uid===ev.uid&&e.to===ev.path.at(-1))
   const transfer=ev.style==='warp'?exchange(this,ev,a,path,dig):null
   const len=(hop?568:passenger?1140:lift?564:transfer?477:Math.min(970,(153*steps+108)))*pace
   const cadence=clamp((a.stride||2)*.16,.24,.54)*pace
   if(!transfer&&!forced)a.play('run',cadence,true,Math.min(.07,pace*.09))
   const fly=skyborn(a.u)
   const wake=passenger||ev.style==='dash'?crossingWake(this,a,path[0],path.at(-1),!passenger):null
   await tw(len,p=>{
    const travel=passenger?clamp((p-.17)/.66,0,1):transfer||lift?p*p*(3-2*p):forced?1-(1-p)**1.6:p
    const j=Math.min(steps-1,Math.floor(travel*steps)),t=travel*steps-j
    const prev=path[j],to=path[j+1]
    const target=Math.atan2(to.x-prev.x,to.z-prev.z)
    if(!forced&&!transfer)a.root.rotation.y+=wrap(target-a.root.rotation.y)*.48
    a.root.position.lerpVectors(prev,to,t)
    placeStance(a,a.stance,goal,travel)
    a.placeMarker(a.root.position,a.root.rotation.y)
    a.root.position.y+=mix(a.stance.lift,goal.lift,travel)
    if(hop){
     const rise=4*p*(1-p)
     const height=.71+Math.hypot(to.x-prev.x,to.z-prev.z)*.15+Math.abs(to.y-prev.y)*.48
     a.root.position.y+=height*rise
     a.show.rotation.x=rest.x+.39*rise*(2*p-1)
     a.show.rotation.z=rest.z+.24*rise*Math.sin(4*p*Math.PI)
    }else a.root.position.y+=fly?.13+.44*Math.sin(p*Math.PI):(.041+Math.abs(to.y-prev.y)*.54)*Math.sin(t*Math.PI)
    wake?.paint(travel)
    if(lift)a.root.position.y+=Math.sin(p*Math.PI)*(ev.style==='throw'?1.46:.89)
    transfer?.(travel)
    if(passenger){
     const saddle=carapace?carapace.getWorldPosition(v3()):a.root.position.clone()
     saddle.y+=a.height*(carapace?.277:.49)
     passenger.root.rotation.y=a.root.rotation.y
     const mount=clamp(p/.18,0,1),land=clamp((p-.82)/.18,0,1)
     passenger.root.position.lerpVectors(riderStart,saddle,mount).lerp(landing,land)
     passenger.root.position.y+=.32*(Math.sin(mount*Math.PI)+Math.sin(land*Math.PI))
     passenger.root.scale.setScalar(1-(mount-land)*.31)
    }
   })
   if(hop)a.show.rotation.copy(rest)
   wake?.dispose()
   if(token!==this.fxToken)break
   a.stance=goal;a.root.rotation.y=goal.yaw;placeStance(a,goal)
   a.walking=false;a.play('idle',null,true)
   if(passenger){
    passenger.root.scale.setScalar(1);passenger.walking=false
    passenger.ring.visible=passenger.shadow.visible=true
    stand(b,passenger,landing)
   }
  }else if(ev.type==='recall'&&a){
   const v=unit(b,ev.to)
   announce({uid:ev.uid,name:'Return!',element:'toss'})
   await switchFX(this,a,false,422*pace,tw)
   if(token!==this.fxToken)break
   await this.sync(arrivals)
   if(token!==this.fxToken)break
   const next=this.models.get(ev.to)
   if(next){
    announce({uid:ev.to,name:'Go!',element:'release'})
    await switchFX(this,next,true,465*pace,tw)
   }else if(v)this.flyText(ev.i,v.name)
  }else if(ev.type==='capture'){
   announce(ev)
   await captureFX(this,ev,2020*pace,tw,sound)
  }else if(ev.type==='cast'){
   if(a){
    if(a.aura?.name===ev.name){a.aura.dispose();a.aura=null}
    const from=b.tiles[ev.i],to=b.tiles[ev.to]
    // An attack can change a unit's facing without taking a step.
    const pos=groundPoint(b,a.u,from)
    const stance=poseAt(b,a,ev.i,pos.y)
    a.stance=stance;a.root.rotation.y=stance.yaw;placeStance(a,stance)
    a.placeMarker(pos,turnAngle(a.u.dir))
    const style=choreography(ev)
    const close=!style.support&&from!==to&&Math.abs(from.x-to.x)+Math.abs(from.z-to.z)<2
    a.play(close?'melee':'cast',((style.duration+123)/1000)*pace)
   }
   announce(ev)
   await wait(176*pace)
   if(token!==this.fxToken)break
   const {duration,reaction}=choreography(ev)
   effects.push(this.castFX(ev,duration*pace))
   await wait(duration*reaction*pace)
   if(simple&&token===this.fxToken)effects.push(impactTerrain(this,ev,duration*pace))
  }else if(ev.type==='transform'&&a){
   const u=unit(b,ev.uid)
   if(!u?.hp||u.reserve||u.transformed!==ev.id)continue
   if(!this.settings.reduced)await tw(95*pace,t=>a.root.scale.setScalar(1-.92*t*t))
   if(token!==this.fxToken)break
   const form=await this.syncActor(u)
   if(!form||token!==this.fxToken)break
   if(!this.settings.reduced){
    form.root.scale.setScalar(.08)
    await tw(268*pace,t=>form.root.scale.setScalar(1-.92*(1-t)**3+.058*Math.sin(t*Math.PI)))
    form.root.scale.setScalar(1)
   }
  }else if(ev.type==='faint'&&a){
   a.root.userData.fainted=true
   a.play('faint',.64*pace)
   effects.push(tw(655*pace,p=>{a.root.scale.setScalar(1-Math.pow(p,4));a.hp.style.opacity=1-p;a.ring.visible=false}))
  }else if(ev.type==='hp'){
   if(a&&ev.amount>0)a.play('hit',.38*pace)
   if(a)this.hp(a)
   this.flyText(ev.i,(ev.amount>0?'−':'+')+Math.abs(ev.amount),ev.amount>0?'damage':'heal')
   offset=1
  }else if(ev.type==='berry'){
   if(a)this.hp(a)
   this.flyText(ev.i,ev.name+' · '+ev.effect,'heal',offset++)
  }else if(ev.type==='label'){
   this.flyText(ev.i,ev.text,'',offset++)
  }
 }
 await Promise.all(effects)
 if(events.some(e=>e.type==='hp'||e.type==='label'||e.type==='berry'))await wait(170*pace)
 if(token===this.fxToken){
  await this.sync(arrivals)
  if(token!==this.fxToken)return
  if(arrivals.size){
   sound('release')
   await Promise.all([...arrivals].map(uid=>{
    const a=this.models.get(uid)
    if(a)return switchFX(this,a,true,435*pace,tw)
   }))
  }
  if(token!==this.fxToken)return
  this.playing=false
  if(b.end&&token===this.fxToken&&!this.settings.reduced){
   for(const a of this.models.values())if(a.u.side===(b.end==='win'?0:1))a.play('victory',1.12*pace)
   await wait(745*pace)
  }
 }
}

