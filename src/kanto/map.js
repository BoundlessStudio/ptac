import {textButton,btn,ib,ico,esc} from '../icons.js'
import {places,landmarks,routes,gymPlaces,adjacent} from './atlas.js'
import {access,roadOpen,trailTo} from './travel.js'
import {requests,storyline,complete} from '../story.js'
import {unmet,worldOpen,currentStep} from './progress.js'
import {clamp} from '../rules.js'
import {trackingHere} from '../trails.js'

const stops=new Map(places.map(p=>[p.id,[...storyline,...requests].filter(q=>q.place===p.id)]))
export const workAt=id=>stops.get(id)||[]
export const availableAt=(c,id)=>workAt(id).filter(q=>!unmet(c,q))
const dims=[1260,840]
const symbol={forest:'Trees',moon:'Mountain',rock:'Pickaxe',tower:'Castle',plant:'Zap',silph:'FlaskRound',hideout:'KeyRound',anne:'Sailboat',safari:'PawPrint',victory:'MountainSnow',cave:'Mountain',mansion:'Flame',lab:'FlaskConical',indigo:'Trophy',dojo:'BicepsFlexed',bill:'FlaskConical',seafoam:'Snowflake',diglett:'Pickaxe'}
export const placeIcon=p=>symbol[p.id]|| (p.kind==='town'?'Ball':p.kind==='route'?'Footprints':'MapPin')
export const pinName=(c,p)=>p.secret&&!c.visited.includes(p.id)?'Unknown location':p.name

const taskSigns={
 gym:['Medal','Gym challenge'],
 story:['BookMarked','Story mission'],
 request:['ScrollText','Local request'],
 target:['Flag','Following'],
 tracks:['Footprints','Tracked habitat']
}
// Filters change the illustration only. A hidden stop remains reachable via
// the directory, travel connections and Fly. Keep a followed request visible.
export function pinInfo(c,p,selection,settings={},step=currentStep(c)||null){
 const id=p.id,here=c.place===id,focus=id===selection
 const discovered=c.visited.includes(id),open=!access(c,id)
 const work=workAt(id),ready=work.filter(q=>!unmet(c,q))
 const marked=id===c.destination||!!c.focus&&step?.place===id
 const tracks=trackingHere(c,c.trail,p.region,id)
 const won=c.badges.includes(gymPlaces.indexOf(id))
 const cleared=discovered&&work.every(q=>complete(c,q))
 const hide=settings.mapCleared===false&&cleared&&!here&&!focus&&!marked&&!tracks
 const jobs=ready.filter(q=>!q.side||settings.mapRequests!==false||q.key===c.focus||q.key===step?.q?.key)
 const kinds=[]
 if(jobs.some(q=>q.gym||q.coach!=null))kinds.push('gym')
 if(jobs.some(q=>!q.side&&!q.gym&&q.coach==null))kinds.push('story')
 if(jobs.some(q=>q.side))kinds.push('request')
 const flag=marked?'target':tracks?'tracks':open?kinds[0]:''
 return {here,focus,discovered,open,marked,tracks,won,cleared,hide,kinds,flag,count:jobs.length}
}
function pin(c,p,selection,neighbors,settings,objective,step){
 const id=p.id,local=neighbors.has(id),major=p.kind==='town'||id==='indigo'
 const {here,focus,discovered,open,marked,tracks,won,cleared,hide,kinds,flag,count}=pinInfo(c,p,selection,settings,step)
 if(hide)return ''
 const name=pinName(c,p)
 const relevant=here||focus||marked||tracks||local||objective===id||flag==='gym'||major&&discovered
 const css=['k-pin',relevant?'key-stop':'',p.kind,major?'hub':'',here?'here':'',focus?'focus':'',discovered?'visited':'',open?'':'locked',local?'neighbor':'',marked?'target':'',tracks?'tracks':'',cleared?'cleared':'',flag?'task-'+flag:''].join(' ')
 const icon=here?'Ball':!open?'Lock':won?'Check':placeIcon(p)
 const tag=flag?taskSigns[flag]:null
 // One marker per stop at map scale. The current location, a locked
 // place and an earned Badge keep their recognizable signs.
 const combined=tag&&open&&!here&&!won
 const label=major?esc(name).replace(/ (City|Island|Plateau|Town)$/,'<span> $1</span>'):esc(name)
 const details=kinds.map(k=>taskSigns[k][1])
 if(marked)details.unshift('Following')
 if(tracks)details.push('Tracked habitat')
 const title=name+(here?' · You are here':!open?' · Locked · '+access(c,id):discovered?' · Visited':'')+(won?' · Badge earned':'')+
  (open&&count?' · '+count+' mission'+(count===1?'':'s')+' available':'')+(details.length?' · '+details.join(' · '):'')
 return btn('pin:'+id,`<span class="pin-mark">${ico(combined?tag[0]:icon,17)}</span>${tag&&!combined&&(!here||marked||tracks)?'<i>'+ico(tag[0],12)+'</i>':''}<b>${label}</b>${here?'<em>'+ico('MapPin',25)+'</em>':''}`,css+(combined?' one-sign':''),title,
  `style="left:${p.x/12.6}%;top:${p.y/8.4}%" data-place="${id}" aria-pressed="${focus}"${here?' aria-current="location"':''}${!open||tag||won?' data-notice':''}`)
}

