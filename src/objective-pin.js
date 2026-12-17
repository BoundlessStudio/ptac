import {barrierUp,layerHP} from './barriers.js'
import {clamp,color,types,iconNames} from './rules.js'
import {beaconGuard} from './combat.js'
import {ico} from './icons.js'

// A flag can fade in front of a Pokémon. Point back to its actual tile,
// even when another Pokémon stands between the flag and the camera.
export function makePin(b,parent){
 const node=document.createElement('div')
 node.className='beacon-pin';node.setAttribute('aria-hidden','true')
 const ward=barrierUp(b)
 const symbol=ward?iconNames[types.indexOf(b.barrier)]:beaconGuard(b)?'ShieldCheck':'Flag'
 node.style.setProperty('--pin',ward?color(b.barrier):b.goalSide?'#ff866f':'#8ddcff')
 node.innerHTML='<span>'+ico(symbol,14)+layerHP(b)+'</span>'
 parent.appendChild(node)
 return {node}
}
export function previewGoal(pin,p){
 if(!pin)return
 const damage=p?.goal||0,icon=p?.ownBeacon?'TriangleAlert':p?.delay?'Clock':''
 if(pin.damage===damage&&pin.icon===icon)return
 pin.damage=damage;pin.icon=icon;pin.sized=null
 const pill=pin.node.firstElementChild
 pill.querySelector('b')?.remove()
 if(damage>0)pill.insertAdjacentHTML('beforeend','<b class="beacon-result'+(p.ownBeacon?' risk':'')+'">'+(icon?ico(icon,13):'')+'−'+damage+'</b>')
}

export function hudObstacles(cache,w,h){
 const hud=document.getElementById('hud')?.firstElementChild
 const panel=document.getElementById('float')?.firstElementChild
 const step=document.querySelector('#stepout .step-report')
 if(cache.controls&&cache.hud===hud&&cache.panel===panel&&cache.w===w&&cache.h===h&&cache.step===step)return cache.controls
 Object.assign(cache,{w,h,hud,panel,step})
 return cache.controls=[...document.querySelectorAll('#hud .order,#hud .tools,#hud .mission-block,#hud .camera-tools,#hud .side-tools,#hud .hud-foot>*,#hud .step-report,#hud .palette.skills,#float .panel,.phone-field #hud .field-order,.phone-field #hud .palette')]
  .map(node=>node.getBoundingClientRect()).filter(r=>r.width&&r.height)
}
export function pinAt(pin,x,y){
 return pin&&!pin.node.hidden&&Math.abs(x-pin.x)<=pin.width/2&&Math.abs(y-pin.y)<=pin.height/2
}
export function pointToGoal(field,pin,labels){
 const {w,h,pix,b}=field
 const p=field.point(b.tiles[b.goal],.32)
 const area=field.phone?.enabled&&field.phone.pinArea
 const outside=!area&&(p.x<0||p.x>w||p.y<0||p.y>h)
 if(pin.node.hidden!==outside)pin.node.hidden=outside
 if(outside)return
 const blocked=hudObstacles(pin,w,h)
 if(blocked!==pin.sized){
  const el=pin.node.firstElementChild
  pin.width=el.offsetWidth||46;pin.height=el.offsetHeight||22
  pin.sized=blocked
 }
 const fw=pin.width/2,fh=pin.height/2
 const edge=area&&(p.x<area.left+fw||p.x>area.right-fw||p.y<area.top+fh||p.y>area.bottom-fh)
 pin.node.classList.toggle('off-field',!!edge)
 const above=Math.max(.45,1.14*Math.cos(field.pose.pitch))*pix
 const below=(.35*Math.cos(field.pose.pitch)+.48*Math.sin(field.pose.pitch))*pix
 const across=.49*pix
 const choices=[[0,-above-fh-5],[0,below+fh+4],[across+fw+4,0],[-across-fw-4,0]]
 const inset=edge?13:4
 const fitX=x=>area?clamp(x,area.left+fw+inset,area.right-fw-inset):x
 const fitY=y=>area?clamp(y,area.top+fh+inset,area.bottom-fh-inset):y
 const cx=fitX(p.x),cy=fitY(p.y)
 // Prefer a short, steady pointer. Use a diagonal only if nearby models,
 // HP bars or the interface occupy all four faces of the objective.
 let best
 for(const [jitter,slack] of [[0,0],[.8,0],[1.5,5],[2,14],[3,25],[4,40],[6,56]]){
  // An edge-clamped marker may share a narrow lane with an HP bar.
  // Only search farther down that lane if every nearby spot is blocked.
  if(jitter>2&&best.score<360)break
  for(let n=0;n<4;n++)for(const sign of jitter?[1,-1]:[1]){
   const [dx,dy]=choices[n]
   const ax=edge?0:dx,ay=edge?0:dy
   const x=Math.round(fitX(cx+ax+(n<2?sign*jitter*fw:Math.sign(dx)*slack)))
   const y=Math.round(fitY(cy+ay+(n<2?Math.sign(dy)*slack:sign*jitter*fh)))
   const overlaps=(r,pad=3)=>x+fw+pad>r.left&&x-fw-pad<r.right&&y+fh+pad>r.top&&y-fh-pad<r.bottom
   let score=n*.35+jitter*6+slack
   if(x-fw<3||y-fh<3||x+fw>w-3||y+fh>h-3)score+=5000
   if(area&&!edge&&Math.abs(x-p.x)<fw+.25*pix&&Math.abs(y-p.y)<fh+.25*pix)score+=120
   if(blocked.some(r=>overlaps(r)))score+=1500
   for(const l of labels){
    if(overlaps({left:l.x-l.width/2,right:l.x+l.width/2,top:l.y-l.height,bottom:l.y}))score+=360
    if(overlaps({left:l.x-l.half,right:l.x+l.half,top:l.y,bottom:l.floor},1))score+=92
   }
   if(!best||score<best.score)best={x,y,score}
  }
  if(best.score<6)break
 }
 const {x,y}=best
 if(pin.x===x&&pin.y===y&&pin.tx===Math.round(p.x)&&pin.ty===Math.round(p.y))return
 pin.x=x;pin.y=y;pin.tx=Math.round(p.x);pin.ty=Math.round(p.y)
 const dx=pin.tx-x,dy=pin.ty-y,s=pin.node.style
 s.transform=`translate(${x}px,${y}px)`
 const length=Math.hypot(dx,dy)
 const reach=edge?length/Math.max(.001,Math.abs(dx)/fw,Math.abs(dy)/fh)+2:length
 s.setProperty('--reach',Math.round(reach)+'px')
 s.setProperty('--angle',Math.atan2(dy,dx)+'rad')
}

