import {ico,btn,esc,artFace,dexno,label} from './icons.js'
import {species} from './roster.js'
import {color} from './rules.js'
import {badge} from './ui.js'

import {person} from './portraits.js'
import {starters} from './trainer.js'
export const selection=starters
const advice={
 1:'Grass is strong against Water. Use Vine Wall to close a path, then Synthesis to recover HP.',
 4:'Fire is strong against Grass. Try Fire Spin on dry grass or close the gap with Flame Charge.',
 7:'Water is strong against Fire. Water Gun pushes a foe away. Surf floods a wide area, so watch your partners.',
 25:'Electric attacks are strong against Water and Flying. Against Ground, use Quick Attack or switch partners.'
}
export function nameScreen(number,name=''){
 return `<main class="trainer-start name-start" aria-label="Meet Professor Oak">
  <div class="begin-wrap"><div class="begin-panel">
   <div class="start-kicker">${ico('Ball',19)} ${label('Pallet Town · Professor Oak')}</div>
   <h1>What should<br> I call you?</h1>
   <p>Pick a nickname. Friends will see it on the Trainer Card and Challenge Cards you share.</p>
   <label class="start-identity">${label('Trainer name')}<input id="trainerName" enterkeyhint="done" maxlength="14" autocomplete="off" autocapitalize="words" placeholder="Trainer" value="${esc(name)}" aria-label="Trainer name"></label>
   <footer>${btn('mainTitle',ico('ChevronLeft',16)+'Back','film-link')+btn('meetStarters','Meet the starters'+ico('ArrowRight',19),'gold')}</footer>
  </div></div>
  <div class="partner-text">${person(0,78)}<div>${label('Professor Oak')}<h2>Trainer ID ${number}</h2></div></div>
 </main>`
}
export function partnerInfo(id){
 const s=species[id]
 return `<div class="partner-title"><small>${dexno(id)}</small><h2>${s.name}</h2>
  <div class="row">${s.types.map(t=>badge(t)).join('')}</div></div>
  <p>${advice[id]}</p>`
}
export function welcomeScreen(first,number,name){
 const choices=selection.map(id=>{
  const s=species[id]
  return btn('partnerPick:'+id,artFace(id,72)+'<span>'+esc(s.name)+'</span>','partner-choice',s.name,
   'aria-pressed="'+(id===first)+'" style="--t:'+color(s.types[0])+'"')
 }).join('')
 return `<main class="trainer-start" aria-label="New trainer">
  <div class="begin-wrap"><div class="begin-panel">
   <div class="start-kicker">${ico('Ball',19)} ${label('Trainer ID '+number)}</div>
   <h1>Who’s your<br> first partner?</h1>
   <p>${esc(name||'Trainer')}, choose one to come with you. You’ll catch your next partners on Route 1.</p>
   <div class="start-choices" role="group" aria-label="First partner">${choices}</div>
   <footer>${btn('trainerIntro',ico('ChevronLeft',16)+'Back','film-link')+btn('beginJourney','Start journey'+ico('ArrowRight',19),'gold')}</footer>
  </div></div>
  <div id="partner-text" class="partner-text" aria-live="polite">${partnerInfo(first)}</div>
 </main>`
}

