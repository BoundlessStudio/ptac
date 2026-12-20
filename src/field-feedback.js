import {esc,ico} from './icons.js'
import {clamp} from './rules.js'
import {unit} from './combat.js'
import {changes,shortCondition} from './battle-stats.js'

// The result follows the partner, even when the number of queued turns is
// greater than one. Keep actual gains/losses and their sources separate.
const causes={recharge:'Recharge',sleep:'Asleep',flinch:'Flinched'}
const attacking=['Analytic','Blaze','Torrent','Overgrow','Guts','Swarm','Flash Fire','Tinted Lens','Iron Fist','Technician']
const defensive=['Thick Fat','Shell Armor','Sand Veil','Friend Guard','Filter','Multiscale','Dry Skin']
const triggers=(line,names)=>names.some(name=>line.startsWith(name+' '))
const ability=line=>triggers(line,attacking)||triggers(line,defensive)||line.startsWith('Intimidate ')||line.includes(' blocks ')
// One spread hit may credit three abilities. Preserve the Pokémon that
// supplied the effect even if it subsequently moves or faints.
export function impactSignals(ev){
 const parts=[],notes=[]
 if(ev.gear)parts.push({uid:ev.by,text:ev.gear,icon:'Sparkles',tone:'item'})
 for(const note of ev.notes||[]){
  const uid=triggers(note,attacking)?ev.by:note.startsWith('Intimidate ')?ev.intimidator:null
  if(uid&&uid!==ev.uid)parts.push({uid,text:note,icon:'Sparkles',tone:'ability'})
  else notes.push(note)
 }
 return {parts,hit:{...ev,notes}}
}
export function eventLines(ev){
 const lines=[]
 const add=(tone,text,value='',icon='')=>lines.push({tone,text,value,icon})
 if(ev.type==='label'){
  if(ev.kind==='skip')add('skip',ev.causes.map(k=>causes[k]).join(' + ')+' · Turn skipped','','Hourglass')
  else if(ev.kind==='block')add('block',ev.text,'','Shield')
  else if(ev.kind==='clear')add('heal',ev.text,'','Check')
  else if(ev.kind==='status'&&changes[ev.key])add(changes[ev.key].up?'heal':'warn',ev.text,'',changes[ev.key].up?'ChevronsUp':'ChevronsDown')
  else if(ev.kind==='energy')add('heal',ev.text,'','Zap')
  else if(ev.kind==='interrupt')add('warn',ev.text,'','Zap')
  else if(ev.kind==='charge')add('skip',ev.text+' · '+ev.delay+' ticks','','Clock')
  else add(ev.kind==='expose'?'warn':'note',ev.text)
 }else if(ev.type==='hp'){
  const text=ev.move?(ev.mult>1?'Super effective':ev.mult<1?'Resisted':ev.stopped||''):ev.source
  add(ev.amount<0?'heal':ev.mult>1?'strong':ev.mult<1?'resist':'damage',text||'',(ev.amount>0?'−':'+')+Math.abs(ev.amount))
  if(ev.prevented&&ev.stopped!=='False Swipe')add('block','Blocked '+ev.prevented,'','Shield')
  if(ev.assist)add('combo',ev.assist.setup+' assist','','Sparkles')
  for(const note of ev.notes||[])if(ability(note))add('note',note)
  if(ev.stopped==='Sturdy'&&text!=='Sturdy')add('block','Sturdy · 1 HP left','','Shield')
 }else if(ev.type==='berry'){
  add('heal',ev.name+(ev.prevented?' · Prevented '+shortCondition(ev.prevented):''),ev.prevented?'':ev.effect,'Heart')
 }else if(ev.type==='capture'){
  const {title,note,kind}=ev.moment||{}
  add(kind||'note',title||(ev.success?'Caught!':'Broke free'),'',kind==='shiny'?'Sparkles':'Ball')
  if(note)add('detail',note)
 }else if(ev.text)add(ev.type==='response'?'notice':'note',ev.text,'',ev.icon)
 return lines
}

