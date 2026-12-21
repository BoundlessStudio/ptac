import {shortCondition,statSummary,stageLabel} from './battle-stats.js'
// Public information only. These labels are taken from the forecast that
// Confirm uses, including recoil, landing damage, berries and phase limits.
import {esc,ico,artFace,ib} from './icons.js'
import {beaconGuard,travelerGuard,alive,statusGuard,where} from './combat.js'
import {hudObstacles} from './objective-pin.js'
import {travelPartner} from './objectives.js'
import {species} from './roster.js'

// The same harbor has two missions. The smugglers only bring a
// Quick Attack user at higher Badge counts. Name a real threat.
export function gateBriefing(foes){
 const runner=foes.find(v=>v.moves.includes('Quick Attack'))
 const hazard=runner?species[runner.id].name+' can leap past your line with Quick Attack. ':''
 return hazard+'In Formation, place a partner on the blue gate. A foe needs that square to escape.'
}
export function roleOf(v){
 if(!v?.npc||v.side)return
 if(v.escort)return {title:'Escort',icon:'Footprints',action:'Follows the gold route on its own. Stand beside it to cut damage from moves by 35%.'}
 return {title:'Guest',icon:'HandHeart',action:'Fights for you on its own turns. Uses no party slot and can’t claim objectives.'}
}
export function roleBadge(role){
 return role?'<span class="field-role">'+ico(role.icon,13)+role.title+'</span>':''
}
export function companionInfo(v,details=''){
 const role=roleOf(v)
 if(!role)return ''
 return '<div class="companion-info'+(details?' meet-traveler':'')+'">'+artFace(v,41)+'<div><b>'+roleBadge(role)+esc(v.name||species[v.id].name)+'</b><p>'+(details||role.action)+'</p></div></div>'
}
export const ink={recharge:0xffc475,hit:0xff9c47,advantage:0xffda56,risk:0xff4268,help:0x5dffd2,immune:0xc0d3e3,catch:0x85dfff}
export function resultMark(r,delayed=false,opponent=false){
 if(!r)return
 const damage=r.delta<0,gain=r.delta>0,catching=r.chance!=null
 const recovery=!r.delta&&r.added?.includes('recharge')
 const kind=catching?'catch':r.friendly?'risk':recovery?'recharge':r.stopped&&!r.delta||r.immune?'immune':
  gain?'help':damage&&r.mult>1?'advantage':damage||r.interrupted||opponent&&r.added?.length?'hit':'help'
 const effect=recovery?'recharge':r.added?.[0]
 const step=r.stats?.[0]
 const stage=step?(step.capped&&step.stage===step.prior?'Limit':!step.stage?'Reset':stageLabel(step.key,step.stage,true)):''
 const word=r.passing?'Pass':stage|| (effect?shortCondition(effect):'')
 const text=catching?r.chance+'%':r.delta?(gain?'+':'−')+Math.abs(r.delta):
  r.stopped?'1 HP':r.blockedBy==='Alert'?'Alert':r.immune?'Immune':r.interrupted?'Break':recovery?word:r.landing!=null?'Move':
  r.energy>0?'+'+r.energy+' EP':word||(r.removed?.length?'Clear':r.copied?'Transform':r.source?'Form':'No change')
 const edge=damage&&r.mult!=null&&r.mult!==1&&r.mult>0?'×'+r.mult:''
 const cost=r.selfDamage?.map(e=>e.source).join(' + ')
 const note=r.ko?'KO':cost||edge||(damage&&stage?stage:'')
 const icon=r.friendly?'TriangleAlert':recovery?'Hourglass':delayed?'Clock':catching?'Ball':r.immune?'Shield':gain?'Heart':''
 const breakdown=cost&&(r.selfDamage.length>1||r.selfDamage[0].amount!==-r.delta)
 const detail=cost?(breakdown?r.selfDamage.map(e=>e.source+' −'+e.amount+' HP').join(' · '):cost)+(r.ko?' · KO':''):note
 const label=(r.friendly?(r.hazard||'Friendly fire')+' · ':'')+(delayed?'At impact · ':'')+text+(r.delta?' HP':'')+(detail?' · '+detail:'')+(r.stats?.length&&!r.passing?' · '+r.stats.map(statSummary).join(' · '):'')
 return {kind,text,note,icon,label}
}

export function markHTML(mark,v){
 if(!mark)return ''
 const {kind,text,note,icon,label}=mark
 return '<i class="result-connector '+kind+'" aria-hidden="true"></i><span class="field-result '+kind+'" data-result="'+v.uid+'" role="img" aria-label="'+esc(v.name+' · '+label)+'">'+
  (icon?ico(icon,14):'')+'<b>'+esc(text)+'</b>'+(note?'<small>'+esc(note)+'</small>':'')+'</span>'
}

