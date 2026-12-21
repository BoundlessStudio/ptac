import {mapPreference} from './map.js'

// Use the same illustration as the map. Keep the correct spot behind the
// title even when the selected destination is on a coast or high in the hills.
export function placePicture(c,p){
 const at=(n,half)=>Math.max(0,Math.min(100,(n-half)*100/(1-2*half))).toFixed(2)+'%'
 if(p.secret&&!c.visited.includes(p.id))return '--crop:center;--zoom:cover'
 return '--crop:'+at(p.x/1260,.09)+' '+at(p.y/840-.012,.07)
}

// A portrait tablet needs its full width for the map, even on the 12.9" iPad.
const splitQuery='(max-width:850px),(max-height:570px) and (max-width:1100px),(orientation:portrait) and (pointer:coarse)'

// A location uses one set of live controls at every size. Changing views
// never books a new hunt, updates the campaign clock or replaces the map.
export function bindHub(app,id){
 const root=app.modal.querySelector('.k-world')
 const scroll=root.querySelector('.k-scroll'),paper=root.querySelector('.k-viewport')
 const groups=[...scroll.querySelectorAll('.k-fold')]
 const previous=app.openActivity,at=app.c.place
 const split=matchMedia(splitQuery)
 const list=root.querySelector('#k-hub-groups')
 const scrollArea=()=>getComputedStyle(list).overflowY==='auto'?list:scroll
 const shadow=()=>scroll.classList.toggle('raised',scroll.scrollTop>10)
 scroll.addEventListener('scroll',shadow,{passive:true})
 const back=root.querySelector('.k-nav-back'),enter=root.querySelector('.k-explore')
 const openGroup=()=>groups.find(el=>el.open)
 const focus=el=>el?.focus({preventScroll:true})
 const restore=previous?.id===id&&previous.at===at?previous:null
 app.openActivity=null
 // This filter changes the visible resident buttons in place. In
 // particular, it does not prepare, reveal or replace an expedition.
 const missing=root.querySelector('.k-missing'),caption=root.querySelector('.k-hab-caption')
 const residents=[...root.querySelectorAll('.k-resident')]
 const initial=caption?.textContent
 let onlyMissing=false
 const filterResidents=active=>{
  onlyMissing=!!missing&&active
  missing?.setAttribute('aria-pressed',String(onlyMissing))
  for(const el of residents)el.hidden=onlyMissing&&el.classList.contains('is-caught')
  if(caption)caption.textContent=onlyMissing?residents.filter(r=>!r.hidden).length+' missing · Open an entry to track it.':initial
 }
 filterResidents(restore?.missing===true)
 for(const el of residents){
  const show=()=>{caption.textContent=el.dataset.detail}
  const clear=()=>{
   const active=residents.find(r=>r.matches(':hover,:focus-visible')&&!r.hidden)
   caption.textContent=active?.dataset.detail||initial
  }
  el.addEventListener('focus',show)
  el.addEventListener('pointerenter',show)
  el.addEventListener('blur',clear)
  el.addEventListener('pointerleave',clear)
 }
 const change=()=>{
  const local=split.matches&&app.hubLocal
  const element=document.activeElement
  root.classList.toggle('k-split',split.matches)
  root.classList.toggle('k-local',local)
  enter.setAttribute('aria-expanded',String(!split.matches||local))
  paper.inert=local
  if(!local&&split.matches)scroll.scrollTop=0
  if(root.contains(element)&&!element.offsetWidth)
   focus(local?back:split.matches?enter:openGroup()?.querySelector('summary')||root.querySelector('.k-priority,.k-feature,.k-go,summary'))
 }
 const responsive=()=>{
  if(split.matches&&openGroup())app.hubLocal=true
  change()
 }
 for(const el of groups){
  if(restore?.key===el.dataset.hub)el.open=true
  el.ontoggle=()=>{
   if(!el.isConnected||!el.open)return
   for(const other of groups)if(other!==el)other.open=false
   const pane=scrollArea(),box=pane.getBoundingClientRect(),area=el.getBoundingClientRect()
   const top=pane===scroll&&root.classList.contains('k-local')?box.top+62:box.top
   if(area.top<top||area.bottom>box.bottom)
    pane.scrollTop+=Math.min(area.top-top-5,area.bottom-box.bottom+9)
  }
 }
 responsive()
 if(restore){
  scrollArea().scrollTop=restore.top
  shadow()
  if(restore.keyboard){
   const el=restore.action&&[...root.querySelectorAll('[data-act]')].find(b=>b.dataset.act===restore.action&&b.offsetWidth)
   focus(el||openGroup()?.querySelector('summary'))
  }
 }
 split.addEventListener('change',responsive)
 app.hubView=cmd=>{
  if(cmd==='hubMissing'){
   filterResidents(!onlyMissing)
   return
  }
  if(cmd==='hubPlaces'){
   app.allPlaces=!app.allPlaces
   const map=root.querySelector('.k-map'),button=map.querySelector('.k-all')
   map.classList.toggle('k-detailed',app.allPlaces)
   button.setAttribute('aria-pressed',String(app.allPlaces))
   button.querySelector('span').textContent=app.allPlaces?'Nearby':'All places'
   app.layoutAtlas?.(true)
   return
  }
  if(!split.matches)return
  if(cmd==='hubPaths'){
   const paths=groups.find(g=>g.dataset.hub==='paths')
   if(paths){paths.open=true;paths.querySelector('summary').focus()}
   return
  }
  app.hubLocal=cmd==='hubLocation'
  if(!app.hubLocal)for(const g of groups)g.open=false
  change()
  scroll.scrollTop=list.scrollTop=0
  app.layoutAtlas?.(true)
  focus(app.hubLocal?back:enter)
 }
 // A player can dismiss a tip without leaving the location. Re-enable
 // it on the next visit to that particular shortcut.
 const hints=[...root.querySelectorAll('.k-why')]
 for(const hint of hints){
  const owner=hint.closest('button')
  owner.removeAttribute('title')
  const reset=()=>{delete hint.dataset.dismissed}
  owner.addEventListener('focus',reset)
  owner.addEventListener('pointerenter',reset)
 }
 // Closing a nested dialog can leave focus on the document body.
 // Handle Escape there too, but only for this live map.
 const navigate=e=>{
  if(e.key!=='Escape'||app.page!=='world'||!root.isConnected)return
  const shown=hints.filter(el=>el.offsetWidth)
  if(shown.length){
   for(const hint of shown)hint.dataset.dismissed='true'
   e.preventDefault();e.stopPropagation()
   return
  }
  const open=openGroup()
  if(!open&&!root.classList.contains('k-local'))return
  e.stopPropagation();e.preventDefault()
  if(open){
   open.open=false
   open.querySelector('summary').focus()
  }else app.hubView('hubMap')
 }
 document.addEventListener('keydown',navigate,true)
 return ()=>{
  document.removeEventListener('keydown',navigate,true)
  split.removeEventListener('change',responsive)
  const el=document.activeElement,open=openGroup()
  app.openActivity={at,id,key:open?.dataset.hub,top:scrollArea().scrollTop,missing:onlyMissing,
   keyboard:root.contains(el)&&el.matches(':focus-visible'),action:el?.dataset.act}
  app.hubView=null
 }
}