const overlaps=(a,b)=>a.x<b.x+b.w+3&&b.x<a.x+a.w+3&&a.y<b.y+b.h+3&&b.y<a.y+a.h+3
// Prefer the closest clear position above the actor. Occupied rows offer
// their four edges as the next choices. This also handles a camera turn.
export function arrangeSignals(cards,width,height,top=4,bottom=height-4,protect=[]){
 const placed=[]
 for(const c of cards){
  const x0=c.left-c.w/2,y0=c.top-c.h
  const xs=[x0,4,width-c.w-4],ys=[y0,top,bottom-c.h]
  for(const p of placed){
   xs.push(p.x-c.w-5,p.x+p.w+5)
   ys.push(p.y-c.h-5,p.y+p.h+5)
  }
  // If a tall neighbour clips a caption by a few pixels, try the
  // nearest free row over its head before jumping to the edge of the HUD.
  for(const p of protect){
   if(p.x>=x0+c.w+3||x0>=p.x+p.w+3||p.y>y0+c.h+3)continue
   ys.push(p.y-c.h-5)
   // A neighbouring condition can stick out past the model. Make room
   // to slide just beside it when another receipt blocks the row above.
   if(p.tag&&p.y+p.h>y0-3)xs.push(p.x-c.w-5,p.x+p.w+5)
  }
  let score=Infinity
  for(const y of ys)for(const x of xs){
   const a={w:c.w,h:c.h,x:clamp(x,4,Math.max(4,width-c.w-4)),y:clamp(y,top,Math.max(top,bottom-c.h))}
   const cover=protect.reduce((cost,t)=>{
    if(!overlaps(t,a))return cost
    const w=Math.max(0,Math.min(a.x+a.w,t.x+t.w)-Math.max(a.x,t.x))
    const h=Math.max(0,Math.min(a.y+a.h,t.y+t.h)-Math.max(a.y,t.y))
    return cost+w*h*.22
   },0)
   const value=Math.abs(a.x-x0)*1.21+Math.abs(a.y-y0)+cover+placed.filter(t=>overlaps(a,t)).length*1e5
   if(value<score){score=value;c.x=a.x;c.y=a.y}
  }
  placed.push(c)
 }
 return placed
}

