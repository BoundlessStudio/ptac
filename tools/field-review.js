const byId=id=>document.getElementById(id)
const all=JSON.parse(byId('data').textContent)
byId('data').remove()
const media=matchMedia('(max-width:870px)')
const find=key=>all.find(r=>r.key===key)
let current=find(location.hash.slice(1))||all[0],rows=all
let size=media.matches?innerWidth<innerHeight?1:2:0,light=0
const sizes=['1360 × 816','390 × 844','844 × 390']
const goals={duel:'Duel',capture:'Capture',rescue:'Rescue',block:'Intercept',siege:'Sabotage',escort:'Escort',guard:'Protect',control:'Hold ground',escape:'Escape',defeat:'Battle',survive:'Survive',sneak:'Infiltrate',boss:'Boss battle'}
const compare=r=>all.filter(s=>s!==r&&s.layout===r.layout)
const tests={all:()=>true,shared:r=>compare(r).length,gym:r=>r.layout>=40,
 league:r=>r.key.endsWith('-champion')||r.name.includes('Elite Four'),
 indoors:r=>r.sheltered,wild:r=>r.missions.some(m=>m.title.startsWith('Wilds ·'))}
const plain=s=>s.normalize('NFD').replace(/\p{M}|[’']/gu,'').toLowerCase()
function change(id,text){byId(id).textContent=text}
function make(tag,text,host){
 const el=document.createElement(tag)
 el.textContent=text
 host.append(el)
 return el
}
function drawer(open,chosen=false){
 document.body.classList.toggle('open',open)
 document.querySelector('main').inert=open
 byId('browse').setAttribute('aria-expanded',String(open))
 if(open)byId('search').focus()
 else if(media.matches)(chosen?byId('place'):byId('browse')).focus({preventScroll:true})
}
function inspect(){
 change('frame',sizes[size]+' · '+(light?'Night · Close-up':'Day · Overview'))
 const display=byId('image')
 display.src=current.shots[2*size+light]
 display.alt=current.name+' in '+(light?'a nighttime close-up':'daylight')+' · '+current.title
 display.dataset.portrait=String(size===1)
 for(const e of document.querySelectorAll('[data-light]'))e.setAttribute('aria-pressed',String(+e.dataset.light===light))
 for(const e of document.querySelectorAll('[data-size]'))e.setAttribute('aria-pressed',String(+e.dataset.size===size))
}
function choose(row,scroll=false){
 current=row
 change('steps',rows.length?1+rows.indexOf(row)+' / '+rows.length:'0 / 0')
 byId('prev').disabled=byId('next').disabled=rows.length<2
 byId('content').hidden=!row
 byId('empty').hidden=!!row
 change('layout',row?'Layout '+String(row.layout+1).padStart(2,'0')+' / 48':'Battlefield index')
 if(!row)return
 try{history.replaceState(null,'','#'+row.key)}catch{}
 for(const e of byId('list').children){
  e.setAttribute('aria-current',String(e.dataset.key===row.key))
  if(scroll&&e.dataset.key===row.key)e.scrollIntoView({block:'nearest'})
 }
 change('place',row.name)
 change('mission',row.title+' · '+(goals[row.objective]||row.objective))
 change('context',(row.sheltered?'Indoors':row.weather)+' · 48 views checked')
 const same=compare(row),box=byId('matches')
 box.replaceChildren()
 box.hidden=!same.length
 if(same.length){
  make('div','Same layout',box).className='tag'
  for(const other of same){
   const label=other.name===row.name?other.title:other.name
   const button=make('button',label,box)
   button.onclick=()=>{
    if(!rows.includes(other))filter(true)
    choose(other,true)
    byId('place').focus()
   }
  }
 }
 const group=byId('refs')
 group.replaceChildren()
 change('missionCount',row.missions.length===1?'Mission shown':row.missions.length+' encounters in this setting')
 for(const mission of row.missions)make('li',mission.name+' · '+mission.title,group)
 inspect()
}
function filter(clear=false){
 const query=byId('search'),kind=byId('filter')
 if(clear){query.value='';kind.value='all'}
 const needle=plain(query.value.trim())
 rows=all.filter(r=>tests[kind.value](r)&&r.missions.some(m=>plain(m.name+' '+m.title).includes(needle)))
 const list=byId('list')
 list.replaceChildren()
 change('count',rows.length+' of '+all.length+' settings')
 for(const row of rows){
  const item=make('button','',list)
  item.dataset.key=row.key
  const pic=make('img','',item)
  pic.alt='';pic.src=row.thumb
  const label=make('span',row.name,item)
  make('small',row.title,label)
  item.onclick=()=>{choose(row);drawer(false,true);document.querySelector('main').scrollTop=0;window.scrollTo(0,0)}
 }
 choose(rows.includes(current)?current:rows[0],true)
}
byId('search').oninput=byId('filter').onchange=()=>filter()
byId('clear').onclick=()=>{filter(true);byId('search').focus()}
byId('browse').onclick=()=>drawer(true)
byId('return').onclick=()=>drawer(false)
media.addEventListener('change',()=>drawer(false))
function step(n){if(rows.length>1)choose(rows[(rows.indexOf(current)+n+rows.length)%rows.length],true)}
byId('prev').onclick=()=>step(-1)
byId('next').onclick=()=>step(1)
for(const e of document.querySelectorAll('[data-light]'))e.onclick=()=>{light=+e.dataset.light;inspect()}
for(const e of document.querySelectorAll('[data-size]'))e.onclick=()=>{size=+e.dataset.size;inspect()}
const dialog=document.querySelector('dialog')
document.querySelector('.photo').onclick=()=>{
 byId('zoom').src=byId('image').src;byId('zoom').alt=byId('image').alt
 dialog.showModal()
}
byId('close').onclick=()=>dialog.close()
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||dialog.open)return
 if(e.key==='Escape'&&document.body.classList.contains('open')){drawer(false);return}
 if(['INPUT','SELECT'].includes(e.target.tagName))return
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
})
filter()
