// Standalone, spoiler-light playtest sheet made from actual browser captures.
import {readFileSync,writeFileSync,copyFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
const source=resolve('.work/tower')
const gallery=[
 ['draft','draft-390','Pick two rentals','Check the moves and stats of six Lv. 25 rentals. Review the first opponents, then change your picks or start.'],
 ['recruit','offer-390','Scout the next floor','After a win, take one rival at full HP or skip. Check the next opponents before making your choice. Guardians stay in the Tower.'],
 ['compare','compare-390','Make room at six','Choose a teammate to compare stats and moves. Replace that exact teammate or skip. Unused gear goes back into your Tower bag.'],
 ['prize','prize-390','Choose your prize','After floor 12, take 600 ₽ or one recruit still on your team. The two starting rentals are ineligible. You can review the final choice before confirming.']
]
mkdirSync('preview',{recursive:true})
mkdirSync('feedback',{recursive:true})
const url=(name,type)=>'data:'+type+';base64,'+readFileSync(name).toString('base64')
function shot(id,file,title){
 const img='preview/tower-'+id+'.png'
 copyFileSync(resolve(source,file+'.png'),img)
 return `<button class="shot" aria-label="Enlarge · ${title}"><img alt="${title}" src="${url(img,'image/png')}"></button>`
}
const desktop=shot('prep','prep-1440','Starting Pokémon and Reserves on floor 5')
const cards=gallery.map(([id,img,title,copy],i)=>`<article>${shot(id,img,title)}
<div><small>0${i+1}</small><h3>${title}</h3><p>${copy}</p></div></article>`).join('')
const html=`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Battle Tower · Pokémon Tactics playtest</title>
<style>
@font-face{font-family:Body;src:url(${url('assets/nunito-sans600.woff2','font/woff2')})}
@font-face{font-family:Body;font-weight:700;src:url(${url('assets/nunito-sans800.woff2','font/woff2')})}
@font-face{font-family:Title;src:url(${url('assets/lora600.woff2','font/woff2')})}
:root{color-scheme:dark;--gold:#ffda8d;--ink:#0b1b2b;--blue:#193549;--dim:#c1d5e6;--line:#80b1c74d}
*{box-sizing:border-box}body{margin:0;background:var(--ink);color:#fff4d9;font:17px/1.48 Body,system-ui}
header{background:linear-gradient(90deg,#091b2c 4%,#091b2ce0 39%,#091b2c10 95%),linear-gradient(0deg,#0b1b2b,transparent 35%),url(${url('assets/skyreach.webp','image/webp')}) center 40%/cover}
.wrap{width:min(1120px,92vw);margin:auto}header .wrap{padding:clamp(36px,6vw,80px) 0 32px}
small{color:var(--gold);font-weight:700;font-size:.76rem;text-transform:uppercase;letter-spacing:.12em}h1,h2,h3{margin:0;font:normal clamp(27px,3vw,36px)/1.15 Title,Georgia,serif;text-wrap:balance}
h1{font-size:clamp(46px,7vw,86px);margin:.15em 0;text-shadow:0 3px 8px #0008}
h3{font-size:22px;margin:4px 0 9px}p{color:var(--dim);margin:.6em 0}b{color:var(--gold)}
header p{max-width:31em;font-size:1.1em;color:white;text-shadow:0 1px 6px #092634}
aside{background:#17334a;border:1px solid #c9a96985;border-radius:14px;padding:15px 21px;color:var(--dim);margin-bottom:36px}
details{margin-top:8px}summary{cursor:pointer;color:#9ce7fa;font-weight:700}details img{max-width:360px;margin:16px auto 0;border-radius:12px}
section{margin:32px 0 44px}.lineup{display:grid;align-items:center;grid-template-columns:1.85fr 1fr;gap:4%}
button{font:inherit;color:inherit;cursor:pointer}button:focus-visible{outline:3px solid var(--gold);outline-offset:4px}
.shot{background:none;border:none;padding:0;border-radius:14px;display:block;overflow:hidden;cursor:zoom-in;width:100%}
img{display:block;width:100%;height:auto}.shot:hover{box-shadow:0 0 0 2px var(--gold)}
.cards{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-top:20px}
article{display:flex;flex-direction:column;border:1px solid var(--line);border-radius:15px;background:linear-gradient(#132e41,#0d2336)}
article div{padding:18px 16px}article p{font-size:16px}
.route{display:grid;grid-template-columns:repeat(3,1fr);gap:22px}
.route>div{border-top:2px solid var(--gold);padding-top:15px}
footer{border-top:1px solid var(--line);padding:26px 0 40px}
dialog{background:none;border:none;width:auto;max-width:96vw;max-height:98dvh;padding:0;margin:auto}
dialog::backdrop{background:#020c17ed}dialog img{width:auto;max-width:95vw;max-height:85dvh;object-fit:contain;border-radius:10px}
dialog button{padding:9px 24px;display:block;margin:8px auto;background:var(--gold);color:var(--ink);border:0;border-radius:8px;font-weight:700}
@media(max-width:860px){.lineup{grid-template-columns:1fr;gap:20px}.cards{grid-template-columns:repeat(2,1fr)}}
@media(max-width:600px){body{font-size:16px}.wrap{width:91vw}.cards,.route{grid-template-columns:1fr}
article{display:grid;grid-template-columns:38% 1fr;align-items:center}article div{padding:14px}article p{font-size:15px}h3{font-size:20px}section{margin:24px 0}header{background-position:60% center}header p{background:#0b1b2b9c;padding:8px;border-radius:6px}aside{padding:12px 16px}}
</style></head><body>
<header><div class="wrap"><small>Pokémon Tactics · Private playtest</small><h1>Battle Tower</h1>
<p>Start with two rentals. Build a team across twelve floors and bring one rival home.</p>
<p><b>Menu → Game modes → Battle Tower</b></p></div></header>
<main class="wrap">
<aside><b>Have an older Tower run?</b> Choose <b>Restart free</b> to draft a new team or <b>Leave Tower</b> to resume the campaign. Your best floor, wallet, items and Pokémon carry over. Back returns to the title and leaves the old save unchanged.
<details><summary>See the restart prompt</summary><img alt="End your old Tower run? Leave Tower or Restart free." src="${url('preview/tower-restart.png','image/png')}"></details></aside>
<section class="lineup">${desktop}<div><small>Team preparation</small><h2>Swap exactly two Pokémon</h2>
<p>Tap <b>Swap</b> on a starter and <b>Deploy</b> on a reserve, in either order. The other four stay put. Tap the first Pokémon again to cancel.</p>
<p>Check <b>Rental</b> or the floor number to tell two of the same species apart. You can inspect moves, equip gear and heal right here.</p></div></section>
<section><small>From the draft to the summit</small><h2>Four choices to try</h2><p>Tap any screenshot for a closer look.</p><div class="cards">${cards}</div></section>
<section class="route">
<div><small>Entry · Floor 4</small><h3>Earn your entry back</h3><p>First attempt free. Later runs cost <b>50 ₽</b> when you start the first battle. Clearing floor 4 refunds that fee. A guardian awaits every fourth floor.</p></div>
<div><small>Floors 3, 6 and 9</small><h3>Pack for the next fight</h3><p>Take one of three supplies. HP carries over. Clearing floor 8 restores half of each partner’s maximum HP, even if they fainted.</p></div>
<div><small>Floor 12</small><h3>Bring a recruit home</h3><p>Your recruit keeps its nature, individual stats and shiny status. It joins at your party’s rounded average level. Gear and Tower bonuses stay behind.</p></div>
</section>
<footer><small>Playtest notes</small><p>Which pair did you choose? How far did you get, and where did you run low on supplies? If a swap behaved unexpectedly, include the floor, your two picks and your screen orientation.</p>
<p>To try the offline build, extract the ZIP and open <b>index.html</b>. If you want your campaign, export a copy through <b>Menu → Save files</b> first and import that copy into an empty slot in this build.</p></footer></main>
<dialog aria-label="Screenshot"><img alt=""><button autofocus>Close</button></dialog>
<script>
const viewer=document.querySelector('dialog')
for(const card of document.querySelectorAll('.shot'))card.onclick=()=>{
 const photo=viewer.querySelector('img')
 photo.alt=card.firstChild.alt
 photo.src=card.firstChild.src
 viewer.showModal()
}
viewer.onclick=()=>viewer.close()
</script></body></html>`
writeFileSync('feedback/Battle-Tower-Playtest.html',html)
console.log('Wrote Battle-Tower-Playtest.html ·',Buffer.byteLength(html),'bytes')
