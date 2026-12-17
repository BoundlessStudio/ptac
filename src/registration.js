import {ico,btn,esc,artFace,dexno,label} from './icons.js'
import {species} from './roster.js'
import {color} from './rules.js'
import {badge} from './ui.js'

export const selection=[25,1,4,7]
const advice={
 25:'Open with Thunderbolt to arc between foes. Watch for allies standing in connected water.',
 1:'Grow a Vine Wall to block the road, then recover HP with Synthesis.',
 4:'Set grass alight with Fire Spin or close the gap with Sunstride.',
 7:'Use Water Gun to push a foe off a ledge. Surf can flood the bank for Pikachu.'
}
export function partnerInfo(id){
 const s=species[id]
 return `<div class="partner-title"><small>${dexno(id)}</small><h2>${s.name}</h2>
  <div class="row">${s.types.map(t=>badge(t)).join('')}</div></div>
  <p>${advice[id]}</p>`
}
export function welcomeScreen(first,number){
 const choices=selection.map(id=>{
  const s=species[id]
  return btn('partnerPick:'+id,artFace(id,72)+'<span>'+esc(s.name)+'</span>','partner-choice',s.name,
   'aria-pressed="'+(id===first)+'" style="--t:'+color(s.types[0])+'"')
 }).join('')
 return `<main class="trainer-start" aria-label="New trainer">
  <div class="begin-wrap"><div class="begin-panel">
   <div class="start-kicker">${ico('Ball',19)} ${label('Trainer ID '+number)}</div>
   <h1>Who’s your<br> first partner?</h1>
   <p>All four will travel with you. Choose who leads the party and starts with extra friendship.</p>
   <div class="start-choices" role="group" aria-label="First partner">${choices}</div>
   <label class="start-identity">${label('Trainer name')}<input id="trainerName" enterkeyhint="done" maxlength="14" autocomplete="off" autocapitalize="words" placeholder="Trainer" aria-label="Trainer name"></label>
   <footer>${btn('mainTitle',ico('ChevronLeft',16)+'Back','film-link')+btn('beginJourney','Start journey'+ico('ArrowRight',19),'gold')}</footer>
  </div></div>
  <div id="partner-text" class="partner-text" aria-live="polite">${partnerInfo(first)}</div>
 </main>`
}

