// Portable, local review of the actual WebGL frames. The gallery is
// separate from the runtime, the offline game and the Site bundle.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {battlefields,regions} from '../src/boards.js'

const reports=['','-low','-hd'].map(tag=>JSON.parse(readFileSync('.work/terrain-views'+tag+'/report.json')))
const [frames]=reports
const views={orbit0:'Overview',play2:'Reverse',bank1:'Banks',zoom0:'Cliffs',deck:'Bridges',landmark:'Landmarks',detail3:'Close-up'}
const maps=[]
for(const report of reports){
 assert.ok(report.length>0)
 assert.equal(report.length,frames.length)
 for(const [i,v] of report.entries()){
  assert.equal(v.id,frames[i].id)
  assert.equal(v.key,frames[i].key)
  assert.ok(v.coverage>=1000&&!v.glError&&!v.missing&&!v.partial,v.name+' '+v.key)
 }
}
const total=reports.flat().length
for(const b of battlefields){
 const available=frames.filter(v=>v.id===b.id&&v.saved)
 const shots={}
 for(const id of Object.keys(views)){
  const shot=available.find(v=>id==='landmark'?v.key==='landmark-0-1':id==='deck'?v.key.startsWith('deck-'):v.key===id)
  if(id==='deck'&&!shot)continue
  assert.ok(shot,b.name+' '+id)
  const data=await sharp(`.work/terrain-views/${b.id}-${shot.key}.jpg`).webp({quality:88,effort:2}).toBuffer()
  shots[id]={zoom:+shot.zoom.toFixed(2),src:'data:image/webp;base64,'+data.toString('base64')}
 }
 maps.push({name:b.name,region:regions[b.region].name,id:b.id,shots})
}
const compare=process.argv.slice(2)
assert.ok(!compare.length||compare.length===2,'Supply the original and updated Route 1 captures together.')
const pair=compare.map((p,i)=>`<figure><img alt="Route 1 Bridge ${i?'after':'before'} the repair" src="data:image/png;base64,${readFileSync(p).toString('base64')}"><figcaption>${i?'After':'Before'}</figcaption></figure>`).join('')