// Only view state lives here. Never store a partner, encounter, inventory
// or other gameplay data in the map bookmark. Ignore stale or invalid views.
export function restoreHub(app,places){
 if(app.hubStarted)return
 app.hubStarted=true
 const key='ptac-kanto-map-view'
 const owner=c=>[app.slot,c.trainer?.number,c.place,c.day,c.hour,c.done.length,c.badges.length].join('/')
 window.addEventListener('pagehide',()=>{
  try{
   sessionStorage.removeItem(key)
   if(!app.home||!app.c||app.lastJourney!==app.c||!app.mapCamera)return
   const open=app.modal.querySelector('.k-fold[open]')
   const group=app.page==='world'?open?.dataset.hub:app.openActivity?.key
   const {x,y,z,auto}=mapPreference(app.mapCamera)
   sessionStorage.setItem(key,JSON.stringify({owner:owner(app.c),id:app.mapSelected,local:app.hubLocal,
    group,x,y,z,auto,all:app.allPlaces,missing:app.page==='world'?app.modal.querySelector('.k-missing')?.getAttribute('aria-pressed')==='true':app.openActivity?.missing===true}))
  }catch{/* Browsers can disable storage. Map navigation still works. */}
 })
 try{
  const saved=JSON.parse(sessionStorage.getItem(key))
  sessionStorage.removeItem(key)
  if(!saved||saved.owner!==owner(app.c)||!Object.hasOwn(places,saved.id))return
  const {id,x,y,z,auto}=saved
  if(![x,y,z].every(Number.isFinite)||x<0||x>1260||y<0||y>840||z<1||z>50)return
  app.mapSelected=id
  app.hubAt=app.c.place
  app.hubLocal=saved.local===true
  app.allPlaces=saved.all===true
  app.mapCamera={x,y,z,auto:auto===true}
  if(typeof saved.group==='string')app.openActivity={at:app.c.place,id,key:saved.group,top:0,missing:saved.missing===true}
 }catch{/* Missing or corrupt UI preferences have no bearing on a save. */}
}
