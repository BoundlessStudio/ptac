import {esc} from './icons.js'
import {completeDex} from './collection.js'
import {firstId} from './trainer.js'
import {species} from './roster.js'

// Original enamel charm and engraved border. All artwork is vector so that
// the trainer's copy remains sharp at twice the in-game resolution.
const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('')
const glint='M0 -13 Q1 -1 10 0 Q1 1 0 13 Q-1 1 -10 0 Q-1 -1 0 -13Z'
const star='M0 -39 Q6 -9 32 0 Q6 9 0 39 Q-6 9 -32 0 Q-6 -9 0 -39Z'
const medal=`<g stroke-linejoin="round">
 <path d="M-49 28L-77 112 -43 97 -27 128 0 62 27 128 43 97 77 112 49 28" fill="#23526a" stroke="#b88442" stroke-width="4"/>
 <path d="M-40 45L-64 100 -40 88 -29 113 -7 56 M40 45L64 100 40 88 29 113 7 56" fill="none" stroke="#ffdf87" stroke-width="2"/>
 ${repeat(24,i=>`<path d="M-10 -60L0 -75L10 -60" transform="rotate(${15*i})" fill="url(#dipMetal)" stroke="#a06b28" stroke-width="1.4"/>`)}
 <circle r="64" fill="url(#dipMetal)" stroke="#8d5420" stroke-width="2"/>
 <circle r="57" fill="#103f56" stroke="#ffffcb" stroke-width="3"/>
 <circle r="51" fill="url(#dipJewel)" stroke="#cda457" stroke-width="2"/>
 ${repeat(32,i=>`<circle cx="0" cy="-46" r="1.3" transform="rotate(${11.25*i})" fill="#fff6b5"/>`)}
 <path d="${star}" fill="url(#dipMetal)" stroke="#fffedf" stroke-width="2.6"/>
 <path d="M0 -36L8 0 0 35 -9 0Z" fill="#fffeda"/>
 <g fill="#f8ffff"><path transform="translate(-24 -23) scale(.65)" d="${glint}"/><path transform="translate(26 19) scale(.76)" d="${glint}"/></g>
</g>`
const corner=`<g fill="none" stroke="#9f752e" stroke-width="2.5">
 <path d="M23 130V23H136M23 88Q70 92 70 70Q91 72 88 23M38 100Q97 101 100 38"/>
 <path transform="translate(51 51) scale(1.65)" fill="#e1af53" d="${glint}"/>
 <circle cx="101" cy="38" r="5" fill="#287481"/><circle cx="38" cy="101" r="5" fill="#287481"/>
</g>`
const branch=`<path d="M0 0 Q-64 -16 -80 -101" stroke="#a46a27" stroke-width="3" fill="none"/>
 ${repeat(8,i=>{
 const t=i/8,x=-128*t+48*t*t,y=-32*t-69*t*t
 return `<path d="M0 0Q-28 7 -37 -12Q-12 -15 0 0Q0 -23 -17 -30Q-23 -10 0 0" fill="url(#dipMetal)" stroke="#b38a45" stroke-width="1" transform="translate(${x} ${y}) rotate(${i*7-9})"/>`
 })}`