export function placeSignals(field){
 const stack=field.feedback
 if(!stack?.size)return
 const entries=[]
 for(const c of stack.values()){
  const tile=field.b.tiles[c.i]
  if(!tile||!c.node.isConnected)continue
  const a=field.models.get(c.uid)
  // A wild Pokémon may travel several tiles between a reaction and
  // the next attack. Its short caption should follow the model.
  const anchor=c.track&&a?.root?.position.clone()
  if(anchor)anchor.y+=a.height+.26
  const p=anchor?field.project(anchor):field.point(tile,(a?.height||.8)+(c.action ? .22 : .26))
  if(c.action){
   const hidden=p.x<0||p.x>field.w||p.y<0||p.y>field.h
   c.node.style.visibility=hidden?'hidden':''
   if(hidden)continue
  }
  c.left=p.x;c.top=p.y-9
  if(c.viewportW!==field.w||c.viewportH!==field.h){
   c.viewportW=field.w;c.viewportH=field.h
   c.w=c.node.offsetWidth
   const h=c.node.offsetHeight
   // The short Guard/retreat caption uses a bottom-centred origin and
   // rises from -80% to -135%. Reserve its full path, even mid-animation.
   const moving=c.action&&!c.node.classList.contains('still')
   c.baseline=c.action?h+(moving?Math.ceil(h*.35):0):0
   c.h=moving?c.baseline+Math.ceil(h*.2):h
  }
  entries.push(c)
 }
 if(!entries.length)return
 const area=field.phone.enabled&&field.phone.area
 // Landscape and Compact rearrange the turn strip. Reserve the live
 // boundary, including the lower edge of its charge/skip button.
 const ceiling=Math.max(0,...[...document.querySelectorAll('#hud .order-strip,#hud .turn-label,#hud .tools,#hud .mission-block')].map(el=>el.getBoundingClientRect().bottom))
 const top=Math.max(Math.min(ceiling+7,field.h*.38),area?Math.min(area.top+4,field.h*.24):Math.min(100,field.h*.16))
 const bottom=area?Math.max(area.bottom-4,field.h*.74):field.h-Math.min(126,field.h*.19)
 const protect=[]
 for(const a of field.models.values()){
  if(!a.root.visible||a.root.userData.fainted)continue
  // The resolved tile may already be several steps ahead of the model.
  const pos=a.root.position.clone()
  const ground=field.project(pos)
  pos.y+=a.height*.94
  const p=field.project(pos)
  const half=Math.min(72,Math.max(19,a.radius*field.pix*.74))
  protect.push({x:p.x-half,y:p.y-17,w:half*2,h:ground.y-p.y+24})
  // The label stack can lift an ailment above a neighbouring Pokémon.
  // Reuse its final screen coordinates and cached size, including the
  // health bar, instead of measuring the icons every time the camera moves.
  const point=a.labelPoint,box=a.labelBox
  if(point&&box&&box.height>box.bar+2){
   protect.push({x:point.x-box.width/2,y:point.y+box.bar/2-box.height,
    w:box.width,h:box.height,tag:true})
  }
 }
 const current=arrangeSignals(entries,field.w,field.h,top,bottom,protect)
 for(const c of current){
  c.node.style.left=Math.round(c.x+(c.action?c.w/2:0))+'px'
  c.node.style.top=Math.round(c.y+c.baseline)+'px'
 }
}
function dismiss(c){
 clearTimeout(c.end);clearTimeout(c.turn);c.node.remove()
}
export function resetSignals(field){
 for(const c of field.feedback?.values()||[])dismiss(c)
 field.feedback=new Map()
}
// A fast second preview can arrive before the last impact has faded.
// Retire only receipts for partners with a new forecast above their HP bar.
export function clearResultSignal(field,uid){
 const card=field.feedback?.get(uid)
 if(!card)return
 dismiss(card)
 field.feedback.delete(uid)
}
export function signalCard(field,ev){
 const lines=eventLines(ev)
 if(!lines.length||!field.b.tiles[ev.i])return
 if(!field.feedback)resetSignals(field)
 const k=ev.uid||'tile'+ev.i,stack=field.feedback
 const old=stack.get(k)
 let c=old
 if(!c){
  const node=document.createElement('div')
  node.className='field-receipt'
  node.dataset.actor=k
  node.setAttribute('role','status')
  node.setAttribute('aria-atomic','true')
  document.getElementById('fx').appendChild(node)
  c={uid:ev.uid,node,lines:[],start:0}
  stack.set(k,c)
 }
 c.i=ev.i
 c.track=ev.type==='response'
 c.lines.push(...lines)
 const who=unit(field.b,ev.uid)
 const name=who?.name
 const all=c.lines.map(row=>[row.value,row.text].filter(Boolean).join(' '))
 const {node}=c
 node.setAttribute('aria-label',[name,...all].filter(Boolean).join(' · '))
 const limit=field.h<430?5:7
 // Identical ticks are counted, never silently cancelled by healing.
 const unique=[]
 for(const line of c.lines){
  const prev=unique.at(-1)
  if(prev&&prev.value===line.value&&prev.text===line.text&&prev.tone===line.tone)prev.n++
  else unique.push({...line,n:1})
 }
 clearTimeout(c.turn)
 clearTimeout(c.end)
 node.classList.toggle('still',!!field.settings.reduced)
 node.classList.toggle('for-foe',!!who?.side)
 const show=()=>{
  if(!node.isConnected||field.feedback!==stack||stack.get(k)!==c)return
  const visible=unique.slice(c.start,c.start+limit)
  const next=c.start+visible.length<unique.length
  const part=unique.length>limit?' · '+(1+c.start/limit)+'/'+Math.ceil(unique.length/limit):''
  node.innerHTML=(name?'<small>'+esc(name)+part+'</small>':'')+
   visible.map(({tone,text,value,icon,n})=>'<span class="receipt-line cue-'+tone+'">'+(icon?ico(icon,13):'')+
    (value?'<b>'+esc(value)+'</b>':'')+esc(text)+(n>1?' ×'+n:'')+'</span>').join('')
  const life=clamp((1140+visible.length*260)/(field.settings.speed||1),visible.length>1?1280:850,2600)
  c.viewportW=null
  // Let an unusually busy turn continue on a second short page rather
  // than discarding early events or increasing the animation delay.
  if(next)c.turn=setTimeout(()=>{c.start+=limit;show()},life)
  else c.end=setTimeout(()=>{node.remove();stack.delete(k);placeSignals(field)},life)
  placeSignals(field)
 }
 show()
 return node
}