// Keep introductions on the board until the player acts. They are never
// part of the save or the turn order and do not pause an automated turn.
export function fieldWelcome(app){
 const {b,mode,introduce}=app
 if(mode!=='move'||app.acting||app.auto||!introduce?.length)return ''
 const newcomer=b.units.find(u=>introduce.includes(u.uid)&&u.hp&&!u.reserve&&roleOf(u))
 const first=introduce.includes('first')
 if(!newcomer&&!first)return ''
 const note=first?'<div class="first-play"><b>'+ico('Footprints',15)+'Plan your first turn</b><p><span class="point-step">Point to</span><span class="hold-step">Hold</span> a blue tile to check your position. Select a foe to compare all four moves.</p></div>':companionInfo(newcomer)
 return '<aside class="field-welcome panel" role="status">'+note+ib('dismissWelcome','X','Dismiss tip','plain',15)+'</aside>'
}

// One source per bonus. Two partners next to a traveler don't double it.
// Use the same guard selectors for the current field and a proposed step.
export function protectiveLinks(b,mover=null,tile=null){
 let field=b
 if(mover&&tile&&tile.i!==mover.i)field={...b,units:b.units.map(v=>v===mover?{...v,i:tile.i}:v)}
 const out=[],guest=travelPartner(field),guard=travelerGuard(field,guest),beacon=beaconGuard(field)
 function add(a,i,target,bonus,name){
  out.push({from:a.i,to:i,uid:a.uid,target,bonus,label:a.name+' protects '+name+' · '+bonus})
 }
 if(guard)add(guard,guest.i,guest.uid,'−35%',guest.name)
 if(beacon)add(beacon,b.goal,'beacon','−50%','the beacon')
 for(const v of alive(field)){
  const helper=statusGuard(field,v,where(field,v),'Friend Guard')
  if(helper&&!out.some(l=>l.uid===v.uid&&l.target===helper.uid&&l.bonus==='−20%'))add(helper,v.i,v.uid,'−20%',v.name)
 }
 return out
}

export function showLinks(stage,links,preview=null){
 const key=JSON.stringify([preview,links])
 if(key===stage.linkKey)return
 stage.linkKey=key
 stage.links?.remove()
 stage.links=null
 if(!links.length)return
 const layer=stage.links=document.createElement('div')
 const proposed=l=>preview!=null&&(l.uid===preview||l.target===preview)
 layer.className='guard-links'+(links.some(proposed)?' possible':'')
 layer.innerHTML=links.map(l=>'<div class="guard-link'+(proposed(l)?' proposed':'')+'" role="img" aria-label="'+esc(l.label)+'">'+
  '<svg aria-hidden="true"><path/><path/></svg><b>'+ico('ShieldCheck',15)+
  l.bonus+'</b></div>').join('')
 stage.labels.prepend(layer)
 for(const [i,link] of links.entries()){
  const el=layer.children[i]
  el.link=link
  el.lines=el.firstElementChild.querySelectorAll('path')
 }
}
export function placeLinks(stage,labels){
 if(!stage.links)return
 const b=stage.b
 for(const el of stage.links.children){
  const {from,to}=el.link
  const p=stage.point(b.tiles[from],.09),q=stage.point(b.tiles[to],.09)
  const span=stage.pix,dx=q.x-p.x,dy=q.y-p.y
  // Bend away from the bodies, with a short crest on the connecting line.
  const vertical=Math.abs(dx)<Math.abs(dy)*.85
  const lift=Math.max(15,Math.min(38,span*.4))
  const x=(p.x+q.x)*.5,y=(p.y+q.y)*.5
  const sx=vertical?(x<stage.w/2?-1:1)*lift:0,sy=vertical?5:lift
  const bx=Math.round(x+sx),by=Math.round(y+sy)
  const d='M'+p.x+' '+p.y+' Q'+(x+sx*2)+' '+(y+sy*2)+' '+q.x+' '+q.y
  if(el.curve!==d){
   for(const path of el.lines)path.setAttribute('d',d)
   el.lastElementChild.style.transform='translate('+bx+'px,'+by+'px) translate(-50%,-50%)'
   el.curve=d
  }
  labels.push({x:bx,y:by+10,width:50,height:20,half:0,floor:by+10})
 }
}

// Test the segment from a result to its bar against a different rectangle.
function cuts(x,y,dx,dy,left,top,right,bottom){
 let near=0,far=1
 if(!dx){if(x<=left||x>=right)return false}
 else{
  const a=(left-x)/dx,b=(right-x)/dx
  near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b))
 }
 if(!dy){if(y<=top||y>=bottom)return false}
 else{
  const a=(top-y)/dy,b=(bottom-y)/dy
  near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b))
 }
 return near<far
}
function crossed(x,y,dx,dy,l){
 const ax=l.ax-x,ay=l.ay-y,bx=l.x-l.ax,by=l.y-l.height/2-l.ay
 const det=dx*by-dy*bx
 if(!det)return false
 const t=(ax*by-ay*bx)/det,u=(ax*dy-ay*dx)/det
 return t>0&&t<1&&u>0&&u<1
}