export function mapLegend(settings){
 const key=Object.entries(taskSigns).map(([key,[symbol,s]])=>'<div class="task-'+key+'"><i>'+ico(symbol,16)+'</i>'+s+'</div>').join('')
 const toggle=(id,label)=>btn('mapOption:'+id,ico(settings[id]?'CircleCheck':'Minus',20)+label+'<b>'+(settings[id]?'On':'Off')+'</b>','map-show','', 'aria-pressed="'+!!settings[id]+'"')
 return '<div class="map-key">'+key+'</div><h3>Show on map</h3>'+toggle('mapRequests','Local request markers')+toggle('mapCleared','Completed places')+
  '<p class="note">A place is complete once you’ve visited and finished all its missions. Your location, selection and tracked stops stay visible. Find a place always lists every stop.</p>'
}
function roads(c,selection){
 const plan=trailTo(c,selection),path=[c.place,...plan.steps]
 const route=routes.map(r=>{
  const a=landmarks[r.a],b=landmarks[r.b]
  const index=path.indexOf(r.a)
  const active=index!==-1&&Math.abs(index-path.indexOf(r.b))===1&&path.includes(r.b)
  const visited=c.visited.includes(r.a)&&c.visited.includes(r.b)
  const open=roadOpen(c,r)&&!access(c,r.a)&&!access(c,r.b)
  const water=r.method==='water'||r.method==='ferry'
  const via=r.method==='ferry'?'Q'+(a.x+b.x)*.5+' '+(Math.max(a.y,b.y)+62)+' ':r.method==='coach'?'Q'+(a.x+b.x)*.5+' '+(a.y+24)+' ':'L'
  return `<path d="M${a.x} ${a.y} ${via}${b.x} ${b.y}" class="${active?'chosen':!open?'barred':visited?'known':''} ${water?'sea':''}"/>`
 }).join('')
 return `<svg aria-hidden="true" viewBox="0 0 1260 840" class="k-roads"><g>${route}</g></svg>`
}
export function mapArt(c,selection,night,settings={},all=false,objective){
 const step=currentStep(c)||null
 const neighbors=new Set(adjacent(c.place).map(a=>a.to))
 const stars=[[66,94],[78,87],[72,78],[30,97],[55,88],[64,81],[92,88],[85,92],[49,94],[69,85]]
 return `<div class="k-map${all?' k-detailed':''}${night?' k-night':''}" role="region" tabindex="0" aria-label="Kanto map. Drag to pan, pinch or use plus and minus to zoom. Arrow keys pan.">
  <div class="k-paper">
   <div class="k-geography"></div>
   <div aria-hidden="true" class="sea-lights">${stars.map(([x,y],i)=>`<i style="left:${x}%;top:${y}%;animation-delay:${-i*.65}s"></i>`).join('')}</div>
   <div aria-hidden="true" class="k-vapor"></div>
   ${roads(c,selection)}
   ${places.map(p=>pin(c,p,selection,neighbors,settings,objective,step)).join('')}
  </div>
  <div class="k-map-tools">
   ${btn('hubPlaces',ico('Layers',17)+'<span>'+(all?'Nearby':'All places')+'</span>','k-all','','aria-pressed="'+!!all+'"')}
   ${ib('mapLegend','SlidersHorizontal','Map symbols and filters','k-layers',19)}
  </div>
  <div class="k-toolbar"><div class="k-map-actions">${ib('atlasZoom:in','Plus','Zoom in','',19)}${ib('atlasZoom:out','Minus','Zoom out','',19)}${ib('atlasZoom:fit','Maximize','See all of Kanto','',18)}${ib('atlasZoom:here','LocateFixed','Find my location','',19)}</div>
  ${textButton('destinations',ico('Search',16)+'<span>Find a place</span>','k-search','Search or browse all locations')}</div>
  <div class="k-scale" aria-hidden="true"><i></i><span></span></div>
 </div>`
}

