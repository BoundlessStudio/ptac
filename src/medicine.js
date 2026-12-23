import {active,unit,medicines,medicinePlan,useReserveMedicine} from './combat.js'
import {artFace,btn,ico,esc} from './icons.js'
import {itemIcon} from './item-icons.js'
import {meter} from './ui.js'

const stock=(b,id)=>medicines.map(k=>medicinePlan(b,id,k)).filter(Boolean)
export function medicineButton(b,v){
 const options=stock(b,v.uid)
 if(!options.length)return ''
 return btn('remedy:'+v.uid,ico('FlaskRound',15)+(v.hp?'Medicine':'Revive'),'mini live-medicine','Check medicine for '+v.name)
}
function effect(v,p){
 const parts=[]
 if(p.hp!==v.hp)parts.push(v.hp+' → '+p.hp+' HP')
 if(p.name==='Revive')parts.push(p.energy+' / '+v.cap+' EP')
 else if(p.energy!==v.energy)parts.push(v.energy+' → '+p.energy+' EP')
 if(p.cleared.length)parts.push('Cure '+p.cleared.join(', '))
 return esc(parts.join(' · '))
}
// A choice here is only a preview. Returning to an aimed item keeps the
// board target, just as returning to the party keeps its previous menu.
export function reviewMedicine(app,id,name){
 const b=app.b
 if(!app.player()||app.editor||app.home||app.formation)return
 const bag=!app.page&&app.mode==='aim'&&app.skill?.item
 const editing=app.page==='medicine'&&app.remedy?.id===id&&app.remedy.back==='partyNow'
 if(!bag&&!editing&&app.page!=='battleParty')return
 if(bag)name=app.skill.name
 const options=stock(b,id).filter(p=>!bag||p.name===name)
 if(!options.length)return
 const v=unit(b,id),u=active(b)
 const plan=options.length===1?options[0]:options.find(p=>p.name===name)
 const back=bag?'game':'partyNow'
 const {alarm,ticks}=options[0]
 const loss=alarm&&b.progress>=2
 const warning=alarm?'<div class="hazard-readout">'+ico('TriangleAlert',16)+(loss?'The third alarm ends the mission.':'A sentry can see '+esc(u.name)+'. This rings an alarm.')+'</div>':''
 const details=`<div class="remedy-subject">${artFace(v,64)}<div><strong>${esc(v.name)}</strong> <small>${v.hp?'In Poké Ball':'Fainted · Slot '+(v.index+1)}</small>
  ${meter('HP',v.hp,v.max,'hp')}${meter('EP',v.energy,v.cap,'ep')}</div></div>`
 const rows=options.map(p=>{
  const body=`${itemIcon(p.name,28)}<span><b>${p.name}</b><small>${effect(v,p)}</small></span><em>×${b.bag[p.name]}</em>`
  return options.length===1?'<div class="remedy-row current">'+body+'</div>':
    btn('remedy:'+id+':'+p.name,body,'remedy-row'+(p===plan?' current':''),'','aria-pressed="'+(p===plan)+'"')
 }).join('')
 const confirm=btn('giveRemedy:'+id,ico(loss?'TriangleAlert':'Check',16)+(loss?'Confirm risk':plan?'Use '+plan.name:'Choose an item'),'gold'+(loss?' confirm-risk':''),'',plan?'':'disabled')
 const destination=plan?.landing!=null?'returns to the field':v.hp?'stays in its Poké Ball':'recovers in its Poké Ball'
 app.auto=false;clearTimeout(app.autoTimer)
 app.remedy={id,name:plan?.name,back}
 app.dialog('medicine',v.hp?'Give medicine':'Revive '+v.name+'?',details+
  '<div class="remedy-list">'+rows+'</div><p class="remedy-note">'+esc(v.name)+' '+destination+'. This ends '+esc(u.name)+'’s turn.</p>'+warning,
  {back,width:450,cls:'medicine',label:u.name+' · '+ticks+' ticks to recover',
   foot:btn(bag?'close':back,'Back','secondary')+confirm})
}
export async function giveMedicine(app,id){
 const {id:target,name}=app.remedy||{}
 if(app.page!=='medicine'||id!==target||!name||!app.player()||!medicinePlan(app.b,id,name))return
 delete app.remedy
 app.close()
 await app.execute(()=>useReserveMedicine(app.b,id,name),'medicine',id,name)
}

