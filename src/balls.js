import {landmarks} from './kanto/atlas.js'

// A bonus is an additive number of percentage points. Keep the three
// original values stable so a suspended throw keeps its previous odds.
export const capsuleStyles={
 'Poké Ball':{shell:'#ed3a34',trim:'#ead39a',base:'#fff8e7',price:12,desc:'Catch a wild Pokémon. Low HP, an ailment or a Speed drop helps.'},
 'Great Ball':{shell:'#1572d5',trim:'#f24c28',base:'#fff8e7',price:35,desc:'Adds 13 points to the catch chance.'},
 'Ultra Ball':{shell:'#1b2843',trim:'#ffbd39',base:'#fff8e7',price:90,desc:'Adds 26 catch points before the 99% limit.'},
 'Quick Ball':{shell:'#138cca',trim:'#ffe345',base:'#8bcfeb',price:70,desc:'Adds 42 points in round 1. Throw early.'},
 'Net Ball':{shell:'#13978c',trim:'#18293e',base:'#e4fff6',price:60,desc:'Adds 42 points for Water or Bug Pokémon.'},
 'Dusk Ball':{shell:'#193447',trim:'#80ea70',base:'#58b978',price:70,desc:'Adds 42 points in caves or at night (18:00–06:00).'},
 'Timer Ball':{shell:'#f6edde',trim:'#d94736',base:'#faf8f3',price:55,desc:'Same as a Poké Ball for the first 5 rounds. Then +5 points per round, up to +50.'},
 'Master Ball':{shell:'#7646b3',trim:'#ef7cc1',base:'#fff8e7',price:1000000,desc:'A gift from Silph Co. Catches any wild Pokémon you can throw at. Throw it yourself.'},
 'Premier Ball':{shell:'#fffaf3',trim:'#df354a',base:'#ffffff',seam:'#df354a',price:12,desc:'A gift from the Poké Mart. Same catch chance as a Poké Ball.'}
}
export const balls=Object.keys(capsuleStyles)
export const ballCount=(bag,loaned=0)=>balls.reduce((n,k)=>n+(bag[k]||0),loaned)
export function localBallLoan(q){
 if(q.netLoan)return {name:'Net Ball',count:q.netLoan}
 if(q.duskLoan)return {name:'Dusk Ball',count:q.duskLoan}
}
export const inCave=b=>!!landmarks[b.place]?.cave
export const ballStock=Object.fromEntries(balls.map(name=>[name,[capsuleStyles[name].desc,capsuleStyles[name].price]]))
export function ballBonus(b,v,name){
 switch(name){
  case 'Great Ball':return 13
  case 'Ultra Ball':return 26
  case 'Quick Ball':return b.round===1?42:0
  case 'Net Ball':return (v.original?.types||v.types).some(t=>t==='Water'||t==='Bug')?42:0
  case 'Dusk Ball':return b.night||inCave(b)?42:0
  case 'Timer Ball':return Math.max(0,Math.min(50,(b.round-5)*5))
  default:return 0
 }
}
export const specialBall=k=>!['Poké Ball','Great Ball','Ultra Ball'].includes(k)
const patterns={
 'Master Ball':'M10 10V6L14 9L18 6V10',
 'Great Ball':'M6 10 8 6 10 8 M22 10 20 6 18 8',
 'Ultra Ball':'M8 11V6 M20 11V6 M9 7H19',
 'Quick Ball':'M6 6 14 11 22 6 M14 10V3',
 'Net Ball':'M5 8 11 12 M9 5 18 12 M14 3 23 10 M23 8 17 12 M19 5 10 12 M14 3 5 10',
 'Dusk Ball':'M6 9 10 7 9 11 M22 9 18 7 19 11 M14 4V6',
 'Timer Ball':'M14 4V8L18 10 M5 10 7 11 M23 10 21 11'
}
export function ballIcon(k,size=24){
 const style=capsuleStyles[k]||capsuleStyles['Poké Ball']
 const path=patterns[k],seam=style.seam||'#122237'
 return `<svg class="ball-art" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 28 28" fill="none">
 <circle cx="14" cy="14" r="12" fill="${style.base}"/>
 <path d="M2 14a12 12 0 0 1 24 0Z" fill="${style.shell}"/>
 ${path?'<path d="'+path+'" stroke="'+style.trim+'" stroke-width="'+(k==='Net Ball'?1.6:2.8)+'" stroke-linecap="round" stroke-linejoin="round"/>':''}
 <path d="M4 17c3 5 15 6 20 0-3 10-17 10-20 0" fill="#102d4a" opacity=".18"/>
 <path d="M3 14h22" stroke="${seam}" stroke-width="3.5"/>
 <circle cx="14" cy="14" r="12" stroke="#edf3fa" stroke-opacity=".51" stroke-width="1.4"/>
 <circle cx="14" cy="14" r="5.3" fill="${seam}"/>
 <circle cx="14" cy="14" r="3.3" fill="${k==='Dusk Ball'?'#ff7d47':'#fff9df'}"/>
 <path d="M6.7 8.8Q8 6.5 10.5 6" stroke="white" opacity=".4" stroke-width="2.5" stroke-linecap="round"/></svg>`
}

