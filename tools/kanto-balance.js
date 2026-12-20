const $=id=>document.getElementById(id)
const num=n=>n.toLocaleString('en-CA')
const el=(tag,label,host)=>{
 const node=document.createElement(tag)
 if(label)node.textContent=label
 return host.appendChild(node)
}
const starterName=id=>data.players.find(([k])=>k===id)[1]
const options=(id,list)=>list.forEach(v=>{
 const [val,label]=Array.isArray(v)?v:[v,v]
 $(id).add(new Option(label,val))
})
options('starter',data.players)
options('leader',data.leaders)
options('mode',data.difficulties)
options('group',[...new Set(data.encounters.map(e=>e[3]))])
if(data.work)$('label').textContent+=' · Partial report'
const sum=(rows,fn)=>rows.reduce((n,r)=>n+fn(r),0)
const aggregate=(rows,index)=>({
 n:sum(rows,r=>r.pairs[index][0]),
 lost:sum(rows,r=>r.pairs[index][1]),
 retreats:index===data.encounters.length-1?sum(rows,r=>r.returns):0
})
const pct=({n,lost})=>n?lost*100/n:0
const asPercent=v=>v===0?'0%':v<.05?'<0.1%':v>99.95&&v<100?'>99.9%':v.toFixed(1).replace(/\.0$/,'')+'%'
let table=[]
function refresh(){
 const {value:starter}=$('starter'),{value:leader}=$('leader'),{value:mode}=$('mode')
 const list=data.runs.filter(r=>(!starter||r.starter===+starter)&&(!leader||r.leader===leader)&&(!mode||r.difficulty===mode))
 const fields=data.difficulties.filter(k=>!mode||k===mode)
 const groups=fields.map(k=>list.filter(r=>r.difficulty===k))
 $('titles').textContent=num(list.length*720)
 $('battles').textContent=num(sum(list,r=>sum(r.pairs,p=>p[0])))
 $('losses').textContent=num(sum(list,r=>sum(r.pairs,p=>p[1])))
 $('leagues').textContent=num(sum(list,r=>r.leagueAttempts))
 $('sample').textContent=list.length?num(sum(list,r=>r.turns))+' turns across '+num(list.length*1957)+' saved branches. Each shared battle counts once.':'No complete set of 720 titles matches these filters.'
 const term=$('query').value.trim().toLowerCase(),group=$('group').value
 const key=$('sort').value
 const rows=data.encounters.map(([id,title,place,category],i)=>({
  id,title,place,category,all:aggregate(list,i),cells:groups.map(g=>aggregate(g,i))
 })).filter(v=>v.all.n&&(!group||group===v.category)&&[v.title,v.place,v.category].join(' ').toLowerCase().includes(term))
 if(key!=='route')rows.sort((a,b)=>key==='count'?b.all.lost-a.all.lost:pct(b.all)-pct(a.all)||b.all.n-a.all.n)
 $('ratio').textContent=rows.length?rows.length+' of '+data.encounters.length+' encounters · Defeats / attempts'+(key==='share'&&fields.length>1?' · Sorted by the combined share':''):'No matches. Change the filters or try another name.'
 $('download').disabled=!rows.length
 $('rows').replaceChildren()
 $('head').replaceChildren()
 $('head').parentElement.hidden=!rows.length
 $('rows').style.setProperty('--n',fields.length)
 const top=el('tr','',$('head'))
 for(const label of ['Encounter',...fields])el('th',label,top).scope='col'
 table=[['Encounter','Location','Group','Difficulty','Starter','First Gym','Defeats','Attempts','Retreats']]
 for(const r of rows){
  const line=el('tr','',$('rows'))
  const th=el('th',r.title,line);th.scope='row'
  el('small',r.place,th)
  for(const [i,stat] of r.cells.entries()){
   const td=el('td','',line)
   td.dataset.mode=fields[i]
   const share=pct(stat)
   el('span',stat.n?asPercent(share):'—',td)
   el('i','',el('b','',td)).style.width=share+'%'
   el('small',stat.n?num(stat.lost)+' / '+num(stat.n):'No sample',td)
   if(stat.retreats)el('small',num(stat.retreats)+' retreats',td)
   if(stat.n)table.push([r.title,r.place,r.category,fields[i],starter?starterName(+starter):'All',leader||'All',stat.lost,stat.n,stat.retreats])
  }
 }
 const strategy=$('changes')
 strategy.replaceChildren()
 for(const r of list)for(const [steps,detail] of r.retry){
  const path=[...steps].map(n=>data.leaders[+n]).join(' → ')
  el('li',r.difficulty+' · '+starterName(r.starter)+' · '+path+'. '+detail+'.',strategy)
 }
 $('plans').hidden=!strategy.childElementCount
 $('strategy').textContent='Routes that needed a different plan ('+num(strategy.childElementCount)+')'
}
function clear(){
 for(const control of document.querySelectorAll('select'))control.selectedIndex=0
 $('query').value=''
 refresh()
}
$('clear').onclick=clear
document.querySelectorAll('select,input').forEach(node=>node.addEventListener('input',refresh))
$('download').onclick=()=>{
 const csv=table.map(r=>r.map(s=>'"'+String(s).replaceAll('"','""')+'"').join(',')).join('\r\n')
 const a=el('a','',document.body)
 a.download='Kanto-playtest.csv'
 a.href=URL.createObjectURL(new Blob(['\uFEFF'+csv+'\r\n'],{type:'text/csv;charset=utf-8'}))
 a.click()
 a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),1200)
}
refresh()
