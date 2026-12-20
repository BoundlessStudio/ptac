import {esc} from './icons.js'
import {changes,statText,statRule,stageLabel} from './battle-stats.js'
import {fixedDamage,statusText} from './rules.js'

const definitions={
 ...Object.fromEntries(Object.entries(statusText).filter(([k])=>k===k.toLowerCase())),
 ...Object.fromEntries(Object.entries(changes).map(([k,d])=>[d.label.toLowerCase(),statText[k]])),
 ...Object.fromEntries(Object.entries(changes).flatMap(([k,d])=>Array.from({length:6},(_,i)=>
  [stageLabel(d.stat,(i+1)*(d.up?1:-1)).toLowerCase(),statText[k]]))),
 'stat stages':statRule,
 speed:'Higher Speed shortens recovery between turns. It does not change how far you walk or when a charged move lands.',
 steps:'Movement points per turn. Difficult terrain can cost extra steps.',
 jump:'Maximum height you can climb in one step.',
 attack:'Raises the damage you deal with physical moves.',
 defense:'Reduces damage taken from physical moves.',
 adjacent:'On the tile right beside you. Diagonal tiles don’t count.',
 friendship:'Party victories add 5 friendship, up to 100. Stand beside a partner when you each have 35 or more. Both of you deal 10% more damage. Fixed damage stays the same.',
 power:'How hard the move hits before stats and other bonuses.',
 physical:'Uses Attack and Defense unless the move deals fixed damage.',
 special:'Uses the attacker’s Sp. Atk and the target’s Sp. Def.',
 status:'Changes conditions, restores HP or affects the field. Attack and defense stats do not affect it.',
 leap:'After striking, the user lands on the nearest free tile beside the target if there is room. Bosses attack from their own tile.',
 arc:'Also hits up to two other enemies within two tiles of the target.',
 cross:'Hits the center and its four neighboring tiles.',
 burst:'Affects the center and all tiles within two steps.',
 cone:'Spreads out toward the target. Solid cover blocks the spread.',
 ring:'Affects tiles directly beside the user.',
 line:'Affects the tiles along the path to the target.',
 'friendly fire':'Your teammates can be hit too. Check the highlighted squares before you use this move.',
 'same type':'An attack that matches your type deals 18% more damage. Fixed damage stays the same.',
 recovery:'Ticks until this Pokémon is ready again after the move, assuming nothing interrupts its next turn.',
 'short recovery':'The next turn comes sooner, as if you had chosen End Turn.',
 instant:'Takes effect immediately. The user returns on its normal turn schedule.',
 charge:'Locks in the marked tiles. Move out of the area, interrupt the user or force it off its tile before impact.',
 ticks:'Time on the turn order. A charging move hits its marked tile when its countdown reaches zero.',
 'break charge':'Cancel the target’s pending move before it can land.',
 'shove away':'Push the target away from the user. A drop of two or more levels can cause fall damage.',
 'draw closer':'Pull the target toward the user. Check its landing tile in the forecast.',
 'clear ailments':'Cure ailments. Keep all stat stages, including Speed drops. Recharge still costs a turn.',
 'carry a teammate':'Choose a passenger beside you. Aim for an empty tile with room next to it for your teammate.',
 'high ground':'A height advantage increases damage and can extend the range of attacks.',
 'sp. atk':'Special Attack. Increases the damage of special moves.',
 'sp. def':'Special Defense. Reduces damage taken from special moves.',
 ep:'Energy points. Spend these to use moves. Rest in a Poké Ball or choose End Turn to recover.'
}
const names=Object.keys(definitions).sort((a,b)=>b.length-a.length).map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'))
const words=new RegExp('\\b('+names.join('|')+')(?!\\w)','gi')
function meaning(key,m){
 if(key==='physical'&&m&&fixedDamage(m))return 'Seismic Toss uses your level. Stat boosts, drops and type bonuses won’t change its damage.'
 return definitions[key]
}
export const explain=(str,m)=>esc(str).replace(words,word=>word==='power'?word:`<span class="term" tabindex="0" data-tip="${esc(meaning(word.toLowerCase(),m))}">${word}</span>`)
export function termList(str,m){
 const terms=new Map()
 for(const word of str.match(words)||[]){
  if(word==='power')continue
  const key=word.toLowerCase()
  if(!terms.has(key))terms.set(key,[word,meaning(key,m)])
 }
 return [...terms.values()]
}
export function bindDefinitions(){
 let owner,hold,held,previous
 const tip=document.createElement('div')
 tip.className='term-tip';tip.setAttribute('role','tooltip');tip.id='term-tip'
 document.body.append(tip)
 function hide(){
  if(owner){
   if(previous)owner.setAttribute('aria-describedby',previous)
   else owner.removeAttribute('aria-describedby')
  }
  owner=null;tip.hidden=true
 }
 function show(el){
  hide()
  if(!el)return
  const text=el.dataset.tip||el.dataset.notice||el.getAttribute('title')
  if(!text)return
  owner=el;tip.hidden=false;previous=el.getAttribute('aria-describedby')
  el.setAttribute('aria-describedby',previous?previous+' '+tip.id:tip.id)
  tip.textContent=text
  const r=el.getBoundingClientRect(),h=tip.offsetHeight,w=tip.offsetWidth
  tip.style.left=Math.max(10,Math.min(innerWidth-w-10,r.left+(r.width-w)/2))+'px'
  tip.style.top=Math.max(8,Math.min(innerHeight-h-8,r.top>h+12?r.top-h-8:r.bottom+8))+'px'
 }
 hide()
 // Native title tooltips are inaccessible on touch. A short tap still
 // activates a control. A deliberate hold shows help and consumes only
 // that control's release, never the next tap or a scrolling gesture.
 const cancelHold=()=>{clearTimeout(hold?.timer);hold=null}
 document.addEventListener('pointerdown',e=>{
  cancelHold();held=null
  if(e.pointerType!=='touch'||!e.isPrimary)return
  const el=e.target.closest?.('[data-tip],[data-notice],[title]')
  if(!el||el.closest('input,textarea,select,a,[contenteditable]')||el===document.body||el.tagName==='CANVAS')return
  hold={el,x:e.clientX,y:e.clientY,id:e.pointerId,timer:setTimeout(()=>{
   if(!el.isConnected)return
   held=el;show(el)
  },460)}
 },true)
 document.addEventListener('pointermove',e=>{
  if(hold&&Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>10)cancelHold()
 },true)
 document.addEventListener('pointerup',cancelHold,true)
 document.addEventListener('pointercancel',cancelHold,true)
 document.addEventListener('contextmenu',e=>{if((hold?.el||held)?.contains(e.target))e.preventDefault()},true)
 document.addEventListener('visibilitychange',()=>{cancelHold();held=null;hide()})
 // An action with a notice still follows the button on tap or Enter. Keep
 // these separate from definitions, which can consume a tap to explain it.
 // Chromium can emit a mouseover on the document while a finger is
 // still on a term. Keep the explanation visible until the hold ends.
 document.addEventListener('pointerover',e=>{if(e.pointerType==='mouse'&&!hold)show(e.target.closest?.('[data-tip],[data-notice]'))})
 document.addEventListener('pointerout',e=>{if(e.pointerType==='mouse'&&!hold&&owner&&!owner.contains(e.relatedTarget))hide()})
 document.addEventListener('focusin',e=>show(e.target.closest?.('[data-tip]')||e.target.closest?.('[data-notice]:focus-visible')))
 document.addEventListener('focusout',hide)
 document.addEventListener('click',e=>{
  if(held&&held.contains(e.target)){
   e.stopImmediatePropagation();e.preventDefault()
   show(held);held=null;return
  }
  const el=e.target.closest?.('[data-tip]')
  // Tapping anywhere on a move, medicine or ball row selects the action.
  // Press and hold still opens a definition without using the item.
  if(!el||el.closest('.tm-stock,.palette .move-row,button[data-act^="teach:"],button[data-act^="moveSlot:"]')){hide();return}
  if(!el.closest('button')||e.pointerType==='touch'){
   e.stopPropagation();e.preventDefault();show(el)
  }
 },true)
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&owner){
   // Restoring the selected party card also restores focus. Its passive
   // note must never require an extra Escape to leave the dialog.
   const focused=owner.contains(e.target)&&(owner.hasAttribute('data-tip')||owner.closest('.k-world'))
   hide()
   if(focused)e.stopPropagation()
   return
  }
  if(['Enter',' '].includes(e.key)&&e.target.matches?.('[data-tip]')){e.preventDefault();e.stopPropagation();show(e.target)}
 },true)
 const reset=()=>{cancelHold();held=null;hide()}
 document.addEventListener('scroll',reset,true)
 window.addEventListener('resize',reset)
}