export function resultPosition(anchor,size,labels,controls,w,h){
 const {width,height}=size,half=width/2
 const x=anchor.x,y=anchor.y-anchor.height-2
 const side=(x<w/2?-1:1)
 let best
 function consider(dx,dy){
  const cx=Math.round(x+dx),bottom=Math.round(y+dy)
  const left=cx-half,right=cx+half,top=bottom-height
  let score=Math.hypot(dx,dy)+Math.max(0,dy)*1.4
  const overlaps=(l,t,r,b,pad=3)=>left<r+pad&&right>l-pad&&top<b+pad&&bottom>t-pad
  if(left<3||right>w-3||top<3||bottom>h-3)score+=5000
  if(controls.some(r=>overlaps(r.left,r.top,r.right,r.bottom,6)))score+=1500
  for(const l of labels){
   if(l===anchor){if(dy>2&&Math.abs(dx)<half+l.half)score+=460;continue}
   const l0=l.x-l.width/2,l1=l.x+l.width/2
   if(overlaps(l0,l.y-l.height,l1,l.y))score+=l.result?3200:680
   if(cuts(x,y,dx,dy-height/2,l0-2,l.y-l.height-2,l1+2,l.y+2))score+=l.result?950:85
   if(l.result&&cuts(l.ax,l.ay,l.x-l.ax,l.y-l.height/2-l.ay,left-2,top-2,right+2,bottom+2))score+=950
   if(l.result&&crossed(x,y,dx,dy-height/2,l))score+=240
   if(l.half&&overlaps(l.x-l.half*.84,l.y,l.x+l.half*.84,l.floor,1))score+=255
  }
  if(!best||score<best.score)best={x:cx,y:bottom,ax:x,ay:y,score,width,height,result:true}
 }
 consider(0,0)
 if(best.score===0)return best
 for(const lift of [0,1,2,3,4]){
  const up=-lift*(height+5)
  if(lift)consider(0,up)
  for(const sign of [side,-side]){
   for(const position of [.5,1,1.6,2.2]){
    const out=sign*(half+Math.max(anchor.width/2,anchor.half*.74)+6)*position
    consider(out,up)
    if(lift<=2&&position>=1)consider(out,(height+3)*(.5+lift))
   }
  }
  if(best.score<(lift+1)*(height+5))break
 }
 return best
}

// Placing the topmost number first usually works. For a crowd, also
// try the front row and the outer edges first so nobody gets a long line
// across a neighbor. HP bars and their click targets never move.
export function arrangeResults(list,labels,controls,w,h){
 function fit(order){
  const blocked=labels.slice(),placements=[]
  let total=0,worst=0
  for(const {anchor,size} of order){
   const spot=resultPosition(anchor,size,blocked,controls,w,h)
   spot.id=anchor.id
   blocked.push(spot)
   placements.push(spot)
   total+=spot.score
   worst=Math.max(worst,spot.score)
  }
  return {placements,score:total+worst,worst}
 }
 let best=fit(list)
 if(list.length>1&&best.worst>35){
  const mid=list.reduce((x,l)=>x+l.anchor.x,0)/list.length
  const outside=list.slice().sort((a,b)=>Math.abs(b.anchor.x-mid)-Math.abs(a.anchor.x-mid))
  for(const order of [list.slice().reverse(),outside]){
   const attempt=fit(order)
   if(attempt.score<best.score)best=attempt
  }
 }
 return best.placements
}

export function placeResults(stage,labels){
 const list=[]
 for(let j=labels.length-1;j>=0;j--){
  const anchor=labels[j],a=stage.models.get(anchor.id)
  if(a?.resultNode&&a.resultSize?.width)list.push({anchor,size:a.resultSize})
 }
 if(!list.length)return
 const cache=stage.resultLayout??={}
 const controls=hudObstacles(cache,stage.w,stage.h)
 const key=labels.map(l=>[l.id,l.x,l.y,l.width,l.height].join('/')).join(' ')+'@'+list.map(o=>[o.anchor.id,o.size.width,o.size.height].join('/')).join(' ')
 if(controls!==cache.blocked||key!==cache.key){
  cache.blocked=controls;cache.key=key
  cache.placements=arrangeResults(list,labels,controls,stage.w,stage.h)
 }
 for(const spot of cache.placements){
  const el=stage.models.get(spot.id).resultNode
  const anchor=labels.find(l=>l.id===spot.id)
  labels.push(spot)
  const dx=spot.x-anchor.x,dy=spot.y-anchor.y
  if(el.dx===dx&&el.dy===dy)continue
  el.dx=dx;el.dy=dy
  el.style.transform='translate('+dx+'px,'+dy+'px) translateX(-50%)'
  const line=el.previousElementSibling
  const rise=dy+anchor.height+1-spot.height/2
  line.style.width=Math.hypot(dx,rise)+'px'
  line.style.transform='translateY(-'+(anchor.height+1)+'px) rotate('+Math.atan2(rise,dx)+'rad)'
 }
}

