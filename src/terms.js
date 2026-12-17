import {esc} from './icons.js'
import {changes,statText} from './battle-stats.js'
import {statusText} from './rules.js'

const definitions={
 ...Object.fromEntries(Object.entries(statusText).filter(([k])=>k===k.toLowerCase())),
 ...Object.fromEntries(Object.entries(changes).map(([k,d])=>[d.label.toLowerCase(),statText[k]])),
 speed:'Higher Speed shortens recovery between turns. It does not change how far you walk or when a charged move lands.',
 steps:'Movement points per turn. Difficult terrain can cost extra steps.',
 jump:'Maximum height you can climb in one step.',
 attack:'Raises the damage you deal with physical moves.',
 defense:'Reduces damage taken from physical moves.',
 friendship:'Party victories add 5 friendship. Two adjacent Pokémon with 35 or more friendship each deal 10% more move damage.',
 power:'Boosts outgoing damage by 25% while active. Damage calculations use move power before modifiers.',
 physical:'Uses the attacker’s Attack and the target’s Defense.',
 special:'Uses the attacker’s Sp. Atk and the target’s Sp. Def.',
 status:'Changes conditions, restores HP or affects the field. Attack and defense stats do not affect it.',
 leap:'After striking, the user lands on the nearest free tile beside the target if there is room. Guardians attack from their own tile.',
 arc:'Also hits up to two other enemies within two tiles of the target.',
 cross:'Hits the center and its four neighboring tiles.',
 burst:'Affects the center and all tiles within two steps.',
 cone:'Spreads out toward the target. Solid cover blocks the spread.',
 ring:'Affects tiles directly beside the user.',
 line:'Affects the tiles along the path to the target.',
 'friendly fire':'Allies in the affected area can also take damage.',
 'same type':'A damaging move that matches either of the user’s types receives an 18% damage bonus.',
 recovery:'Ticks until this Pokémon is ready again after the move, assuming nothing interrupts its next turn.',
 'short recovery':'The next turn comes sooner, as if you had chosen End Turn.',
 instant:'Takes effect immediately. The user returns on its normal turn schedule.',
 charge:'Locks in the marked tiles. Move out of the area, interrupt the user or force it off its tile before impact.',
 ticks:'Time on the turn order. A charging move hits its marked tile when its countdown reaches zero.',
 'break charge':'Cancel the target’s pending move before it can land.',
 'shove away':'Push the target away from the user. A drop of two or more levels can cause fall damage.',
 'draw closer':'Pull the target toward the user. Check its landing tile in the forecast.',
 'clear ailments':'Cure ailments and keep beneficial effects. Recharge still costs a turn.',
 'take a nearby ally over water':'Choose the passenger, then select an open landing tile.',
 'high ground':'A height advantage increases damage and can extend the range of attacks.',
 'sp. atk':'Special Attack. Increases the damage of special moves.',
 'sp. def':'Special Defense. Reduces damage taken from special moves.',
 ep:'Energy points. Spend these to use moves. Rest in a Poké Ball or choose End Turn to recover.'
}
const names=Object.keys(definitions).sort((a,b)=>b.length-a.length).map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'))
const words=new RegExp('\\b('+names.join('|')+')(?!\\w)','gi')
export const explain=str=>esc(str).replace(words,word=>word==='power'?word:`<span class="term" tabindex="0" data-tip="${esc(definitions[word.toLowerCase()])}">${word}</span>`)
export function termList(str){
 const terms=new Map()
 for(const word of str.match(words)||[]){
  if(word==='power')continue
  const key=word.toLowerCase()
  if(!terms.has(key))terms.set(key,[word,definitions[key]])
 }
 return [...terms.values()]
}
export function bindDefinitions(){
 let owner
 const tip=document.createElement('div')
 tip.className='term-tip';tip.setAttribute('role','tooltip');tip.id='term-tip'
 document.body.append(tip)
 function hide(){
  owner?.removeAttribute('aria-describedby');owner=null;tip.hidden=true
 }
 function show(el){
  hide()
  if(!el)return
  owner=el;tip.hidden=false;el.setAttribute('aria-describedby',tip.id)
  tip.textContent=el.dataset.tip
  const r=el.getBoundingClientRect(),h=tip.offsetHeight,w=tip.offsetWidth
  tip.style.left=Math.max(10,Math.min(innerWidth-w-10,r.left+(r.width-w)/2))+'px'
  tip.style.top=Math.max(8,Math.min(innerHeight-h-8,r.top>h+12?r.top-h-8:r.bottom+8))+'px'
 }
 hide()
 document.addEventListener('pointerover',e=>{if(e.pointerType==='mouse')show(e.target.closest?.('[data-tip]'))})
 document.addEventListener('pointerout',e=>{if(e.pointerType==='mouse'&&owner&&!owner.contains(e.relatedTarget))hide()})
 document.addEventListener('focusin',e=>show(e.target.closest?.('[data-tip]')))
 document.addEventListener('focusout',hide)
 document.addEventListener('click',e=>{
  const el=e.target.closest?.('[data-tip]')
  // Move buttons have a separate details control. A tap anywhere in the
  // primary row must select the move, even over a long effect name.
  if(!el||el.closest('.palette.skills .move-row')){hide();return}
  if(!el.closest('button')||e.pointerType==='touch'){
   e.stopPropagation();e.preventDefault();show(el)
  }
 },true)
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&owner){hide();e.stopPropagation();return}
  if(['Enter',' '].includes(e.key)&&e.target.matches?.('[data-tip]')){e.preventDefault();e.stopPropagation();show(e.target)}
 },true)
 document.addEventListener('scroll',hide,true)
 window.addEventListener('resize',hide)
}