export function certificate(c){
 if(!completeDex(c))return ''
 const name=esc(c.trainer?.name||'Trainer')
 const number=c.trainer?'ID No. '+c.trainer.number:''
 const partner=species[firstId(c)].name
 return `<svg class="diploma-art" xmlns="http://www.w3.org/2000/svg" width="1200" height="720" viewBox="0 0 1200 720" role="img" aria-label="Pokédex Diploma awarded to ${name} for registering all 151 species">
  <defs>
   <linearGradient id="dipMetal" x1="0" y1="0" x2=".55" y2="1">
    <stop stop-color="#ffd173"/><stop offset=".32" stop-color="#fff4b7"/><stop offset=".6" stop-color="#c38024"/><stop offset=".84" stop-color="#fee597"/><stop offset="1" stop-color="#ae6f22"/>
   </linearGradient>
   <linearGradient id="dipJewel" x2=".2" y2="1">
    <stop stop-color="#77fff1"/><stop offset=".38" stop-color="#168c96"/><stop offset="1" stop-color="#174062"/>
   </linearGradient>
   <radialGradient id="dipPaper" r=".65">
    <stop stop-color="#fffef4"/><stop offset=".77" stop-color="#fff6da"/><stop offset="1" stop-color="#ead6a0"/>
   </radialGradient>
   <pattern id="dipEngrave" width="32" height="32" patternUnits="userSpaceOnUse">
    <path d="M-16 0Q0 18 16 0T48 0 M-16 16Q0 34 16 16T48 16 M-16 32Q0 50 16 32T48 32" stroke="#a47438" stroke-width="1" fill="none"/>
   </pattern>
  </defs>
  <rect width="1200" height="720" fill="#143b4d"/>
  <rect x="8" y="8" width="1184" height="704" fill="url(#dipPaper)" stroke="url(#dipMetal)" stroke-width="7"/>
  <rect x="12" y="12" width="1176" height="696" fill="url(#dipEngrave)" opacity=".063"/>
  <g stroke="#ae8040" fill="none"><rect x="23" y="23" width="1154" height="674" stroke-width="4"/><rect x="32" y="32" width="1136" height="656"/>
   <path stroke-width="2" d="M90 524H439 M761 524H1110 M170 532H432 M768 532H1030M228 356H972 M275 348H925"/>
   <path fill="#b48638" d="M203 356L218 349 233 356 218 363Z M997 356L982 349 967 356 982 363Z"/>
  </g>
  ${corner}<g transform="translate(1200 0) scale(-1 1)">${corner}</g><g transform="translate(0 720) scale(1 -1)">${corner}</g><g transform="translate(1200 720) scale(-1 -1)">${corner}</g>
  <g fill="#8c652e">
   <path d="M210 87H331M869 87H990" stroke="#ae8040" stroke-width="2"/>
   <path transform="translate(338 87)" d="${glint}"/><path transform="translate(862 87)" d="${glint}"/>
   <path transform="translate(190 170) scale(1.8)" d="${glint}"/><path transform="translate(1010 170) scale(1.8)" d="${glint}"/>
  </g>
  <g text-anchor="middle" font-family="Georgia,serif" fill="#113f53">
   <text x="600" y="95" font-family="Arial,sans-serif" font-size="22" font-weight="bold" letter-spacing="5" fill="#8e5a25">LEGENDS OF THE WILD</text>
   <text x="600" y="189" font-size="78" font-weight="bold">Pokédex Diploma</text>
   <text x="600" y="249" font-style="italic" font-size="34" fill="#785126">Awarded to</text>
   <text x="600" y="322" font-size="${name.length>11?54:63}" font-weight="bold" fill="#126763">${name}</text>
   <text x="600" y="411" font-size="35">For registering all 151 Pokémon species</text>
   <text x="600" y="459" font-size="35">across the eight regions.</text>
   <g font-family="Arial,sans-serif" fill="#84521d" font-weight="bold">
    <text x="272" y="578" font-size="19" letter-spacing="3">FIRST PARTNER</text>
    <text x="928" y="578" font-size="19" letter-spacing="3">${number||'TRAINER RECORD'}</text>
   </g>
   <g font-size="40" font-weight="bold"><text x="272" y="623">${partner}</text><text x="928" y="623">151 / 151</text></g>
  </g>
  <g transform="translate(600 566) scale(.82)">${medal}</g>
  <g transform="translate(552 628) scale(.96)">${branch}</g><g transform="translate(648 628) scale(-.96 .96)">${branch}</g>
 </svg>`
}
export function diploma(c){
 return certificate(c)+`<div class="charm-earned"><b>Shiny Charm active</b><span>Every wild Pokémon gets a second chance to be Shiny.</span></div>`
}

export async function saveDiploma(app){
 const svg=certificate(app.c)
 if(!svg)return
 const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}))
 try{
  const picture=new Image()
  picture.src=url
  await picture.decode()
  const canvas=document.createElement('canvas')
  canvas.width=2400;canvas.height=1440
  canvas.getContext('2d').drawImage(picture,0,0,canvas.width,canvas.height)
  const a=document.createElement('a')
  a.download='Pokedex-Diploma.png';a.href=canvas.toDataURL('image/png');a.click()
 }catch{
  const a=document.createElement('a')
  a.download='Pokedex-Diploma.svg';a.href=url;a.click()
 }finally{setTimeout(()=>URL.revokeObjectURL(url),10000)}
}

