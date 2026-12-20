import {clamp} from './rules.js'
import {active,unit} from './combat.js'
import {coord} from './garden.js'
import {currentStep} from './lesson.js'

// Keep the tablet and desktop camera, formation editor and story shots separate.
export const phoneSize=(w,h)=>w<=h?w<=660:h<=530&&w<1024

// CSS lays out the controls. Measure their actual edges on a layout change,
// never during a drag, so wrapped text, safe areas and short screens all work.
function playArea(w,h){
 const bounds=document.querySelector('#hud .hud-top,#hud .intro-ribbon')?.getBoundingClientRect()
 const area={left:bounds?.left||0,top:0,right:bounds?.right||w,bottom:h}
 const rect=el=>el.getBoundingClientRect()
 const shown=el=>el.offsetWidth&&getComputedStyle(el).visibility!=='hidden'
 const side=w>h
 for(const el of document.querySelectorAll('#hud .palette,#float .aim-panel,#hud .lesson')){
  if(!shown(el))continue
  const r=rect(el)
  if(side)area.left=Math.max(area.left,r.right+5)
  else area.bottom=Math.min(area.bottom,r.top-5)
 }
 for(const el of document.querySelectorAll('#hud .mission-block,#hud .order,#hud .tools,#hud .intro-ribbon,#hud .lesson-tiles,#hud .field-order')){
  if(shown(el))area.top=Math.max(area.top,rect(el).bottom+3)
 }
 for(const el of document.querySelectorAll('#hud .vitals,#hud .end-panel,#hud .dock,#hud .acting,#hud .field-welcome')){
  // During a hold the terrain report replaces the welcome in the same spot.
  if(el.offsetWidth)area.bottom=Math.min(area.bottom,rect(el).top-4)
 }
 return area
}

