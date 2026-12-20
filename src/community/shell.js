import {playerName} from './access.js'
import {btn,ico,esc,label,artFace} from '../icons.js'
import {species} from '../roster.js'
import {cast} from '../story.js'
import {person} from '../portraits.js'
import {enamel} from './art.js'
import {mutate} from './records.js'
import {download,pngBlob} from './png.js'

export const cap=s=>s[0].toUpperCase()+s.slice(1)
export const names=cast.map(v=>v[0])
export const alertLine=t=>'<p class="cl-alert" role="alert">'+esc(t)+'</p>'
export const note=s=>'<p class="cl-note">'+esc(s)+'</p>'
export const intro=(heading,sub='')=>'<div class="cl-caption"><h3>'+esc(heading)+'</h3>'+(sub?note(sub):'')+'</div>'
export const band=s=>'<div class="cl-line">'+s+'</div>'
export const section=(s,cls='')=>'<div class="cl-box '+cls+'">'+s+'</div>'
export const grid=(s,n=2)=>'<div class="cl-grid" style="--cols:'+n+'">'+s+'</div>'
export const button=(what,name,icon,style='secondary',disabled=false)=>btn('club:'+what,(icon?ico(icon,17):'')+esc(name),style,'',disabled?'disabled':'')
export const route=(what,name,description,icon,tag='')=>btn('club:'+what,
 (typeof icon==='number'?person(icon,48):ico(icon,24))+'<span><b>'+esc(name)+'</b><small>'+esc(description)+'</small></span>'+(tag?'<em>'+esc(tag)+'</em>':ico('ChevronRight',16)),'nav-btn cl-nav')
export const input=(key,name,value,max=28)=>`<label class="cl-field"><span>${esc(name)}</span><input type="text" data-club="${esc(key)}" value="${esc(value)}" maxlength="${max}" autocomplete="off"></label>`
export const pick=(key,name,values,current,titles=values)=>`<label class="cl-field"><span>${esc(name)}</span><select data-club="${esc(key)}">${values.map((v,i)=>`<option value="${esc(v)}" ${String(current)===String(v)?'selected':''}>${esc(titles[i])}</option>`).join('')}</select></label>`
export const toggle=(key,name,on)=>`<label class="cl-check"><input data-club="${esc(key)}" type="checkbox" ${on?'checked':''}>${esc(name)}</label>`
export const group=(name,body)=>'<fieldset class="cl-group"><legend>'+esc(name)+'</legend>'+body+'</fieldset>'
export const tabs=(items,value,fn)=>'<div class="cl-tabs">'+Object.entries(items).map(([k,v])=>btn('club:'+fn+':'+k,esc(v),'','',`aria-pressed="${value===k}"`)).join('')+'</div>'
export const portrait=(k,v)=>pick(k,'Portrait',names.map((_,i)=>i),v,names)
export const range=(min,max)=>Array.from({length:max+1-min},(_,n)=>min+n)
export const monName=m=>(m.luminous?'✦ ':'')+species[m.id].name
export const faceList=row=>'<div class="cl-faces">'+row.map(m=>'<span title="'+esc(monName(m))+'">'+artFace(m,40)+'</span>').join('')+'</div>'
export const badgeArt=(b,n=64)=>`<img class="cl-enamel" src="${enamel(b,Math.max(140,n*2))}" width="${n}" height="${n}" alt="${esc(b.name)} Badge">`
export function put(app,update){
 const result=mutate(app.club.owner,update)
 if(!result.stored&&!app.club.warning){
  app.club.warning=true
  app.toast('Storage is full. Community changes are temporary until you make space.',7500)
 }
 return result
}
export const ownerName=a=>playerName(a.club.owner)
export function sheet(app,key,title,content,{width=820,back='home',foot='',eyebrow='Community League',lock=false,keep=false,extra=''}={}){
 const prev=keep&&app.modal.querySelector('.dialog-body')
 const top=prev?.scrollTop||0
 const control=keep&&document.activeElement?.dataset
 const selector=control?.club?'[data-club="'+control.club+'"]':control?.act?.startsWith('club:')?'[data-act="'+control.act+'"]':null
 app.dialog('club-'+key,title,content,{cls:'cl-panel '+extra,width,back:back?'club:'+back:'game',foot,label:eyebrow,lock})
 if(keep){
  app.modal.querySelector('.dialog-body').scrollTop=top
  if(selector)app.modal.querySelector(selector)?.focus({preventScroll:true})
 }
}
export const placeholder=(id,alt,cls='')=>`<div class="cl-preview ${cls}" data-render="${id}" role="img" aria-label="${esc(alt)}"><span role="status">Drawing ${esc(alt)}…</span></div>`
export async function mount(app,id,render){
 const slot=app.modal.querySelector('[data-render="'+id+'"]')
 if(!slot)return
 try{
  const canvas=await render()
  if(!slot.isConnected)return
  slot.replaceChildren(canvas)
  return canvas
 }catch(error){
  if(slot.isConnected)slot.innerHTML=alertLine(error.message)
 }
}
export async function saveImage(app,id,name,url){
 const canvas=app.modal.querySelector('[data-render="'+id+'"] canvas')
 if(!canvas)throw Error('Wait for the card to finish drawing before saving.')
 const blob=await pngBlob(canvas,url)
 download(blob,'PTAC-'+name)
 app.toast('PNG ready.',1450)
}
export const boxOptions=(c,omit=[])=>{
 const items=c?c.box.map((m,i)=>[i,(c.order.includes(i)?'Party':'PC')+' '+(i+1)+'  ·  '+monName(m)+'  ·  Lv. '+m.level+(m.nickname?'  ·  '+m.nickname:'')]).filter(([i])=>!omit.includes(i)):[]
 return [items.map(t=>t[0]),items.map(t=>t[1])]
}
export const ribbon=(text,sub)=>'<div class="cl-ribbon">'+label(text)+'<b>'+esc(sub)+'</b></div>'
