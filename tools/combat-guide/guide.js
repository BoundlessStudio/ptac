'use strict'
const $=id=>document.getElementById(id)
const {roster,list,terms,statRule,types,retired}=JSON.parse($('catalogue').textContent)
const byName=new Map(list.map(m=>[m.name,m]))
const byID=id=>roster[Number(id)-1]
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const num=id=>'#'+String(id).padStart(3,'0')
const normalize=s=>String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replaceAll('’',"'")
const dot=type=>`<i class="dot" style="--t:${types[type]}"></i>`
const badge=type=>`<span class="type" style="--t:${types[type]}">${type}</span>`
const face=(id,size=40)=>`<span aria-hidden="true" class="face" style="--s:${size}px;--x:${(id-1)%13*100/12}%;--y:${Math.floor((id-1)/13)*100/11}%"></span>`
const option=(id,label)=>`<option value="${esc(id)}">${esc(label)}</option>`
const menu=items=>Object.entries(items).map(([k,v])=>option(k,v)).join('')
const link=(section,key)=>'#'+section+'/'+encodeURIComponent(key)
const chosen={pokemon:25,moves:'Trailblaze'}
const state={section:'',level:55,focus:'',foe:95}
const isDex=()=>state.section==='pokemon'
const key=row=>isDex()?row.id:row.name
const label=row=>isDex()?num(row.id)+' '+row.name:row.name+' · '+row.type
const none=message=>`<p class="empty">${message}</p>`
const aims=m=>m.r?m.r+' tile'+(m.r>1?'s':''):'Centered'
const identity=s=>s.types.join(' / ')
const filters={pokemon:{'':'All Pokémon',new:'New options',coverage:'Coverage by Lv. 10',stats:'Stat move at start'},moves:{'':'All moves',new:'New moves',stats:'Stat changes',Physical:'Physical',Special:'Special',Status:'Status',instant:'Instant',charge:'Charge',recharge:'Recharge',known:'Pokémon names',tactical:'Tactical names'}}
const modes={'':'All moves',initial:'Starting moves',new:'New pairings',stats:'Stat changes',coverage:'Coverage',Physical:'Physical',Special:'Special',Status:'Status'}
const testFilter=(e,k)=>{
 if(!k)return true
 if(isDex()){
  if(k==='new')return e.learn.some(l=>l.fresh)
  if(k==='coverage')return e.learn.some(l=>l.coverage&&l.level<=10)
  if(k==='stats')return e.learn.slice(0,4).some(l=>byName.get(l.name).stats)
 }
 return k==='new'?e.fresh:k==='stats'?e.stats:e.timing?.toLowerCase()===k?true:k==='known'?e.known:k==='tactical'?!e.known:e.category===k
}
function find(){
 const query=normalize($('query').value),type=$('type').value
 return (isDex()?roster:list).filter(row=>{
  if(type&&!(isDex()?row.types.includes(type):row.type===type))return false
  if(!testFilter(row,$('kind').value))return false
  if(!query)return true
  if(isDex()&&/^#?\d+$/.test(query))return row.id===Number(query.replace('#',''))
  const values=isDex()?[row.name,row.passive,...row.learn.map(l=>l.name)]:[row.name,row.prev,row.info,row.note,row.type,row.aim]
  return values.some(v=>normalize(v).includes(query))
 })
}
function clear(){
 $('query').value='';$('type').value='';$('kind').value=''
}
function index(){
 const rows=find()
 const s=state.section,keep=rows.find(row=>key(row)===chosen[s])
 if(rows.length&&!keep)chosen[s]=key(rows[0])
 $('count').textContent=rows.length+' of '+(isDex()?roster:list).length
 $('mini').innerHTML=rows.length?rows.map(row=>option(key(row),label(row))).join(''):option('','No matches')
 $('mini').disabled=!rows.length
 $('mini').value=rows.length?String(chosen[s]):''
 $('index').innerHTML=rows.map(row=>{
  const k=key(row)
  return `<a class="entry" href="${link(s,k)}" ${k===chosen[s]?'aria-current="true"':''}>
   ${isDex()?face(k):dot(row.type)}
   <div><b>${esc(row.name)}</b><small>${isDex()?identity(row):row.type+' · '+row.category}</small></div>
   <span class="number">${isDex()?num(k):row.c+' EP'}</span></a>`
 }).join('')
 const active=$('index').querySelector('[aria-current]')
 if(active&&(active.offsetTop<$('index').scrollTop||active.offsetTop+active.offsetHeight>$('index').scrollTop+$('index').clientHeight)){
  const box=active.getBoundingClientRect(),parent=$('index').getBoundingClientRect()
  $('index').scrollTop+=box.top-parent.top-(parent.height-box.height)/2
 }
 if(!rows.length){
  const prior=!isDex()&&retired.find(r=>normalize(r.name)===normalize($('query').value))
  $('detail').innerHTML=prior?'<section class="paper lesson"><div class="over">'+prior.group+'</div><h2>'+esc(prior.name)+'</h2>'+
    '<p>'+esc(prior.note)+'</p><p>'+prior.options.map(o=>'<a href="'+link('moves',o.key)+'">'+esc(o.key)+'</a>').join(' · ')+'</p></section>':none('No results. Try another spelling or reset the filters.')
  return
 }
 if(isDex())showSpecies(byID(chosen.pokemon))
 else showMove(byName.get(chosen.moves))
}
function matchup(m){
 if(m.blocked.includes(state.foe))return '<span class="match none">Immune</span>'
 if(!m.matchup)return ''
 const n=m.matchup[state.foe-1]
 if(n&&m.fixed)return '<span class="match">Fixed · HP = level</span>'
 const [css,word]=n>1?['good','Super effective']:n===1?['','Neutral']:n>0?['bad','Resisted']:['none','Immune']
 return `<span class="match ${css}">${word} · ${n}×</span>`
}
function showCard(s,l){
 const m=byName.get(l.name)
 const slot=s.learn.indexOf(l)+1
 const meta=slot<=4?'Start · '+slot:'Lv. '+l.level
 return `<a class="move" href="${link('moves',m.name)}">
  <div class="titleLine"><span class="over">${meta}</span>${l.fresh?'<small class="mint">New pairing</small>':''}</div>
  <div class="titleLine"><strong>${esc(l.name)}</strong><span class="cost">${m.c} EP</span></div>
  <div class="inline">${badge(m.type)}<span class="muted">${aims(m)} · ${m.aim}</span></div>
  <p>${esc(m.info)}</p>
  <div class="inline">${matchup(m)}${m.p>0&&!m.fixed&&m.matchup[state.foe-1]&&s.types.includes(m.type)?'<span class="tag">Same type +18%</span>':l.coverage?'<span class="tag">Coverage</span>':''}</div>
 </a>`
}
function cards(s){
 const entries=s.learn.filter((l,i)=>{
  if(l.level>state.level)return false
  const m=byName.get(l.name)
  const k=state.focus
  return !k||(k==='initial'?i<4:k==='coverage'?l.coverage:k==='new'?l.fresh:k==='stats'?m.stats:m.category===k)
 })
 $('amount').textContent=entries.length+' of '+s.learn.length+' moves'
 $('cards').innerHTML=entries.map(l=>showCard(s,l)).join('')||none('No moves match this filter at this level. Try a higher level or choose All moves.')
 const target=byID(state.foe)
 $('forecast').textContent='Against '+target.name+' ('+identity(target)+'). The rating uses typing and passive immunities. Terrain, stats, direction and items affect final damage.'
}
function showSpecies(s){
 const statNames=['HP','Attack','Defense','Sp. Atk','Sp. Def','Speed']
 const inherited=s.inherited.map(l=>`<a href="${link('moves',l.name)}">${esc(l.name)}</a> from ${esc(byID(l.from).name)} at Lv. ${l.level}`)
 $('detail').innerHTML=`<section class="paper">
  <div class="profile">${face(s.id,91)}
   <div><span class="over">${num(s.id)} · Pokédex</span>
    <h2>${esc(s.name)}</h2><div class="inline">${s.types.map(badge).join('')}</div>
    <p><strong>${esc(s.passive)}</strong> · ${esc(s.ability)}</p>
   </div>
  </div>
  <div class="stats">${statNames.map((n,i)=>'<div><small>'+n+'</small><strong>'+s.base[i]+'</strong></div>').join('')}</div>
  <div class="range"><span>Pokédex base stats</span><b>${s.learn.filter(l=>l.fresh).length} new move choices</b></div>
 </section>
 <section class="field">
  <div class="titleLine"><h3>Move choices</h3><span class="muted" id="amount"></span></div>
  <div class="tools">
   <label>Available by<select id="level">${Array.from({length:55},(_,i)=>option(i+1,i===54?'All levels':'Level '+(i+1))).join('')}</select></label>
   <label>Show<select id="focus">${menu(modes)}</select></label>
   <label>Compare against<select id="foe">${roster.map(a=>option(a.id,num(a.id)+' '+a.name)).join('')}</select></label>
  </div>
  <div class="description"><p id="forecast"></p>
  <p>Coverage means a damaging non‑Normal move outside ${esc(s.name)}’s own types. Select a move to see everyone who can learn it.</p></div>
  <div id="cards" class="grid"></div>
  ${inherited.length?'<div class="field paper lesson"><h3>Remembered after evolution</h3><p>Unlock these first on an earlier form to keep them.</p><p>'+inherited.join('<br>')+'</p></div>':''}
 </section>`
 for(const k of ['level','focus','foe']){
  $(k).value=String(state[k])
  $(k).onchange=()=>{state[k]=k==='focus'?$(k).value:Number($(k).value);cards(s)}
 }
 cards(s)
}
function showMove(m){
 const matching=roster.map(s=>({s,k:s.learn.findIndex(l=>l.name===m.name)})).filter(a=>a.k>=0)
 matching.sort((a,b)=>a.s.learn[a.k].level-b.s.learn[b.k].level||a.s.id-b.s.id)
 const users=matching.map(({s,k})=>{
  const l=s.learn[k]
  return `<a class="user" href="${link('pokemon',s.id)}">${face(s.id)}
   <div><b>${esc(s.name)}</b><small>${k<4?'Start · '+(k+1):'Lv. '+l.level}${l.fresh?' · New':''}${l.coverage?' · Coverage':''}</small></div></a>`
 })
 $('detail').innerHTML=`<section class="paper">
  <div class="profile"><div>
   <span class="over">${m.known?'Pokémon move':'Tactical move'}${m.fresh?' · New':''}</span>
   <h2>${esc(m.name)}</h2>
   <div class="inline">${badge(m.type)}<strong>${m.c} EP</strong> · ${aims(m)} · ${m.aim}</div>
   <p>${esc(m.info)}</p>
   ${m.note?'<p>'+esc(m.note)+'</p>':''}
   ${m.stats?'<p>'+esc(statRule)+'</p>':''}
   ${m.prev?'<p>Previously called <strong>'+esc(m.prev)+'</strong>.</p>':''}
  </div></div>
  <div class="range"><span>${m.delay?m.delay+' ticks to impact':m.timing==='Recharge'?'Hit now · Skip next turn':'Instant'} · ${m.shape}</span><a href="#rules">Battle terms</a></div>
 </section>
 <section class="field"><h3>Who learns ${esc(m.name)}?</h3>
 <p class="description">${matching.length} Pokémon · New marks a pairing added in this update. Earlier forms can also pass down moves they have unlocked.</p>
 <div class="users">${users.join('')}</div></section>`
}
function route(){
 let [section,k]=location.hash.slice(1).split('/')
 try{k=decodeURIComponent(k||'')}catch{k=''}
 if(!['moves','pokemon','rules'].includes(section))section='pokemon'
 const changed=section!==state.section
 state.section=section
 for(const a of document.querySelectorAll('nav a')){
  if(a.dataset.section===section)a.setAttribute('aria-current','page')
  else a.removeAttribute('aria-current')
 }
 $('library').hidden=section==='rules';$('rules').hidden=section!=='rules'
 if(section==='rules'){window.scrollTo(0,0);return}
 if(changed){
  clear()
  $('findLabel').textContent=isDex()?'Find a Pokémon':'Find a move'
  $('query').placeholder=isDex()?'Name, number or move':'Name, effect or type'
  $('kind').innerHTML=menu(filters[section])
  state.focus='';state.level=55
 }
 const target=isDex()&&/^\d+$/.test(k)?byID(k):!isDex()?byName.get(k):null
 if(target){
  chosen[section]=key(target)
  if(!find().includes(target))clear()
 }
 index()
 window.scrollTo(0,0)
}
$('statRule').textContent=statRule+' Haze resets both teams. Clear Smog resets one target on a direct hit. Existing charge times and scheduled turns stay in place.'
$('glossary').innerHTML=terms.map(([title,pairs])=>`<section class="paper"><h3>${esc(title)}</h3><dl>${pairs.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')}</dl></section>`).join('')
function lookup(){
 const word=normalize($('ruleQuery').value)
 let count=0
 for(const group of $('glossary').children){
  const section=normalize(group.querySelector('h3').textContent)
  let visible=0
  for(const row of group.querySelectorAll('dl>div')){
   row.hidden=!section.includes(word)&&!normalize(row.querySelector('dt').textContent+' '+row.querySelector('dd').textContent).includes(word)
   if(!row.hidden)visible++
  }
  group.hidden=!visible
  count+=visible
 }
 $('ruleCount').textContent=count?count+(count===1?' entry':' entries'):'No match. Try the name of a stat, an Ability or an item.'
}
$('ruleQuery').addEventListener('input',lookup)
lookup()
function changes(){
 const term=normalize($('former').value)
 const found=retired.filter(r=>[r.name,r.note,r.group,...r.options.map(m=>m.key)].some(v=>normalize(v).includes(term)))
 $('found').textContent=found.length+' of '+retired.length+' earlier moves'
 $('retired').innerHTML=found.map(r=>{
  const links=r.options.map(({key:k})=>'<a href="'+link('moves',k)+'">'+esc(k)+'</a>')
  return '<div><dt>'+esc(r.name)+'<small>'+esc(r.group)+'</small></dt><dd>'+esc(r.note)+
    (links.length?'<p>'+links.join(' · ')+'</p>':'')+'</dd></div>'
 }).join('')||none('No earlier moves found.')
}
$('former').oninput=changes
changes()
$('type').innerHTML=option('','All types')+Object.keys(types).sort().map(t=>option(t,t)).join('')
$('query').oninput=index
$('kind').onchange=index
$('type').onchange=index
$('mini').onchange=()=>{
 const dest=link(state.section,$('mini').value)
 if(dest===location.hash)route()
 else location.hash=dest
}
$('clear').onclick=()=>{clear();index();$('query').focus()}
document.addEventListener('click',event=>{
 const a=event.target.closest('a[href^="#"]')
 if(a&&a.hash===location.hash){event.preventDefault();route()}
})
window.addEventListener('hashchange',route)
route()