const centered={x:0,y:0,zoom:1}
export class PhoneField{
 enabled=false
 overview=false
 points=[]
 reset(){
  this.overview=false
  this.actor=null
  this.points=[]
  this.manual=false
 }
 toggle(field){
  if(!this.overview)this.detailZoom=field.view.zoom
  this.overview=!this.overview
  this.manual=false
  const view={...centered,zoom:this.overview?1:this.detailZoom??1}
  Object.assign(field.view,view)
  Object.assign(field.pose,view)
  this.label()
  field.layout()
 }
 label(){
  const el=document.querySelector('#hud [data-act="fieldView"]')
  if(!el)return
  el.setAttribute('aria-pressed',String(this.overview))
  el.title=this.overview?'Follow the active Pokémon':'See the whole battlefield'
  el.setAttribute('aria-label',el.title)
 }
 measure(field,hoverOnly=false){
  const {w,h}=field
  const enabled=!!(field.b&&!field.editor&&phoneSize(w,h)&&document.querySelector('#hud .field-switches'))
  if(enabled!==this.enabled){
   this.enabled=enabled
   document.body.classList.toggle('phone-field',enabled)
   if(!enabled){
    const undo=document.querySelector('#hud .palette.skills [data-act="move"].command')
    if(undo)document.querySelector('#hud .dock')?.prepend(undo)
    document.querySelector('#hud .field-tools-toggle')?.setAttribute('aria-expanded','false')
    if(this.manual||this.overview){
     Object.assign(field.view,centered)
     Object.assign(field.pose,centered)
    }
    this.overview=this.manual=false
   }
  }
  if(!enabled)return
  const undo=document.querySelector('#hud .dock.moved [data-act="move"]')
  const close=document.querySelector('#hud .palette.skills .panel-head [data-act="back"]')
  if(undo&&close)close.before(undo)
  this.label()
  const welcome=document.querySelector('#hud .field-welcome')
  welcome?.style.removeProperty('--free-spot')
  if(!this.area||!hoverOnly)this.area=playArea(w,h)
  this.pinArea=this.area
  this.report=document.querySelector('#stepout .step-report')||(welcome?.offsetWidth?welcome:null)
 }
 // Slide the terrain readout into an open corner on short screens. The
 // battlefield and its hit targets stay fixed for the duration of the hold.
 placeReport(field){
  const el=this.report
  if(!el)return
  this.report=null
  el.style.removeProperty('--free-spot')
  const bar=document.querySelector('#hud .hud-foot').getBoundingClientRect()
  const spots=[...field.models.values()].map(a=>field.point(field.b.tiles[a.u.i],.26))
  const t=field.b.tiles[this.step]
  if(t)spots.push(field.point(t,.035))
  // A wild encounter has a Run button and often three targets. With a
  // wide forecast, every corner may cover someone. Try a narrower wrap
  // only if necessary, and discard it if it would cover the turn order.
  const measure=()=>{
   const box=el.getBoundingClientRect(),{width:w,height:h}=box
   let score=Infinity,at
   const top=this.area.top+2,bottom=bar.top-5-h
   const rows=[box.y,top,(top+bottom)/2]
   const columns=[box.x,bar.left,bar.right-w]
   for(const y of rows)for(const x of columns){
    let cost=50*(Math.max(0,top-y)+Math.max(0,y-bottom))
    for(const p of spots){
     const dx=p.x-clamp(p.x,x,x+w),dy=p.y-clamp(p.y,y,y+h)
     const dist=Math.hypot(dx,dy)
     cost+=dist<1?10:Math.max(0,1-dist/(field.pix*.65))
    }
    if(cost<score){at=[x-box.x,y-box.y];score=cost}
   }
   return {box,score,at}
  }
  el.classList.remove('wrap-report')
  let pick=measure()
  if(pick.score>=10&&bar.width>420&&el.classList.contains('step-report')){
   el.classList.add('wrap-report')
   const alternative=measure()
   if(alternative.score<pick.score)pick=alternative
   else el.classList.remove('wrap-report')
  }
  const {box:r,at}=pick
  el.style.setProperty('--free-spot',at.map(n=>Math.round(n)+'px').join(' '))
  // When the hint uses a whole row, reserve its final location for the
  // objective pin. Reframing the camera here would move the inspected tile.
  if(r.width>bar.width*.72){
   this.pinArea=at[1]<0?{...this.area,top:r.bottom+at[1]+4,bottom:bar.top-5}
    :{...this.area,bottom:r.top-4}
  }
 }
 // Only confirmed selections and the lesson guide frame another tile.
 // Hovering or holding a destination must leave the grid under the finger.
 track(field,mode,plan){
  const b=field.b,u=active(b)
  if(!u||field.editor||mode==='acting')return
  this.step=plan.step
  const guide=currentStep(b)
  const focus=plan.anchor??plan.aim??plan.reading?.i??(plan.coverage?unit(b,plan.scout)?.i:guide?.[2])
  const changed=this.actor!==u.uid
  if(this.enabled&&(changed||focus!=null&&focus!==this.target&&!this.overview)){
   field.pose.x=field.pose.y=field.view.x=field.view.y=0
   this.manual=false
  }
  this.actor=u.uid
  this.target=focus
  const ids=new Set([u.i])
  if(focus!=null){
   ids.add(focus)
   if(plan.compare)ids.add(plan.source)
   for(const hit of plan.projection?.rows||[])ids.add(unit(b,hit.uid)?.i)
  }
  // Oak’s capture exercises have a single moving target. Keep the
  // target in view alongside the active partner and suggested step.
  if(b.tutorial==='catch'||b.tutorial==='catch2'){
   const marked=unit(b,b.mark)
   if(marked?.hp)ids.add(marked.i)
  }
  this.points=[...ids].filter(i=>b.tiles[i])
 }
 // Follow the whole action, including AI turns, jumps, knockback, throws
 // and delayed impacts. Frame once per sequence to keep multi-hit moves steady.
 action(field,events){
  if(!this.enabled||this.overview)return
  const ids=new Set()
  for(const e of events){
   if(e.type==='walk')for(const i of e.path)ids.add(i)
   if(e.type==='cast'||e.type==='capture'){
    ids.add(e.i);ids.add(e.to)
    if(e.cells)for(const {u} of field.models.values())if(e.cells.includes(u.i))ids.add(u.i)
   }
   if(['recall','forage','instinct','posture','hp','label','berry'].includes(e.type))ids.add(e.i)
  }
  if(ids.size&&(field.b.tutorial==='catch'||field.b.tutorial==='catch2')){
   // Keep the chase in one frame, even when a peck or guard follows a step.
   for(const v of field.b.units)if(v.hp&&!v.reserve&&(!v.side||v.uid===field.b.mark))ids.add(v.i)
  }
  const tiles=[...ids].filter(i=>field.b.tiles[i])
  if(!tiles.length)return
  this.points=tiles
  this.manual=false
  field.pose.x=field.pose.y=field.view.x=field.view.y=0
  field.layout()
 }
 // Orthographic horizontal and vertical coordinates, in tile units. Keep
 // the active partner close to center, looking into the map. Pull back only
 // as far as needed for a selected target and the other affected partners.
 frame(field,p){
  const {w,h,b}=field,{left,top,right,bottom}=this.area
  const width=Math.max(128,right-left),height=Math.max(108,bottom-top)
  const cos=Math.cos(p.angle),sin=Math.sin(p.angle),up=Math.cos(p.pitch),depth=Math.sin(p.pitch)
  const spanX=b.w*Math.abs(cos)+b.h*Math.abs(sin)
  const spanY=(b.w*Math.abs(sin)+b.h*Math.abs(cos))*depth
  let pixels,x=0,y=0
  if(this.overview||!this.points.length){
   pixels=Math.min(width/(spanX+.65),height/(spanY+1.8*up+.65))
  }else{
   let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity
   for(const i of this.points){
    const tile=b.tiles[i],v=coord(b,tile)
    const sx=v.x*cos-v.z*sin,sy=(v.y-.69)*up-(v.x*sin+v.z*cos)*depth
    const mon=b.units.find(a=>a.i===i&&!a.reserve&&a.hp)
    const rise=mon?(field.models.get(mon.uid)?.height||1)*up:0
    minX=Math.min(minX,sx-.64);maxX=Math.max(maxX,sx+.64)
    minY=Math.min(minY,sy-.60);maxY=Math.max(maxY,sy+rise+.58)
    if(i===this.points[0]){
     x=sx-clamp(sx*.68,-1.65,1.65)
     y=sy-clamp(sy*.62,-.8,.8)+.32*up
    }
   }
   const fit=Math.min(width/(maxX-minX),height/(maxY-minY))
   pixels=Math.min(76,width/(w>h?7.7:6.25),height/4.25,fit)
   // Preserve pinch zoom where possible. Re-center a new selection if it
   // would be outside the zoomed-in view, without limiting manual inspection.
   if(!this.manual&&p.zoom>1&&pixels*p.zoom>fit)field.view.zoom=p.zoom=fit/pixels
   const scale=this.manual?pixels:pixels*Math.max(1,p.zoom)
   const hx=width/(2*scale),hy=height/(2*scale)
   x=clamp(x,maxX-hx,minX+hx)
   y=clamp(y,maxY-hy,minY+hy)
  }
  const size=w/(pixels*p.zoom),v=size*h/w
  const dx=(w-left-right)/(2*w),dy=(top+bottom-h)/(2*h)
  this.origin={x:-dx,y:dy}
  this.limits=[(-spanX/2-x)/size,(spanX/2-x)/size,(-spanY/2-1-y)/v,(spanY/2+1-y)/v]
  return {size,x:x/size+dx,y:y/v+dy}
 }
 pan(field,dx,dy){
  const [x0,x1,y0,y1]=this.limits
  const p=field.view
  p.x=clamp(p.x-dx/field.w,x0,x1)
  p.y=clamp(p.y+dy/field.h,y0,y1)
  this.manual=true
 }
}
