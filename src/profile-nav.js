import {btn,ico,esc} from './icons.js'
import {storedPokemon} from './storage.js'
import {species} from './roster.js'

// Use collection indices throughout. Two partners of one species may even
// share a nickname. Browsing never changes the page, party or save.
export function profileRange(c,index,filters,slot=0){
 const order=filters?storedPokemon(c,filters).indices:c.order
 const at=order.indexOf(index),total=order.length
 // A name, item, favorite or evolution may have just left the results.
 // The gap still has a previous and next neighbor until the player moves.
 const gap=at<0?Math.min(slot,total):at
 const canStep=total>(at<0?0:1)
 return {position:at+1,total,slot:gap,
  previous:canStep?order[(gap+total-1)%total]:null,
  next:canStep?order[(gap+Number(at>=0))%total]:null}
}

export function profileBar(c,index,scope,r){
 const m=c.box[index],s=species[m.id].name
 const where=r.position?`${r.position} of ${r.total}`:`Outside filter. ${r.total} matching Pokémon`
 const info=[scope,m.nickname,s,'Level '+m.level,m.condition===0?'Fainted':'',where].filter(Boolean).join(' · ')
 const step=(previous,target)=>{
  const label=previous?'Previous':'Next',key='Arrow'+(previous?'Left':'Right')
  const icon=ico(previous?'ChevronLeft':'ChevronRight',18)
  const attr='aria-describedby="profile-position" aria-keyshortcuts="'+key+'"'+(target==null?' disabled':'')
  return btn('browse:'+(previous?'previous':'next'),previous?icon+label:label+icon,'mini',label+' Pokémon',attr)
 }
 const count=r.position?`${r.position} <span>/</span> ${r.total}`:r.total+' match'+(r.total===1?'':'es')
 return `<nav class="profile-browser" aria-label="Browse ${scope}">${step(true,r.previous)}
  <span id="profile-position" role="status" aria-atomic="true"><span class="profile-context">${esc(info)}</span><b aria-hidden="true">${count}</b></span>
  ${step(false,r.next)}</nav>`
}

export function refreshProfileBar(app){
 const root=app.modal.querySelector('.profile-dialog'),origin=app.profileOrigin
 if(!root||!origin)return
 const box=origin.tab==='box',i=app.monIndex
 const range=profileRange(app.c,i,box?app.pc:null,origin.slot)
 origin.slot=range.slot
 const head=root.querySelector('.dialog-head'),bar=profileBar(app.c,i,box?'PC Storage':'Party',range)
 head.querySelector('.profile-browser')?.remove()
 head.firstElementChild.insertAdjacentHTML('afterend',bar)
}

const typing='input,textarea,select,[contenteditable],[role="slider"],[role="textbox"]'
const ignored=typing+',button,a,summary,label,.viewer,.viewer-controls,[role="button"],[draggable="true"]'
export function bindProfile(app){
 const root=app.modal.querySelector('.profile-dialog')
 refreshProfileBar(app)
 const step=forward=>root.querySelector('[data-act="browse:'+(forward?'next':'previous')+'"]')?.click()
 root.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey||e.isComposing||
   !['ArrowLeft','ArrowRight'].includes(e.key)||e.target.closest(typing)||e.target.closest('[role="dialog"]')!==root)return
  e.preventDefault()
  if(!e.repeat)step(e.key==='ArrowRight')
 })
 // Keep the 3D viewer's one- and two-finger gestures and native vertical
 // scrolling. Only a deliberate horizontal swipe on non-interactive UI counts.
 const body=root.querySelector('.dialog-body')
 let start
 const point=e=>e.touches.length===1?e.touches[0]:null
 const distance=(s,p)=>Math.abs(p.clientX-s.x)
 root.addEventListener('touchstart',e=>{
  const p=point(e)
  start=null
  if(!p||e.target.closest(ignored)||e.target.closest('[role="dialog"]')!==root)return
  start={id:p.identifier,x:p.clientX,y:p.clientY,t:e.timeStamp,top:body.scrollTop}
 },{passive:true})
 root.addEventListener('touchcancel',()=>{start=null},{passive:true})
 root.addEventListener('touchmove',e=>{
  if(!start)return
  const p=point(e)
  if(!p||p.identifier!==start.id||Math.abs(p.clientY-start.y)>Math.max(12,distance(start,p))){
   start=null
   return
  }
  // Only claim horizontal swipes. Let the browser keep ordinary scroll
  // momentum and pinch zoom, without flinging through the next tap.
  if(e.cancelable&&distance(start,p)>Math.max(12,Math.abs(p.clientY-start.y)*2))e.preventDefault()
 },{passive:false})
 root.addEventListener('touchend',e=>{
  const s=start,p=e.changedTouches[0]
  start=null
  if(!s||!p||s.id!==p.identifier||e.touches.length||s.top!==body.scrollTop||e.timeStamp-s.t>750)return
  if(distance(s,p)<Math.max(48,2*Math.abs(p.clientY-s.y)))return
  if(e.cancelable)e.preventDefault()
  step(p.clientX<s.x)
 },{passive:false})
}

export function restoreList(root,c,origin){
 const body=root.querySelector('.dialog-body')
 body.scrollTop=origin.top
 const i=c.box.indexOf(origin.member)
 const card=root.querySelector('[data-act="detail:'+i+'"]')
 if(!card)return
 card.focus({preventScroll:true})
 const a=body.getBoundingClientRect(),b=card.getBoundingClientRect()
 if(b.bottom<=a.top||b.top>=a.bottom)card.scrollIntoView({block:'nearest'})
}