// A label is also part of its button. Place it in the free space around
// the marker, never over somebody else's hit target or the map controls.
function labelsOn(root,paper){
 const byRank=el=>el.classList.contains('focus')?0:el.classList.contains('here')?1:el.classList.contains('target')||el.classList.contains('tracks')?2:el.classList.contains('hub')?3:el.classList.contains('neighbor')?4:5
 const pins=[...paper.querySelectorAll('.k-pin')].map(el=>({
  el,p:landmarks[el.dataset.place],text:el.querySelector('b'),rank:byRank(el),
  dot:el.querySelector('.pin-mark'),badge:el.querySelector('i'),marker:el.querySelector('em'),
 })).sort((a,b)=>a.rank-b.rank||(a.rank>3?Math.min(a.p.x,1260-a.p.x)-Math.min(b.p.x,1260-b.p.x):0))
 const panel=root.closest('.k-world')?.querySelector('.k-side')
 const controls=[...root.querySelectorAll('.k-map-actions,.k-search,.k-map-tools,.k-scale')]
 if(panel)controls.push(panel)
 // On the overview, the lab and Cinnabar can be only ten pixels apart.
 // Allow a short leader line when even two tap centers would overlap.
 const offsets=[]
 // At a 320px width a control and a neighboring pin can block the first
 // 32 pixels of coast. Use the nearest extra ring only when necessary.
 for(let r=4;r<=100;r+=4)for(let i=0;i<24;i++){
  const a=i*Math.PI/12
  offsets.push([Math.round(Math.cos(a)*r),Math.round(Math.sin(a)*r)])
 }
 const rect=(x,y,w,h)=>({x,y,w:w/2,h:h/2})
 const candidates=(row,x,y,width,height)=>{
  const {w,h}=row,offset=Math.max(13,row.half)+4
  const cx=clamp(x,w/2+3,width-w/2-3)
  const cy=clamp(y,h/2+3,height-h/2-3)
  return [
   rect(cx,y+offset+h/2,w,h),
   rect(cx,y-(row.here?44:row.flag?24:offset)-h/2,w,h),
   rect(x+(row.flag?24:offset)+w/2,cy,w,h),
   rect(x-offset-w/2,cy,w,h)
  ]
 }
 const overlap=(a,b,gap)=>Math.abs(a.x-b.x)<a.w+b.w+gap&&Math.abs(a.y-b.y)<a.h+b.h+gap
 let measured='',fixed=[]
 function place(box,left,top,scale,refresh){
  const {width,height}=box
  const detail=scale<.48?'far':scale<.88?'near':'full'
  const size=[width,height,detail,innerWidth,innerHeight,document.fonts.status].join('/')
  // Measure with the real typeface once. Dragging the map only changes
  // coordinates. Hidden captions retain their dimensions for this pass.
  if(refresh||size!==measured){
   root.dataset.detail=detail
   root.classList.toggle('short-names',detail!=='full')
   root.classList.toggle('compact',width<760||height<560)
   for(const row of pins){
    const {el,text,dot,badge,marker}=row
    row.hidden=!el.offsetWidth
    row.half=Math.max(5,dot.offsetWidth/2)
    row.flag=!!badge?.offsetWidth
    row.here=!!marker?.offsetWidth
    row.w=text.offsetWidth+1;row.h=text.offsetHeight+1
   }
   fixed=[...controls].filter(el=>el.offsetWidth).map(el=>{
    const r=el.getBoundingClientRect()
    return rect(r.x-box.x+r.width/2,r.y-box.y+r.height/2,r.width,r.height)
   }).filter(r=>r.x-r.w<width-1&&r.y-r.h<height-1)
   measured=size
  }
  const taken=[...fixed],marks=[]
  const fits=v=>v.x-v.w>=1&&v.y-v.h>=1&&v.x+v.w<=width-1&&v.y+v.h<=height-1
  let focusName
  for(const row of pins){
   if(row.hidden)continue
   const ax=row.p.x*scale+left,ay=row.p.y*scale+top
   const radius=Math.max(13,row.half)
   let x=ax,y=ay
   // Include a pin as soon as any part of its 32px button enters the
   // viewport. A sliver under the header or toolbar cannot be tapped.
   if(ax>-16&&ay>-16&&ax<width+16&&ay<height+16){
    const safe=(u,v)=>u>=radius+1&&v>=radius+1&&u<=width-radius-1&&v<=height-radius-1
     &&!fixed.some(t=>overlap(t,rect(u,v,radius*2,radius*2),2))
     &&(!focusName||!overlap(focusName,rect(u,v,2*radius,2*radius),2))
     &&!marks.some(t=>Math.max(Math.abs(t.x-u),Math.abs(t.y-v))<Math.max(29,radius+t.radius+2))
    // Before placing the other pins, make room for the selected
    // place AND its name. Near the coast a pin alone can fit between
    // the toolbars while all four caption positions are blocked.
    const selected=row.rank===0
    const reserve=(u,v)=>candidates(row,u,v,width,height).find(q=>
     fits(q)&&!fixed.some(t=>overlap(t,q,2))&&
     (!row.flag||!overlap(q,rect(u+12,v-11,17,17),2)))
    if(!safe(x,y)||selected&&!reserve(x,y)){
     const usable=([dx,dy])=>safe(ax+dx,ay+dy)
     const delta=selected&&offsets.find(d=>usable(d)&&reserve(ax+d[0],ay+d[1]))||offsets.find(usable)
     if(delta){x+=delta[0];y+=delta[1]}
    }
    if(selected)focusName=reserve(x,y)
    marks.push({x,y,radius})
   }
   row.x=x;row.y=y
   const dx=x-ax,dy=y-ay
   if(row.dx!==dx||row.dy!==dy){
    row.dx=dx;row.dy=dy
    row.el.style.margin=dy+'px 0 0 '+dx+'px'
    row.el.style.setProperty('--leader',Math.hypot(dx,dy)+'px')
    row.el.style.setProperty('--direction',Math.atan2(-dy,-dx)+'rad')
   }
   taken.push(rect(x,y,radius*2,radius*2))
   if(row.flag)taken.push(rect(x+12,y-11,17,17))
   if(row.here)taken.push(rect(x,y-28,20,26))
  }
  for(const row of pins){
   if(row.hidden)continue
   const {el,rank,text,x,y}=row
   const show=rank<=3||rank===4&&(row.p.kind!=='route'||scale>=1.1)||scale>=1.5
   const on=x>=0&&x<=width&&y>=0&&y<=height
   const choices=candidates(row,x,y,width,height)
   const clear=v=>fits(v)&&!taken.some(t=>overlap(t,v,1.5))
   let spot=on&&show&&choices.find(clear)
   // A dense coast may leave room beside the marker, just off center.
   // Keep the anchor on the facing edge of the caption.
   if(!spot&&on&&show&&rank<=3){
    for(const shift of [5,-5,10,-10,16,-16,22,-22]){
     const vary=choices.map((v,i)=>i<2?{...v,x:v.x+shift}:{...v,y:v.y+shift})
     spot=vary.find((v,i)=>(i<2?Math.abs(v.x-x)<=v.w-2:Math.abs(v.y-y)<=v.h-2)&&clear(v))
     if(spot)break
    }
   }
   if(spot)taken.push(spot)
   el.classList.toggle('caption',!!spot)
   const pos=spot||choices.find(fits)||choices[0]
   text.style.left=16+pos.x-x+'px'
   text.style.top=16+pos.y-y+'px'
  }
 }
 return {place,blocked:(x,y)=>fixed.some(t=>overlap(t,rect(x,y,26,26),2))}
}