const page=`<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Kanto battlefield review · Pokémon Tactics</title>
<style>
*{box-sizing:border-box}html{color-scheme:dark;background:#091823;color:#f9f5e6;font:16px/1.4 system-ui,sans-serif}
body{margin:0;background:radial-gradient(ellipse 75% 900px at 50% 0,#174051,transparent);min-height:100vh}
main{width:min(1280px,94%);margin:auto;padding:34px 0 72px}header,.row,.tabs,.bar,footer{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
header,.bar,footer{justify-content:space-between}
h1,h2,figure,p{margin:0}h1,h2{font-family:Georgia,serif}h1{font-size:clamp(30px,4vw,49px);line-height:1.18}
h2{font-size:22px}.label,figcaption{font-weight:750;letter-spacing:.15em;text-transform:uppercase;font-size:12px;color:#f9d88d}
p{color:#bdd0d5;font-size:14px}.checks{padding:11px 17px;border:1px solid #456564;border-radius:8px;background:#12343c;color:#a4ebcc;font-weight:600}
#pair{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:22px 0 28px}
figure{position:relative;overflow:hidden;border-radius:12px;border:1px solid #73949b}
img{display:block;width:100%;background:#88afc5}figcaption{position:absolute;left:12px;bottom:12px;background:#0c1c2ee8;padding:6px 13px;border-radius:5px}
.bar{border-top:1px solid #325260;margin-top:22px;padding:18px 0 12px}
input,select,button{font:inherit;font-size:14px;border:1px solid #406273;color:inherit;background:#122d3c;border-radius:8px;padding:9px 13px}
input{width:230px}input::placeholder{color:#a0b8c5}.bar .row{flex-wrap:nowrap}button,select{cursor:pointer}button:hover{border-color:#eec97e}button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #8edeeb;outline-offset:2px}
button[aria-pressed=true]{background:#ffdb8c;color:#102437;border-color:#ffdb8c;font-weight:bold}.tabs{gap:7px}.tabs button{padding:8px 12px}
#grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr));gap:18px;margin:18px 0}
.card{display:block;overflow:hidden;text-align:left;padding:0;border-radius:12px;background:#102736}
.card img{aspect-ratio:1.6;object-fit:contain}.caption{display:flex;align-items:center;gap:10px;padding:12px 15px}
.number{font-weight:700;color:#f7d593;font-variant-numeric:tabular-nums}.name{display:block;font:700 19px Georgia,serif}.sub{display:block;font-size:13px;color:#bdd0d5;margin-top:3px}
.zoom{color:#f3d8a0;margin-left:auto}.card:hover{box-shadow:0 6px 28px #0004}
dialog{border:1px solid #637b89;color:inherit;background:#091c2b;width:min(96vw,1190px);border-radius:13px;padding:15px}
dialog::backdrop{background:#040d17dc}dialog img{object-fit:contain;max-height:67vh;margin:12px auto;background:#091c2b;border-radius:6px}
dialog .row{justify-content:space-between}small{color:#acbfcb}footer{padding-top:16px;border-top:1px solid #325260}
@media(max-width:680px){main{padding-top:22px}#pair{grid-template-columns:1fr;gap:8px}.checks{font-size:13px}.bar .row{width:100%}input,select{flex:1;min-width:0;width:50%;padding:9px}dialog{padding:10px}dialog button{padding:8px}.tabs button{font-size:13px;padding:7px 9px}.caption{padding:11px}}
</style></head><body><main>
<header><div><div class="label">Pokémon Tactics</div><h1>Kanto battlefield review</h1></div>
<div class="checks">✓ &nbsp;${maps.length} maps &nbsp;·&nbsp; ${total.toLocaleString('en-US')} camera checks passed</div></header>
${pair?'<section id="pair" aria-label="Route 1 Bridge comparison">'+pair+'</section>':''}
<section class="bar"><h2 id="count"></h2><div class="row">
<input type="search" aria-label="Find a battlefield" placeholder="Find a battlefield" id="find">
<select id="region" aria-label="Region"><option value="">All areas</option>${regions.map(r=>'<option>'+r.name+'</option>').join('')}</select>
</div></section>
<nav class="tabs" id="views" aria-label="Camera view"></nav><section id="grid"></section>
<footer><p>Frames from the game in Balanced mode. Terrain checks ran on Low, Balanced and High, including 1080p on High.</p>
<small>Empty spaces, the mist below the cliffs and intentional fades are excluded from the gap check.</small></footer>
</main><dialog aria-labelledby="heading"><div class="row"><div><h2 id="heading"></h2><p id="meta"></p></div>
<div><button id="prev" aria-label="Previous map">←</button> <button id="next" aria-label="Next map">→</button> <button id="close">Close</button></div></div>
<img id="large" alt=""><nav class="tabs" id="angles" aria-label="Inspect another view"></nav></dialog>
<script>
const maps=${JSON.stringify(maps)},views=${JSON.stringify(views)}
const el=id=>document.getElementById(id),dialog=document.querySelector('dialog')
let angle='orbit0',shown=[],map,zoom
function tabs(node,active,action,ok=()=>true){
 const buttons=Object.entries(views).filter(([key])=>ok(key)).map(([key,label])=>{
  const b=document.createElement('button')
  b.textContent=label;b.setAttribute('aria-pressed',key===active)
  b.onclick=()=>{action(key);node.querySelector('[aria-pressed=true]').focus({preventScroll:true})}
  return b
 })
 node.replaceChildren(...buttons)
}
function draw(){
 tabs(el('views'),angle,k=>{angle=k;draw()})
 const term=el('find').value.trim().toLowerCase(),region=el('region').value
 shown=maps.filter(m=>m.shots[angle]&&(!region||m.region===region)&&m.name.toLowerCase().includes(term))
 el('count').textContent=shown.length?shown.length+(shown.length===1?' battlefield':' battlefields'):'No matching battlefields'
 el('grid').replaceChildren(...shown.map(m=>{
  const s=m.shots[angle],b=document.createElement('button')
  b.className='card';b.setAttribute('aria-haspopup','dialog')
  b.innerHTML='<img loading="lazy" alt=""><span class="caption"><span class="number">'+String(m.id+1).padStart(2,'0')+'</span><span><span class="name">'+m.name+'</span><span class="sub">'+m.region+'</span></span><span class="zoom">'+s.zoom+'×</span></span>'
  b.firstChild.src=s.src;b.onclick=()=>{show(m,angle);dialog.showModal()}
  return b
 }))
}
function show(m,k){
 map=m;zoom=m.shots[k]?k:angle
 const s=m.shots[zoom]
 el('large').src=s.src;el('large').alt=m.name+' '+views[zoom]
 el('heading').textContent=m.name
 el('meta').textContent=m.region+' · '+views[zoom]+' · '+s.zoom+'×'
 tabs(el('angles'),zoom,v=>show(m,v),v=>m.shots[v])
}
function move(step){show(shown[(shown.indexOf(map)+step+shown.length)%shown.length],zoom)}
el('find').oninput=draw;el('region').onchange=draw;el('close').onclick=()=>dialog.close()
el('prev').onclick=()=>move(-1);el('next').onclick=()=>move(1)
dialog.onkeydown=e=>{if(e.key==='ArrowLeft')move(-1);if(e.key==='ArrowRight')move(1)}
draw()
</script></body></html>`
mkdirSync('preview/kanto',{recursive:true})
writeFileSync('preview/kanto/terrain-review.html',page)
console.log('Saved',maps.length,'maps and',maps.reduce((s,m)=>s+Object.keys(m.shots).length,0),'local frames for',total,'checks.')