// Constraining the rendered map to a wider screen must not become a
// new player choice. Reapply the requested framing when space returns.
const requested=new WeakMap()
export const mapPreference=camera=>requested.get(camera)||camera
// Screen-space pin sizes stay constant, even at maximum zoom. Only the
// illustrated surface and road coordinates change scale.
export function bindMap(app,focus){
 const root=app.modal.querySelector('.k-map'),paper=root.querySelector('.k-paper')
 const labels=labelsOn(root,paper)
 const world=root.closest('.k-world'),panel=world.querySelector('.k-side')
 const camera=app.mapCamera??={x:630,y:420,z:1,auto:true}
 const held=new Map()
 let scale,left,top,width,height,last,pinch,drag=false,box
 const pixel=(x,y)=>[x-box.left,y-box.top]
 const remember=()=>requested.set(camera,{x:camera.x,y:camera.y,z:camera.z,auto:false})
 if(!camera.auto&&!requested.has(camera))remember()
 function position(refresh=false,manual=false){
  if(world.classList.contains('k-local'))return
  box=root.getBoundingClientRect();width=box.width;height=box.height
  if(!width||!height)return
  const fit=Math.min(width/dims[0],height/dims[1])
  const gap=panel.getBoundingClientRect().left-box.left
  if(!manual&&!camera.auto)Object.assign(camera,mapPreference(camera))
  if(camera.auto){
   const mobile=world.classList.contains('k-split')
   const cover=Math.max(width/dims[0],height/dims[1])
   camera.z=mobile?Math.max(.78,cover)/fit:cover/fit<1.15?cover/fit:1
   const target=landmarks[app.mapSelected]||landmarks[app.c.place]
   camera.x=mobile?target.x+(gap>width*.35&&gap<width*.9?(width-gap)/2/(fit*camera.z):0):630
   camera.y=mobile?target.y:420
  }
  camera.z=clamp(camera.z,1,Math.max(3,2.4/fit))
  scale=fit*camera.z
  const w=dims[0]*scale,h=dims[1]*scale
  // The journey card covers the southeast in short landscape views.
  // Use the empty margin on the west when fitting the whole region.
  const inset=height<270&&gap>width*.35&&gap<width*.9?(width-gap)/4:0
  left=w<=width?Math.max(0,(width-w)*.5-inset):clamp(width/2-camera.x*scale,width-w,0)
  top=h<=height?(height-h)*.5:clamp(height/2-camera.y*scale,height-h,0)
  camera.x=(width/2-left)/scale;camera.y=(height/2-top)/scale
  paper.style.cssText=`width:${w}px;height:${h}px;transform:translate3d(${left}px,${top}px,0)`
  if(manual)remember()
  labels.place(box,left,top,scale,refresh)
 }
 app.layoutAtlas=position
 function zoom(n,x=width/2,y=height/2,dx=0,dy=0){
  camera.auto=false
  const z=camera.z
  camera.z=clamp(z*n,1,Math.max(3,2.4*z/scale))
  const change=1-z/camera.z
  camera.x+=((x-width/2)*change-dx*z/camera.z)/scale
  camera.y+=((y-height/2)*change-dy*z/camera.z)/scale
  position(false,true)
 }
 function center(p){
  camera.auto=false
  const fit=scale/camera.z
  camera.z=Math.max(camera.z,Math.min(3,.84/fit))
  const gap=panel.getBoundingClientRect().left-box.left
  camera.x=p.x+(gap>width*.35&&gap<width*.9?(width-gap)/2/(fit*camera.z):0)
  camera.y=p.y
  position(false,true)
 }
 app.mapZoom=op=>{
  if(op==='fit'){camera.auto=false;camera.z=1;position(false,true)}
  else if(op==='here'){app.mapSelected=app.c.place;center(landmarks[app.c.place]);app.world()}
  else zoom(op==='in'?1.35:1/1.35)
 }
 root.addEventListener('wheel',e=>{
  e.preventDefault()
  zoom(Math.exp(clamp(-e.deltaY*.002,-.34,.34)),...pixel(e.clientX,e.clientY))
 },{passive:false})
 root.addEventListener('keydown',e=>{
  if(e.key==='+'||e.key==='='||e.key==='-'){e.preventDefault();return zoom(e.key==='-'?.8:1.25)}
  const dir={ArrowLeft:[1,0],ArrowRight:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key]
  if(dir){e.preventDefault();camera.auto=false;camera.x-=dir[0]*80/scale;camera.y-=dir[1]*80/scale;position(false,true)}
 })
 root.addEventListener('focusin',e=>{
  const p=landmarks[e.target.dataset.place]
  if(!p||!e.target.matches(':focus-visible'))return
  const x=p.x*scale+left,y=p.y*scale+top
  if(x<30||y<30||x>width-30||y>height-36||labels.blocked(x,y))center(p)
 })
 function sample(){
  const [a,b]=held.values()
  if(!a)return null
  if(!b)return [...a,0]
  return [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1])]
 }
 root.addEventListener('pointerdown',e=>{
  if(e.button!==0||held.size>=2||e.target.closest('.k-map-actions,.k-search,.k-map-tools'))return
  if(!held.size){drag=false;box=root.getBoundingClientRect()}
  else drag=true
  held.set(e.pointerId,pixel(e.clientX,e.clientY))
  last=sample()
  if(held.size===2)pinch={x:(last[0]-left)/scale,y:(last[1]-top)/scale,z:camera.z,d:last[2]}
 })
 root.addEventListener('pointermove',e=>{
  if(!last||!held.has(e.pointerId))return
  held.set(e.pointerId,pixel(e.clientX,e.clientY))
  const now=sample(),dx=now[0]-last[0],dy=now[1]-last[1]
  if(!drag&&Math.hypot(dx,dy)<5&&held.size===1)return
  drag=true;root.classList.add('panning')
  if(!root.hasPointerCapture(e.pointerId))root.setPointerCapture(e.pointerId)
  // Both contacts arrive as separate events. Anchor to the original
  // midpoint so a temporary clamp at either edge cannot shift the map.
  if(pinch?.d&&now[2]){
   const fit=scale/camera.z
   camera.auto=false
   camera.z=clamp(pinch.z*now[2]/pinch.d,1,Math.max(3,2.4/fit))
   camera.x=pinch.x-(now[0]-width/2)/(camera.z*fit)
   camera.y=pinch.y-(now[1]-height/2)/(camera.z*fit)
   position(false,true)
  }else zoom(1,last[0],last[1],dx,dy)
  last=now
 })
 const lift=e=>{
  // A touch starts with implicit capture on the child under the finger.
  // Moving capture up to the map sends the child a bubbling loss event,
  // even though the map is still receiving the same pointer.
  if(e.type==='lostpointercapture'&&e.target!==root)return
  if(!held.delete(e.pointerId))return
  last=sample()
  if(held.size<2)pinch=null
  if(!last)root.classList.remove('panning')
 }
 for(const event of ['pointerup','pointercancel','lostpointercapture','pointerleave'])root.addEventListener(event,lift)
 root.addEventListener('click',e=>{
  if(drag&&e.detail&&!e.target.closest('.k-map-actions,.k-search,.k-map-tools')){e.stopPropagation();e.preventDefault()}
  drag=false
 },true)
 position()
 if(focus&&scale)center(landmarks[focus])
 // Both observed boxes are sized by the hub. Updating their absolutely
 // positioned paper and pins cannot resize either. Fit in the observer's
 // pre-paint phase so rotation never shows the previous viewport's crop.
 const observer=new ResizeObserver(()=>position(true))
 observer.observe(root);observer.observe(panel)
 app.releaseMap=()=>{observer.disconnect();app.releaseMap=null;app.mapZoom=null;app.layoutAtlas=null}
}
